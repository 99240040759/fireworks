import { useState } from 'react';
import { ShieldCheck, UserCheck, UserRoundX, UsersRound } from 'lucide-react';
import { useData } from '@/data/provider';
import { drillCounts } from '@/data/derive';
import {
  Badge,
  Empty,
  ExportButton,
  fmtDate,
  Notice,
  PageTitle,
  Panel,
  Stat,
  StatGrid,
  Status,
  Table,
} from '@/components/ui';
import { Action, AddAction } from '@/components/Modal';

export default function Drills() {
  const { snapshot: s } = useData();
  const [selected, setSelected] = useState('');

  const all = s?.drills ?? [];
  const active = all.find((d) => d.status === 'active');
  const drill =
    all.find((d) => d.id === selected) ??
    active ??
    all.slice().sort((a, b) => b.started_at.localeCompare(a.started_at))[0];
  const c = drill ? drillCounts(drill) : null;

  return (
    <>
      <PageTitle
        title="Emergency drill accountability"
        description="Compare unique badge/manual confirmations against a frozen expected roster."
        action={
          <>
            <ExportButton kind="drills" />
            {!active && (
              <AddAction
                label="Start drill"
                spec={{
                  title: 'Start supervised drill',
                  description:
                    'Freezes the roster from currently open shifts. Does not trigger a physical alarm.',
                  permission: 'drills.write',
                  fields: [{ name: 'title', label: 'Drill title', required: true }],
                  build: (v) => ({ type: 'drill.start', title: v.title.trim() }),
                }}
              />
            )}
          </>
        }
      />

      <Notice tone="info" icon={<ShieldCheck size={18} />}>
        Headcount reconciliation tracks RFID badge taps at the Muster Station and audited coordinator
        confirmations against the frozen active-shift roster.
      </Notice>

      <StatGrid columns={4}>
        <Stat
          label="Expected roster"
          value={c?.expected ?? '—'}
          detail="Frozen at drill start"
          icon={<UsersRound size={20} />}
        />
        <Stat
          label="Confirmed IDs"
          value={c?.confirmed ?? '—'}
          detail="Muster badge or manual confirms"
          icon={<UserCheck size={20} />}
        />
        <Stat
          label="Unconfirmed IDs"
          value={c?.unconfirmed ?? '—'}
          detail="Requires coordinator follow-up"
          icon={<UserRoundX size={20} />}
          tone="orange"
        />
        <Stat
          label="Roster verified"
          value={c && c.expected ? `${Math.round((c.confirmed / c.expected) * 100)}%` : '—'}
          detail={c ? `${c.confirmed} of ${c.expected} accounted` : 'No active roster'}
          icon={<ShieldCheck size={20} />}
          tone="blue"
        />
      </StatGrid>

      <Panel
        title={drill ? drill.title : 'Drill roster'}
        description={
          drill ? `Started ${fmtDate(drill.started_at)} · ${drill.id}` : 'No frozen roster retrieved.'
        }
        action={
          drill ? (
            <div className="flex flex-wrap items-center gap-2">
              <Status value={drill.status} />
              {drill.status === 'active' && (
                <Action
                  label="Close drill"
                  spec={{
                    title: 'Close drill',
                    description:
                      'Document unresolved entries and reconciliation notes. Closing does not issue an all-clear.',
                    permission: 'drills.write',
                    fields: [
                      {
                        name: 'note',
                        label: 'Reconciliation summary',
                        type: 'textarea',
                        required: true,
                      },
                    ],
                    build: (v) => ({ type: 'drill.close', drill_id: drill.id, note: v.note }),
                  }}
                />
              )}
            </div>
          ) : undefined
        }
      >
        {c && drill ? (
          <>
            <div className="flex items-center gap-3 px-5 pb-4 text-xs text-muted-foreground">
              <div
                className="h-2.5 flex-1 overflow-hidden rounded-full bg-secondary"
                aria-label="Roster confirmation progress"
              >
                <div
                  className="h-full bg-primary transition-all duration-300"
                  style={{ width: c.expected ? `${(c.confirmed / c.expected) * 100}%` : '0%' }}
                />
              </div>
              <span className="shrink-0 font-medium tabular-nums">
                {c.confirmed} of {c.expected} confirmed
              </span>
            </div>

            <Table
              headers={[
                'Alias',
                'Employee ID',
                'Confirmation',
                'Method',
                'Recorded at',
                'Reviewer / reason',
                'Action',
              ]}
              rows={drill.roster
                .slice()
                .sort((a, b) => Number(!!a.confirmed_at) - Number(!!b.confirmed_at))
                .map((r) => [
                  r.alias,
                  r.worker_id,
                  <Badge tone={r.confirmed_at ? 'green' : 'amber'}>
                    {r.confirmed_at ? 'Confirmed' : 'Unconfirmed'}
                  </Badge>,
                  r.method ?? '—',
                  fmtDate(r.confirmed_at),
                  <>
                    {r.confirmed_by ?? '—'}
                    <small className="block text-xs text-muted-foreground">{r.reason ?? ''}</small>
                  </>,
                  !r.confirmed_at && drill.status === 'active' ? (
                    <Action
                      label="Manual confirm"
                      spec={{
                        title: `Confirm ${r.alias}`,
                        description:
                          'Record a manual confirmation only after independently verifying the person.',
                        permission: 'drills.write',
                        fields: [
                          {
                            name: 'reason',
                            label: 'Verification reason',
                            type: 'textarea',
                            required: true,
                          },
                        ],
                        build: (v) => ({
                          type: 'drill.confirm',
                          drill_id: drill.id,
                          worker_id: r.worker_id,
                          reason: v.reason,
                        }),
                      }}
                    />
                  ) : (
                    '—'
                  ),
                ])}
              empty="roster members"
            />
            {drill.close_note && (
              <div className="border-t border-border px-5 py-3.5 text-xs text-muted-foreground">
                <strong className="mr-1 text-foreground">Reconciliation summary:</strong>
                <span>{drill.close_note}</span>
              </div>
            )}
          </>
        ) : (
          <Empty
            icon={<ShieldCheck size={28} />}
            title={s ? 'No drill recorded' : 'Drill data unavailable'}
            description={
              s
                ? 'Start a drill to load the active shift roster.'
                : 'Sign in to view drill accountability.'
            }
          />
        )}
      </Panel>

      {all.length > 1 && (
        <Panel title="Previous drills" description="Completed emergency drill records.">
          <Table
            headers={['Title', 'Started', 'Status', 'Confirmed', 'Inspect']}
            rows={all
              .slice()
              .sort((a, b) => b.started_at.localeCompare(a.started_at))
              .map((d) => {
                const counts = drillCounts(d);
                return [
                  d.title,
                  fmtDate(d.started_at),
                  <Status value={d.status} />,
                  `${counts.confirmed} / ${counts.expected}`,
                  <button
                    type="button"
                    className="text-[13px] font-semibold text-primary hover:underline"
                    onClick={() => setSelected(d.id)}
                  >
                    Open
                  </button>,
                ];
              })}
            empty="drills"
          />
        </Panel>
      )}
    </>
  );
}
