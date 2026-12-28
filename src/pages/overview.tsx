import {
  Activity,
  ArrowUpRight,
  ClipboardCheck,
  Clock3,
  RadioTower,
  ScanEye,
  ScanLine,
  ShieldCheck,
  TriangleAlert,
  UsersRound,
} from 'lucide-react';
import { useData } from '@/data/provider';
import { useI18n } from '@/i18n';
import { deviceState, drillCounts, summary as overviewStats } from '@/data/derive';
import {
  Badge,
  Empty,
  fmtDate,
  fmtTime,
  ListRow,
  ListRows,
  NoData,
  PageTitle,
  Panel,
  PanelBody,
  SplitGrid,
  Stat,
  StatGrid,
  Status,
} from '@/components/ui';
import { OverviewTrend } from '@/components/telemetry';

export default function Overview() {
  const d = useData();
  const { t } = useI18n();
  const s = d.snapshot;
  const stats = s ? overviewStats(s) : null;

  const review = [
    ...(s?.inspections ?? [])
      .filter((i) => i.decision === 'pending' && i.status !== 'cancelled')
      .map((i) => ({
        id: i.id,
        label: `PPE review · ${i.shift_id}`,
        detail: i.method,
        at: i.observed_at,
        href: '#/ai',
        icon: <ScanEye size={17} />,
      })),
    ...(s?.qr_observations ?? [])
      .filter((q) => q.outcome === 'needs_review' && !q.reviewed_at)
      .map((q) => ({
        id: q.id,
        label: `QR discrepancy · ${q.package_id}`,
        detail: q.station_id,
        at: q.observed_at,
        href: '#/qr',
        icon: <ScanLine size={17} />,
      })),
  ];

  const active = s?.drills.find((dr) => dr.status === 'active');
  const c = active ? drillCounts(active) : null;

  return (
    <>
      <PageTitle
        title={t.navOverview}
        description={t.overviewDesc}
        action={
          <a
            className="inline-flex min-h-[38px] items-center gap-2 rounded-md bg-primary px-3.5 py-2 text-[13.5px] font-semibold text-primary-foreground shadow-sm hover:bg-primary/90"
            href="#/incidents"
          >
            <TriangleAlert size={16} /> {t.reportConcern}
          </a>
        }
      />

      <StatGrid columns={4}>
        <Stat
          label={t.statEmployeesIn}
          value={stats?.checkedIn ?? '—'}
          detail={s ? t.statEmployeesInDesc : t.unavailable}
          icon={<UsersRound size={20} />}
        />
        <Stat
          label={t.statPendingReviews}
          value={stats?.pendingReviews ?? '—'}
          detail={s ? t.statPendingReviewsDesc : t.unavailable}
          icon={<ClipboardCheck size={20} />}
          tone="orange"
        />
        <Stat
          label={t.statOpenIncidents}
          value={stats?.openIssues ?? '—'}
          detail={s ? t.statOpenIncidentsDesc : t.unavailable}
          icon={<TriangleAlert size={20} />}
          tone="orange"
        />
        <Stat
          label={t.statDevicesOnline}
          value={stats ? `${stats.devicesOnline} / ${stats.devicesTotal}` : '—'}
          detail={s ? t.statDevicesOnlineDesc : t.unavailable}
          icon={<RadioTower size={20} />}
          tone="blue"
        />
      </StatGrid>

      <SplitGrid variant="wide-left">
        <Panel
          title={t.envOverviewTitle}
          description={t.envOverviewDesc}
          action={
            <a href="#/environment" className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline">
              {t.viewEnvironment} <ArrowUpRight size={14} />
            </a>
          }
        >
          <OverviewTrend />
        </Panel>

        <Panel
          title={t.reviewQueueTitle}
          description={t.reviewQueueDesc}
          action={
            <a className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline" href="#/ai">
              {t.viewReviews} <ArrowUpRight size={14} />
            </a>
          }
        >
          {review.length ? (
            <ListRows>
              {review.slice(0, 5).map((r) => (
                <ListRow
                  key={r.id}
                  href={r.href}
                  icon={r.icon}
                  title={r.label}
                  subtitle={`${r.detail} · ${fmtTime(r.at)}`}
                  trailing={<Badge tone="amber">{t.statuses.pending}</Badge>}
                />
              ))}
            </ListRows>
          ) : (
            <div className="flex min-h-[250px] items-center">
              <NoData what="pending reviews" />
            </div>
          )}
        </Panel>
      </SplitGrid>

      <SplitGrid variant="even">
        <Panel
          title={t.drillAccTitle}
          description={t.drillAccDesc}
          action={
            <a href="#/drills" className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline">
              {t.manageDrills} <ArrowUpRight size={14} />
            </a>
          }
        >
          {active && c ? (
            <PanelBody gap="sm">
              <div className="flex items-center gap-2">
                <Badge tone="amber">{t.statuses.active}</Badge>
                <b className="text-sm font-semibold">{active.title}</b>
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                <div className="rounded-lg border border-border bg-secondary/45 p-2.5">
                  <strong className="block text-2xl font-bold tracking-tight tabular-nums">
                    {c.expected}
                  </strong>
                  <span className="text-xs text-muted-foreground">Expected</span>
                </div>
                <div className="rounded-lg border border-border bg-secondary/45 p-2.5">
                  <strong className="block text-2xl font-bold tracking-tight tabular-nums">
                    {c.confirmed}
                  </strong>
                  <span className="text-xs text-muted-foreground">{t.confirmed}</span>
                </div>
                <div className="rounded-lg border border-border bg-secondary/45 p-2.5">
                  <strong className="block text-2xl font-bold tracking-tight tabular-nums">
                    {c.unconfirmed}
                  </strong>
                  <span className="text-xs text-muted-foreground">{t.notConfirmed}</span>
                </div>
              </div>
              <p className="text-xs text-muted-foreground">
                Verified via RFID Muster Station &amp; coordinator confirmations.
              </p>
            </PanelBody>
          ) : (
            <Empty
              icon={<ShieldCheck size={24} />}
              title={s ? t.noActiveDrillTitle : t.unavailable}
              description={s ? t.noActiveDrillDesc : t.connectBackendHint}
            />
          )}
        </Panel>

        <Panel
          title={t.deviceHealthTitle}
          description={t.deviceHealthDesc}
          action={
            <a className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline" href="#/devices">
              {t.viewDevices} <ArrowUpRight size={14} />
            </a>
          }
        >
          {s?.devices.length ? (
            <ListRows>
              {s.devices.slice(0, 5).map((dev) => (
                <ListRow
                  key={dev.id}
                  icon={<RadioTower size={18} />}
                  title={dev.name}
                  subtitle={dev.last_seen ? fmtTime(dev.last_seen) : t.unavailable}
                  trailing={<Status value={deviceState(dev)} />}
                />
              ))}
            </ListRows>
          ) : (
            <NoData what="device health" />
          )}
        </Panel>
      </SplitGrid>

      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        <Clock3 size={14} />
        <span>{s ? `${t.lastSync}: ${fmtDate(s.snapshot_at)}` : t.unavailable}</span>
        <span className="inline-flex items-center gap-1.5 sm:ml-auto">
          <Activity size={14} />
          {d.state === 'connected' ? t.connected : t.notConnected}
        </span>
      </div>
    </>
  );
}
