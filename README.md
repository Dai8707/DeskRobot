# DeskRobot

桌面宠物养成系 — **Client + API + Admin** Monorepo

![Node](https://img.shields.io/badge/Node-%3E%3D20-339933?logo=node.js)
![pnpm](https://img.shields.io/badge/pnpm-11.6.0-F69220?logo=pnpm)
![Tauri](https://img.shields.io/badge/Tauri-2-24C8DB?logo=tauri)

## 技术栈

| 端 | 技术 |
|----|------|
| 客户端 | Tauri 2 · Rust · React 19 · TypeScript · Zustand |
| API | NestJS 11 · Prisma · PostgreSQL 16+ |
| Admin | React 19 · Vite 7 · Ant Design 5 |

## 环境要求（摘要）

| 组件 | 要求 |
|------|------|
| Node.js | ≥ 20 |
| pnpm | ≥ 9（推荐 11.6.0） |
| PostgreSQL | 16+（API / 商城 / 同步） |
| Rust + MSVC | 仅桌面客户端 |

**完整环境说明、安装步骤与排错** → [docs/环境与运行指南.md](./docs/环境与运行指南.md)

## 快速开始

```powershell
# 1. 克隆
git clone git@github.com:Dai8707/DeskRobot.git
cd DeskRobot

# 2. 依赖
pnpm install
pnpm --filter @deskrobot/shared-types build

# 3. 数据库（需已安装 PostgreSQL）
.\scripts\init-db.ps1 -PostgresPassword "你的postgres密码"
copy apps\api\.env.example apps\api\.env
pnpm db:generate
pnpm db:push
pnpm db:seed

# 4. 启动（建议三个终端）
pnpm dev:api
pnpm dev:admin
pnpm dev:desktop
```

| 服务 | 地址 | 默认账号 |
|------|------|----------|
| API | http://localhost:3000/api/v1 | — |
| Admin | http://localhost:5173 | `admin` / `admin123` |
| Desktop | 系统托盘 + 桌宠窗口 | 右键桌宠打开设置 |

## 常用命令

| 命令 | 说明 |
|------|------|
| `pnpm dev:api` | API 开发 |
| `pnpm dev:admin` | Admin 开发 |
| `pnpm dev:desktop` | Tauri 桌面开发 |
| `pnpm build` | 构建全部 |
| `pnpm db:migrate` | Prisma 迁移 |
| `pnpm db:seed` | 填充示例数据 |
| `pnpm docs:pdf` | 生成文档 PDF |

## 目录结构

```
apps/
  desktop/   # Tauri 桌宠客户端
  api/       # NestJS 后端
  admin/     # 管理后台
packages/
  shared-types/  # 三端共享 TypeScript 类型
docs/            # 产品 & 技术文档
scripts/         # 数据库初始化等脚本
```

## 文档

- **[环境与运行指南](./docs/环境与运行指南.md)** ← 推荐先看
- [文档索引](./docs/文档索引.md)

## License

Private — 详见各包声明。
