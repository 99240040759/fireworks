import { useState } from 'react';
import { ClipboardCheck, UserCheck, UsersRound } from 'lucide-react';
import { useData } from '@/data/provider';
import { languageOptions, useI18n } from '@/i18n';
import type { Language, Shift, Worker } from '@/data/contract';
import {
  Badge,
  ExportButton,
  fmtDate,
  ListRow,
  ListRows,
  NoData,
  PageTitle,
  Panel,
  SearchBox,
  Select,
  Stat,
  StatGrid,
  Status,
  Table,
} from '@/components/ui';
import { Action, AddAction, Modal, type DialogSpec } from '@/components/Modal';
import { DialogBody } from '@/components/ui/dialog';

const languageChoices = languageOptions.map((l) => ({
  value: l.code,
  label: `${l.native} (${l.english})`,
}));
const languageDisplay: Record<Language, string> = Object.fromEntries(
  languageOptions.map((l) => [l.code, `${l.native} (${l.english})`])
) as Record<Language, string>;

const enroll: DialogSpec = {
  title: 'Enroll an employee',
  description: 'Register an employee name and RFID badge UID.',
  permission: 'workers.write',
  fields: [
    { name: 'alias', label: 'Employee alias or code', required: true },
    {
      name: 'credential',
      label: 'RFID UID (uppercase hex, no spaces)',
      type: 'password',
      required: true,
    },
    {
      name: 'language',
      label: 'Preferred language',
      type: 'select',
      required: true,
      options: languageChoices,
      initial: 'en',
    },
  ],
  build: (v) => ({
    type: 'worker.enroll',
    alias: v.alias.trim(),
    credential_token: v.credential.trim(),
    language: v.language as Language,
  }),
};

export default function Workers() {
  const { snapshot: s } = useData();
  const { t } = useI18n();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [detail, setDetail] = useState<string | null>(null);

  const activeShift = (id: string) => s?.shifts.find((x) => x.worker_id === id && !x.closed_at);
  const rows =
    s?.workers.filter(
      (w) =>
        [w.alias, w.id].join(' ').toLowerCase().includes(query.toLowerCase()) &&
        (filter === 'all' ||
          (filter === 'checked' && activeShift(w.id)) ||
          (filter === 'inactive' && !w.active))
    ) ?? [];

  const worker = s?.workers.find((w) => w.id === detail);
  const shift = worker ? activeShift(worker.id) : undefined;

  return (
    <>
      <PageTitle
        title={t.navEmployees}
        description={t.employeesPageDesc}
        action={
          <>
            <ExportButton kind="workers" />
            <AddAction label={t.enrollEmployee} spec={enroll} />
          </>
        }
      />

      <StatGrid columns={3}>
        <Stat
          label={t.enrolledEmployees}
          value={s?.workers.length ?? '—'}
          detail="Active and inactive register"
          icon={<UsersRound size={20} />}
        />
        <Stat
          label={t.checkedInLabel}
          value={s ? new Set(s.shifts.filter((x) => !x.closed_at).map((x) => x.worker_id)).size : '—'}
          detail="Unique active shifts"
          icon={<UserCheck size={20} />}
          tone="blue"
        />
        <Stat
          label={t.openChecklists}
          value={
            s
              ? s.shifts.filter(
                  (x) => !x.closed_at && x.checklist.some((c) => c.answer === 'pending')
                ).length
              : '—'
          }
          detail="Sessions with pending items"
          icon={<ClipboardCheck size={20} />}
          tone="orange"
        />
      </StatGrid>

      <Panel title={t.employeeRoster} description={t.employeeRosterDesc}>
        <div className="flex flex-wrap items-center gap-2.5 px-5 pb-4">
          <SearchBox value={query} onChange={setQuery} placeholder="Search alias or ID" />
          <Select
            label="Roster status"
            value={filter}
            onChange={setFilter}
            options={[
              { value: 'all', label: 'All employees' },
              { value: 'checked', label: 'Checked in' },
              { value: 'inactive', label: 'Inactive' },
            ]}
          />
        </div>

        <Table
          headers={['Employee', 'Language', 'Registration', 'Current shift', 'Actions']}
          rows={rows.map((w) => [
            <div className="flex items-center gap-2.5" key={w.id}>
              <div className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-emerald-100 text-xs font-bold text-primary">
                {w.alias.slice(0, 2).toUpperCase()}
              </div>
              <div>
                <b className="font-semibold">{w.alias}</b>
                <small className="block text-xs text-muted-foreground">{w.id}</small>
              </div>
            </div>,
            languageDisplay[w.language],
            <Status value={w.active ? 'active' : 'inactive'} />,
            activeShift(w.id) ? <Badge tone="green">Checked in</Badge> : <Badge>Not checked in</Badge>,
            <button
              type="button"
              className="text-[13px] font-semibold text-primary hover:underline"
              onClick={() => setDetail(w.id)}
            >
              Manage &amp; session
            </button>,
          ])}
          empty={query ? 'matching employees' : 'employees'}
        />
      </Panel>

      <Panel title="Shift history" description="Server-committed check-in and check-out records.">
        <Table
          headers={['Shift ID', 'Employee', 'Opened', 'Closed', 'Policy', 'Checklist']}
          rows={(s?.shifts ?? [])
            .slice()
            .sort((a, b) => b.opened_at.localeCompare(a.opened_at))
            .map((sh) => [
              sh.id,
              s?.workers.find((w) => w.id === sh.worker_id)?.alias ?? sh.worker_id,
              fmtDate(sh.opened_at),
              fmtDate(sh.closed_at),
              sh.policy_version,
              `${sh.checklist.filter((a) => a.answer !== 'pending').length} / ${sh.checklist.length}`,
            ])}
          empty="shifts"
        />
      </Panel>

      {worker && (
        <Modal
          title={`${worker.alias} · session & profile`}
          description={`Employee ID: ${worker.id}`}
          close={() => setDetail(null)}
        >
          <DialogBody>
            <SessionActions worker={worker} shift={shift} />
          </DialogBody>
        </Modal>
      )}
    </>
  );
}

