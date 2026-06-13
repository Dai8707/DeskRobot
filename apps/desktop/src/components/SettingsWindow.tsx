import { useEffect, useState } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { open } from '@tauri-apps/plugin-dialog';
import { convertFileSrc, isTauri } from '@tauri-apps/api/core';
import { desktopApi, type Product } from '../lib/api';
import { useAuthStore } from '../stores/authStore';
import { usePetStore, type AppSettings } from '../stores/petStore';
import { ChibiCat } from './ChibiCat';
import './SettingsWindow.css';

type Tab = 'general' | 'account' | 'appearance' | 'shop';

const TABS: { id: Tab; label: string; desc: string; icon: string }[] = [
  { id: 'general', label: '常规', desc: '窗口与系统', icon: '⚙️' },
  { id: 'account', label: '账号', desc: '登录与同步', icon: '👤' },
  { id: 'appearance', label: '外观', desc: '皮肤与形象', icon: '✨' },
  { id: 'shop', label: '商城', desc: '皮肤与季票', icon: '🛍️' },
];

const PRODUCT_TYPE_LABEL: Record<string, string> = {
  skin: '皮肤',
  pet_egg: '宠物蛋',
  action: '动作',
  accessory: '配饰',
  season_pass: '季票',
  quote_pack: '语录',
  pro_subscription: 'Pro',
};

function Toggle({
  checked,
  onChange,
  label,
  hint,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  hint?: string;
}) {
  return (
    <label className="dr-toggle-row">
      <span className="dr-toggle-copy">
        <span className="dr-toggle-label">{label}</span>
        {hint && <span className="dr-toggle-hint">{hint}</span>}
      </span>
      <span className="dr-switch">
        <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
        <span className="dr-switch-track" aria-hidden />
      </span>
    </label>
  );
}

