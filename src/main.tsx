import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { AnimatePresence, domAnimation, LazyMotion, m, MotionConfig } from 'motion/react';
import {
  Activity,
  ChevronRight,
  History,
  LayoutDashboard,
  LockKeyhole,
  LogIn,
  Menu,
  PanelLeftClose,
  PlugZap,
  RadioTower,
  RefreshCw,
  ScanEye,
  ScanLine,
  Settings as SettingsIcon,
  ShieldCheck,
  TriangleAlert,
  UsersRound,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { DataProvider, useData } from '@/data/provider';
import { I18nProvider, LanguagePicker, useI18n } from '@/i18n';
import { ToastProvider, useToast } from '@/components/Toast';
import { cn } from '@/lib/utils';
import {
  Button,
  ConnectionBanner,
  fmtTime,
  Input,
  Notice,
  PageStack,
  Panel,
  PanelBody,
  SplitGrid,
} from '@/components/ui';
import Overview from '@/pages/overview';
import Workers from '@/pages/workers';
import AI from '@/pages/ai';
import Environment from '@/pages/environment';
import QR from '@/pages/qr';
import Drills from '@/pages/drills';
import { Audit, Devices, Incidents } from '@/pages/operations';
import WorkerPortal from '@/pages/worker-portal';
import Settings from '@/pages/settings';
import './styles.css';

const route = () => location.hash.replace(/^#\/?/, '').split('?')[0] || 'overview';
const isPortalUrl = () => location.pathname.startsWith('/portal') || route() === 'portal';
const hasSetupFlag = () => new URLSearchParams(location.search).get('setup') === '1';

function setManifestHref(href: string) {
  const el = document.querySelector('link[rel="manifest"]');
  if (el && el.getAttribute('href') !== href) {
    el.setAttribute('href', href);
  }
}

function ConnectionStatusPill({
  state,
  label,
}: {
  state: string;
  label: string;
}) {
  const connected = state === 'connected';
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-semibold',
        connected
          ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
          : 'border-amber-200 bg-amber-50 text-amber-800'
      )}
    >
      {connected ? <Wifi size={14} /> : <WifiOff size={14} />}
      <span className="hidden sm:inline">{label}</span>
    </span>
  );
}

function WorkerConnectionPanel({ close }: { close: () => void }) {
  const d = useData();
  const { t } = useI18n();
  const [endpoint, setEndpoint] = useState(d.base);
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');

  return (
    <Panel
      title={t.serverConnection}
      description={t.serverConnectionDesc}
      action={
        <Button size="icon" variant="secondary" aria-label={t.done} onClick={close}>
          <X size={17} />
        </Button>
      }
    >
      <PanelBody>
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            setErr('');
            setMsg('');
            try {
              d.connect(endpoint);
              setMsg(endpoint.trim() ? `${t.connecting}…` : '—');
            } catch (error) {
              setErr(error instanceof Error ? error.message : String(error));
            }
          }}
        >
          <label className="flex flex-col gap-1.5 text-sm font-semibold text-foreground">
            <span>{t.apiUrl}</span>
            <Input
              value={endpoint}
              onChange={(e) => setEndpoint(e.target.value)}
              placeholder={t.apiUrlPlaceholder}
              spellCheck={false}
            />
          </label>
          <div className="flex flex-wrap items-center gap-2.5">
            <Button variant="primary" type="submit">
              <PlugZap size={16} /> {t.saveConnect}
            </Button>
            <Button type="button" onClick={close}>
              {t.done}
            </Button>
          </div>
          {err && <Notice tone="danger">{err}</Notice>}
          {msg && <Notice tone="info">{msg}</Notice>}
        </form>
      </PanelBody>
    </Panel>
  );
}