function SessionActions({ worker, shift }: { worker: Worker; shift: Shift | undefined }) {
  const { snapshot: s } = useData();

  return (
    <>
      <div className="flex flex-wrap gap-2">
        <Action
          label="Edit employee / badge"
          spec={{
            title: `Update ${worker.alias}`,
            description: 'Update alias, language, active status, or replace the RFID badge UID.',
            permission: 'workers.write',
            fields: [
              { name: 'alias', label: 'Alias', required: true, initial: worker.alias },
              {
                name: 'language',
                label: 'Preferred language',
                type: 'select',
                required: true,
                initial: worker.language,
                options: languageChoices,
              },
              {
                name: 'active',
                label: 'Account active (uncheck to deactivate employee)',
                type: 'checkbox',
                initial: String(worker.active),
              },
              {
                name: 'credential',
                label: 'New RFID UID (leave blank to keep existing badge)',
                type: 'password',
                placeholder: 'Optional uppercase hex UID',
              },
            ],
            build: (v) => ({
              type: 'worker.update',
              worker_id: worker.id,
              alias: v.alias.trim(),
              language: v.language as Language,
              active: v.active === 'true',
              ...(v.credential.trim() ? { credential_token: v.credential.trim() } : {}),
            }),
          }}
        />

        <Action
          label="Create portal login"
          spec={{
            title: 'Create employee portal account',
            description:
              'Provision a private web account linked to this employee. Password must be 12–128 characters.',
            permission: 'workers.write',
            fields: [
              { name: 'username', label: 'Unique username', required: true, minLength: 3 },
              {
                name: 'password',
                label: 'Private initial password (12+ chars)',
                type: 'password',
                required: true,
                minLength: 12,
              },
            ],
            build: (v) => ({
              type: 'worker.account',
              worker_id: worker.id,
              username: v.username.trim(),
              password: v.password,
            }),
          }}
        />
      </div>

      {!shift ? (
        <div className="flex flex-col items-start gap-3">
          <p className="text-sm text-muted-foreground">No open shift for this employee.</p>
          {worker.active && (
            <Action
              variant="primary"
              label="Open shift"
              spec={{
                title: 'Open employee shift',
                description: 'Opens a new shift and initializes the current checklist policy.',
                permission: 'shifts.write',
                fields: [],
                build: () => ({ type: 'shift.open', worker_id: worker.id }),
              }}
            />
          )}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 rounded-lg border border-border bg-secondary/40 p-3 text-sm">
            <div>
              <span className="block text-xs text-muted-foreground">Opened</span>
              <b className="font-semibold">{fmtDate(shift.opened_at)}</b>
            </div>
            <div>
              <span className="block text-xs text-muted-foreground">Policy version</span>
              <b className="font-semibold">{shift.policy_version}</b>
            </div>
          </div>

          <h3 className="text-sm font-semibold">Checklist answers</h3>
          {shift.checklist.length ? (
            <ListRows flush>
              {shift.checklist.map((item) => (
                <ListRow
                  key={item.item_id}
                  title={item.label}
                  subtitle={`${item.answer.replaceAll('_', ' ')} · ${fmtDate(item.answered_at)}`}
                  trailing={
                    <Action
                      label="Answer"
                      spec={{
                        title: item.label,
                        description: 'Record the employee response.',
                        permission: 'shifts.write',
                        fields: [
                          {
                            name: 'answer',
                            label: 'Answer',
                            type: 'select',
                            required: true,
                            options: [
                              { value: 'yes', label: 'Yes' },
                              { value: 'no', label: 'No' },
                              { value: 'not_applicable', label: 'Not applicable' },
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
                  }
                />
              ))}
            </ListRows>
          ) : (
            <NoData what="checklist items" />
          )}

          <h3 className="text-sm font-semibold">Inspections</h3>
          <ListRows flush>
            {s?.inspections
              .filter((i) => i.shift_id === shift.id)
              .map((i) => (
                <ListRow
                  key={i.id}
                  title={`${i.method} inspection`}
                  subtitle={i.id}
                  trailing={<Status value={i.decision} />}
                />
              ))}
          </ListRows>

          <div className="flex flex-wrap gap-2">
            <Action
              label="Start inspection"
              variant="primary"
              spec={{
                title: 'Start PPE inspection',
                description:
                  'PPE camera check-in (Phone A) is mandatory for shift entry. Use manual check only if the camera station is offline.',
                permission: 'inspections.write',
                fields: [
                  {
                    name: 'method',
                    label: 'Inspection method',
                    type: 'select',
                    required: true,
                    options: [
                      { value: 'camera', label: 'Camera (Mandatory PPE Station)' },
                      { value: 'manual', label: 'Manual (Station Offline Fallback)' },
                    ],
                  },
                ],
                build: (v) => ({
                  type: 'inspection.start',
                  shift_id: shift.id,
                  method: v.method as 'camera' | 'manual',
                  consent: v.method === 'camera',
                }),
              }}
            />
            <Action
              label="Close shift"
              spec={{
                title: 'Close employee shift',
                description: 'Record the reason for closing the session.',
                permission: 'shifts.write',
                fields: [{ name: 'reason', label: 'Reason', type: 'textarea', required: true }],
                build: (v) => ({ type: 'shift.close', shift_id: shift.id, reason: v.reason }),
              }}
            />
          </div>
        </>
      )}
    </>
  );
}
