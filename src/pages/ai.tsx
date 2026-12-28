import { useState } from 'react';
import { Camera as CameraIcon, Eye, ShieldCheck, VideoOff } from 'lucide-react';
import { useData } from '@/data/provider';
import { frameURL } from '@/data/live-data.stub';
import type { Camera, Inspection } from '@/data/contract';
import {
  Badge,
  Empty,
  fmtDate,
  fmtTime,
  Notice,
  PageTitle,
  Panel,
  SearchBox,
  Select,
  SplitGrid,
  Stat,
  StatGrid,
  Status,
  Table,
} from '@/components/ui';
import { Action, Modal } from '@/components/Modal';
import { DialogBody } from '@/components/ui/dialog';

function Feed({ camera, inspection }: { camera: Camera; inspection?: Inspection }) {
  const { base } = useData();
  const [failed, setFailed] = useState('');

  const fresh =
    !!camera.frame_at &&
    Date.now() - Date.parse(camera.frame_at) < 30000 &&
    camera.status === 'online';
  const frame = frameURL(base, camera.frame_path);
  const allowed =
    camera.purpose === 'ppe' &&
    inspection?.status === 'active' &&
    camera.inspection_id === inspection.id;
  const show =
    allowed && fresh && frame && camera.frame_width && camera.frame_height && failed !== frame;

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      <div className="flex items-center justify-between gap-2 px-3.5 py-2.5">
        <div>
          <strong className="block text-sm font-semibold">{camera.name}</strong>
          <small className="text-xs text-muted-foreground">
            {camera.purpose === 'ppe' ? 'PPE inspection' : 'Anonymous drill count'}
          </small>
        </div>
        <Status
          value={
            camera.last_seen && Date.now() - Date.parse(camera.last_seen) >= 30000
              ? 'stale'
              : camera.status
          }
        />
      </div>

      {show ? (
        <div
          className="relative w-full overflow-hidden bg-[#10241f]"
          style={{ aspectRatio: `${camera.frame_width!}/${camera.frame_height!}` }}
        >
          <img
            src={frame}
            alt="Current mandatory PPE inspection frame"
            referrerPolicy="no-referrer"
            onError={() => setFailed(frame)}
            className="block h-full w-full object-contain"
          />
          {inspection?.observed_at === camera.frame_at &&
            inspection.observations.map((o, i) =>
              o.box ? (
                <div
                  key={i}
                  className="pointer-events-none absolute border-2 border-amber-400"
                  style={{
                    left: `${o.box[0] * 100}%`,
                    top: `${o.box[1] * 100}%`,
                    width: `${o.box[2] * 100}%`,
                    height: `${o.box[3] * 100}%`,
                  }}
                >
                  <span className="absolute left-0 top-0 whitespace-nowrap bg-amber-400 px-1 py-0.5 text-[11px] font-semibold text-sidebar">
                    {o.label} · {Math.round(o.score * 100)}%
                  </span>
                </div>
              ) : null
            )}
        </div>
      ) : (
        <div className="flex min-h-[200px] flex-col items-center justify-center gap-2 bg-[#18312e] p-4 text-center text-emerald-100">
          <VideoOff size={32} className="text-emerald-300" />
          <strong className="text-sm font-semibold">
            {camera.purpose === 'count'
              ? 'Anonymous count only'
              : !allowed
                ? 'No active PPE inspection'
                : !fresh
                  ? 'Frame unavailable or stale'
                  : 'Frame could not be loaded'}
          </strong>
          <small className="text-xs text-emerald-200/80">
            {camera.purpose === 'count'
              ? 'Review the independent headcount in Emergency drills.'
              : 'No previous image is retained or displayed.'}
          </small>
        </div>
      )}

      <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 text-xs text-muted-foreground">
        <span>Last frame: {fmtTime(camera.frame_at)}</span>
        <span>{camera.model_version ?? 'Model unavailable'}</span>
      </div>
    </div>
  );
}

