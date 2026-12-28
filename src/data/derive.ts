import type { Snapshot, Device, Telemetry, Metric, Drill } from './contract.ts';

export function deviceState(d: Device, now = Date.now()): 'Online' | 'Stale' | 'Offline' | 'Unknown' {
  if (d.reported_status === 'offline') return 'Offline';
  if (!d.last_seen) return 'Unknown';
  const age = now - Date.parse(d.last_seen);
  if (!Number.isFinite(age) || age < -5000) return 'Unknown';
  if (age >= 30000) return 'Stale';
  return d.reported_status === 'online' ? 'Online' : 'Unknown';
}

export function summary(s: Snapshot | null, now = Date.now()) {
  if (!s) return null;
  const active = new Set(s.shifts.filter((x) => !x.closed_at).map((x) => x.worker_id));
  return {
    checkedIn: active.size,
    pendingReviews:
      s.inspections.filter((x) => x.decision === 'pending' && x.status !== 'cancelled').length +
      s.qr_observations.filter((x) => x.outcome === 'needs_review' && !x.reviewed_at).length,
    openIssues: s.incidents.filter((x) => x.status !== 'resolved').length,
    devicesOnline: s.devices.filter((x) => deviceState(x, now) === 'Online').length,
    devicesTotal: s.devices.length,
  };
}

export function drillCounts(d: Drill) {
  return {
    expected: d.roster.length,
    confirmed: d.roster.filter((x) => x.confirmed_at !== null).length,
    unconfirmed: d.roster.filter((x) => x.confirmed_at === null).length,
  };
}

export function telemetrySeries(samples: Telemetry[], metric: Metric, source: string, node: string) {
  const rows = samples
    .filter((s) => s.metric === metric && s.source === source && s.node_id === node)
    .sort((a, b) => Date.parse(a.observed_at) - Date.parse(b.observed_at));

  const series: { time: number; value: number | null; quality: string }[] = [];
  for (const row of rows) {
    const time = Date.parse(row.observed_at);
    const prev = series.at(-1);
    if (prev && time - prev.time > 15000) {
      series.push({ time: prev.time + 5000, value: null, quality: 'gap' });
    }
    series.push({
      time,
      value: row.quality === 'valid' ? row.value : null,
      quality: row.quality,
    });
  }
  return series;
}

export const permissionFor: Record<string, string> = {
  'worker.enroll': 'workers.write',
  'worker.update': 'workers.write',
  'worker.account': 'workers.write',
  'user.create': 'workers.write',
  'policy.set': 'workers.write',
  'shift.open': 'shifts.write',
  'shift.close': 'shifts.write',
  'checklist.answer': 'shifts.write',
  'inspection.start': 'inspections.write',
  'inspection.cancel': 'inspections.write',
  'inspection.review': 'reviews.write',
  'incident.create': 'incidents.write',
  'incident.ack': 'incidents.write',
  'incident.resolve': 'incidents.write',
  'incident.assign': 'incidents.write',
  'drill.start': 'drills.write',
  'drill.confirm': 'drills.write',
  'drill.close': 'drills.write',
  'station.register': 'qr.write',
  'station.toggle': 'qr.write',
  'package.register': 'qr.write',
  'package.toggle': 'qr.write',
  'qr.observe': 'qr.write',
  'qr.review': 'qr.review',
  'package.correct': 'qr.review',
  'device.reconnect': 'devices.write',
  'device.update': 'devices.write',
};
