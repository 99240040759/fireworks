import { z } from 'zod';

const id = z.string().min(1).max(200);
const date = z.iso.datetime({ offset: true });
const source = z.enum(['live', 'manual', 'simulated']);
const quality = z.enum(['valid', 'uncertain', 'missing', 'invalid', 'warming_up']);
const decision = z.enum(['pending', 'observed', 'not_observed', 'uncertain', 'manual_review']);

export const permissions = [
  'workers.write',
  'shifts.write',
  'inspections.write',
  'reviews.write',
  'incidents.write',
  'drills.write',
  'qr.write',
  'qr.review',
  'devices.write',
  'export',
  'audit.read',
] as const;

export const languages = ['en', 'ta', 'te', 'hi', 'kn'] as const;
export type Language = (typeof languages)[number];

const person = z.object({
  id,
  alias: id,
  active: z.boolean(),
  language: z.enum(languages),
  registered_at: date,
});

const answer = z.object({
  item_id: id,
  label: id,
  answer: z.enum(['yes', 'no', 'not_applicable', 'pending']),
  answered_at: date.nullable(),
});

const shift = z.object({
  id,
  worker_id: id,
  opened_at: date,
  closed_at: date.nullable(),
  policy_version: id,
  checklist: z.array(answer),
});

const detection = z.object({
  label: id,
  score: z.number().min(0).max(1),
  quality,
  box: z
    .tuple([
      z.number().min(0).max(1),
      z.number().min(0).max(1),
      z.number().min(0).max(1),
      z.number().min(0).max(1),
    ])
    .nullable(),
});

const inspection = z.object({
  id,
  shift_id: id,
  camera_id: id.nullable(),
  consent: z.boolean(),
  status: z.enum(['active', 'completed', 'cancelled']),
  method: z.enum(['camera', 'manual']),
  observed_at: date.nullable(),
  model_version: z.string().nullable(),
  quality,
  observations: z.array(detection),
  decision,
  reviewed_by: z.string().nullable(),
  reason: z.string().nullable(),
  reviewed_at: date.nullable(),
});

const camera = z.object({
  id,
  name: id,
  purpose: z.enum(['ppe', 'count']),
  status: z.enum(['online', 'offline', 'paused', 'unknown']),
  last_seen: date.nullable(),
  frame_path: z.string().nullable(),
  frame_at: date.nullable(),
  frame_width: z.number().int().positive().nullable(),
  frame_height: z.number().int().positive().nullable(),
  inspection_id: id.nullable(),
  drill_id: id.nullable(),
  model_version: z.string().nullable(),
});

export const units = {
  pm1: 'µg/m³',
  pm25: 'µg/m³',
  pm10: 'µg/m³',
  temperature: '°C',
  humidity: '%',
  sound_amplitude: 'relative amplitude',
} as const;

export const metrics = ['pm1', 'pm25', 'pm10', 'temperature', 'humidity', 'sound_amplitude'] as const;
export const activeEnvironmentMetrics = ['pm1', 'pm25', 'pm10', 'temperature', 'humidity'] as const;

const telemetry = z
  .object({
    id,
    node_id: id,
    observed_at: date,
    received_at: date,
    source,
    metric: z.enum(metrics),
    value: z.number().finite().nullable(),
    unit: z.string(),
    quality,
  })
  .superRefine((v, c) => {
    if (v.unit !== units[v.metric]) {
      c.addIssue({ code: 'custom', path: ['unit'], message: 'Unexpected metric unit' });
    }
    if (v.quality === 'valid' && v.value === null) {
      c.addIssue({ code: 'custom', path: ['value'], message: 'Valid sample requires value' });
    }
    if (
      v.value !== null &&
      ((v.metric === 'humidity' && (v.value < 0 || v.value > 100)) ||
        (['pm1', 'pm25', 'pm10', 'sound_amplitude'].includes(v.metric) && v.value < 0))
    ) {
      c.addIssue({ code: 'custom', path: ['value'], message: 'Out of range' });
    }
  });