export default function AI() {
  const { snapshot: s } = useData();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('all');
  const [selected, setSelected] = useState<string | null>(null);

  const inspections = s?.inspections ?? [];
  const row = inspections.find((i) => i.id === selected);
  const rows = inspections.filter(
    (i) =>
      [i.id, i.shift_id, i.model_version ?? ''].join(' ').toLowerCase().includes(q.toLowerCase()) &&
      (status === 'all' || i.decision === status)
  );

  return (
    <>
      <PageTitle
        title="Live AI & PPE review"
        description="Review visible safety equipment detected during mandatory employee PPE check-ins."
      />

      <StatGrid columns={3}>
        <Stat
          label="Active inspections"
          value={s ? inspections.filter((i) => i.status === 'active').length : '—'}
          detail="Current sessions"
          icon={<CameraIcon size={20} />}
        />
        <Stat
          label="Awaiting review"
          value={
            s
              ? inspections.filter((i) => i.decision === 'pending' && i.status !== 'cancelled').length
              : '—'
          }
          detail="Human conclusion required"
          icon={<Eye size={20} />}
          tone="orange"
        />
        <Stat
          label="Reviewed inspections"
          value={s ? inspections.filter((i) => i.reviewed_at).length : '—'}
          detail="Committed human decisions"
          icon={<ShieldCheck size={20} />}
          tone="blue"
        />
      </StatGrid>

      <Panel
        title="Mandatory PPE camera feed (Phone A)"
        description="Live PPE verification frames during active check-in sessions."
      >
        <div className="px-5 pb-5">
          {s?.cameras.filter((c) => c.purpose === 'ppe').length ? (
            <SplitGrid variant="cards">
              {s.cameras
                .filter((c) => c.purpose === 'ppe')
                .map((c) => (
                  <Feed
                    key={c.id}
                    camera={c}
                    inspection={inspections.find((i) => i.id === c.inspection_id)}
                  />
                ))}
            </SplitGrid>
          ) : (
            <div className="max-w-xl overflow-hidden rounded-xl border border-border">
              <div className="flex items-center justify-between px-3.5 py-2.5">
                <strong className="text-sm font-semibold">Inspection camera (Phone A)</strong>
                <Badge>Unavailable</Badge>
              </div>
              <div className="flex min-h-[200px] flex-col items-center justify-center gap-2 bg-[#18312e] p-4 text-center text-emerald-100">
                <VideoOff size={32} className="text-emerald-300" />
                <strong className="text-sm font-semibold">No live camera feed</strong>
                <small className="text-xs text-emerald-200/80">
                  Connect the PPE camera station to begin mandatory PPE verification.
                </small>
              </div>
            </div>
          )}
        </div>
      </Panel>

      <Panel
        title="Inspection review queue"
        description="PPE camera detections ready for supervisor verification."
      >
        <div className="flex flex-wrap items-center gap-2.5 px-5 pb-4">
          <SearchBox value={q} onChange={setQ} placeholder="Search inspection or session" />
          <Select
            label="Review status"
            value={status}
            onChange={setStatus}
            options={[
              { value: 'all', label: 'All decisions' },
              { value: 'pending', label: 'Pending' },
              { value: 'observed', label: 'Observed' },
              { value: 'not_observed', label: 'Not observed' },
              { value: 'uncertain', label: 'Uncertain' },
              { value: 'manual_review', label: 'Manual review' },
            ]}
          />
        </div>
        <Table
          headers={['Inspection', 'Shift', 'Method', 'Observed at', 'Quality', 'Decision', '']}
          rows={rows.map((i) => [
            i.id,
            i.shift_id,
            i.method,
            i.observed_at ? fmtDate(i.observed_at) : '—',
            <Status value={i.quality} />,
            <Status value={i.decision} />,
            <button
              type="button"
              className="text-[13px] font-semibold text-primary hover:underline"
              onClick={() => setSelected(i.id)}
            >
              Review
            </button>,
          ])}
          empty="inspections"
        />
      </Panel>

      {row && (
        <Modal title="Inspection detail" description={row.id} close={() => setSelected(null)}>
          <DialogBody>
            <div className="grid grid-cols-2 gap-3 rounded-lg border border-border bg-secondary/40 p-3 text-sm">
              <div>
                <span className="block text-xs text-muted-foreground">Session</span>
                <b className="font-semibold">{row.shift_id}</b>
              </div>
              <div>
                <span className="block text-xs text-muted-foreground">Inspection method</span>
                <b className="font-semibold">
                  {row.method === 'camera' ? 'Mandatory Camera (Phone A)' : 'Manual Check'}
                </b>
              </div>
              <div>
                <span className="block text-xs text-muted-foreground">Model</span>
                <b className="font-semibold">{row.model_version ?? '—'}</b>
              </div>
              <div>
                <span className="block text-xs text-muted-foreground">Observed at</span>
                <b className="font-semibold">{fmtDate(row.observed_at)}</b>
              </div>
            </div>

            <h3 className="text-sm font-semibold">Original model observations</h3>
            {row.observations.length ? (
              <Table
                headers={['Class', 'Confidence', 'Quality']}
                rows={row.observations.map((o) => [
                  o.label,
                  `${(o.score * 100).toFixed(1)}%`,
                  <Status value={o.quality} />,
                ])}
              />
            ) : (
              <Empty
                title="No model observations recorded"
                description="This does not imply equipment was absent or present."
              />
            )}

            {row.status === 'active' && (
              <Action
                label="Cancel inspection"
                spec={{
                  title: 'Cancel active inspection',
                  description: 'Stop the inspection and discard the camera frame.',
                  permission: 'inspections.write',
                  fields: [{ name: 'reason', label: 'Reason', type: 'textarea', required: true }],
                  build: (v) => ({
                    type: 'inspection.cancel',
                    inspection_id: row.id,
                    reason: v.reason,
                  }),
                }}
              />
            )}

            <h3 className="text-sm font-semibold">Human decision</h3>
            <div>
              <Status value={row.decision} />
            </div>
            <p className="text-sm">{row.reason ?? 'No review reason recorded.'}</p>
            <small className="text-xs text-muted-foreground">
              {row.reviewed_by ?? '—'} · {fmtDate(row.reviewed_at)}
            </small>

            {row.status !== 'cancelled' && (
              <div>
                <Action
                  variant="primary"
                  label="Record review"
                  spec={{
                    title: 'Record human conclusion',
                    description: 'Record your verification decision for this PPE inspection.',
                    permission: 'reviews.write',
                    fields: [
                      {
                        name: 'decision',
                        label: 'Human conclusion',
                        type: 'select',
                        required: true,
                        options: [
                          { value: 'observed', label: 'Visible equipment observed' },
                          { value: 'not_observed', label: 'Equipment not observed' },
                          { value: 'uncertain', label: 'Uncertain' },
                          { value: 'manual_review', label: 'Manual review completed' },
                        ],
                      },
                      {
                        name: 'reason',
                        label: 'Review reason / evidence',
                        type: 'textarea',
                        required: true,
                      },
                    ],
                    build: (v) => ({
                      type: 'inspection.review',
                      inspection_id: row.id,
                      decision: v.decision as
                        | 'observed'
                        | 'not_observed'
                        | 'uncertain'
                        | 'manual_review',
                      reason: v.reason,
                    }),
                  }}
                />
              </div>
            )}
          </DialogBody>
        </Modal>
      )}
    </>
  );
}