function WorkerShell() {
  const d = useData();
  const { t } = useI18n();
  const { show } = useToast();
  const [showConn, setShowConn] = useState(hasSetupFlag);
  const showLiveStatus = !!d.snapshot || d.state === 'error';

  useEffect(() => {
    document.title = `${t.empPortal} · FireGuard`;
    setManifestHref('/portal-manifest.webmanifest');
  }, [t.empPortal]);

  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <a
        className="fixed -top-24 left-3 z-50 rounded-md bg-card px-3 py-2 text-xs font-semibold shadow-md focus:top-3"
        href="#main-content"
        onClick={(e) => {
          e.preventDefault();
          document.getElementById('main-content')?.focus();
        }}
      >
        {t.skipToContent}
      </a>

      <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-sidebar-border bg-sidebar px-4 text-white sm:px-6">
        <div className="min-w-0">
          <strong className="block truncate text-base font-bold tracking-tight text-white">
            {t.empPortalShort}
          </strong>
          <small className="block truncate text-xs text-sidebar-foreground">
            {d.snapshot?.session.alias ?? t.personalPortal}
          </small>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <LanguagePicker variant="compact" />
          {showLiveStatus && (
            <ConnectionStatusPill
              state={d.state}
              label={
                d.state === 'connected'
                  ? t.connected
                  : d.state === 'connecting'
                    ? t.connecting
                    : t.offline
              }
            />
          )}
          {!!d.snapshot && (
            <button
              type="button"
              disabled={d.refreshing}
              aria-label={t.refreshRecords}
              title={t.refreshRecords}
              onClick={() => {
                void d.refresh();
                show({ title: t.refreshRecords, tone: 'info', duration: 2200 });
              }}
              className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-sidebar-border bg-sidebar-accent/70 text-emerald-50 transition-colors hover:bg-sidebar-accent disabled:opacity-45"
            >
              <RefreshCw size={16} className={d.refreshing ? 'animate-spin' : ''} />
            </button>
          )}
        </div>
      </header>

      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto flex w-full max-w-[960px] flex-1 flex-col px-4 py-5 outline-none sm:px-6"
      >
        <PageStack animate={false}>
          {!!d.snapshot && <ConnectionBanner allowSetup={false} />}
          <AnimatePresence>
            {showConn && (
              <m.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.16 }}
              >
                <WorkerConnectionPanel close={() => setShowConn(false)} />
              </m.div>
            )}
          </AnimatePresence>
          <WorkerPortal />
        </PageStack>
      </main>

      <footer className="mx-auto flex w-full max-w-[960px] flex-col justify-between gap-1 border-t border-border px-4 py-4 text-xs text-muted-foreground sm:flex-row sm:px-6">
        <span>FireGuard · {t.empPortal}</span>
        <span>{t.lastSync}: {fmtTime(d.snapshot?.snapshot_at)}</span>
      </footer>
    </div>
  );
}