const device = z.object({
  id,
  name: id,
  kind: z.enum(['worker', 'environment', 'muster', 'camera', 'scanner', 'other']),
  firmware: z.string().nullable(),
  last_seen: date.nullable(),
  reported_status: z.enum(['online', 'offline', 'unknown']),
  last_sample_at: date.nullable(),
  sample_quality: quality.nullable(),
  ip: z.string().nullable(),
});

const incident = z.object({
  id,
  title: id,
  kind: z.enum(['worker_concern', 'ppe', 'environment', 'qr', 'device', 'other']),
  status: z.enum(['open', 'acknowledged', 'resolved']),
  source,
  created_at: date,
  updated_at: date,
  owner: z.string().nullable(),
  description: z.string(),
  reference_id: id.nullable(),
  notes: z.array(z.object({ actor: id, at: date, note: z.string() })),
});

const roster = z.object({
  worker_id: id,
  alias: id,
  confirmed_at: date.nullable(),
  method: z.enum(['badge', 'manual']).nullable(),
  confirmed_by: z.string().nullable(),
  reason: z.string().nullable(),
});

const drill = z
  .object({
    id,
    title: id,
    status: z.enum(['active', 'closed']),
    started_at: date,
    closed_at: date.nullable(),
    roster: z.array(roster),
    count: z
      .object({
        value: z.number().int().nonnegative(),
        observed_at: date,
        quality,
        model_version: z.string().nullable(),
      })
      .nullable(),
    close_note: z.string().nullable(),
  })
  .superRefine((v, c) => {
    if (new Set(v.roster.map((r) => r.worker_id)).size !== v.roster.length) {
      c.addIssue({ code: 'custom', path: ['roster'], message: 'Duplicate expected roster members' });
    }
  });

const station = z.object({ id, label: id, active: z.boolean() });
const pkg = z.object({
  id,
  display_id: id,
  assigned_station_id: id,
  active: z.boolean(),
  revision: z.number().int().positive(),
  registered_at: date,
});

const qr = z.object({
  id,
  event_id: id,
  package_id: id.nullable(),
  station_id: id.nullable(),
  actor: id,
  observed_at: date,
  outcome: z.enum(['recorded', 'needs_review', 'invalid']),
  reviewed_at: date.nullable(),
  reviewed_by: z.string().nullable(),
  review_note: z.string().nullable(),
});

const audit = z.object({
  id,
  at: date,
  actor: id,
  action: id,
  entity: id,
  entity_id: id,
  description: z.string(),
  event_id: id.nullable(),
});

const policySchema = z.object({
  version: id,
  items: z.array(z.object({ id, label: id })),
});

export const snapshotSchema = z
  .object({
    schema_version: z.literal(1),
    snapshot_at: date,
    cursor: id,
    session: z.object({
      actor_id: id,
      alias: id,
      role: z.enum(['supervisor', 'coordinator', 'operator', 'viewer', 'worker']),
      worker_id: id.nullable().optional(),
      permissions: z.array(z.enum(permissions)),
    }),
    workers: z.array(person),
    shifts: z.array(shift),
    inspections: z.array(inspection),
    cameras: z.array(camera),
    telemetry: z.array(telemetry),
    devices: z.array(device),
    incidents: z.array(incident),
    drills: z.array(drill),
    stations: z.array(station),
    packages: z.array(pkg),
    qr_observations: z.array(qr),
    audit: z.array(audit),
    policy: policySchema.nullable().optional(),
    telemetry_window: z.object({ from: date, to: date, complete: z.boolean() }),
    audit_complete: z.boolean(),
  })
  .superRefine((v, c) => {
    for (const name of [
      'workers',
      'shifts',
      'inspections',
      'cameras',
      'telemetry',
      'devices',
      'incidents',
      'drills',
      'stations',
      'packages',
      'qr_observations',
      'audit',
    ] as const) {
      if (new Set(v[name].map((x) => x.id)).size !== v[name].length) {
        c.addIssue({ code: 'custom', path: [name], message: 'Duplicate record IDs' });
      }
    }
  });

