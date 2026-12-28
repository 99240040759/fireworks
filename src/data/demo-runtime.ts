import {
  permissions,
  qrPairSchema,
  receiptSchema,
  snapshotSchema,
  units,
  type Camera,
  type Command,
  type Device,
  type Drill,
  type ExportKind,
  type Incident,
  type Inspection,
  type Language,
  type Metric,
  type Package,
  type Policy,
  type QRObservation,
  type QRPair,
  type Shift,
  type Snapshot,
  type Station,
  type Telemetry,
  type Worker,
} from './contract.ts';

const SESSION_KEY = 'fireguard.demo.session';

const isoAgo = (ms: number) => new Date(Date.now() - ms).toISOString();

const DEMO_CAMERA_SVG =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360">
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#19342f"/>
          <stop offset="100%" stop-color="#0f211e"/>
        </linearGradient>
      </defs>
      <rect width="640" height="360" fill="url(#bg)"/>
      <path d="M0 290 L640 290" stroke="#2c534b" stroke-width="2"/>
      <rect x="44" y="68" width="120" height="190" rx="6" fill="#20403a" stroke="#315d54"/>
      <rect x="488" y="84" width="110" height="175" rx="6" fill="#20403a" stroke="#315d54"/>
      <ellipse cx="320" cy="300" rx="68" ry="14" fill="#091512" opacity="0.6"/>
      <rect x="275" y="138" width="90" height="110" rx="16" fill="#d9822b"/>
      <rect x="285" y="144" width="70" height="96" rx="10" fill="#e89b3c" opacity="0.85"/>
      <rect x="282" y="246" width="32" height="54" rx="6" fill="#264741"/>
      <rect x="326" y="246" width="32" height="54" rx="6" fill="#264741"/>
      <circle cx="320" cy="108" r="24" fill="#d8b494"/>
      <path d="M292 104 Q320 68 348 104 Z" fill="#f3b63a"/>
      <rect x="290" y="101" width="60" height="7" rx="3" fill="#e69e1f"/>
      <rect x="242" y="148" width="30" height="62" rx="10" fill="#295249"/>
      <rect x="368" y="148" width="30" height="62" rx="10" fill="#295249"/>
      <circle cx="257" cy="214" r="10" fill="#218a74"/>
      <circle cx="383" cy="214" r="10" fill="#218a74"/>
      <text x="20" y="34" fill="#9bc7bb" font-family="ui-monospace, monospace" font-size="13">CAM-PPE-01 · MANDATORY PPE CHECK · LIVE STREAM</text>
    </svg>`
  );

type DemoAccount = {
  username: string;
  passwords: string[];
  actor_id: string;
  alias: string;
  role: Snapshot['session']['role'];
  worker_id: string | null;
};

const accounts: DemoAccount[] = [
  {
    username: 'supervisor',
    passwords: ['FireGuard@2026!'],
    actor_id: 'usr-sup-01',
    alias: 'Site Supervisor',
    role: 'supervisor',
    worker_id: null,
  },
  {
    username: 'worker01',
    passwords: ['WorkerPass@001', 'EmployeePass@001'],
    actor_id: 'usr-emp-01',
    alias: 'Arun Kumar',
    role: 'worker',
    worker_id: 'emp-001',
  },
  {
    username: 'emp01',
    passwords: ['EmployeePass@001', 'WorkerPass@001'],
    actor_id: 'usr-emp-01',
    alias: 'Arun Kumar',
    role: 'worker',
    worker_id: 'emp-001',
  },
  {
    username: 'worker02',
    passwords: ['WorkerPass@002', 'EmployeePass@002'],
    actor_id: 'usr-emp-02',
    alias: 'Priya Devi',
    role: 'worker',
    worker_id: 'emp-002',
  },
  {
    username: 'emp02',
    passwords: ['EmployeePass@002', 'WorkerPass@002'],
    actor_id: 'usr-emp-02',
    alias: 'Priya Devi',
    role: 'worker',
    worker_id: 'emp-002',
  },
];

type DemoState = {
  cursor: number;
  policy: Policy;
  workers: Worker[];
  shifts: Shift[];
  inspections: Inspection[];
  incidents: Incident[];
  drills: Drill[];
  stations: (Station & { token: string })[];
  packages: (Package & { token: string })[];
  qr_observations: QRObservation[];
  devices: Device[];
  audit: Snapshot['audit'];
  resolutions: Map<string, { package_id: string; station_id: string; expires_at: string }>;
};

const defaultChecklistLabels = [
  'Helmet, gloves, and safety boots worn properly?',
  'Workstation clear of flammable material and spills?',
  'Emergency exit path unobstructed?',
  'Pre-shift safety briefing completed?',
];

function createInitialState(): DemoState {
  const policy: Policy = {
    version: 'v1.2',
    items: defaultChecklistLabels.map((label, idx) => ({
      id: `chk-${idx + 1}`,
      label,
    })),
  };

  const workers: Worker[] = [
    { id: 'emp-001', alias: 'Arun Kumar', active: true, language: 'en', registered_at: isoAgo(25 * 86400_000) },
    { id: 'emp-002', alias: 'Priya Devi', active: true, language: 'ta', registered_at: isoAgo(22 * 86400_000) },
    { id: 'emp-003', alias: 'Ramesh Yadav', active: true, language: 'hi', registered_at: isoAgo(18 * 86400_000) },
    { id: 'emp-004', alias: 'Lakshmi Narayana', active: true, language: 'te', registered_at: isoAgo(14 * 86400_000) },
    { id: 'emp-005', alias: 'Kiran Gowda', active: true, language: 'kn', registered_at: isoAgo(10 * 86400_000) },
    { id: 'emp-006', alias: 'Meena Krishnan', active: false, language: 'ta', registered_at: isoAgo(40 * 86400_000) },
  ];

  const makeChecklist = (answeredCount: number, answeredAgoMs: number): Shift['checklist'] =>
    policy.items.map((item, idx) => ({
      item_id: item.id,
      label: item.label,
      answer: idx < answeredCount ? 'yes' : 'pending',
      answered_at: idx < answeredCount ? isoAgo(answeredAgoMs - idx * 45_000) : null,
    }));

  const shifts: Shift[] = [
    {
      id: 'sh-101',
      worker_id: 'emp-001',
      opened_at: isoAgo(95 * 60_000),
      closed_at: null,
      policy_version: policy.version,
      checklist: makeChecklist(2, 88 * 60_000),
    },
    {
      id: 'sh-102',
      worker_id: 'emp-002',
      opened_at: isoAgo(85 * 60_000),
      closed_at: null,
      policy_version: policy.version,
      checklist: makeChecklist(1, 79 * 60_000),
    },
    {
      id: 'sh-103',
      worker_id: 'emp-003',
      opened_at: isoAgo(110 * 60_000),
      closed_at: null,
      policy_version: policy.version,
      checklist: makeChecklist(4, 102 * 60_000),
    },
    {
      id: 'sh-104',
      worker_id: 'emp-004',
      opened_at: isoAgo(90 * 60_000),
      closed_at: null,
      policy_version: policy.version,
      checklist: makeChecklist(4, 83 * 60_000),
    },
    {
      id: 'sh-105',
      worker_id: 'emp-005',
      opened_at: isoAgo(75 * 60_000),
      closed_at: null,
      policy_version: policy.version,
      checklist: makeChecklist(3, 68 * 60_000),
    },
    {
      id: 'sh-094',
      worker_id: 'emp-001',
      opened_at: isoAgo(26 * 3600_000),
      closed_at: isoAgo(18 * 3600_000),
      policy_version: policy.version,
      checklist: makeChecklist(4, 25 * 3600_000),
    },
    {
      id: 'sh-095',
      worker_id: 'emp-002',
      opened_at: isoAgo(26 * 3600_000),
      closed_at: isoAgo(18 * 3600_000),
      policy_version: policy.version,
      checklist: makeChecklist(4, 25 * 3600_000),
    },
  ];

  const inspections: Inspection[] = [
    {
      id: 'ins-201',
      shift_id: 'sh-101',
      camera_id: 'cam-ppe-01',
      consent: true,
      status: 'active',
      method: 'camera',
      observed_at: isoAgo(15_000),
      model_version: 'yolov8n-ppe-v2.1',
      quality: 'valid',
      observations: [
        { label: 'hardhat', score: 0.94, quality: 'valid', box: [0.43, 0.21, 0.14, 0.14] },
        { label: 'safety_vest', score: 0.92, quality: 'valid', box: [0.42, 0.38, 0.16, 0.31] },
        { label: 'gloves', score: 0.89, quality: 'valid', box: [0.38, 0.56, 0.06, 0.08] },
      ],
      decision: 'pending',
      reviewed_by: null,
      reason: null,
      reviewed_at: null,
    },
    {
      id: 'ins-202',
      shift_id: 'sh-102',
      camera_id: 'cam-ppe-01',
      consent: true,
      status: 'completed',
      method: 'camera',
      observed_at: isoAgo(65 * 60_000),
      model_version: 'yolov8n-ppe-v2.1',
      quality: 'valid',
      observations: [
        { label: 'hardhat', score: 0.96, quality: 'valid', box: [0.43, 0.21, 0.14, 0.14] },
        { label: 'safety_vest', score: 0.91, quality: 'valid', box: [0.42, 0.38, 0.16, 0.31] },
      ],
      decision: 'observed',
      reviewed_by: 'Site Supervisor',
      reason: 'All required PPE clearly visible before shift start.',
      reviewed_at: isoAgo(62 * 60_000),
    },
    {
      id: 'ins-203',
      shift_id: 'sh-103',
      camera_id: null,
      consent: false,
      status: 'completed',
      method: 'manual',
      observed_at: isoAgo(95 * 60_000),
      model_version: null,
      quality: 'valid',
      observations: [],
      decision: 'manual_review',
      reviewed_by: 'Site Supervisor',
      reason: 'Verified helmet, gloves, and boots manually at kiosk check-in.',
      reviewed_at: isoAgo(92 * 60_000),
    },
  ];

  const incidents: Incident[] = [
    {
      id: 'inc-401',
      title: 'Guard rail vibration near Bay 2',
      description: 'Side safety barrier bolts feel slightly loose near packaging conveyor.',
      kind: 'worker_concern',
      source: 'live',
      status: 'open',
      owner: null,
      reference_id: 'emp-001',
      created_at: isoAgo(42 * 60_000),
      updated_at: isoAgo(42 * 60_000),
      notes: [],
    },
    {
      id: 'inc-402',
      title: 'Spare gloves bin running low at Station A',
      description: 'Large size safety gloves box almost empty for afternoon team.',
      kind: 'worker_concern',
      source: 'live',
      status: 'acknowledged',
      owner: 'Site Supervisor',
      reference_id: 'emp-002',
      created_at: isoAgo(125 * 60_000),
      updated_at: isoAgo(110 * 60_000),
      notes: [{ at: isoAgo(110 * 60_000), actor: 'Site Supervisor', note: 'Restock crate dispatched from store.' }],
    },
    {
      id: 'inc-403',
      title: 'Safety visor fogging near steam line',
      description: 'Requested anti-fog wipe pack at Assembly Station B.',
      kind: 'ppe',
      source: 'live',
      status: 'resolved',
      owner: 'Site Supervisor',
      reference_id: 'emp-003',
      created_at: isoAgo(6 * 3600_000),
      updated_at: isoAgo(5 * 3600_000),
      notes: [
        { at: isoAgo(5 * 3600_000), actor: 'Site Supervisor', note: 'Anti-fog station installed.' },
      ],
    },
  ];

  const drills: Drill[] = [
    {
      id: 'dr-301',
      title: 'Afternoon Evacuation Readiness Drill',
      status: 'active',
      started_at: isoAgo(18 * 60_000),
      closed_at: null,
      close_note: null,
      count: null,
      roster: [
        {
          worker_id: 'emp-001',
          alias: 'Arun Kumar',
          confirmed_at: isoAgo(14 * 60_000),
          method: 'badge',
          confirmed_by: 'muster-01',
          reason: null,
        },
        {
          worker_id: 'emp-003',
          alias: 'Ramesh Yadav',
          confirmed_at: isoAgo(12 * 60_000),
          method: 'badge',
          confirmed_by: 'muster-01',
          reason: null,
        },
        {
          worker_id: 'emp-004',
          alias: 'Lakshmi Narayana',
          confirmed_at: isoAgo(11 * 60_000),
          method: 'badge',
          confirmed_by: 'muster-01',
          reason: null,
        },
        {
          worker_id: 'emp-002',
          alias: 'Priya Devi',
          confirmed_at: null,
          method: null,
          confirmed_by: null,
          reason: null,
        },
        {
          worker_id: 'emp-005',
          alias: 'Kiran Gowda',
          confirmed_at: null,
          method: null,
          confirmed_by: null,
          reason: null,
        },
      ],
    },
    {
      id: 'dr-298',
      title: 'Weekly Fire Muster Practice',
      status: 'closed',
      started_at: isoAgo(5 * 86400_000),
      closed_at: isoAgo(5 * 86400_000 - 15 * 60_000),
      close_note: 'All 5 active personnel accounted for cleanly at assembly point.',
      count: null,
      roster: [
        {
          worker_id: 'emp-001',
          alias: 'Arun Kumar',
          confirmed_at: isoAgo(5 * 86400_000 - 3 * 60_000),
          method: 'badge',
          confirmed_by: 'muster-01',
          reason: null,
        },
      ],
    },
  ];

  const stations: (Station & { token: string })[] = [
    { id: 'st-a', label: 'Station A · Assembly Bay', active: true, token: 'FG-ST-A01' },
    { id: 'st-b', label: 'Station B · Packing Line', active: true, token: 'FG-ST-B01' },
    { id: 'st-c', label: 'Station C · Dispatch Gate', active: true, token: 'FG-ST-C01' },
  ];

  const packages: (Package & { token: string })[] = [
    { id: 'pkg-1', display_id: 'PKG-001', active: true, assigned_station_id: 'st-a', revision: 1, registered_at: isoAgo(20 * 86400_000), token: 'FG-PKG-001' },
    { id: 'pkg-2', display_id: 'PKG-002', active: true, assigned_station_id: 'st-b', revision: 1, registered_at: isoAgo(18 * 86400_000), token: 'FG-PKG-002' },
    { id: 'pkg-3', display_id: 'PKG-003', active: true, assigned_station_id: 'st-c', revision: 1, registered_at: isoAgo(15 * 86400_000), token: 'FG-PKG-003' },
    { id: 'pkg-4', display_id: 'PKG-004', active: true, assigned_station_id: 'st-a', revision: 2, registered_at: isoAgo(10 * 86400_000), token: 'FG-PKG-004' },
  ];

  const qr_observations: QRObservation[] = [
    {
      id: 'qro-501',
      event_id: 'evt-qr-501',
      package_id: 'pkg-1',
      station_id: 'st-a',
      actor: 'Site Supervisor',
      observed_at: isoAgo(55 * 60_000),
      outcome: 'recorded',
      reviewed_by: null,
      reviewed_at: null,
      review_note: null,
    },
    {
      id: 'qro-502',
      event_id: 'evt-qr-502',
      package_id: 'pkg-2',
      station_id: 'st-a',
      actor: 'Site Supervisor',
      observed_at: isoAgo(24 * 60_000),
      outcome: 'needs_review',
      reviewed_by: null,
      reviewed_at: null,
      review_note: null,
    },
    {
      id: 'qro-503',
      event_id: 'evt-qr-503',
      package_id: 'pkg-3',
      station_id: 'st-c',
      actor: 'Site Supervisor',
      observed_at: isoAgo(18 * 60_000),
      outcome: 'recorded',
      reviewed_by: null,
      reviewed_at: null,
      review_note: null,
    },
  ];

  const devices: Device[] = [
    {
      id: 'kiosk-01',
      name: 'Employee Check-in Kiosk',
      kind: 'worker',
      reported_status: 'online',
      last_seen: isoAgo(4000),
      firmware: 'fg-esp32-2.0.4',
      sample_quality: 'valid',
      last_sample_at: isoAgo(4000),
      ip: '192.168.1.41',
    },
    {
      id: 'eco-01',
      name: 'Main Floor Air Station',
      kind: 'environment',
      reported_status: 'online',
      last_seen: isoAgo(3000),
      firmware: 'fg-esp32-2.0.4',
      sample_quality: 'valid',
      last_sample_at: isoAgo(3000),
      ip: '192.168.1.42',
    },
    {
      id: 'eco-02',
      name: 'Packaging Bay Air Station',
      kind: 'environment',
      reported_status: 'online',
      last_seen: isoAgo(5000),
      firmware: 'fg-esp32-2.0.4',
      sample_quality: 'valid',
      last_sample_at: isoAgo(5000),
      ip: '192.168.1.43',
    },
    {
      id: 'muster-01',
      name: 'Assembly Point Muster Kiosk',
      kind: 'muster',
      reported_status: 'online',
      last_seen: isoAgo(4000),
      firmware: 'fg-esp32-2.0.4',
      sample_quality: 'valid',
      last_sample_at: isoAgo(4000),
      ip: '192.168.1.44',
    },
    {
      id: 'cam-ppe-01',
      name: 'PPE Inspection Camera (Phone A)',
      kind: 'camera',
      reported_status: 'online',
      last_seen: isoAgo(2000),
      firmware: 'vision-2.0',
      sample_quality: 'valid',
      last_sample_at: isoAgo(2000),
      ip: '192.168.1.51',
    },
    {
      id: 'qr-scan-01',
      name: 'Workstation QR Scanner (Phone B)',
      kind: 'scanner',
      reported_status: 'online',
      last_seen: isoAgo(3000),
      firmware: 'pwa-jsqr-2.0',
      sample_quality: 'valid',
      last_sample_at: isoAgo(3000),
      ip: '192.168.1.52',
    },
  ];

  const audit: Snapshot['audit'] = [
    {
      id: 'aud-1',
      at: isoAgo(95 * 60_000),
      actor: 'kiosk-01',
      action: 'shift.open',
      entity: 'shift',
      entity_id: 'sh-101',
      event_id: 'evt-kiosk-101',
      description: 'Arun Kumar checked in via RFID badge.',
    },
    {
      id: 'aud-2',
      at: isoAgo(85 * 60_000),
      actor: 'kiosk-01',
      action: 'shift.open',
      entity: 'shift',
      entity_id: 'sh-102',
      event_id: 'evt-kiosk-102',
      description: 'Priya Devi checked in via RFID badge.',
    },
    {
      id: 'aud-3',
      at: isoAgo(62 * 60_000),
      actor: 'Site Supervisor',
      action: 'inspection.review',
      entity: 'inspection',
      entity_id: 'ins-202',
      event_id: 'evt-ins-202',
      description: 'Confirmed observed PPE inspection for Priya Devi.',
    },
    {
      id: 'aud-4',
      at: isoAgo(42 * 60_000),
      actor: 'Arun Kumar',
      action: 'incident.create',
      entity: 'incident',
      entity_id: 'inc-401',
      event_id: 'evt-inc-401',
      description: 'Reported safety concern: Guard rail vibration near Bay 2.',
    },
    {
      id: 'aud-5',
      at: isoAgo(24 * 60_000),
      actor: 'Site Supervisor',
      action: 'qr.observe',
      entity: 'qr_observation',
      entity_id: 'qro-502',
      event_id: 'evt-qr-502',
      description: 'Flagged station discrepancy on PKG-002 (observed at Station A).',
    },
    {
      id: 'aud-6',
      at: isoAgo(18 * 60_000),
      actor: 'Site Supervisor',
      action: 'drill.start',
      entity: 'drill',
      entity_id: 'dr-301',
      event_id: 'evt-dr-301',
      description: 'Started Afternoon Evacuation Readiness Drill with 5 active employees.',
    },
  ];

  return {
    cursor: 100,
    policy,
    workers,
    shifts,
    inspections,
    incidents,
    drills,
    stations,
    packages,
    qr_observations,
    devices,
    audit,
    resolutions: new Map(),
  };
}

const state: DemoState = createInitialState();

function freshDevices(): Device[] {
  return state.devices.map((d) => ({
    ...d,
    last_seen: isoAgo(3000),
    last_sample_at: isoAgo(3000),
  }));
}

function buildTelemetry(hours: number): Telemetry[] {
  const stepMs = hours <= 1 ? 12_000 : hours <= 6 ? 120_000 : 600_000;
  const totalPoints = Math.min(200, Math.floor((hours * 3600_000) / stepMs));
  const out: Telemetry[] = [];
  const metricsToEmit: readonly Metric[] = ['pm1', 'pm25', 'pm10', 'temperature', 'humidity'];
  const bases: Record<string, Record<Metric, [number, number]>> = {
    'eco-01': {
      pm1: [9.5, 1.4],
      pm25: [16.2, 2.6],
      pm10: [24.8, 3.8],
      temperature: [27.4, 0.7],
      humidity: [54.0, 2.5],
      sound_amplitude: [0, 0],
    },
    'eco-02': {
      pm1: [11.2, 1.8],
      pm25: [18.9, 3.1],
      pm10: [28.4, 4.1],
      temperature: [28.1, 0.8],
      humidity: [51.5, 2.2],
      sound_amplitude: [0, 0],
    },
  };

  const endMs = Date.now() - 3000;
  for (const node of ['eco-01', 'eco-02']) {
    for (let i = totalPoints; i >= 0; i--) {
      const tMs = endMs - i * stepMs;
      const obs = new Date(tMs).toISOString();
      const wave = Math.sin(i * 0.27) * 0.65 + Math.cos(i * 0.13) * 0.35;
      for (const m of metricsToEmit) {
        const [mid, amp] = bases[node][m];
        const val = Number((mid + wave * amp).toFixed(1));
        out.push({
          id: `tel-${node}-${m}-${i}`,
          node_id: node,
          metric: m,
          value: val,
          unit: units[m],
          quality: 'valid',
          source: 'live',
          observed_at: obs,
          received_at: obs,
        });
      }
    }
  }
  return out;
}

function activeAccount(): DemoAccount | null {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    return accounts.find((a) => a.actor_id === raw) ?? null;
  } catch {
    return null;
  }
}

export const demoRuntime = {
  signIn(username: string, password: string): void {
    const norm = username.trim().toLowerCase();
    const acct = accounts.find((a) => a.username === norm && a.passwords.includes(password));
    if (!acct) {
      throw new Error('Invalid username or password.');
    }
    try {
      sessionStorage.setItem(SESSION_KEY, acct.actor_id);
    } catch {
      // Ignore private mode restrictions.
    }
  },

  signOut(): void {
    try {
      sessionStorage.removeItem(SESSION_KEY);
    } catch {
      // Ignore private mode restrictions.
    }
  },

  readSnapshot(hours: number): Snapshot {
    const acct = activeAccount();
    if (!acct) {
      const err = new Error('Sign in required.') as Error & { status?: number };
      err.status = 401;
      throw err;
    }

    const nowIso = new Date().toISOString();
    const fromIso = isoAgo(hours * 3600_000);
    const telemetry = buildTelemetry(hours);
    const isEmployee = acct.role === 'worker';
    const wid = acct.worker_id;
    const ownShiftIds = new Set(state.shifts.filter((s) => s.worker_id === wid).map((s) => s.id));

    const activePpe = state.inspections.find(
      (i) => i.status === 'active' && i.camera_id === 'cam-ppe-01'
    );
    const cameras: Camera[] = [
      {
        id: 'cam-ppe-01',
        name: 'PPE Inspection Camera (Phone A)',
        purpose: 'ppe',
        status: 'online',
        last_seen: isoAgo(2000),
        frame_path: activePpe ? DEMO_CAMERA_SVG : null,
        frame_at: activePpe ? activePpe.observed_at : isoAgo(2000),
        frame_width: 640,
        frame_height: 360,
        inspection_id: activePpe?.id ?? null,
        drill_id: null,
        model_version: 'yolov8n-ppe-v2.1',
      },
    ];

    const grantedPerms = isEmployee
      ? (['shifts.write', 'inspections.write', 'incidents.write'] as Snapshot['session']['permissions'])
      : ([...permissions] as Snapshot['session']['permissions']);

    const drillsForScope = isEmployee
      ? state.drills.map((dr) => ({
          ...dr,
          count: null,
          roster: dr.roster.filter((r) => r.worker_id === wid),
        }))
      : state.drills.map((dr) => ({
          ...dr,
          count: dr.count ? { ...dr.count, observed_at: isoAgo(8000) } : null,
        }));

    return snapshotSchema.parse({
      schema_version: 1,
      snapshot_at: nowIso,
      cursor: `demo-${state.cursor}`,
      session: {
        actor_id: acct.actor_id,
        alias: acct.alias,
        role: acct.role,
        worker_id: acct.worker_id,
        permissions: grantedPerms,
      },
      workers: isEmployee ? state.workers.filter((w) => w.id === wid) : state.workers,
      shifts: isEmployee ? state.shifts.filter((s) => s.worker_id === wid) : state.shifts,
      inspections: isEmployee
        ? state.inspections.filter((i) => ownShiftIds.has(i.shift_id))
        : state.inspections,
      cameras: isEmployee ? [] : cameras,
      devices: isEmployee ? [] : freshDevices(),
      telemetry,
      telemetry_window: { from: fromIso, to: nowIso, complete: true },
      drills: drillsForScope,
      stations: isEmployee ? [] : state.stations.map(({ token: _t, ...rest }) => rest),
      packages: isEmployee ? [] : state.packages.map(({ token: _t, ...rest }) => rest),
      qr_observations: isEmployee ? [] : state.qr_observations,
      incidents: isEmployee
        ? state.incidents.filter((i) => i.reference_id === wid || i.reference_id === acct.actor_id)
        : state.incidents,
      audit: isEmployee ? [] : state.audit,
      audit_complete: true,
      policy: state.policy,
    });
  },

  resolveQR(packageToken: string, stationToken: string): QRPair {
    const pkg = state.packages.find((p) => p.token === packageToken && p.active);
    if (!pkg) throw new Error('Unknown or retired package QR token.');
    const st = state.stations.find((s) => s.token === stationToken && s.active);
    if (!st) throw new Error('Unknown or inactive workstation QR token.');
    const assigned = state.stations.find((s) => s.id === pkg.assigned_station_id);
    const id = `res-${Date.now()}`;
    const expires_at = new Date(Date.now() + 10 * 60_000).toISOString();
    state.resolutions.set(id, { package_id: pkg.id, station_id: st.id, expires_at });
    return qrPairSchema.parse({
      resolution_id: id,
      package_id: pkg.id,
      package_display_id: pkg.display_id,
      assigned_station_label: assigned?.label ?? pkg.assigned_station_id,
      station_id: st.id,
      station_label: st.label,
      matches: pkg.assigned_station_id === st.id,
      expires_at,
    });
  },

  submitCommand(cmd: Command, eventId: string) {
    const acct = activeAccount();
    if (!acct) throw new Error('Sign in required.');
    const nowIso = new Date().toISOString();
    const entity = cmd.type.split('.')[0];
    let recordId = '';
    const status = 'recorded';
    let message = 'Saved successfully.';

    const addAudit = (action: string, eName: string, rId: string, desc: string) => {
      state.audit.unshift({
        id: `aud-${Date.now()}`,
        at: nowIso,
        actor: acct.alias,
        action,
        entity: eName,
        entity_id: rId,
        event_id: eventId,
        description: desc,
      });
    };

    switch (cmd.type) {
      case 'worker.enroll': {
        recordId = `emp-${String(state.workers.length + 1).padStart(3, '0')}`;
        state.workers.push({
          id: recordId,
          alias: cmd.alias,
          active: true,
          language: cmd.language as Language,
          registered_at: nowIso,
        });
        addAudit(cmd.type, 'worker', recordId, `Enrolled ${cmd.alias}.`);
        message = `${cmd.alias} enrolled.`;
        break;
      }
      case 'worker.update': {
        const w = state.workers.find((x) => x.id === cmd.worker_id);
        if (!w) throw new Error('Employee not found.');
        w.alias = cmd.alias;
        w.language = cmd.language;
        w.active = cmd.active;
        recordId = w.id;
        addAudit(cmd.type, 'worker', w.id, `Updated profile for ${w.alias}.`);
        message = `Updated ${w.alias}.`;
        break;
      }
      case 'worker.account': {
        recordId = cmd.worker_id;
        addAudit(cmd.type, 'user', cmd.worker_id, `Created portal login ${cmd.username}.`);
        message = `Portal account ${cmd.username} ready.`;
        break;
      }
      case 'user.create': {
        recordId = `usr-${Date.now()}`;
        addAudit(cmd.type, 'user', recordId, `Provisioned staff account ${cmd.username} (${cmd.role}).`);
        message = `Staff account ${cmd.username} created.`;
        break;
      }
      case 'policy.set': {
        const labels = cmd.items_text
          .split('\n')
          .map((l) => l.trim())
          .filter(Boolean);
        if (!labels.length) throw new Error('Enter at least one checklist question.');
        state.policy = {
          version: cmd.version,
          items: labels.map((label, idx) => ({ id: `chk-${idx + 1}`, label })),
        };
        recordId = cmd.version;
        addAudit(cmd.type, 'policy', recordId, `Published checklist policy ${cmd.version}.`);
        message = `Policy ${cmd.version} updated.`;
        break;
      }
      case 'shift.open': {
        recordId = `sh-${Date.now().toString().slice(-4)}`;
        state.shifts.unshift({
          id: recordId,
          worker_id: cmd.worker_id,
          opened_at: nowIso,
          closed_at: null,
          policy_version: state.policy.version,
          checklist: state.policy.items.map((it) => ({
            item_id: it.id,
            label: it.label,
            answer: 'pending',
            answered_at: null,
          })),
        });
        addAudit(cmd.type, 'shift', recordId, `Opened shift ${recordId}.`);
        message = 'Shift opened.';
        break;
      }
      case 'shift.close': {
        const sh = state.shifts.find((x) => x.id === cmd.shift_id);
        if (!sh) throw new Error('Shift not found.');
        sh.closed_at = nowIso;
        recordId = sh.id;
        addAudit(cmd.type, 'shift', sh.id, `Closed shift: ${cmd.reason}`);
        message = 'Shift closed.';
        break;
      }
      case 'checklist.answer': {
        const sh = state.shifts.find((x) => x.id === cmd.shift_id);
        const item = sh?.checklist.find((i) => i.item_id === cmd.item_id);
        if (!sh || !item) throw new Error('Checklist item not found.');
        item.answer = cmd.answer;
        item.answered_at = nowIso;
        recordId = sh.id;
        addAudit(cmd.type, 'shift', sh.id, `Answered "${item.label}" -> ${cmd.answer}.`);
        message = 'Checklist answer saved.';
        break;
      }
      case 'inspection.start': {
        recordId = `ins-${Date.now().toString().slice(-4)}`;
        state.inspections.unshift({
          id: recordId,
          shift_id: cmd.shift_id,
          camera_id: cmd.method === 'camera' ? 'cam-ppe-01' : null,
          consent: cmd.method === 'camera',
          status: 'active',
          method: cmd.method,
          observed_at: nowIso,
          model_version: cmd.method === 'camera' ? 'yolov8n-ppe-v2.1' : null,
          quality: 'valid',
          observations:
            cmd.method === 'camera'
              ? [
                  { label: 'hardhat', score: 0.94, quality: 'valid', box: [0.43, 0.21, 0.14, 0.14] },
                  { label: 'safety_vest', score: 0.91, quality: 'valid', box: [0.42, 0.38, 0.16, 0.31] },
                ]
              : [],
          decision: 'pending',
          reviewed_by: null,
          reason: null,
          reviewed_at: null,
        });
        addAudit(cmd.type, 'inspection', recordId, `Started ${cmd.method} inspection.`);
        message = 'Inspection started.';
        break;
      }
      case 'inspection.cancel': {
        const ins = state.inspections.find((i) => i.id === cmd.inspection_id);
        if (!ins) throw new Error('Inspection not found.');
        ins.status = 'cancelled';
        ins.reason = cmd.reason;
        recordId = ins.id;
        addAudit(cmd.type, 'inspection', ins.id, `Inspection cancelled: ${cmd.reason}`);
        message = 'Camera inspection stopped.';
        break;
      }
      case 'inspection.review': {
        const ins = state.inspections.find((i) => i.id === cmd.inspection_id);
        if (!ins) throw new Error('Inspection not found.');
        ins.decision = cmd.decision;
        ins.status = 'completed';
        ins.reason = cmd.reason;
        ins.reviewed_by = acct.alias;
        ins.reviewed_at = nowIso;
        recordId = ins.id;
        addAudit(cmd.type, 'inspection', ins.id, `Reviewed inspection -> ${cmd.decision}.`);
        message = 'Inspection review saved.';
        break;
      }
      case 'incident.create': {
        recordId = `inc-${Date.now().toString().slice(-4)}`;
        state.incidents.unshift({
          id: recordId,
          title: cmd.title,
          description: cmd.description,
          kind: cmd.kind,
          source: 'live',
          status: 'open',
          owner: null,
          reference_id: acct.worker_id ?? acct.actor_id,
          created_at: nowIso,
          updated_at: nowIso,
          notes: [],
        });
        addAudit(cmd.type, 'incident', recordId, `Reported: ${cmd.title}`);
        message = 'Safety concern reported.';
        break;
      }
      case 'incident.ack': {
        const inc = state.incidents.find((i) => i.id === cmd.incident_id);
        if (!inc) throw new Error('Incident not found.');
        inc.status = 'acknowledged';
        inc.owner = acct.alias;
        inc.updated_at = nowIso;
        inc.notes.push({ at: nowIso, actor: acct.alias, note: cmd.note });
        recordId = inc.id;
        addAudit(cmd.type, 'incident', inc.id, `Acknowledged incident ${inc.id}.`);
        message = 'Concern acknowledged.';
        break;
      }
      case 'incident.assign': {
        const inc = state.incidents.find((i) => i.id === cmd.incident_id);
        if (!inc) throw new Error('Incident not found.');
        inc.owner = cmd.owner;
        inc.updated_at = nowIso;
        inc.notes.push({ at: nowIso, actor: acct.alias, note: cmd.note });
        recordId = inc.id;
        addAudit(cmd.type, 'incident', inc.id, `Assigned ${inc.id} to ${cmd.owner}.`);
        message = 'Owner assigned.';
        break;
      }
      case 'incident.resolve': {
        const inc = state.incidents.find((i) => i.id === cmd.incident_id);
        if (!inc) throw new Error('Incident not found.');
        inc.status = 'resolved';
        inc.updated_at = nowIso;
        inc.notes.push({ at: nowIso, actor: acct.alias, note: cmd.note });
        recordId = inc.id;
        addAudit(cmd.type, 'incident', inc.id, `Resolved incident ${inc.id}.`);
        message = 'Concern resolved.';
        break;
      }
      case 'drill.start': {
        recordId = `dr-${Date.now().toString().slice(-4)}`;
        const openWorkers = new Set(state.shifts.filter((s) => !s.closed_at).map((s) => s.worker_id));
        const roster = [...openWorkers].map((wid) => ({
          worker_id: wid,
          alias: state.workers.find((w) => w.id === wid)?.alias ?? wid,
          confirmed_at: null,
          method: null,
          confirmed_by: null,
          reason: null,
        }));
        state.drills.unshift({
          id: recordId,
          title: cmd.title,
          status: 'active',
          started_at: nowIso,
          closed_at: null,
          close_note: null,
          count: null,
          roster,
        });
        addAudit(cmd.type, 'drill', recordId, `Started drill "${cmd.title}".`);
        message = 'Drill started.';
        break;
      }
      case 'drill.confirm': {
        const dr = state.drills.find((d) => d.id === cmd.drill_id);
        const member = dr?.roster.find((r) => r.worker_id === cmd.worker_id);
        if (!dr || !member) throw new Error('Roster entry not found.');
        member.confirmed_at = nowIso;
        member.method = 'manual';
        member.confirmed_by = acct.alias;
        member.reason = cmd.reason;
        recordId = dr.id;
        addAudit(cmd.type, 'drill', dr.id, `Manually confirmed ${member.alias}.`);
        message = `${member.alias} confirmed.`;
        break;
      }
      case 'drill.close': {
        const dr = state.drills.find((d) => d.id === cmd.drill_id);
        if (!dr) throw new Error('Drill not found.');
        dr.status = 'closed';
        dr.closed_at = nowIso;
        dr.close_note = cmd.note;
        recordId = dr.id;
        addAudit(cmd.type, 'drill', dr.id, `Closed drill: ${cmd.note}`);
        message = 'Drill closed.';
        break;
      }
      case 'station.register': {
        recordId = `st-${Date.now().toString().slice(-4)}`;
        state.stations.push({ id: recordId, label: cmd.label, active: true, token: cmd.token });
        addAudit(cmd.type, 'station', recordId, `Registered workstation ${cmd.label}.`);
        message = 'Workstation registered.';
        break;
      }
      case 'station.toggle': {
        const st = state.stations.find((s) => s.id === cmd.station_id);
        if (!st) throw new Error('Station not found.');
        st.active = cmd.active;
        recordId = st.id;
        addAudit(cmd.type, 'station', st.id, `${cmd.active ? 'Activated' : 'Deactivated'} ${st.label}.`);
        message = 'Workstation updated.';
        break;
      }
      case 'package.register': {
        recordId = `pkg-${Date.now().toString().slice(-4)}`;
        state.packages.push({
          id: recordId,
          display_id: cmd.display_id,
          active: true,
          assigned_station_id: cmd.assigned_station_id,
          revision: 1,
          registered_at: nowIso,
          token: cmd.token,
        });
        addAudit(cmd.type, 'package', recordId, `Registered package ${cmd.display_id}.`);
        message = 'Package registered.';
        break;
      }
      case 'package.toggle': {
        const pk = state.packages.find((p) => p.id === cmd.package_id);
        if (!pk) throw new Error('Package not found.');
        pk.active = cmd.active;
        recordId = pk.id;
        addAudit(cmd.type, 'package', pk.id, `${cmd.active ? 'Reactivated' : 'Retired'} ${pk.display_id}.`);
        message = 'Package updated.';
        break;
      }
      case 'package.correct': {
        const pk = state.packages.find((p) => p.id === cmd.package_id);
        if (!pk) throw new Error('Package not found.');
        pk.assigned_station_id = cmd.station_id;
        pk.revision += 1;
        recordId = pk.id;
        addAudit(cmd.type, 'package', pk.id, `Reassigned ${pk.display_id}: ${cmd.reason}`);
        message = 'Assignment corrected.';
        break;
      }
      case 'qr.observe': {
        const res = state.resolutions.get(cmd.resolution_id);
        if (!res) throw new Error('Resolution expired or not found.');
        const pk = state.packages.find((p) => p.id === res.package_id);
        const matches = pk?.assigned_station_id === res.station_id;
        recordId = `qro-${Date.now().toString().slice(-4)}`;
        state.qr_observations.unshift({
          id: recordId,
          event_id: eventId,
          package_id: res.package_id,
          station_id: res.station_id,
          outcome: matches ? 'recorded' : 'needs_review',
          actor: acct.alias,
          observed_at: nowIso,
          reviewed_by: null,
          reviewed_at: null,
          review_note: null,
        });
        state.resolutions.delete(cmd.resolution_id);
        addAudit(cmd.type, 'qr_observation', recordId, `QR scan recorded (${matches ? 'match' : 'discrepancy'}).`);
        message = matches ? 'QR observation recorded.' : 'Discrepancy flagged for review.';
        break;
      }
      case 'qr.review': {
        const ob = state.qr_observations.find((o) => o.id === cmd.observation_id);
        if (!ob) throw new Error('Observation not found.');
        ob.reviewed_by = acct.alias;
        ob.reviewed_at = nowIso;
        ob.review_note = `${cmd.decision.replaceAll('_', ' ')}: ${cmd.note}`;
        if (cmd.decision === 'accept_observation') ob.outcome = 'recorded';
        recordId = ob.id;
        addAudit(cmd.type, 'qr_observation', ob.id, `Reviewed discrepancy ${ob.id}.`);
        message = 'Review recorded.';
        break;
      }
      case 'device.update': {
        const dev = state.devices.find((d) => d.id === cmd.device_id);
        if (!dev) throw new Error('Device not found.');
        dev.name = cmd.name;
        recordId = dev.id;
        addAudit(cmd.type, 'device', dev.id, `Renamed device to ${cmd.name}.`);
        message = 'Device renamed.';
        break;
      }
      case 'device.reconnect': {
        const dev = state.devices.find((d) => d.id === cmd.device_id);
        if (!dev) throw new Error('Device not found.');
        dev.last_seen = nowIso;
        recordId = dev.id;
        addAudit(cmd.type, 'device', dev.id, `Queued reconnect ping for ${dev.name}.`);
        message = 'Reconnect ping sent.';
        break;
      }
    }

    state.cursor += 1;
    return receiptSchema.parse({
      event_id: eventId,
      status,
      entity,
      record_id: recordId,
      committed_at: nowIso,
      message,
    });
  },

  exportCSV(kind: ExportKind): Blob {
    const snap = this.readSnapshot(24);
    const listMap: Record<ExportKind, Record<string, unknown>[]> = {
      workers: snap.workers,
      environment: snap.telemetry,
      drills: snap.drills,
      qr: snap.qr_observations,
      incidents: snap.incidents,
      audit: snap.audit,
    };
    const rows = listMap[kind] ?? [];
    const keys = [...new Set(rows.flatMap((r) => Object.keys(r)))];
    const header = keys.join(',');
    const body = rows
      .map((r) =>
        keys
          .map((k) => {
            const raw = r[k];
            const str = typeof raw === 'object' && raw !== null ? JSON.stringify(raw) : String(raw ?? '');
            return `"${str.replaceAll('"', '""')}"`;
          })
          .join(',')
      )
      .join('\n');
    return new Blob([`${header}\n${body}`], { type: 'text/csv;charset=utf-8' });
  },
};
