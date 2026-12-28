import { useState } from 'react';
import {
  ArrowLeft,
  ClipboardCheck,
  Compass,
  CreditCard,
  LogIn,
  LogOut,
  ShieldCheck,
  Smartphone,
  TriangleAlert,
  UserCheck,
  Wind,
} from 'lucide-react';
import { useData } from '@/data/provider';
import { LanguagePicker, useI18n } from '@/i18n';
import { useToast } from '@/components/Toast';
import {
  Badge,
  Button,
  Empty,
  fmtDate,
  Input,
  ListRow,
  ListRows,
  Notice,
  PageStack,
  PageTitle,
  Panel,
  PanelBody,
  SplitGrid,
  Status,
  Table,
} from '@/components/ui';
import { Action } from '@/components/Modal';
import { InstallPrompt } from '@/components/InstallPrompt';
import { activeEnvironmentMetrics, units } from '@/data/contract';

const GUIDE_HIDE_KEY = 'fireguard.portal.hide-guide';

export default function WorkerPortal() {
  const d = useData();
  const { t } = useI18n();
  const { show, startTour } = useToast();
  const s = d.snapshot;
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [showGuide, setShowGuide] = useState(() => {
    try {
      return localStorage.getItem(GUIDE_HIDE_KEY) !== '1';
    } catch {
      return true;
    }
  });

  function launchWalkthrough() {
    const targets = ['shift-card', 'checklist-panel', 'concerns-panel', 'env-panel'];
    startTour({
      steps: t.guideSteps.map((step, i) => ({
        title: step.title,
        body: step.body,
        targetId: targets[i],
      })),
      index: 0,
      prevLabel: t.guidePrev,
      nextLabel: t.guideNext,
      finishLabel: t.guideFinish,
      stepOf: t.guideStepOf,
    });
  }

  function toggleGuideCard(next: boolean) {
    setShowGuide(next);
    try {
      if (next) localStorage.removeItem(GUIDE_HIDE_KEY);
      else localStorage.setItem(GUIDE_HIDE_KEY, '1');
    } catch {
      // Ignore private storage errors.
    }
  }

  async function login(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await d.login(username, password);
      setPassword('');
      show({
        title: t.toastSignedIn,
        description: t.guideCardDesc,
        tone: 'success',
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    setBusy(true);
    setError('');
    try {
      await d.logout();
      show({ title: t.toastSignedOut, tone: 'info', duration: 2600 });
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  if (!s || s.session.role !== 'worker') {
    return (
      <SplitGrid variant="auth">
        <div className="flex h-full flex-col justify-between gap-4 rounded-2xl bg-[#193d34] p-6 text-emerald-50 sm:p-7">
          <div className="flex flex-col gap-3">
            <span className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-200">
              <Smartphone size={20} /> {t.empPortal}
            </span>
            <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl leading-tight">
              {t.portalWelcomeTitle.split('\n').map((line, idx) => (
                <span key={idx}>
                  {idx > 0 && <br />}
                  {line}
                </span>
              ))}
            </h1>
            <p className="max-w-md text-sm text-emerald-100/90 leading-relaxed">
              {t.portalWelcomeDesc}
            </p>
            <div className="mt-1 flex flex-col gap-2 text-sm text-emerald-50">
              <div className="flex items-center gap-2.5">
                <UserCheck size={18} className="shrink-0 text-sidebar-amber" />
                <span>{t.portalFeatRfid}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <ClipboardCheck size={18} className="shrink-0 text-sidebar-amber" />
                <span>{t.portalFeatChecklist}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <ShieldCheck size={18} className="shrink-0 text-sidebar-amber" />
                <span>{t.portalFeatDrill}</span>
              </div>
            </div>
          </div>
          <LanguagePicker variant="pills" />
        </div>

        <Panel
          title={s ? t.staffActiveTitle : t.empSignInTitle}
          description={t.empSignInDesc}
        >
          <PanelBody>
            {s ? (
              <div className="flex flex-col gap-4">
                <p className="text-sm text-muted-foreground">
                  {t.staffActiveDesc(s.session.alias, s.session.role)}
                </p>
                <div className="flex flex-wrap gap-2.5">
                  <Button asChild variant="primary">
                    <a href="/#/overview">
                      <ArrowLeft size={16} /> {t.openOpsConsole}
                    </a>
                  </Button>
                  <Button onClick={logout} disabled={busy}>
                    <LogOut size={16} /> {t.signOut}
                  </Button>
                </div>
              </div>
            ) : (
              <form className="flex flex-col gap-4" onSubmit={login}>
                <label className="flex flex-col gap-1.5 text-sm font-semibold">
                  <span>{t.username}</span>
                  <Input
                    autoComplete="username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    required
                    disabled={busy}
                  />
                </label>
                <label className="flex flex-col gap-1.5 text-sm font-semibold">
                  <span>{t.password}</span>
                  <Input
                    type="password"
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    disabled={busy}
                  />
                </label>
                <div className="flex flex-wrap gap-2">
                  <Button type="submit" variant="primary" size="lg" disabled={busy}>
                    <LogIn size={16} /> {busy ? t.signingIn : t.signIn}
                  </Button>
                </div>
                {d.state === 'error' && d.error && <Notice tone="warning">{d.error}</Notice>}
              </form>
            )}
            {error && <Notice tone="danger">{error}</Notice>}
            <InstallPrompt compact />
          </PanelBody>
        </Panel>
      </SplitGrid>
    );
  }

  const wid = s.session.worker_id;
  const employee = s.workers.find((w) => w.id === wid);
  const shift = s.shifts.find((sh) => sh.worker_id === wid && !sh.closed_at);
  const latest = s.shifts.slice().sort((a, b) => b.opened_at.localeCompare(a.opened_at))[0];
  const inspections = s.inspections
    .slice()
    .sort((a, b) =>
      (b.observed_at ?? b.reviewed_at ?? '').localeCompare(a.observed_at ?? a.reviewed_at ?? '')
    );
  const drill = s.drills.find((dr) => dr.status === 'active');
  const member = drill?.roster.find((r) => r.worker_id === wid);
  const answered = shift?.checklist.filter((i) => i.answer !== 'pending').length ?? 0;

  const latestTelemetry = activeEnvironmentMetrics
    .map((metric) =>
      s.telemetry
        .filter((item) => item.metric === metric && item.source === 'live')
        .sort((a, b) => b.observed_at.localeCompare(a.observed_at))[0]
    )
    .filter(Boolean);

  const quickIcons = [
    <CreditCard size={18} key="c" />,
    <ClipboardCheck size={18} key="q" />,
    <TriangleAlert size={18} key="a" />,
    <Wind size={18} key="w" />,
  ];

  const localizeQuestion = (raw: string) => t.checklistLabels[raw] ?? raw;

  return (
    <PageStack>
      <PageTitle
        title={t.welcomeName(employee?.alias ?? s.session.alias)}
        description={t.portalPageDesc}
        action={
          <>
            <Button
              variant="primary"
              size="lg"
              onClick={() => {
                toggleGuideCard(true);
                launchWalkthrough();
              }}
            >
              <Compass size={17} /> {t.guideBtn}
            </Button>
            <Button disabled={busy} size="lg" onClick={logout}>
              <LogOut size={16} /> {t.signOut}
            </Button>
          </>
        }
      />

      {error && <Notice tone="danger">{error}</Notice>}

      {showGuide && (
        <Panel
          title={t.guideCardTitle}
          description={t.guideCardDesc}
          action={
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="primary" size="sm" onClick={launchWalkthrough}>
                <Compass size={15} /> {t.guideStartBtn}
              </Button>
              <Button variant="ghost" size="sm" onClick={() => toggleGuideCard(false)}>
                {t.guideHideBtn}
              </Button>
            </div>
          }
        >
          <PanelBody gap="sm">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {t.guideQuickCards.map((card, idx) => (
                <div
                  key={card.step}
                  className="flex items-start gap-3 rounded-xl border border-border bg-secondary/45 p-3.5"
                >
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-emerald-100 text-primary">
                    {quickIcons[idx]}
                  </span>
                  <div className="min-w-0">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-primary">
                      {card.step}
                    </span>
                    <b className="block text-sm font-semibold text-foreground">{card.title}</b>
                    <p className="mt-0.5 text-xs text-muted-foreground leading-relaxed">{card.tip}</p>
                  </div>
                </div>
              ))}
            </div>
          </PanelBody>
        </Panel>
      )}

      <div
        id="shift-card"
        className="flex flex-wrap items-center gap-4 rounded-xl border border-emerald-200 bg-emerald-50/85 p-5"
      >
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-primary text-white shadow-sm">
          <UserCheck size={24} />
        </span>
        <div className="min-w-0 flex-1">
          <span className="text-xs font-semibold uppercase tracking-wide text-emerald-800/80">
            {t.currentAttendance}
          </span>
          <h2 className="mt-0.5 text-xl font-bold text-foreground">
            {shift ? t.checkedIn : t.notCheckedIn}
          </h2>
          <p className="mt-0.5 text-sm text-emerald-950/75">
            {shift
              ? t.checkInRecorded(fmtDate(shift.opened_at))
              : latest?.closed_at
                ? t.lastCheckOut(fmtDate(latest.closed_at))
                : t.tapBadgePrompt}
          </p>
        </div>
        <Badge tone={shift ? 'green' : 'neutral'}>
          {shift ? t.shiftOpen : t.noOpenShift}
        </Badge>
      </div>

      <InstallPrompt />

      <div id="checklist-panel">
        <Panel
          title={t.myChecklist}
          description={
            shift
              ? t.checklistCount(shift.policy_version, answered, shift.checklist.length)
              : t.checklistWaitPrompt
          }
        >
          {shift ? (
            <ListRows>
              {shift.checklist.map((item) => {
                const localizedLabel = localizeQuestion(item.label);
                return (
                  <ListRow
                    key={item.item_id}
                    title={localizedLabel}
                    subtitle={item.answered_at ? fmtDate(item.answered_at) : t.notAnswered}
                    trailing={
                      <>
                        <Status value={item.answer} />
                        <Action
                          label={t.answerBtn}
                          variant="primary"
                          spec={{
                            title: localizedLabel,
                            description: t.submitChecklistDesc,
                            permission: 'shifts.write',
                            fields: [
                              {
                                name: 'answer',
                                label: t.yourAnswer,
                                type: 'select',
                                required: true,
                                initial: item.answer === 'pending' ? '' : item.answer,
                                options: [
                                  { value: 'yes', label: t.yes },
                                  { value: 'no', label: t.no },
                                  { value: 'not_applicable', label: t.notApplicable },
                                ],
                              },
                            ],
                            build: (v) => ({
                              type: 'checklist.answer',
                              shift_id: shift.id,
                              item_id: item.item_id,
                              answer: v.answer as 'yes' | 'no' | 'not_applicable',
                            }),
                          }}
                        />
                      </>
                    }
                  />
                );
              })}
            </ListRows>
          ) : (
            <Empty
              icon={<ClipboardCheck size={24} />}
              title={t.noOpenShiftTitle}
              description={t.noOpenShiftDesc}
            />
          )}
        </Panel>
      </div>

      <SplitGrid variant="even">
        <Panel title={t.myPpeReview} description={t.ppeDesc}>
          {inspections.length ? (
            <ListRows>
              {inspections.map((i) => (
                <ListRow
                  key={i.id}
                  title={i.method === 'camera' ? t.cameraInspection : t.manualInspection}
                  subtitle={`${fmtDate(i.reviewed_at ?? i.observed_at)} · ${i.reason ?? t.reviewPending}`}
                  trailing={<Status value={i.decision} />}
                />
              ))}
            </ListRows>
          ) : (
            <Empty
              icon={<ShieldCheck size={24} />}
              title={t.noInspectionTitle}
              description={t.noInspectionDesc}
            />
          )}
        </Panel>

        <Panel title={t.myDrill} description={t.drillDesc}>
          {drill && member ? (
            <ListRows>
              <ListRow
                title={drill.title}
                subtitle={fmtDate(drill.started_at)}
                trailing={
                  <Badge tone={member.confirmed_at ? 'green' : 'amber'}>
                    {member.confirmed_at ? t.confirmed : t.notConfirmed}
                  </Badge>
                }
              />
              <p className="pt-3 text-xs text-muted-foreground">
                {member.confirmed_at
                  ? t.recordedAt(fmtDate(member.confirmed_at))
                  : t.musterTapPrompt}{' '}
                {t.rosterAccountabilityNote}
              </p>
            </ListRows>
          ) : (
            <Empty
              icon={<ShieldCheck size={24} />}
              title={t.noActiveDrillTitle}
              description={t.noActiveDrillDesc}
            />
          )}
        </Panel>
      </SplitGrid>

      <div id="concerns-panel">
        <Panel
          title={t.myConcerns}
          description={t.concernsDesc}
          action={
            <Action
              variant="primary"
              icon={<TriangleAlert size={16} />}
              label={t.reportConcern}
              spec={{
                title: t.reportConcernTitle,
                description: t.reportConcernDesc,
                permission: 'incidents.write',
                fields: [
                  { name: 'title', label: t.concernTitleLabel, required: true },
                  { name: 'description', label: t.detailsLabel, type: 'textarea', required: true },
                ],
                build: (v) => ({
                  type: 'incident.create',
                  title: v.title.trim(),
                  description: v.description.trim(),
                  kind: 'worker_concern',
                }),
              }}
            />
          }
        >
          {s.incidents.length ? (
            <ListRows>
              {s.incidents.map((i) => (
                <ListRow
                  key={i.id}
                  title={i.title}
                  subtitle={
                    <>
                      <span>
                        {i.description} · {fmtDate(i.created_at)}
                      </span>
                      {i.notes.length > 0 && (
                        <span>
                          {' '}
                          · {t.latestNote}: {i.notes.at(-1)?.note}
                        </span>
                      )}
                    </>
                  }
                  trailing={<Status value={i.status} />}
                />
              ))}
            </ListRows>
          ) : (
            <Empty
              icon={<TriangleAlert size={24} />}
              title={t.noConcernsTitle}
              description={t.noConcernsDesc}
            />
          )}
        </Panel>
      </div>

      <div id="env-panel">
        <Panel title={t.latestEnvTitle} description={t.latestEnvDesc}>
          {latestTelemetry.length ? (
            <ListRows>
              {latestTelemetry.map((reading) => (
                <ListRow
                  key={reading.id}
                  icon={<Wind size={18} />}
                  title={t.metrics[reading.metric]}
                  subtitle={`${reading.node_id} · ${fmtDate(reading.observed_at)}`}
                  trailing={
                    <>
                      <strong className="text-sm font-bold tabular-nums">
                        {reading.quality === 'valid' && reading.value !== null
                          ? `${reading.value} ${units[reading.metric]}`
                          : t.unavailable}
                      </strong>
                      <Status
                        value={
                          Date.now() - Date.parse(reading.observed_at) >= 30000
                            ? 'stale'
                            : reading.quality
                        }
                      />
                    </>
                  }
                />
              ))}
            </ListRows>
          ) : (
            <Empty
              icon={<Wind size={24} />}
              title={t.noLiveEnvTitle}
              description={t.noLiveEnvDesc}
            />
          )}
        </Panel>
      </div>

      <Panel title={t.myShiftHistory}>
        <Table
          headers={[t.openedCol, t.closedCol, t.checklistCol]}
          rows={s.shifts.map((sh) => [
            fmtDate(sh.opened_at),
            fmtDate(sh.closed_at),
            `${sh.checklist.filter((i) => i.answer !== 'pending').length} / ${sh.checklist.length}`,
          ])}
          empty="shifts"
        />
      </Panel>
    </PageStack>
  );
}
