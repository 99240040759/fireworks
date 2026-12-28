import { useState } from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  RadioTower,
  TriangleAlert,
  WifiOff,
} from 'lucide-react';
import { useData } from '@/data/provider';
import { deviceState } from '@/data/derive';
import {
  Badge,
  ExportButton,
  fmtDate,
  ListRow,
  ListRows,
  Notice,
  PageTitle,
  Panel,
  SearchBox,
  Select,
  Stat,
  StatGrid,
  Status,
  Table,
} from '@/components/ui';
import { Action, AddAction, Modal } from '@/components/Modal';
import { DialogBody } from '@/components/ui/dialog';

export function Incidents() {
  const { snapshot: s } = useData();
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState('all');
  const [kind, setKind] = useState('all');
  const [detail, setDetail] = useState<string | null>(null);

  const incidents = s?.incidents ?? [];
  const row = incidents.find((i) => i.id === detail);
  const visible = incidents.filter(
    (i) =>
      [i.id, i.title, i.owner ?? ''].join(' ').toLowerCase().includes(q.toLowerCase()) &&
      (filter === 'all' || i.status === filter) &&
      (kind === 'all' || i.kind === kind)
  );

  return (
    <>
      <PageTitle
        title="Incidents & concerns"
        description="Track safety concerns, acknowledgments, ownership, and resolution history."
        action={
          <>
            <ExportButton kind="incidents" filters={{ status: filter, kind }} />
            <AddAction
              label="Report concern"
              spec={{
                title: 'Report a concern',
                description: 'Record a safety incident for supervisor follow-up.',
                permission: 'incidents.write',
                fields: [
                  { name: 'title', label: 'Concern title', required: true },
                  { name: 'description', label: 'Details observed', type: 'textarea', required: true },
                  {
                    name: 'kind',
                    label: 'Category',
                    type: 'select',
                    required: true,
                    options: [
                      { value: 'worker_concern', label: 'Employee concern' },
                      { value: 'other', label: 'Other operational concern' },
                    ],
                  },
                ],
                build: (v) => ({
                  type: 'incident.create',
                  title: v.title.trim(),
                  description: v.description.trim(),
                  kind: v.kind as 'worker_concern' | 'other',
                }),
              }}
            />
          </>
        }
      />

      <StatGrid columns={3}>
        <Stat
          label="Open reports"
          value={s ? incidents.filter((i) => i.status === 'open').length : '—'}
          icon={<TriangleAlert size={20} />}
          detail="Awaiting acknowledgment"
          tone="orange"
        />
        <Stat
          label="Acknowledged"
          value={s ? incidents.filter((i) => i.status === 'acknowledged').length : '—'}
          detail="Under investigation"
          icon={<ClipboardCheck size={20} />}
          tone="blue"
        />
        <Stat
          label="Resolved"
          value={s ? incidents.filter((i) => i.status === 'resolved').length : '—'}
          detail="Disposition recorded"
          icon={<CheckCircle2 size={20} />}
        />
      </StatGrid>

      <Panel
        title="Incident register"
        description="Follow up on employee, QR, device, PPE, and environmental reports."
      >
        <div className="flex flex-wrap items-center gap-2.5 px-5 pb-4">
          <SearchBox value={q} onChange={setQ} placeholder="Search headline, ID, or owner" />
          <Select
            label="Status"
            value={filter}
            onChange={setFilter}
            options={[
              { value: 'all', label: 'All statuses' },
              { value: 'open', label: 'Open' },
              { value: 'acknowledged', label: 'Acknowledged' },
              { value: 'resolved', label: 'Resolved' },
            ]}
          />
          <Select
            label="Category"
            value={kind}
            onChange={setKind}
            options={[
              { value: 'all', label: 'All categories' },
              ...['worker_concern', 'ppe', 'environment', 'qr', 'device', 'other'].map((k) => ({
                value: k,
                label: k === 'worker_concern' ? 'employee concern' : k.replaceAll('_', ' '),
              })),
            ]}
          />
        </div>

        <Table
          headers={['Concern', 'Category', 'Source', 'Created', 'Owner', 'Status', '']}
          rows={visible.map((i) => [
            <>
              <b className="font-semibold">{i.title}</b>
              <small className="block text-xs text-muted-foreground">{i.id}</small>
            </>,
            i.kind === 'worker_concern' ? 'employee concern' : i.kind.replaceAll('_', ' '),
            <Badge tone={i.source === 'simulated' ? 'amber' : 'neutral'}>{i.source}</Badge>,
            fmtDate(i.created_at),
            i.owner ?? 'Unassigned',
            <Status value={i.status} />,
            <button
              type="button"
              className="text-[13px] font-semibold text-primary hover:underline"
              onClick={() => setDetail(i.id)}
            >
              Open
            </button>,
          ])}
          empty="incidents"
        />
      </Panel>

      {row && (
        <Modal title={row.title} description={row.id} close={() => setDetail(null)}>
          <DialogBody>
            <div className="grid grid-cols-2 gap-3 rounded-lg border border-border bg-secondary/40 p-3 text-sm">
              <div>
                <span className="block text-xs text-muted-foreground">Category</span>
                <b className="font-semibold">
                  {row.kind === 'worker_concern' ? 'employee concern' : row.kind}
                </b>
              </div>
              <div>
                <span className="block text-xs text-muted-foreground">Status</span>
                <Status value={row.status} />
              </div>
              <div>
                <span className="block text-xs text-muted-foreground">Owner</span>
                <b className="font-semibold">{row.owner ?? 'Unassigned'}</b>
              </div>
              <div>
                <span className="block text-xs text-muted-foreground">Source</span>
                <b className="font-semibold">{row.source}</b>
              </div>
            </div>
            <p className="text-sm">{row.description}</p>
            <p className="text-xs text-muted-foreground">
              Related record: {row.reference_id ?? '—'} · Created {fmtDate(row.created_at)}
            </p>

            <h3 className="text-sm font-semibold">History &amp; notes</h3>
            {row.notes.length ? (
              <ListRows flush>
                {row.notes.map((n, i) => (
                  <ListRow
                    key={i}
                    title={`${n.actor} · ${fmtDate(n.at)}`}
                    subtitle={n.note}
                  />
                ))}
              </ListRows>
            ) : (
              <p className="text-xs text-muted-foreground">No notes recorded.</p>
            )}

            <div className="flex flex-wrap gap-2">
              {row.status === 'open' && (
                <Action
                  label="Acknowledge"
                  variant="primary"
                  spec={{
                    title: 'Acknowledge concern',
                    description: 'Record what has been acknowledged.',
                    permission: 'incidents.write',
                    fields: [{ name: 'note', label: 'Acknowledgment note', type: 'textarea', required: true }],
                    build: (v) => ({ type: 'incident.ack', incident_id: row.id, note: v.note }),
                  }}
                />
              )}
              {row.status !== 'resolved' && (
                <>
                  <Action
                    label="Assign owner"
                    spec={{
                      title: 'Assign incident owner',
                      description: 'Assign to a staff account ID; validated server-side.',
                      permission: 'incidents.write',
                      fields: [
                        { name: 'owner', label: 'Owner account ID', required: true },
                        { name: 'note', label: 'Assignment reason', type: 'textarea', required: true },
                      ],
                      build: (v) => ({
                        type: 'incident.assign',
                        incident_id: row.id,
                        owner: v.owner.trim(),
                        note: v.note,
                      }),
                    }}
                  />
                  <Action
                    label="Resolve"
                    spec={{
                      title: 'Resolve concern record',
                      description: 'Record resolution notes and supporting evidence.',
                      permission: 'incidents.write',
                      fields: [
                        {
                          name: 'note',
                          label: 'Resolution and evidence',
                          type: 'textarea',
                          required: true,
                        },
                      ],
                      build: (v) => ({
                        type: 'incident.resolve',
                        incident_id: row.id,
                        note: v.note,
                      }),
                    }}
                  />
                </>
              )}
            </div>
          </DialogBody>
        </Modal>
      )}
    </>
  );
}

