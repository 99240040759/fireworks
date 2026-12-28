import { useRef, useState } from 'react';
import { Boxes, CheckCircle2, ScanLine, TriangleAlert } from 'lucide-react';
import { useData } from '@/data/provider';
import { resolveQR } from '@/data/live-data.stub';
import type { QRPair } from '@/data/contract';
import {
  Badge,
  Button,
  ExportButton,
  fmtDate,
  Input,
  Notice,
  PageTitle,
  Panel,
  PanelBody,
  SearchBox,
  Select,
  SplitGrid,
  Stat,
  StatGrid,
  Status,
  Table,
} from '@/components/ui';
import { Action, AddAction } from '@/components/Modal';
import { QRScanner } from '@/components/QRScanner';

export default function QRPage() {
  const d = useData();
  const s = d.snapshot;

  const [q, setQ] = useState('');
  const [station, setStation] = useState('all');
  const [status, setStatus] = useState('all');

  const stations = s?.stations ?? [];
  const packages = s?.packages ?? [];
  const obs = s?.qr_observations ?? [];

  const stationLabel = (id: string | null) => stations.find((st) => st.id === id)?.label ?? id ?? '—';
  const latest = (id: string) =>
    obs.filter((o) => o.package_id === id).sort((a, b) => b.observed_at.localeCompare(a.observed_at))[0];

  const visible = packages.filter(
    (p) =>
      [p.id, p.display_id].join(' ').toLowerCase().includes(q.toLowerCase()) &&
      (station === 'all' || station === p.assigned_station_id) &&
      (status === 'all' || (latest(p.id)?.outcome ?? 'unobserved') === status)
  );

  return (
    <>
      <PageTitle
        title="QR traceability"
        description="Register packages and workstations, scan pairs, and review assignment discrepancies."
        action={<ExportButton kind="qr" filters={{ station, status }} />}
      />

      <StatGrid columns={3}>
        <Stat
          label="Registered packages"
          value={s ? packages.length : '—'}
          detail="Active & retired labels"
          icon={<Boxes size={20} />}
        />
        <Stat
          label="Recorded observations"
          value={s ? obs.filter((o) => o.outcome === 'recorded').length : '—'}
          detail="Confirmed scan matches"
          icon={<ScanLine size={20} />}
          tone="blue"
        />
        <Stat
          label="Discrepancies to review"
          value={s ? obs.filter((o) => o.outcome === 'needs_review' && !o.reviewed_at).length : '—'}
          detail="Pending supervisor review"
          icon={<TriangleAlert size={20} />}
          tone="orange"
        />
      </StatGrid>

      <SplitGrid variant="even">
        <Panel
          title="Scan package & workstation"
          description="Resolve both QR tokens, verify the displayed pair, and confirm."
        >
          <QRForm />
        </Panel>

        <Panel
          title="Register labels"
          description="Register workstation and package QR labels before scanning."
        >
          <PanelBody>
            <div className="flex flex-col gap-2">
              <strong className="text-sm font-semibold">Workstation</strong>
              <p className="text-xs text-muted-foreground">
                Register a workstation label and its opaque QR token.
              </p>
              <div>
                <AddAction
                  label="Register station"
                  spec={{
                    title: 'Register workstation',
                    description: 'Use a station label and a unique opaque QR token.',
                    permission: 'qr.write',
                    fields: [
                      { name: 'label', label: 'Station label', required: true },
                      { name: 'token', label: 'Opaque station token', type: 'password', required: true },
                    ],
                    build: (v) => ({
                      type: 'station.register',
                      label: v.label.trim(),
                      token: v.token.trim(),
                    }),
                  }}
                />
              </div>
            </div>

            <div className="flex flex-col gap-2 border-t border-border pt-4">
              <strong className="text-sm font-semibold">Package</strong>
              <p className="text-xs text-muted-foreground">
                Set the assigned workstation; later scans never silently reassign it.
              </p>
              <div>
                <AddAction
                  label="Register package"
                  spec={{
                    title: 'Register package',
                    description: 'Bind a display ID and opaque QR token to an active workstation.',
                    permission: 'qr.write',
                    fields: [
                      { name: 'display', label: 'Package display ID', required: true },
                      { name: 'token', label: 'Opaque package token', type: 'password', required: true },
                      {
                        name: 'station',
                        label: 'Assigned workstation',
                        type: 'select',
                        required: true,
                        options: stations.filter((x) => x.active).map((x) => ({ value: x.id, label: x.label })),
                      },
                    ],
                    build: (v) => ({
                      type: 'package.register',
                      display_id: v.display.trim(),
                      token: v.token.trim(),
                      assigned_station_id: v.station,
                    }),
                  }}
                />
              </div>
            </div>
          </PanelBody>
        </Panel>
      </SplitGrid>

      <Panel
        title="Package register"
        description="Latest scans are recorded observations; assignment changes require audited correction."
      >
        <div className="flex flex-wrap items-center gap-2.5 px-5 pb-4">
          <SearchBox value={q} onChange={setQ} placeholder="Search package ID" />
          <Select
            label="Assigned station"
            value={station}
            onChange={setStation}
            options={[
              { value: 'all', label: 'All stations' },
              ...stations.map((st) => ({ value: st.id, label: st.label })),
            ]}
          />
          <Select
            label="Observation status"
            value={status}
            onChange={setStatus}
            options={[
              { value: 'all', label: 'All outcomes' },
              { value: 'recorded', label: 'Recorded' },
              { value: 'needs_review', label: 'Needs review' },
              { value: 'invalid', label: 'Invalid' },
              { value: 'unobserved', label: 'Unobserved' },
            ]}
          />
        </div>

        <Table
          headers={[
            'Package',
            'Status',
            'Assigned station',
            'Last observed station',
            'Last observation',
            'Outcome',
            'Revision',
            'Actions',
          ]}
          rows={visible.map((p) => {
            const o = latest(p.id);
            return [
              p.display_id,
              <Status value={p.active ? 'active' : 'inactive'} />,
              stationLabel(p.assigned_station_id),
              stationLabel(o?.station_id ?? null),
              fmtDate(o?.observed_at),
              <Status value={o?.outcome ?? 'unobserved'} />,
              p.revision,
              <div className="flex flex-wrap gap-2" key={p.id}>
                <Action
                  label="Correct"
                  spec={{
                    title: 'Correct assigned workstation',
                    description: 'Update the assigned workstation and record the correction reason.',
                    permission: 'qr.review',
                    fields: [
                      {
                        name: 'station',
                        label: 'Correct workstation',
                        type: 'select',
                        required: true,
                        options: stations
                          .filter((st) => st.active)
                          .map((st) => ({ value: st.id, label: st.label })),
                      },
                      { name: 'reason', label: 'Reason', type: 'textarea', required: true },
                    ],
                    build: (v) => ({
                      type: 'package.correct',
                      package_id: p.id,
                      station_id: v.station,
                      reason: v.reason,
                    }),
                  }}
                />
                <Action
                  label={p.active ? 'Retire' : 'Reactivate'}
                  spec={{
                    title: p.active ? `Retire ${p.display_id}` : `Reactivate ${p.display_id}`,
                    description: 'Retired packages cannot be scanned in new QR observations.',
                    permission: 'qr.write',
                    fields: [],
                    build: () => ({
                      type: 'package.toggle',
                      package_id: p.id,
                      active: !p.active,
                    }),
                  }}
                />
              </div>,
            ];
          })}
          empty="registered packages"
        />
      </Panel>

      {stations.length > 0 && (
        <Panel title="Workstations" description="Manage active QR workstation labels.">
          <Table
            headers={['Station label', 'ID', 'Status', 'Action']}
            rows={stations.map((st) => [
              <b>{st.label}</b>,
              st.id,
              <Status value={st.active ? 'active' : 'inactive'} />,
              <Action
                label={st.active ? 'Deactivate' : 'Activate'}
                spec={{
                  title: st.active ? `Deactivate ${st.label}` : `Activate ${st.label}`,
                  description: 'Inactive stations reject new package assignments and scans.',
                  permission: 'qr.write',
                  fields: [],
                  build: () => ({ type: 'station.toggle', station_id: st.id, active: !st.active }),
                }}
              />,
            ])}
            empty="workstations"
          />
        </Panel>
      )}

      <Panel
        title="Observation & discrepancy history"
        description="Original pair, outcome, reviewer, and reason."
      >
        <Table
          headers={['Observation', 'Package', 'Observed station', 'Time / actor', 'Outcome', 'Review', 'Action']}
          rows={obs
            .slice()
            .sort((a, b) => b.observed_at.localeCompare(a.observed_at))
            .map((o) => [
              o.id,
              packages.find((p) => p.id === o.package_id)?.display_id ?? o.package_id ?? 'Unresolved',
              stationLabel(o.station_id),
              <>
                {fmtDate(o.observed_at)}
                <small className="block text-xs text-muted-foreground">{o.actor}</small>
              </>,
              <Status value={o.outcome} />,
              o.reviewed_at ? (
                <>
                  {o.reviewed_by}
                  <small className="block text-xs text-muted-foreground">{o.review_note}</small>
                </>
              ) : (
                <Badge>Not reviewed</Badge>
              ),
              o.outcome === 'needs_review' && !o.reviewed_at ? (
                <Action
                  label="Review"
                  spec={{
                    title: 'Review QR discrepancy',
                    description: 'Keep the original observation. Corrections are audited separately.',
                    permission: 'qr.review',
                    fields: [
                      {
                        name: 'decision',
                        label: 'Disposition',
                        type: 'select',
                        required: true,
                        options: [
                          { value: 'accept_observation', label: 'Accept observation' },
                          { value: 'request_correction', label: 'Request assignment correction' },
                        ],
                      },
                      { name: 'note', label: 'Review note', type: 'textarea', required: true },
                    ],
                    build: (v) => ({
                      type: 'qr.review',
                      observation_id: o.id,
                      decision: v.decision as 'accept_observation' | 'request_correction',
                      note: v.note,
                    }),
                  }}
                />
              ) : (
                '—'
              ),
            ])}
          empty="QR observations"
        />
      </Panel>
    </>
  );
}