function AdminShell({ page }: { page: string }) {
  const d = useData();
  const { t } = useI18n();
  const [mobile, setMobile] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [, tick] = useState(0);
  const workspaceRef = useRef<HTMLDivElement>(null);

  const adminNav = [
    { id: 'overview', label: t.navOverview, icon: LayoutDashboard, component: Overview, group: 'Workspace' },
    { id: 'workers', label: t.navEmployees, icon: UsersRound, component: Workers, group: 'Monitoring' },
    { id: 'ai', label: t.navAi, icon: ScanEye, component: AI, group: 'Monitoring' },
    { id: 'environment', label: t.navEnvironment, icon: Activity, component: Environment, group: 'Monitoring' },
    { id: 'qr', label: t.navQr, icon: ScanLine, component: QR, group: 'Monitoring' },
    { id: 'drills', label: t.navDrills, icon: ShieldCheck, component: Drills, group: 'Monitoring' },
    { id: 'incidents', label: t.navIncidents, icon: TriangleAlert, component: Incidents, group: 'Operations' },
    { id: 'devices', label: t.navDevices, icon: RadioTower, component: Devices, group: 'Operations' },
    { id: 'audit', label: t.navAudit, icon: History, component: Audit, group: 'Operations' },
    { id: 'settings', label: t.navSettings, icon: SettingsIcon, component: Settings, group: 'Operations' },
  ];

  const current = adminNav.find((n) => n.id === page) ?? adminNav[0];
  const Page = current.component;

  useEffect(() => {
    const id = setInterval(() => tick((x) => x + 1), 5000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    setMobile(false);
    workspaceRef.current?.scrollTo({ top: 0 });
    window.scrollTo({ top: 0 });
  }, [page]);

  useEffect(() => {
    document.title = `${current.label} · FireGuard`;
    setManifestHref('/manifest.webmanifest');
  }, [current.label]);

  const groups = [
    { key: 'Workspace', label: t.navGroupWorkspace },
    { key: 'Monitoring', label: t.navGroupMonitoring },
    { key: 'Operations', label: t.navGroupOperations },
  ];

  const openIncidentCount = d.snapshot
    ? d.snapshot.incidents.filter((i) => i.status === 'open').length
    : 0;

  return (
    <div
      className={cn(
        'lg:grid lg:h-dvh lg:overflow-hidden',
        collapsed
          ? 'lg:grid-cols-[76px_minmax(0,1fr)]'
          : 'lg:grid-cols-[248px_minmax(0,1fr)]'
      )}
    >
      <a
        className="fixed -top-24 left-3 z-50 rounded-md bg-card px-3 py-2 text-xs font-semibold shadow-md focus:top-3"
        href="#main-content"
        onClick={(e) => {
          e.preventDefault();
          document.getElementById('main-content')?.focus({ preventScroll: true });
        }}
      >
        {t.skipToContent}
      </a>

      {mobile && (
        <button
          type="button"
          className="fixed inset-0 z-30 bg-[#132c27]/50 backdrop-blur-[1px] lg:hidden"
          aria-label="Close navigation"
          onClick={() => setMobile(false)}
        />
      )}

      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-40 flex h-dvh w-[248px] flex-col overflow-hidden bg-sidebar px-3.5 py-4 text-sidebar-foreground transition-all duration-200 lg:static lg:w-auto',
          mobile ? 'translate-x-0 shadow-2xl' : '-translate-x-full lg:translate-x-0',
          collapsed && 'lg:px-2.5'
        )}
      >
        <div
          className={cn(
            'flex items-center justify-between gap-2 pb-4',
            collapsed && 'lg:justify-center lg:py-1.5'
          )}
        >
          <div className={cn('min-w-0 flex-1', collapsed && 'lg:hidden')}>
            <strong className="block truncate text-lg font-bold tracking-tight text-white">
              FireGuard
            </strong>
            <small className="block text-xs text-sidebar-foreground/80">{t.opsConsole}</small>
          </div>
          <button
            type="button"
            title="Collapse sidebar"
            aria-label="Collapse sidebar"
            onClick={() => setCollapsed(!collapsed)}
            className={cn(
              'hidden h-8 w-8 items-center justify-center rounded-md text-sidebar-foreground transition-transform hover:bg-sidebar-accent/70 hover:text-white lg:inline-grid',
              collapsed && 'rotate-180'
            )}
          >
            <PanelLeftClose size={18} />
          </button>
          <button
            type="button"
            className="inline-grid h-8 w-8 place-items-center rounded-md text-sidebar-foreground hover:bg-sidebar-accent/70 hover:text-white lg:hidden"
            aria-label="Close menu"
            onClick={() => setMobile(false)}
          >
            <X size={19} />
          </button>
        </div>

        <nav aria-label="Main navigation" className="no-scrollbar flex-1 min-h-0 overflow-y-auto overflow-x-hidden">
          {groups.map((group) => (
            <div className="mb-3 last:mb-1" key={group.key}>
              <div
                className={cn(
                  'px-2.5 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-sidebar-foreground/65',
                  collapsed && 'lg:hidden'
                )}
              >
                {group.label}
              </div>
              {adminNav
                .filter((n) => n.group === group.key)
                .map((n) => {
                  const active = n.id === current.id;
                  return (
                    <a
                      key={n.id}
                      href={`#/${n.id}`}
                      aria-current={active ? 'page' : undefined}
                      title={n.label}
                      className={cn(
                        'mb-0.5 flex min-h-[36px] items-center gap-2.5 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-[13.5px] font-medium transition-colors',
                        active
                          ? 'bg-sidebar-accent text-white font-semibold shadow-[inset_3px_0_hsl(var(--sidebar-amber))]'
                          : 'text-sidebar-foreground hover:bg-sidebar-accent/60 hover:text-white',
                        collapsed && 'lg:justify-center lg:px-2'
                      )}
                    >
                      <n.icon
                        size={18}
                        strokeWidth={1.85}
                        className={cn('shrink-0', active && 'text-sidebar-amber')}
                      />
                      <span className={cn('truncate', collapsed && 'lg:hidden')}>{n.label}</span>
                      {n.id === 'incidents' && openIncidentCount > 0 && (
                        <em
                          className={cn(
                            'ml-auto rounded-full bg-sidebar-amber px-1.5 py-0.5 text-[11px] font-bold not-italic text-sidebar',
                            collapsed && 'lg:hidden'
                          )}
                        >
                          {openIncidentCount}
                        </em>
                      )}
                    </a>
                  );
                })}
            </div>
          ))}
        </nav>

        <div className="mt-auto pt-2">
          <div
            className={cn(
              'mb-2.5 flex items-center gap-2.5 rounded-lg border border-sidebar-border bg-[#1b3731] p-2.5',
              collapsed && 'lg:justify-center'
            )}
          >
            <ShieldCheck size={17} className="shrink-0 text-sidebar-amber" />
            <div className={cn('min-w-0', collapsed && 'lg:hidden')}>
              <strong className="block truncate text-xs font-semibold text-white">
                {t.staffOpsLabel}
              </strong>
              <small className="block truncate text-[11px] text-sidebar-foreground/80">
                {t.opsConsole}
              </small>
            </div>
          </div>

          <div
            className={cn(
              'flex items-center gap-2.5 border-t border-sidebar-border pt-3',
              collapsed && 'lg:justify-center'
            )}
          >
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#34554c] text-xs font-bold text-white">
              {d.snapshot?.session.alias.slice(0, 2).toUpperCase() ?? '—'}
            </span>
            <div className={cn('min-w-0 flex-1', collapsed && 'lg:hidden')}>
              <b className="block truncate text-xs font-semibold text-white">
                {d.snapshot?.session.alias ?? t.notSignedIn}
              </b>
              <small className="block truncate text-[11px] text-sidebar-foreground/80">
                {d.snapshot?.session.role ?? t.accountRequired}
              </small>
            </div>
            <a
              href="#/settings"
              aria-label={t.navSettings}
              className={cn(
                'text-sidebar-foreground hover:text-white',
                collapsed && 'lg:hidden'
              )}
            >
              <SettingsIcon size={16} />
            </a>
          </div>
        </div>
      </aside>

      <div
        ref={workspaceRef}
        className="flex min-h-dvh min-w-0 flex-col bg-background lg:h-dvh lg:overflow-y-auto lg:overflow-x-hidden [overscroll-behavior:none] [scrollbar-gutter:stable]"
      >
        <header className="sticky top-0 z-10 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-border bg-card px-4 sm:px-7">
          <div className="flex min-w-0 items-center gap-2 text-sm">
            <button
              type="button"
              aria-label="Open navigation"
              onClick={() => setMobile(true)}
              className="inline-grid h-9 w-9 place-items-center rounded-md border border-border bg-card text-muted-foreground hover:bg-accent lg:hidden"
            >
              <Menu size={20} />
            </button>
            <span className="hidden text-muted-foreground sm:inline">FireGuard</span>
            <ChevronRight size={15} className="hidden text-muted-foreground/70 sm:inline" />
            <b className="truncate font-semibold text-foreground">{current.label}</b>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <LanguagePicker variant="compact" />
            <ConnectionStatusPill
              state={d.state}
              label={
                d.state === 'connected'
                  ? t.connected
                  : d.state === 'connecting'
                    ? t.connecting
                    : t.offline
              }
            />
            <Button
              size="icon"
              variant="secondary"
              disabled={d.refreshing}
              aria-label={t.refreshRecords}
              title={t.refreshRecords}
              onClick={() => void d.refresh()}
            >
              <RefreshCw size={16} className={d.refreshing ? 'animate-spin' : ''} />
            </Button>
            <div className="hidden text-right text-xs md:block">
              <span className="block text-muted-foreground">{t.lastSync}</span>
              <b className="font-semibold tabular-nums">{fmtTime(d.snapshot?.snapshot_at)}</b>
            </div>
          </div>
        </header>

        <main
          id="main-content"
          tabIndex={-1}
          className="mx-auto flex w-full max-w-[1360px] flex-1 flex-col px-4 py-5 outline-none sm:px-7 sm:py-6"
        >
          <div className="mb-4 flex items-center gap-2 text-xs font-semibold text-muted-foreground">
            <span className="h-2 w-2 rounded-full bg-amber-500" />
            <span>FireGuard · {t.opsConsole}</span>
            <span className="ml-auto hidden text-[11px] tracking-wider uppercase sm:inline">
              SUPERVISOR &amp; OPERATIONS
            </span>
          </div>

          <PageStack key={current.id}>
            {current.id !== 'settings' && <ConnectionBanner />}
            <Page />
          </PageStack>

          <footer className="mt-auto flex flex-col justify-between gap-2 border-t border-border pt-4 text-xs text-muted-foreground sm:flex-row">
            <span>FireGuard · {t.opsConsole}</span>
            <span>{t.lastSync}: {fmtTime(d.snapshot?.snapshot_at)}</span>
          </footer>
        </main>
      </div>
    </div>
  );
}

