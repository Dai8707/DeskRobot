# DeskRobot .petpack 格式规范 v1

**文档版本**：v1.0  
**规范版本**：petpack/1.0  
**撰写日期**：2026-06-13  
**产品代号**：DeskRobot  
**关联文档**：《产品方案书》《P0 技术设计说明书》

---

## 目录

1. [概述](#1-概述)
2. [文件格式](#2-文件格式)
3. [目录结构](#3-目录结构)
4. [meta.json 规范](#4-metajson-规范)
5. [动作与帧规范](#5-动作与帧规范)
6. [配饰与表情层](#6-配饰与表情层)
7. [锚点与碰撞](#7-锚点与碰撞)
8. [授权与元数据](#8-授权与元数据)
9. [校验规则](#9-校验规则)
10. [导入导出流程](#10-导入导出流程)
11. [示例包](#11-示例包)
12. [版本兼容策略](#12-版本兼容策略)
13. [安全要求](#13-安全要求)

---

## 1. 概述

`.petpack` 是 DeskRobot 的**宠物皮肤包**标准格式，用于打包宠物的视觉资源、动作定义与元数据。支持：

- 官方商城分发
- 用户自制与分享
- 本地导入导出

**设计目标**：简单可读、易制作、可扩展、安全可校验。

---

## 2. 文件格式

| 属性 | 值 |
|------|-----|
| 文件扩展名 | `.petpack` |
| 实质格式 | ZIP（DEFLATE 压缩） |
| 编码 | UTF-8（JSON / 文本） |
| 最大体积 | 建议 ≤ 20 MB；硬限制 50 MB |
| Magic | ZIP 标准头，无自定义 magic |

**命名建议**：`{author}-{pet-name}-v{semver}.petpack`  
示例：`official-pixel-cat-v1.0.0.petpack`

---

## 3. 目录结构

```
my-pet.petpack (ZIP)
├── meta.json                 # 必须：包元数据
├── preview.png               # 必须：256×256 预览图
├── body/
│   ├── idle/                 # 必须：待机动作
│   │   ├── 0001.png
│   │   ├── 0002.png
│   │   └── ...
│   ├── walk/                 # 可选：走动
│   ├── talk/                 # 可选：说话
│   ├── sleep/                # 可选：睡眠
│   ├── interact/             # 可选：被点击
│   └── level_up/             # 可选：升级
├── faces/                    # 可选：表情 overlay
│   ├── happy.png
│   ├── sleepy.png
│   └── normal.png
├── accessories/              # 可选：配饰定义
│   ├── hat-01/
│   │   ├── meta.json
│   │   └── sprite.png
│   └── glasses-01/
└── LICENSE.txt               # 可选：授权说明
```

### 3.1 必须文件

| 路径 | 说明 |
|------|------|
| `meta.json` | 包描述 |
| `preview.png` | 列表缩略图 |
| `body/idle/` | 至少 1 帧 |

### 3.2 可选目录

未提供的动作回退策略见 §12。

---

## 4. meta.json 规范

### 4.1 顶层 Schema

```json
{
  "$schema": "https://deskrobot.app/schemas/petpack-1.0.json",
  "specVersion": "1.0",
  "id": "official-pixel-cat",
  "name": "像素小猫",
  "version": "1.0.0",
  "author": "DeskRobot Official",
  "description": "一只可爱的像素风小猫",
  "tags": ["pixel", "cat", "official"],
  "license": "CC-BY-NC-4.0",
  "anchor": { "x": 64, "y": 128 },
  "defaultScale": 1.0,
  "frameRate": 8,
  "frameSize": { "width": 128, "height": 128 },
  "actions": {
    "idle": { "path": "body/idle", "loop": true, "frames": 4 },
    "walk": { "path": "body/walk", "loop": true, "frames": 6 },
    "talk": { "path": "body/talk", "loop": true, "frames": 3 },
    "sleep": { "path": "body/sleep", "loop": true, "frames": 2 },
    "interact": { "path": "body/interact", "loop": false, "frames": 3 },
    "level_up": { "path": "body/level_up", "loop": false, "frames": 8 }
  },
  "faces": {
    "normal": "faces/normal.png",
    "happy": "faces/happy.png",
    "sleepy": "faces/sleepy.png"
  },
  "accessorySlots": ["head", "face", "back"],
  "compatibility": {
    "minAppVersion": "0.5.0"
  }
}
```

### 4.2 字段说明

| 字段 | 类型 | 必须 | 说明 |
|------|------|------|------|
| `specVersion` | string | ✅ | 规范版本，当前 `"1.0"` |
| `id` | string | ✅ | 全局唯一 ID，`[a-z0-9-]` |
| `name` | string | ✅ | 显示名称，≤ 32 字符 |
| `version` | string | ✅ | SemVer |
| `author` | string | ✅ | 作者名 |
| `description` | string | ❌ | 简介，≤ 200 字 |
| `tags` | string[] | ❌ | 标签，最多 10 个 |
| `license` | string | ✅ | SPDX 或自定义标识 |
| `anchor` | object | ✅ | 锚点像素坐标（见 §7） |
| `defaultScale` | number | ❌ | 默认 1.0，范围 0.5–2.0 |
| `frameRate` | number | ❌ | 默认 8 fps |
| `frameSize` | object | ✅ | 逻辑帧尺寸 |
| `actions` | object | ✅ | 动作定义，至少含 idle |
| `faces` | object | ❌ | 表情路径映射 |
| `accessorySlots` | string[] | ❌ | 支持的配饰槽位 |
| `compatibility.minAppVersion` | string | ❌ | 最低客户端版本 |

---

## 5. 动作与帧规范

### 5.1 动作定义

```json
{
  "path": "body/idle",
  "loop": true,
  "frames": 4,
  "holdLastFrame": false
}
```

| 字段 | 说明 |
|------|------|
| `path` | ZIP 内相对目录 |
| `loop` | 是否循环 |
| `frames` | 帧数，必须与目录内有效 PNG 数量一致 |
| `holdLastFrame` | 非 loop 时是否停留最后一帧 |

### 5.2 帧文件命名

- 格式：`{序号4位}.png`，如 `0001.png`, `0002.png`
- 仅支持 **PNG**（P1）；GIF 单文件动作（P1.1）：

```json
"idle": { "path": "body/idle.gif", "type": "gif", "loop": true }
```

### 5.3 帧尺寸

- 所有帧 **必须** 相同宽高
- 必须与 `frameSize` 一致
- 最大 2048×2048；推荐 128×128 或 256×256

### 5.4 标准动作 ID

| ID | 用途 | 必须 |
|----|------|------|
| `idle` | 待机 | ✅ |
| `walk` | 走动 | ❌ |
| `talk` | AI 对话中 | ❌ |
| `sleep` | 休眠 | ❌ |
| `interact` | 点击反馈 | ❌ |
| `level_up` | 升级庆祝 | ❌ |

---

## 6. 配饰与表情层

### 6.1 表情层（faces）

- 与 body 帧 **同尺寸** 的 PNG overlay
- 渲染顺序：`body 当前帧` → `face overlay` → `accessories`
- 由宠物 `mood` 状态选择 face key

### 6.2 配饰（accessories/）

每个配饰目录含 `meta.json`：

```json
{
  "id": "hat-01",
  "name": "小红帽",
  "slot": "head",
  "anchor": { "x": 64, "y": 20 },
  "sprite": "sprite.png",
  "zIndex": 10
}
```

| slot 值 | 说明 |
|---------|------|
| `head` | 头部 |
| `face` | 面部 |
| `back` | 背部 |
| `hand` | 手持（P2） |

---

## 7. 锚点与碰撞

### 7.1 锚点（anchor）

- 坐标系：图片左上角为 (0,0)
- `anchor` 表示宠物 **脚底中心** 在逻辑帧中的像素位置
- 窗口定位时，anchor 对齐屏幕坐标

示例：128×128 帧，脚在底部中心 → `{ "x": 64, "y": 128 }`

### 7.2 碰撞盒（P1.1 可选）

```json
"hitbox": {
  "x": 32,
  "y": 64,
  "width": 64,
  "height": 64
}
```

用于点击检测与边缘行走。

---

## 8. 授权与元数据

### 8.1 推荐 license 值

| 值 | 含义 |
|----|------|
| `CC-BY-4.0` | 可商用需署名 |
| `CC-BY-NC-4.0` | 非商用 |
| `DeskRobot-Official` | 官方版权 |
| `Commercial` | 付费皮肤 |

### 8.2 LICENSE.txt

可选纯文本，详细说明使用范围。

---

## 9. 校验规则

导入时客户端 **必须** 执行以下校验，失败则拒绝并给出原因：

| # | 规则 | 错误码 |
|---|------|--------|
| 1 | ZIP 可解压 | `INVALID_ARCHIVE` |
| 2 | 存在 meta.json 且 JSON 合法 | `INVALID_META` |
| 3 | specVersion 受支持 | `UNSUPPORTED_SPEC` |
| 4 | 必须文件齐全 | `MISSING_REQUIRED` |
| 5 | 帧数与 meta.actions.*.frames 一致 | `FRAME_COUNT_MISMATCH` |
| 6 | PNG 尺寸一致且匹配 frameSize | `FRAME_SIZE_MISMATCH` |
| 7 | 单文件 ≤ 5MB，总包 ≤ 50MB | `SIZE_EXCEEDED` |
| 8 | 路径不含 `..` 或绝对路径 | `PATH_TRAVERSAL` |
| 9 | 仅允许 `.png`, `.gif`, `.json`, `.txt` | `FORBIDDEN_FILE_TYPE` |
| 10 | preview.png 为 256×256 PNG | `INVALID_PREVIEW` |

---

## 10. 导入导出流程

### 10.1 用户导入

```
选择 .petpack
  → 解压到 %APPDATA%/DeskRobot/packs/{id}/{version}/
  → 校验
  → 写入 installed_packs 表
  → 可选设为当前皮肤
```

### 10.2 用户导出（从编辑器）

```
选择资源目录 / 上传素材
  → 编辑器生成 meta.json
  → 打包 ZIP → .petpack
  → 保存到磁盘
```

### 10.3 商城下载

```
GET /api/packs/{id}/download
  → 校验签名（P2）
  → 同上导入流程
```

---

## 11. 示例包

### 11.1 最小合法包

```
minimal.petpack
├── meta.json
├── preview.png
└── body/idle/0001.png
```

**meta.json**：

```json
{
  "specVersion": "1.0",
  "id": "user-minimal",
  "name": "极简宠物",
  "version": "1.0.0",
  "author": "User",
  "license": "CC-BY-4.0",
  "anchor": { "x": 64, "y": 128 },
  "frameSize": { "width": 128, "height": 128 },
  "actions": {
    "idle": { "path": "body/idle", "loop": true, "frames": 1 }
  }
}
```

### 11.2 完整官方包

参考仓库路径（待建）：`assets/example-packs/pixel-cat-v1.0.0.petpack`

---

## 12. 版本兼容策略

| 缺失动作 | 回退 |
|----------|------|
| `walk` | 使用 `idle` |
| `talk` | 使用 `idle` + 嘴部 face 切换 |
| `sleep` | 使用 `idle` + `sleepy` face |
| `interact` | 播放 `idle` 帧 1–2 快速切换 |
| `level_up` | 播放内置默认粒子特效 |

**specVersion 升级**：
- 1.x → 1.y：向后兼容
- 2.0：需客户端 ≥ 指定版本，旧客户端提示升级

---

## 13. 安全要求

1. 解压时使用 **安全解压**（限制路径穿越、总解压大小 ≤ 100MB）  
2. 不执行包内任何脚本  
3. 商城包可含 **Ed25519 签名**（P2）：`meta.json` 同目录 `signature.bin`  
4. UGC 上传需过审后再分发  

---

**文档修订记录**

| 版本 | 日期 | 说明 |
|------|------|------|
| v1.0 | 2026-06-13 | 初版 petpack/1.0 规范 |
