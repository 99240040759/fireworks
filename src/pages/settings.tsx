import { useState } from 'react';
import {
  ClipboardList,
  Copy,
  Database,
  ExternalLink,
  Languages,
  LockKeyhole,
  PlugZap,
  RefreshCw,
  Server,
  ShieldCheck,
  Smartphone,
  UserPlus,
} from 'lucide-react';
import { useData } from '@/data/provider';
import { LanguagePicker, useI18n } from '@/i18n';
import {
  Badge,
  Button,
  fmtDate,
  Input,
  ListRow,
  ListRows,
  Notice,
  PageTitle,
  Panel,
  PanelBody,
  SplitGrid,
} from '@/components/ui';
import { Action } from '@/components/Modal';
import { InstallPrompt } from '@/components/InstallPrompt';

export default function Settings() {
  const d = useData();
  const { t } = useI18n();
  const s = d.snapshot;

  const [endpoint, setEndpoint] = useState(d.base);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [copiedPortal, setCopiedPortal] = useState(false);
  const portalUrl = typeof location !== 'undefined' ? `${location.origin}/portal` : '/portal';

  async function signIn(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setMessage('');
    setBusy(true);
    try {
      await d.login(username, password);
      setPassword('');
      setMessage('Signed in successfully.');
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  const policy = s?.policy;

  return (
    <>
      <PageTitle title={t.settingsTitle} description={t.settingsDesc} />

      <InstallPrompt />

      <Panel title={t.languageLabel} description="Choose the interface language for this device.">
        <PanelBody gap="sm">
          <div className="flex flex-col gap-3 rounded-xl bg-[#193d34] p-4 text-emerald-50">
            <span className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-200">
              <Languages size={17} /> {t.languageLabel}
            </span>
            <LanguagePicker variant="pills" />
          </div>
        </PanelBody>
      </Panel>

      <SplitGrid variant="even">
        <Panel
          title="Site connection & sync"
          description="Live status of your FireGuard operations session."
          action={
            <Badge tone={d.state === 'connected' ? 'green' : 'amber'}>
              {d.state === 'connected' ? t.connected : t.notConnected}
            </Badge>
          }
        >
          <PanelBody>
            <div className="divide-y divide-border/70 text-[13px]">
              <div className="flex justify-between gap-2 py-2.5">
                <span className="text-muted-foreground">Sync status</span>
                <b className="font-semibold">{d.state === 'connected' ? t.connected : d.state}</b>
              </div>
              <div className="flex justify-between gap-2 py-2.5">
                <span className="text-muted-foreground">Last valid snapshot</span>
                <b className="font-semibold tabular-nums">{fmtDate(s?.snapshot_at)}</b>
              </div>
              <div className="flex justify-between gap-2 py-2.5">
                <span className="text-muted-foreground">Real-time updates</span>
                <b className="font-semibold">{d.stream || d.state === 'connected' ? 'Active' : t.unavailable}</b>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 pt-2">
              <Button
                type="button"
                disabled={d.refreshing}
                onClick={() => void d.refresh()}
              >
                <RefreshCw size={15} className={d.refreshing ? 'animate-spin' : ''} /> {t.refreshRecords}
              </Button>
            </div>

            {new URLSearchParams(location.search).get('setup') === '1' && (
              <form
                className="flex flex-col gap-3 border-t border-border pt-4"
                onSubmit={(e) => {
                  e.preventDefault();
                  setError('');
                  setMessage('');
                  try {
                    d.connect(endpoint);
                    setMessage(endpoint.trim() ? 'Server endpoint updated.' : 'Server endpoint cleared.');
                  } catch (e) {
                    setError(e instanceof Error ? e.message : String(e));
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
                  <Button variant="primary" type="submit">
                    <PlugZap size={16} /> {t.saveConnect}
                  </Button>
                  <Button
                    type="button"
                    onClick={() => {
                      setEndpoint('');
                      d.connect('');
                      setMessage('Cleared custom endpoint.');
                    }}
                  >
                    Reset
                  </Button>
                </div>
              </form>
            )}

            {d.error && <Notice tone="danger">{d.error}</Notice>}
            {message && <Notice tone="info">{message}</Notice>}
          </PanelBody>
        </Panel>

        <Panel
          title="Signed-in account"
          description="Active session role and site permissions."
          action={<LockKeyhole size={19} className="text-muted-foreground" />}
        >
          <PanelBody>
            {s ? (
              <div className="flex flex-col gap-4">
                <div className="flex items-center gap-3">
                  <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-emerald-100 text-base font-bold text-primary">
                    {s.session.alias.slice(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <h3 className="text-base font-semibold">{s.session.alias}</h3>
                    <p className="text-xs text-muted-foreground">
                      {s.session.role} · {s.session.actor_id}
                    </p>
                  </div>
                </div>
                <div className="flex flex-col gap-2">
                  <h3 className="text-sm font-semibold">Granted permissions</h3>
                  <div className="flex flex-wrap gap-1.5">
                    {s.session.permissions.length ? (
                      s.session.permissions.map((p) => (
                        <Badge key={p} tone="green">
                          {p}
                        </Badge>
                      ))
                    ) : (
                      <p className="text-xs text-muted-foreground">
                        No write or export permissions granted.
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    onClick={async () => {
                      setError('');
                      setBusy(true);
                      try {
                        await d.logout();
                      } catch (e) {
                        setError(String(e instanceof Error ? e.message : e));
                      } finally {
                        setBusy(false);
                      }
                    }}
                    disabled={busy}
                  >
                    {t.signOut}
                  </Button>
                </div>
              </div>
            ) : (
              <form className="flex flex-col gap-4" onSubmit={signIn}>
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
                <div className="flex flex-wrap gap-2">
                  <Button variant="primary" type="submit" disabled={busy}>
                    <LockKeyhole size={15} /> {busy ? t.signingIn : t.signIn}
                  </Button>
                </div>
              </form>
            )}
            {error && <Notice tone="danger">{error}</Notice>}
          </PanelBody>
        </Panel>
      </SplitGrid>

      {s && s.session.role === 'supervisor' && (
        <Panel
          title="Supervisor configuration"
          description="Configure the active pre-shift checklist policy and create staff accounts."
        >
          <ListRows>
            <ListRow
              icon={<ClipboardList size={19} />}
              title="Pre-shift checklist policy"
              subtitle={
                policy
                  ? `Active version ${policy.version} (${policy.items.length} questions)`
                  : 'Not configured yet — check-ins require an active checklist policy.'
              }
              trailing={
                <Action
                  variant="primary"
                  label={policy ? 'Update policy' : 'Configure policy'}
                  spec={{
                    title: 'Configure checklist policy',
                    description:
                      'Set the policy version and enter one checklist question per line. New shifts will receive these questions.',
                    permission: 'workers.write',
                    fields: [
                      {
                        name: 'version',
                        label: 'Policy version',
                        required: true,
                        initial: policy?.version ?? 'v1.0',
                        placeholder: 'e.g. v1.0',
                      },
                      {
                        name: 'items_text',
                        label: 'Checklist questions (one per line)',
                        type: 'textarea',
                        required: true,
                        initial: policy ? policy.items.map((i) => i.label).join('\n') : '',
                        placeholder:
                          'Protective eyewear and gloves inspected?\nWorkstation clear of clutter?',
                      },
                    ],
                    build: (v) => ({
                      type: 'policy.set',
                      version: v.version.trim(),
                      items_text: v.items_text.trim(),
                    }),
                  }}
                />
              }
            />

            <ListRow
              icon={<UserPlus size={19} />}
              title="Staff & reviewer accounts"
              subtitle="Provision supervisor, drill coordinator, operator, or read-only viewer accounts."
              trailing={
                <Action
                  label="Create staff account"
                  spec={{
                    title: 'Create staff account',
                    description: 'Password must be 12–128 characters.',
                    permission: 'workers.write',
                    fields: [
                      { name: 'username', label: 'Username', required: true, minLength: 3 },
                      { name: 'alias', label: 'Display alias', required: true },
                      {
                        name: 'role',
                        label: 'Role',
                        type: 'select',
                        required: true,
                        options: [
                          { value: 'coordinator', label: 'Coordinator (drills, shifts, incidents, exports)' },
                          { value: 'operator', label: 'Operator (shifts, inspections, incidents, QR)' },
                          { value: 'viewer', label: 'Viewer (read-only)' },
                          { value: 'supervisor', label: 'Supervisor (full access)' },
                        ],
                      },
                      {
                        name: 'password',
                        label: 'Password (12+ chars)',
                        type: 'password',
                        required: true,
                        minLength: 12,
                      },
                    ],
                    build: (v) => ({
                      type: 'user.create',
                      username: v.username.trim(),
                      alias: v.alias.trim(),
                      role: v.role as 'supervisor' | 'coordinator' | 'operator' | 'viewer',
                      password: v.password,
                    }),
                  }}
                />
              }
            />
          </ListRows>
        </Panel>
      )}

      <Panel
        title="Employee portal & integration"
        description="Share the standalone mobile Employee Portal URL separately from the Admin Console."
      >
        <ListRows>
          <ListRow
            icon={<Smartphone size={19} />}
            title="Standalone Employee Portal"
            subtitle={portalUrl}
            trailing={
              <>
                <Button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(portalUrl);
                    setCopiedPortal(true);
                    setTimeout(() => setCopiedPortal(false), 2000);
                  }}
                >
                  <Copy size={15} /> {copiedPortal ? 'Copied' : 'Copy link'}
                </Button>
                <Button asChild variant="secondary">
                  <a href="/portal" target="_blank" rel="noreferrer">
                    <ExternalLink size={15} /> Open
                  </a>
                </Button>
              </>
            }
          />
          <ListRow
            icon={<Database size={19} />}
            title="Verified safety records"
            subtitle="All actions are timestamped and recorded in site logs."
            trailing={<Badge tone="green">Active</Badge>}
          />
          <ListRow
            icon={<Server size={19} />}
            title="Connected site stations"
            subtitle="RFID kiosks, air quality stations, muster terminals, and mandatory PPE cameras."
            trailing={<Badge tone={s ? 'green' : 'amber'}>{s ? 'Active' : 'Offline'}</Badge>}
          />
          <ListRow
            icon={<ShieldCheck size={19} />}
            title="Supervisor verification"
            subtitle="Automated PPE & QR checks support rapid supervisor sign-off."
            trailing={<Badge>Active</Badge>}
          />
        </ListRows>
      </Panel>
    </>
  );
}