export function Devices() {
  const { snapshot: s } = useData();
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState('all');

  const devices = s?.devices ?? [];
  const rows = devices.filter(
    (d) =>
      [d.id, d.name, d.kind].join(' ').toLowerCase().includes(q.toLowerCase()) &&
      (filter === 'all' || deviceState(d).toLowerCase() === filter)
  );

  return (
    <>
      <PageTitle
        title="Devices & connectivity"
        description="Monitor live station status, firmware versions, and sensor health."
      />

      <StatGrid columns={3}>
        <Stat
          label="Registered devices"
          value={s ? devices.length : '—'}
          detail="Device registry"
          icon={<RadioTower size={20} />}
        />
        <Stat
          label="Online"
          value={s ? devices.filter((d) => deviceState(d) === 'Online').length : '—'}
          detail="Currently active"
          icon={<CheckCircle2 size={20} />}
        />
        <Stat
          label="Stale / offline / unknown"
          value={s ? devices.filter((d) => deviceState(d) !== 'Online').length : '—'}
          detail="Requires connection check"
          icon={<WifiOff size={20} />}
          tone="orange"
        />
      </StatGrid>

      <Panel
        title="Device inventory"
        description="Live hardware stations and camera nodes."
      >
        <div className="flex flex-wrap items-center gap-2.5 px-5 pb-4">
          <SearchBox value={q} onChange={setQ} placeholder="Search node name or device ID" />
          <Select
            label="Connection status"
            value={filter}
            onChange={setFilter}
            options={[
              { value: 'all', label: 'All connection states' },
              ...['online', 'offline', 'stale', 'unknown'].map((v) => ({ value: v, label: v })),
            ]}
          />
        </div>

        <Table
          headers={[
            'Device',
            'Type',
            'Connection',
            'Last seen',
            'Firmware',
            'Sample quality',
            'Last sample',
            'Actions',
          ]}
          rows={rows.map((d) => [
            <div className="flex items-center gap-2.5" key={d.id}>
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-emerald-100 text-primary">
                <RadioTower size={17} />
              </span>
              <div>
                <b className="font-semibold">{d.name}</b>
                <small className="block text-xs text-muted-foreground">{d.id}</small>
              </div>
            </div>,
            d.kind === 'worker' ? 'employee kiosk' : d.kind,
            <Status value={deviceState(d)} />,
            fmtDate(d.last_seen),
            d.firmware ?? '—',
            d.sample_quality ? <Status value={d.sample_quality} /> : <Badge>Unavailable</Badge>,
            fmtDate(d.last_sample_at),
            <div className="flex flex-wrap gap-2" key={d.id}>
              <Action
                label="Rename"
                spec={{
                  title: `Rename ${d.name}`,
                  description: 'Update the display name for this registered device.',
                  permission: 'devices.write',
                  fields: [{ name: 'name', label: 'Device display name', required: true, initial: d.name }],
                  build: (v) => ({ type: 'device.update', device_id: d.id, name: v.name.trim() }),
                }}
              />
              {['worker', 'environment', 'muster'].includes(d.kind) && (
                <Action
                  label="Reconnect"
                  spec={{
                    title: 'Request connection retry',
                    description: 'Queue an MQTT reconnect control ping for this ESP32 node.',
                    permission: 'devices.write',
                    fields: [],
                    build: () => ({ type: 'device.reconnect', device_id: d.id }),
                  }}
                />
              )}
            </div>,
          ])}
          empty="devices"
        />
      </Panel>
    </>
  );
}