export const qrPairSchema = z.object({
  resolution_id: id,
  package_id: id,
  package_display_id: id,
  assigned_station_label: id,
  station_id: id,
  station_label: id,
  matches: z.boolean(),
  expires_at: date,
});

export const receiptSchema = z.object({
  event_id: id,
  status: z.enum(['recorded', 'needs_review', 'already_recorded']),
  message: z.string(),
  committed_at: date,
});

export type Snapshot = z.infer<typeof snapshotSchema>;
export type Permission = (typeof permissions)[number];
export type Worker = z.infer<typeof person>;
export type Shift = z.infer<typeof shift>;
export type Inspection = z.infer<typeof inspection>;
export type Device = z.infer<typeof device>;
export type Drill = z.infer<typeof drill>;
export type Incident = z.infer<typeof incident>;
export type Telemetry = z.infer<typeof telemetry>;
export type Metric = (typeof metrics)[number];
export type Camera = z.infer<typeof camera>;
export type QRPair = z.infer<typeof qrPairSchema>;
export type QRObservation = z.infer<typeof qr>;
export type Package = z.infer<typeof pkg>;
export type Station = z.infer<typeof station>;
export type Policy = z.infer<typeof policySchema>;

export type Command =
  | { type: 'worker.enroll'; alias: string; credential_token: string; language: Language }
  | {
      type: 'worker.update';
      worker_id: string;
      alias: string;
      language: Language;
      active: boolean;
      credential_token?: string;
    }
  | { type: 'worker.account'; worker_id: string; username: string; password: string }
  | {
      type: 'user.create';
      username: string;
      alias: string;
      role: 'supervisor' | 'coordinator' | 'operator' | 'viewer';
      password: string;
    }
  | { type: 'policy.set'; version: string; items_text: string }
  | { type: 'shift.open'; worker_id: string }
  | { type: 'shift.close'; shift_id: string; reason: string }
  | { type: 'checklist.answer'; shift_id: string; item_id: string; answer: 'yes' | 'no' | 'not_applicable' }
  | { type: 'inspection.start'; shift_id: string; method: 'camera' | 'manual'; consent: boolean }
  | { type: 'inspection.cancel'; inspection_id: string; reason: string }
  | {
      type: 'inspection.review';
      inspection_id: string;
      decision: 'observed' | 'not_observed' | 'uncertain' | 'manual_review';
      reason: string;
    }
  | { type: 'incident.create'; title: string; description: string; kind: 'worker_concern' | 'other' }
  | { type: 'incident.ack' | 'incident.resolve'; incident_id: string; note: string }
  | { type: 'incident.assign'; incident_id: string; owner: string; note: string }
  | { type: 'drill.start'; title: string }
  | { type: 'drill.confirm'; drill_id: string; worker_id: string; reason: string }
  | { type: 'drill.close'; drill_id: string; note: string }
  | { type: 'station.register'; label: string; token: string }
  | { type: 'station.toggle'; station_id: string; active: boolean }
  | { type: 'package.register'; display_id: string; token: string; assigned_station_id: string }
  | { type: 'package.toggle'; package_id: string; active: boolean }
  | { type: 'qr.observe'; resolution_id: string; confirmed: true; source: 'live' | 'manual'; reason: string }
  | { type: 'qr.review'; observation_id: string; decision: 'accept_observation' | 'request_correction'; note: string }
  | { type: 'package.correct'; package_id: string; station_id: string; reason: string }
  | { type: 'device.reconnect'; device_id: string }
  | { type: 'device.update'; device_id: string; name: string };

export type ExportKind = 'workers' | 'environment' | 'drills' | 'qr' | 'incidents' | 'audit';