function AdminAuthGate() {
  const d = useData();
  const { t } = useI18n();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [endpoint, setEndpoint] = useState(d.base);
  const [showEndpoint, setShowEndpoint] = useState(hasSetupFlag);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => {
    document.title = `FireGuard · ${t.opsConsole}`;
    setManifestHref('/manifest.webmanifest');
  }, [t.opsConsole]);

  async function onLogin(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr('');
    try {
      await d.login(username, password);
      setPassword('');
    } catch (error) {
      setErr(error instanceof Error ? error.message : String(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-sidebar-border bg-sidebar px-4 text-white sm:px-6">
        <div className="min-w-0">
          <strong className="block truncate text-base font-bold tracking-tight text-white">
            FireGuard
          </strong>
          <small className="block truncate text-xs text-sidebar-foreground">{t.opsConsole}</small>
        </div>
        <div className="flex items-center gap-2 sm:gap-3">
          <LanguagePicker variant="compact" />
          <Button asChild size="sm" variant="secondary">
            <a href="/portal">{t.empPortal}</a>
          </Button>
        </div>
      </header>

      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto flex w-full max-w-[960px] flex-1 flex-col justify-center px-4 py-6 outline-none sm:px-6"
      >
        <SplitGrid variant="auth">
          <div className="flex h-full flex-col justify-center gap-4 rounded-2xl bg-[#193d34] p-6 text-emerald-50 sm:p-8">
            <span className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-200">
              <ShieldCheck size={20} /> {t.opsConsole}
            </span>
            <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl leading-tight">
              {t.opsWelcomeTitle.split('\n').map((line, idx) => (
                <span key={idx}>
                  {idx > 0 && <br />}
                  {line}
                </span>
              ))}
            </h1>
            <p className="max-w-md text-sm text-emerald-100/90 leading-relaxed">
              {t.opsWelcomeDesc}
            </p>
            <LanguagePicker variant="pills" />
          </div>

          <Panel
            title={t.staffSignIn}
            description={t.connectAuthDesc}
            action={<LockKeyhole size={19} className="text-muted-foreground" />}
          >
            <PanelBody>
              <form className="flex flex-col gap-4" onSubmit={onLogin}>
                <label className="flex flex-col gap-1.5 text-sm font-semibold">
                  <span>{t.username}</span>
                  <Input
                    autoComplete="username"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    disabled={busy}
                  />
                </label>
                <label className="flex flex-col gap-1.5 text-sm font-semibold">
                  <span>{t.password}</span>
                  <Input
                    type="password"
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={busy}
                  />
                </label>
                <div className="flex flex-wrap items-center gap-2.5">
                  <Button variant="primary" type="submit" disabled={busy}>
                    <LogIn size={16} /> {busy ? t.signingIn : t.signIn}
                  </Button>
                </div>
              </form>

              {showEndpoint && (
                <form
                  className="flex flex-col gap-3 border-t border-border pt-4"
                  onSubmit={(e) => {
                    e.preventDefault();
                    setErr('');
                    try {
                      d.connect(endpoint);
                    } catch (error) {
                      setErr(error instanceof Error ? error.message : String(error));
                    }
                  }}
                >
                  <label className="flex flex-col gap-1.5 text-sm font-semibold">
                    <span>{t.apiUrl}</span>
                    <Input
                      value={endpoint}
                      onChange={(e) => setEndpoint(e.target.value)}
                      placeholder={t.apiUrlPlaceholder}
                      spellCheck={false}
                    />
                  </label>
                  <div className="flex flex-wrap gap-2">
                    <Button type="submit">{t.saveApiUrl}</Button>
                  </div>
                </form>
              )}

              {err && <Notice tone="danger">{err}</Notice>}
            </PanelBody>
          </Panel>
        </SplitGrid>
      </main>

      <footer className="mx-auto flex w-full max-w-[960px] flex-col justify-between gap-1 border-t border-border px-4 py-4 text-xs text-muted-foreground sm:flex-row sm:px-6">
        <span>FireGuard · {t.opsConsole}</span>
        <span>{t.empPortal}</span>
      </footer>
    </div>
  );
}

function App() {
  const d = useData();
  const { setLang, hasManualChoice } = useI18n();
  const [page, setPage] = useState(route);
  const [portalFlag, setPortalFlag] = useState(isPortalUrl);

  useEffect(() => {
    const syncRoute = () => {
      setPage(route());
      setPortalFlag(isPortalUrl());
    };
    window.addEventListener('hashchange', syncRoute);
    window.addEventListener('popstate', syncRoute);
    return () => {
      window.removeEventListener('hashchange', syncRoute);
      window.removeEventListener('popstate', syncRoute);
    };
  }, []);

  useEffect(() => {
    if (!d.snapshot || hasManualChoice()) return;
    const wid = d.snapshot.session.worker_id;
    const emp = wid ? d.snapshot.workers.find((w) => w.id === wid) : undefined;
    if (emp?.language) {
      setLang(emp.language, false);
    }
  }, [d.snapshot, hasManualChoice, setLang]);

  const isEmployee = d.snapshot?.session.role === 'worker';
  if (isEmployee || portalFlag) {
    return <WorkerShell />;
  }
  if (!d.snapshot && (d.state === 'unauthorized' || d.state === 'unconfigured')) {
    return <AdminAuthGate />;
  }
  return <AdminShell page={page} />;
}

const canRegisterSw =
  'serviceWorker' in navigator &&
  (location.protocol === 'https:' || ['localhost', '127.0.0.1'].includes(location.hostname));

if (canRegisterSw) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}

createRoot(document.getElementById('root')!).render(
  <MotionConfig reducedMotion="user">
    <LazyMotion features={domAnimation}>
      <I18nProvider>
        <ToastProvider>
          <DataProvider>
            <App />
          </DataProvider>
        </ToastProvider>
      </I18nProvider>
    </LazyMotion>
  </MotionConfig>
);