function QRForm() {
  const d = useData();
  const [p, setP] = useState('');
  const [st, setSt] = useState('');
  const [pScan, setPScan] = useState(false);
  const [sScan, setSScan] = useState(false);
  const [reason, setReason] = useState('');
  const [pair, setPair] = useState<QRPair | null>(null);
  const [checked, setChecked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState('');
  const event = useRef<string | null>(null);

  const can = d.can('qr.write');
  const manual = !(pScan && sScan);
  const locked = !!event.current;

  function reset() {
    setPair(null);
    setChecked(false);
    setReason('');
    event.current = null;
    setError('');
  }

  async function validate(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    setResult('');
    setPair(null);
    setChecked(false);
    try {
      setPair(await resolveQR(d.base, p.trim(), st.trim()));
      setChecked(false);
      event.current = null;
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  async function commit() {
    setBusy(true);
    setError('');
    try {
      if (!pair || !checked) throw new Error('Resolve and confirm a valid pair.');
      if (Date.parse(pair.expires_at) <= Date.now() && !event.current) {
        throw new Error('Resolution expired. Resolve the pair again.');
      }
      if (manual && !reason.trim()) throw new Error('Enter the reason for manual token entry.');
      event.current ??= crypto.randomUUID();
      setResult(
        await d.run(
          {
            type: 'qr.observe',
            resolution_id: pair.resolution_id,
            confirmed: true,
            source: manual ? 'manual' : 'live',
            reason,
          },
          event.current
        )
      );
      reset();
      setP('');
      setSt('');
      setPScan(false);
      setSScan(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <PanelBody>
      <form className="flex flex-col gap-3.5" onSubmit={validate}>
        <label className="flex flex-col gap-1.5 text-sm font-semibold">
          <span>Package token</span>
          <div className="flex gap-2">
            <Input
              required
              disabled={busy || locked}
              value={p}
              onChange={(e) => {
                setP(e.target.value);
                setPScan(false);
                reset();
              }}
              placeholder="Enter printed package token"
              autoComplete="off"
            />
            {!locked && (
              <QRScanner
                label="package"
                onCode={(v) => {
                  setP(v);
                  setPScan(true);
                  reset();
                }}
              />
            )}
          </div>
        </label>

        <label className="flex flex-col gap-1.5 text-sm font-semibold">
          <span>Workstation token</span>
          <div className="flex gap-2">
            <Input
              required
              disabled={busy || locked}
              value={st}
              onChange={(e) => {
                setSt(e.target.value);
                setSScan(false);
                reset();
              }}
              placeholder="Enter printed station token"
              autoComplete="off"
            />
            {!locked && (
              <QRScanner
                label="workstation"
                onCode={(v) => {
                  setSt(v);
                  setSScan(true);
                  reset();
                }}
              />
            )}
          </div>
        </label>

        <div>
          <Button variant="primary" disabled={!can || busy || locked} type="submit">
            <ScanLine size={16} /> {busy ? 'Working…' : 'Resolve pair'}
          </Button>
        </div>
      </form>

      {pair && (
        <div className="flex flex-col gap-3 rounded-lg border border-emerald-200 bg-emerald-50/55 p-3.5">
          <div>
            <Badge tone={pair.matches ? 'green' : 'amber'}>
              {pair.matches ? 'Pair matches assignment' : 'Discrepancy · review required'}
            </Badge>
          </div>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <span className="block text-xs text-muted-foreground">Package</span>
              <b className="font-semibold">{pair.package_display_id}</b>
            </div>
            <div>
              <span className="block text-xs text-muted-foreground">Assigned</span>
              <b className="font-semibold">{pair.assigned_station_label}</b>
            </div>
            <div>
              <span className="block text-xs text-muted-foreground">Observed</span>
              <b className="font-semibold">{pair.station_label}</b>
            </div>
            <div>
              <span className="block text-xs text-muted-foreground">Resolution expires</span>
              <b className="font-semibold">{fmtDate(pair.expires_at)}</b>
            </div>
          </div>
          {manual && (
            <label className="flex flex-col gap-1.5 text-sm font-semibold">
              <span>Manual-entry reason</span>
              <Input
                value={reason}
                disabled={locked || busy}
                onChange={(e) => setReason(e.target.value)}
                required
                placeholder="Why was the printed token entered?"
              />
            </label>
          )}
          <label className="flex items-center gap-2 text-sm font-medium cursor-pointer">
            <input
              type="checkbox"
              className="h-4 w-4 rounded accent-primary"
              checked={checked}
              disabled={locked || busy}
              onChange={(e) => setChecked(e.target.checked)}
            />
            <span>I verified this is the observed pair.</span>
          </label>
          <div>
            <Button
              variant="primary"
              disabled={!can || busy || !checked || (manual && !reason.trim())}
              onClick={commit}
            >
              <CheckCircle2 size={16} />
              {locked ? 'Retry same event' : 'Confirm observation'}
            </Button>
          </div>
        </div>
      )}

      {error && (
        <Notice tone="danger">
          {error}
          {locked ? ' Retry uses the same event ID.' : ''}
        </Notice>
      )}
      {result && <Notice tone="success">{result}</Notice>}
      {!can && (
        <p className="text-xs text-muted-foreground">
          Submitting requires a connected account with QR write permission. Camera decoding alone does not
          record data.
        </p>
      )}
    </PanelBody>
  );
}