export function SettingsWindow() {
  const { pet, progression, settings, refreshData } = usePetStore();
  const { loggedIn, entitlements, checkAuth, login, logout, syncNow, refreshEntitlements } = useAuthStore();
  const [tab, setTab] = useState<Tab>('general');
  const [phone, setPhone] = useState('');
  const [products, setProducts] = useState<Product[]>([]);
  const [pendingOrderId, setPendingOrderId] = useState<string | null>(null);
  const [qrUrl, setQrUrl] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<AppSettings | null>(null);

  const notify = (text: string, type: 'ok' | 'err' = 'ok') => {
    setToast({ type, text });
    window.setTimeout(() => setToast(null), 3200);
  };

  useEffect(() => {
    checkAuth().catch((e: Error) => notify(e.message, 'err'));
    refreshData().catch((e: Error) => notify(e.message, 'err'));
  }, [checkAuth, refreshData]);

  useEffect(() => {
    if (settings) setForm(settings);
  }, [settings]);

  useEffect(() => {
    if (tab === 'shop') {
      desktopApi
        .products()
        .then(setProducts)
        .catch((e: Error) => notify(e.message, 'err'));
    }
  }, [tab]);

  const saveGeneral = async () => {
    if (!form) return;
    setSaving(true);
    try {
      await invoke('save_settings', { settings: form });
      await refreshData();
      notify('设置已保存');
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      notify(msg, 'err');
      throw e;
    } finally {
      setSaving(false);
    }
  };

  const pickSkin = async () => {
    const selected = await open({
      multiple: false,
      filters: [{ name: '图片', extensions: ['png', 'gif', 'jpg', 'jpeg', 'webp', 'svg'] }],
    });
    if (!selected || typeof selected !== 'string') return;
    await invoke('apply_skin', { sourcePath: selected });
    await refreshData();
    notify('新皮肤已换上');
  };

  if (!form) {
    return (
      <div className="dr-app dr-loading">
        <div className="dr-spinner" />
        <p>加载中…</p>
      </div>
    );
  }

  const activeTab = TABS.find((t) => t.id === tab)!;

  return (
    <div className="dr-app">
      <aside className="dr-sidebar">
        <div className="dr-brand">
          <div className="dr-brand-mark">
            <ChibiCat staticPose scale={0.42} />
          </div>
          <div>
            <strong>DeskRobot</strong>
            <span>桌面小伙伴</span>
          </div>
        </div>

        <nav className="dr-nav">
          {TABS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`dr-nav-item${tab === item.id ? ' is-active' : ''}`}
              onClick={() => setTab(item.id)}
            >
              <span className="dr-nav-icon">{item.icon}</span>
              <span className="dr-nav-text">
                <span>{item.label}</span>
                <small>{item.desc}</small>
              </span>
            </button>
          ))}
        </nav>

        <div className="dr-sidebar-foot">
          <p>拖动 · 单击互动 · 右键设置</p>
        </div>
      </aside>

      <main className="dr-main">
        <header className="dr-main-head">
          <div>
            <h1>{activeTab.label}</h1>
            <p>{activeTab.desc}</p>
          </div>
          {pet && progression && (
            <div className="dr-pet-chip">
              <ChibiCat staticPose scale={0.38} className="dr-pet-chip-cat" />
              <div>
                <strong>{pet.name}</strong>
                <span>Lv.{progression.level} · {progression.exp} EXP</span>
              </div>
            </div>
          )}
        </header>

        {toast && (
          <div className={`dr-toast dr-toast--${toast.type}`} role="status">
            {toast.text}
          </div>
        )}

        {tab === 'general' && (
          <div className="dr-stack">
            <section className="dr-card">
              <h2>显示</h2>
              <div className="dr-field">
                <div className="dr-field-head">
                  <span>宠物大小</span>
                  <em>{form.petScale.toFixed(1)}×</em>
                </div>
                <input
                  className="dr-range"
                  type="range"
                  min={0.6}
                  max={1.6}
                  step={0.1}
                  value={form.petScale}
                  onChange={(e) => setForm({ ...form, petScale: Number(e.target.value) })}
                />
              </div>
              <Toggle
                checked={form.alwaysOnTop}
                onChange={(v) => setForm({ ...form, alwaysOnTop: v })}
                label="始终置顶"
                hint="保持在其他窗口上方"
              />
            </section>

            <section className="dr-card">
              <h2>系统</h2>
              <Toggle
                checked={form.autostart}
                onChange={(v) => setForm({ ...form, autostart: v })}
                label="开机自启"
                hint="登录 Windows 后自动出现"
              />
            </section>

            <section className="dr-card">
              <h2>开发者</h2>
              <label className="dr-input-wrap">
                <span>API 地址</span>
                <input
                  type="url"
                  value={form.apiBaseUrl}
                  onChange={(e) => setForm({ ...form, apiBaseUrl: e.target.value })}
                  placeholder="http://localhost:3000/api/v1"
                />
              </label>
            </section>

            <button type="button" className="dr-btn dr-btn--primary" disabled={saving} onClick={() => saveGeneral().catch(() => {})}>
              {saving ? '保存中…' : '保存更改'}
            </button>
          </div>
        )}

        {tab === 'account' && (
          <div className="dr-stack">
            {loggedIn ? (
              <>
                <section className="dr-card dr-account-card">
                  <div className={`dr-tier-badge${entitlements?.tier === 'pro' ? ' is-pro' : ''}`}>
                    {entitlements?.tier === 'pro' ? 'Pro 会员' : '免费版'}
                  </div>
                  <div className="dr-stat-grid">
                    <div>
                      <strong>{entitlements?.ownedProductIds.length ?? 0}</strong>
                      <span>已购商品</span>
                    </div>
                    <div>
                      <strong>{entitlements?.petSlots ?? 1}</strong>
                      <span>宠物槽位</span>
                    </div>
                    <div>
                      <strong>{entitlements?.accessorySlots ?? 1}</strong>
                      <span>配饰槽位</span>
                    </div>
                  </div>
                </section>
                <div className="dr-actions">
                  <button type="button" className="dr-btn dr-btn--primary" onClick={() => syncNow().then(() => notify('云同步完成')).catch((e: Error) => notify(e.message, 'err'))}>
                    立即云同步
                  </button>
                  <button type="button" className="dr-btn dr-btn--ghost" onClick={() => logout().then(() => notify('已退出登录'))}>
                    退出登录
                  </button>
                </div>
              </>
            ) : (
              <section className="dr-card">
                <h2>登录账号</h2>
                <p className="dr-lead">登录后可购买皮肤、同步养成进度到云端。</p>
                <label className="dr-input-wrap">
                  <span>手机号</span>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="138 0013 8000"
                  />
                </label>
                <button type="button" className="dr-btn dr-btn--primary dr-btn--block" onClick={() => handleLogin().catch((e: Error) => notify(e.message, 'err'))}>
                  登录 / 注册
                </button>
                <p className="dr-footnote">开发模式：无需验证码，输入手机号即可</p>
              </section>
            )}
          </div>
        )}

        {tab === 'appearance' && (
          <div className="dr-stack">
            <section className="dr-card dr-preview-card">
              <div className="dr-preview-stage">
                {pet?.skinPath === 'default' ? (
                  <ChibiCat staticPose scale={1.35} className="dr-preview-cat" />
                ) : (
                  <img src={previewSkinSrc()} alt="预览" className="dr-preview-pet" />
                )}
              </div>
              <p>支持 PNG · GIF · JPG · WebP · SVG</p>
            </section>
            <div className="dr-actions">
              <button type="button" className="dr-btn dr-btn--primary" onClick={() => pickSkin().catch((e: Error) => notify(e.message, 'err'))}>
                上传自定义皮肤
              </button>
              <button
                type="button"
                className="dr-btn dr-btn--ghost"
                onClick={() =>
                  invoke('reset_skin')
                    .then(() => refreshData())
                    .then(() => notify('已恢复默认形象'))
                }
              >
                恢复默认
              </button>
            </div>
          </div>
        )}

        {tab === 'shop' && (
          <div className="dr-stack">
            {!loggedIn && (
              <div className="dr-banner">
                <span>🔒</span>
                <p>登录后即可购买皮肤、季票与 Pro 会员</p>
                <button type="button" className="dr-btn dr-btn--sm" onClick={() => setTab('account')}>
                  去登录
                </button>
              </div>
            )}
            <div className="dr-shop-grid">
              {products.map((p) => (
                <article key={p.id} className="dr-shop-card">
                  <div className="dr-shop-cover">
                    {p.previewUrl ? (
                      <img src={p.previewUrl} alt={p.name} />
                    ) : (
                      <span className="dr-shop-placeholder">{PRODUCT_TYPE_LABEL[p.type] ?? p.type}</span>
                    )}
                    <span className="dr-shop-tag">{PRODUCT_TYPE_LABEL[p.type] ?? p.type}</span>
                  </div>
                  <div className="dr-shop-body">
                    <h3>{p.name}</h3>
                    <p>{p.description}</p>
                    <div className="dr-shop-foot">
                      <strong>¥{(p.priceCents / 100).toFixed(2)}</strong>
                      <button type="button" className="dr-btn dr-btn--sm dr-btn--primary" onClick={() => buyProduct(p.id).catch((e: Error) => notify(e.message, 'err'))}>
                        购买
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
            {qrUrl && (
              <section className="dr-card dr-pay-card">
                <h2>扫码支付</h2>
                <img src={qrUrl} alt="支付二维码" className="dr-qr" />
                <button type="button" className="dr-btn dr-btn--primary" onClick={() => mockPay().catch((e: Error) => notify(e.message, 'err'))}>
                  模拟支付成功
                </button>
                <p className="dr-footnote">开发环境可用模拟支付完成购买</p>
              </section>
            )}
          </div>
        )}
      </main>
    </div>
  );

  async function handleLogin() {
    if (!phone.trim()) {
      notify('请输入手机号', 'err');
      return;
    }
    await login(phone.trim());
    notify('欢迎回来');
  }

  async function buyProduct(productId: string) {
    if (!loggedIn) {
      notify('请先登录', 'err');
      setTab('account');
      return;
    }
    const res = await desktopApi.createOrder(productId);
    setPendingOrderId(res.order.id);
    setQrUrl(res.qrCodeUrl);
    notify('订单已创建');
  }

  async function mockPay() {
    if (!pendingOrderId) return;
    await desktopApi.mockPay(pendingOrderId);
    setPendingOrderId(null);
    setQrUrl(null);
    await refreshEntitlements();
    notify('支付成功，权益已更新');
  }

  function previewSkinSrc(): string {
    if (!pet || pet.skinPath === 'default') return '/assets/default-pet.svg';
    if (pet.skinPath.startsWith('http')) return pet.skinPath;
    if (isTauri()) return convertFileSrc(pet.skinPath);
    return '/assets/default-pet.svg';
  }
}