export function Audit() {
  const { snapshot: s, can } = useData();
  const [q, setQ] = useState('');

  const rows =
    s?.audit
      .filter((a) =>
        [a.actor, a.action, a.entity, a.entity_id, a.event_id ?? '', a.description]
          .join(' ')
          .toLowerCase()
          .includes(q.toLowerCase())
      )
      .sort((a, b) => b.at.localeCompare(a.at)) ?? [];

  return (
    <>
      <PageTitle
        title="Audit history"
        description="Chronological record of all site and safety actions."
        action={<ExportButton kind="audit" />}
      />

      <Panel
        title="Audit records"
        description={
          s && !can('audit.read')
            ? 'Your account does not grant audit access.'
            : 'Complete site action history.'
        }
      >
        <div className="flex flex-wrap items-center gap-2.5 px-5 pb-4">
          <SearchBox value={q} onChange={setQ} placeholder="Search actor, action, entity, or event ID" />
        </div>
        <Table
          headers={['Time', 'Actor', 'Action', 'Entity', 'Record ID', 'Event ID', 'Description']}
          rows={
            can('audit.read')
              ? rows
                  .slice(0, 250)
                  .map((a) => [
                    fmtDate(a.at),
                    a.actor,
                    a.action,
                    a.entity,
                    a.entity_id,
                    a.event_id ?? '—',
                    a.description,
                  ])
              : []
          }
          empty="audit entries"
        />
        {rows.length > 250 && (
          <p className="border-t border-border px-5 py-3 text-xs text-muted-foreground">
            Showing newest 250 matching records. Export CSV for the complete history.
          </p>
        )}
      </Panel>
    </>
  );
}
