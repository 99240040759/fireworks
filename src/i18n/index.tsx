import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { Languages } from 'lucide-react';
import { languages, type Language } from '../data/contract';
import { useToast } from '@/components/Toast';

export const languageOptions: { code: Language; native: string; english: string }[] = [
  { code: 'en', native: 'English', english: 'English' },
  { code: 'hi', native: 'हिन्दी', english: 'Hindi' },
  { code: 'ta', native: 'தமிழ்', english: 'Tamil' },
  { code: 'te', native: 'తెలుగు', english: 'Telugu' },
  { code: 'kn', native: 'ಕನ್ನಡ', english: 'Kannada' },
];

type TranslationDict = {
  // Shell & Common
  opsConsole: string;
  empPortal: string;
  empPortalShort: string;
  personalPortal: string;
  staffOpsLabel: string;
  skipToContent: string;
  languageLabel: string;
  signIn: string;
  signOut: string;
  signingIn: string;
  username: string;
  password: string;
  apiUrl: string;
  hideApiUrl: string;
  saveApiUrl: string;
  apiUrlPlaceholder: string;
  saveConnect: string;
  done: string;
  refreshRecords: string;
  connectionSettings: string;
  serverConnection: string;
  serverConnectionDesc: string;
  connected: string;
  apiConnected: string;
  connecting: string;
  offline: string;
  apiReady: string;
  notConfigured: string;
  notConnected: string;
  lastSync: string;
  notSignedIn: string;
  accountRequired: string;
  noDataFound: (what: string) => string;
  retrieving: (what: string) => string;
  noDataRecorded: (what: string) => string;
  connectBackendHint: string;

  // Navigation
  navGroupWorkspace: string;
  navGroupMonitoring: string;
  navGroupOperations: string;
  navOverview: string;
  navEmployees: string;
  navAi: string;
  navEnvironment: string;
  navQr: string;
  navDrills: string;
  navIncidents: string;
  navDevices: string;
  navAudit: string;
  navSettings: string;

  // Auth Screens
  opsWelcomeTitle: string;
  opsWelcomeDesc: string;
  staffSignIn: string;
  connectAuthDesc: string;
  portalWelcomeTitle: string;
  portalWelcomeDesc: string;
  portalFeatRfid: string;
  portalFeatChecklist: string;
  portalFeatDrill: string;
  empSignInTitle: string;
  empSignInDesc: string;
  staffActiveTitle: string;
  staffActiveDesc: (alias: string, role: string) => string;
  openOpsConsole: string;
  apiNotConfigured: string;
  configureConnection: string;

  // Connection Banner & Install Prompt
  connUnconfigured: string;
  connUnauthorized: string;
  connConnecting: string;
  connInterrupted: (at: string) => string;
  connUnavailable: string;
  connFallbackDesc: string;
  installCompactTitle: string;
  installTitle: string;
  installDesc: string;
  installBtn: string;
  updateBtn: string;
  installAccepted: string;
  installDismissed: string;

  // Employee Portal
  welcomeName: (name: string) => string;
  portalPageDesc: string;
  currentAttendance: string;
  checkedIn: string;
  notCheckedIn: string;
  shiftOpen: string;
  noOpenShift: string;
  checkInRecorded: (at: string) => string;
  lastCheckOut: (at: string) => string;
  tapBadgePrompt: string;
  myChecklist: string;
  checklistCount: (version: string, answered: number, total: number) => string;
  checklistWaitPrompt: string;
  notAnswered: string;
  answerBtn: string;
  submitChecklistDesc: string;
  yourAnswer: string;
  yes: string;
  no: string;
  notApplicable: string;
  noOpenShiftTitle: string;
  noOpenShiftDesc: string;
  myPpeReview: string;
  ppeDesc: string;
  cameraInspection: string;
  manualInspection: string;
  reviewPending: string;
  noInspectionTitle: string;
  noInspectionDesc: string;
  myDrill: string;
  drillDesc: string;
  confirmed: string;
  notConfirmed: string;
  recordedAt: (at: string) => string;
  musterTapPrompt: string;
  rosterAccountabilityNote: string;
  noActiveDrillTitle: string;
  noActiveDrillDesc: string;
  myConcerns: string;
  concernsDesc: string;
  reportConcern: string;
  reportConcernTitle: string;
  reportConcernDesc: string;
  concernTitleLabel: string;
  detailsLabel: string;
  latestNote: string;
  noConcernsTitle: string;
  noConcernsDesc: string;
  latestEnvTitle: string;
  latestEnvDesc: string;
  unavailable: string;
  noLiveEnvTitle: string;
  noLiveEnvDesc: string;
  myShiftHistory: string;
  openedCol: string;
  closedCol: string;
  checklistCol: string;

  // Metrics & Statuses
  metrics: {
    pm1: string;
    pm25: string;
    pm10: string;
    temperature: string;
    humidity: string;
    sound_amplitude: string;
  };
  statuses: Record<string, string>;

  // Admin Overview & Key Page Headers
  overviewDesc: string;
  statEmployeesIn: string;
  statEmployeesInDesc: string;
  statPendingReviews: string;
  statPendingReviewsDesc: string;
  statOpenIncidents: string;
  statOpenIncidentsDesc: string;
  statDevicesOnline: string;
  statDevicesOnlineDesc: string;
  envOverviewTitle: string;
  envOverviewDesc: string;
  viewEnvironment: string;
  reviewQueueTitle: string;
  reviewQueueDesc: string;
  viewReviews: string;
  drillAccTitle: string;
  drillAccDesc: string;
  manageDrills: string;
  deviceHealthTitle: string;
  deviceHealthDesc: string;
  viewDevices: string;
  employeesPageDesc: string;
  enrollEmployee: string;
  enrolledEmployees: string;
  checkedInLabel: string;
  openChecklists: string;
  employeeRoster: string;
  employeeRosterDesc: string;
  settingsTitle: string;
  settingsDesc: string;

  // Easy-to-follow rural user guide & reassuring action toasts
  guideBtn: string;
  guideCardTitle: string;
  guideCardDesc: string;
  guideStartBtn: string;
  guideHideBtn: string;
  guideStepOf: (cur: number, total: number) => string;
  guidePrev: string;
  guideNext: string;
  guideFinish: string;
  guideSteps: { title: string; body: string }[];
  guideQuickCards: { step: string; title: string; tip: string }[];
  toastSignedIn: string;
  toastSignedOut: string;
  toastLangChanged: string;
  toastSavedTitle: string;
  checklistLabels: Record<string, string>;
};

const en: TranslationDict = {
  opsConsole: 'Operations Console',
  empPortal: 'Employee Portal',
  empPortalShort: 'FireGuard Employee',
  personalPortal: 'Personal safety portal',
  staffOpsLabel: 'Supervisor Console',
  skipToContent: 'Skip to content',
  languageLabel: 'Language',
  signIn: 'Sign in',
  signOut: 'Sign out',
  signingIn: 'Signing in…',
  username: 'Username',
  password: 'Password',
  apiUrl: 'API base URL',
  hideApiUrl: 'Hide API URL',
  saveApiUrl: 'Save API URL',
  apiUrlPlaceholder: 'https://your-api-host/api or /api',
  saveConnect: 'Save & connect',
  done: 'Done',
  refreshRecords: 'Refresh records',
  connectionSettings: 'Connection settings',
  serverConnection: 'Server connection',
  serverConnectionDesc:
    'Point your device to your FireGuard API endpoint (/api for local site server or https://... for remote).',
  connected: 'Connected',
  apiConnected: 'API connected',
  connecting: 'Connecting',
  offline: 'Offline',
  apiReady: 'API Ready',
  notConfigured: 'Not configured',
  notConnected: 'Not connected',
  lastSync: 'Last sync',
  notSignedIn: 'Not signed in',
  accountRequired: 'Backend account required',
  noDataFound: (what) => `Live ${what} unavailable`,
  retrieving: (what) => `Retrieving live ${what}`,
  noDataRecorded: (what) => `No ${what} recorded`,
  connectBackendHint: 'Sign in to view live site records.',

  navGroupWorkspace: 'Workspace',
  navGroupMonitoring: 'Monitoring',
  navGroupOperations: 'Operations',
  navOverview: 'Command center',
  navEmployees: 'Employees & sessions',
  navAi: 'Live AI & PPE',
  navEnvironment: 'Environment',
  navQr: 'QR traceability',
  navDrills: 'Emergency drills',
  navIncidents: 'Incidents',
  navDevices: 'Devices',
  navAudit: 'Audit history',
  navSettings: 'Settings',

  opsWelcomeTitle: 'Safety oversight.\nReal-time records.',
  opsWelcomeDesc:
    'Sign in with your supervisor, coordinator, operator, or viewer account to manage employees, PPE reviews, air telemetry, QR traceability, and emergency drills.',
  staffSignIn: 'Staff sign in',
  connectAuthDesc: 'Connect to your FireGuard backend and authenticate.',
  portalWelcomeTitle: 'Your shift & safety checks.\nOn your phone.',
  portalWelcomeDesc:
    'Check your attendance, complete your pre-shift safety checklist, view mandatory PPE status, and report safety concerns.',
  portalFeatRfid: 'RFID check-in confirmation',
  portalFeatChecklist: 'Safety checklist and PPE review',
  portalFeatDrill: 'Emergency drill status',
  empSignInTitle: 'Sign in to your employee account',
  empSignInDesc: 'Records sync directly from your FireGuard backend.',
  staffActiveTitle: 'Staff account currently active',
  staffActiveDesc: (alias, role) =>
    `Signed in as ${alias} (${role}). Open the Operations Console or sign out to switch to an employee account.`,
  openOpsConsole: 'Open Operations Console',
  apiNotConfigured: 'API URL not configured.',
  configureConnection: 'Configure connection',

  connUnconfigured: 'Site server not linked yet',
  connUnauthorized: 'Sign in required',
  connConnecting: 'Connecting to site server',
  connInterrupted: (at) => `No signal — showing saved records from ${at} (read-only)`,
  connUnavailable: 'Cannot reach site server',
  connFallbackDesc: 'Changes pause automatically until your connection returns.',
  installCompactTitle: 'Install FireGuard App',
  installTitle: 'Keep FireGuard on your phone',
  installDesc:
    'Install as a PWA for quick full-screen access. Works smoothly on slow site networks.',
  installBtn: 'Install',
  updateBtn: 'Update app',
  installAccepted: 'FireGuard installed to your home screen.',
  installDismissed: 'Install dismissed. You can install anytime from your browser menu.',

  welcomeName: (name) => `Welcome, ${name}`,
  portalPageDesc: 'Your personal shift, checklist, inspection, and drill records.',
  currentAttendance: 'Current attendance',
  checkedIn: 'Checked in',
  notCheckedIn: 'Not checked in',
  shiftOpen: 'Shift open',
  noOpenShift: 'No open shift',
  checkInRecorded: (at) => `Check-in recorded ${at}`,
  lastCheckOut: (at) => `Last check-out ${at}`,
  tapBadgePrompt: 'Tap your badge at the employee kiosk to start your shift.',
  myChecklist: 'My safety checklist',
  checklistCount: (v, a, t) => `Policy ${v} · ${a} of ${t} answered`,
  checklistWaitPrompt: 'Your safety checklist appears here once your shift starts.',
  notAnswered: 'Not answered yet',
  answerBtn: 'Answer',
  submitChecklistDesc: 'Submit your response; a supervisor can assist on any flagged item.',
  yourAnswer: 'Your answer',
  yes: 'Yes',
  no: 'No',
  notApplicable: 'Not applicable',
  noOpenShiftTitle: 'No open shift',
  noOpenShiftDesc: 'Tap your badge at the kiosk or ask your supervisor to open your shift.',
  myPpeReview: 'My PPE review',
  ppeDesc: 'Mandatory safety gear inspection status for your shift.',
  cameraInspection: 'Mandatory Camera Inspection',
  manualInspection: 'Manual Inspection',
  reviewPending: 'Pending verification',
  noInspectionTitle: 'No inspection recorded',
  noInspectionDesc: 'Mandatory PPE verification runs during your shift check-in.',
  myDrill: 'My drill status',
  drillDesc: 'Badge tap at assembly point or coordinator verification.',
  confirmed: 'Confirmed',
  notConfirmed: 'Not confirmed',
  recordedAt: (at) => `Recorded ${at}`,
  musterTapPrompt: 'Tap your badge at the muster point or check in with the coordinator.',
  rosterAccountabilityNote: 'Roster status is for safety accountability only.',
  noActiveDrillTitle: 'No active drill right now',
  noActiveDrillDesc: 'Your drill status appears here during an emergency drill.',
  myConcerns: 'My safety concerns',
  concernsDesc: 'Report any safety issue and track supervisor follow-up.',
  reportConcern: 'Report concern',
  reportConcernTitle: 'Report a safety concern',
  reportConcernDesc:
    'Tell your supervisor what you saw. You can also press the Concern button on the kiosk.',
  concernTitleLabel: 'What is the issue?',
  detailsLabel: 'Details',
  latestNote: 'Latest update',
  noConcernsTitle: 'No concerns reported',
  noConcernsDesc: 'Tap Report concern anytime you notice a hazard.',
  latestEnvTitle: 'Work area air & temperature',
  latestEnvDesc: 'Live readings from connected site sensors.',
  unavailable: 'Unavailable',
  noLiveEnvTitle: 'No live sensor readings',
  noLiveEnvDesc: 'Sensor station is currently offline.',
  myShiftHistory: 'My past shifts',
  openedCol: 'Started',
  closedCol: 'Ended',
  checklistCol: 'Checklist',

  metrics: {
    pm1: 'PM1 dust estimate',
    pm25: 'PM2.5 fine dust',
    pm10: 'PM10 coarse dust',
    temperature: 'Temperature',
    humidity: 'Relative humidity',
    sound_amplitude: 'Sound level',
  },
  statuses: {
    online: 'Online',
    offline: 'Offline',
    stale: 'Stale',
    unknown: 'Unknown',
    valid: 'Valid',
    uncertain: 'Uncertain',
    missing: 'Missing',
    invalid: 'Invalid',
    warming_up: 'Warming up',
    pending: 'Pending',
    observed: 'Observed',
    not_observed: 'Not observed',
    manual_review: 'Manual review',
    active: 'Active',
    inactive: 'Inactive',
    completed: 'Completed',
    cancelled: 'Cancelled',
    confirmed: 'Confirmed',
    open: 'Open',
    acknowledged: 'Acknowledged',
    resolved: 'Resolved',
    recorded: 'Recorded',
    needs_review: 'Needs review',
    yes: 'Yes',
    no: 'No',
    not_applicable: 'Not applicable',
  },

  overviewDesc: 'Monitor live employee attendance, safety reviews, air quality, and drills.',
  statEmployeesIn: 'Employees checked in',
  statEmployeesInDesc: 'Unique employees with an open shift',
  statPendingReviews: 'Pending reviews',
  statPendingReviewsDesc: 'PPE and QR records awaiting review',
  statOpenIncidents: 'Open incidents',
  statOpenIncidentsDesc: 'Unresolved concern records',
  statDevicesOnline: 'Devices online',
  statDevicesOnlineDesc: 'Currently active',
  envOverviewTitle: 'Environmental overview',
  envOverviewDesc: 'Ambient particle estimate from connected sensor nodes',
  viewEnvironment: 'View environment',
  reviewQueueTitle: 'Review queue',
  reviewQueueDesc: 'Items ready for supervisor review',
  viewReviews: 'View reviews',
  drillAccTitle: 'Drill accountability',
  drillAccDesc: 'Frozen roster reconciliation via RFID Muster Station & coordinator checks',
  manageDrills: 'Manage drills',
  deviceHealthTitle: 'Device health',
  deviceHealthDesc: 'Connectivity and sample quality tracked separately',
  viewDevices: 'View devices',
  employeesPageDesc: 'Manage enrolled employees, RFID credentials, shifts, and checklists.',
  enrollEmployee: 'Enroll employee',
  enrolledEmployees: 'Enrolled employees',
  checkedInLabel: 'Checked in',
  openChecklists: 'Open checklists',
  employeeRoster: 'Employee roster',
  employeeRosterDesc: 'Search employees and manage their profile or active shift.',
  settingsTitle: 'Settings & administration',
  settingsDesc: 'Configure your FireGuard language, sign in, and site policies.',

  guideBtn: 'Help / How to use',
  guideCardTitle: 'Easy 4-step phone guide',
  guideCardDesc: 'Simple steps to check your safety every day — tap "Start walkthrough" anytime.',
  guideStartBtn: 'Start walkthrough',
  guideHideBtn: 'Hide guide',
  guideStepOf: (cur, total) => `Step ${cur} of ${total}`,
  guidePrev: 'Back',
  guideNext: 'Next step',
  guideFinish: 'Got it!',
  guideSteps: [
    {
      title: '1. Check your green shift box',
      body: 'This green box shows if you tapped your card today. Green means you are checked in and ready for work.',
    },
    {
      title: '2. Answer your daily safety questions',
      body: 'Scroll to "My safety checklist", tap the green Answer button on each question, pick Yes or No, and press Submit.',
    },
    {
      title: '3. Report any hazard right away',
      body: 'See spilled oil, smoke, loose wires, or damaged gear? Tap "Report concern" so your supervisor gets notified immediately.',
    },
    {
      title: '4. Air check & emergency drill',
      body: 'View work-area dust and temperature below. During a safety drill, tap your card at the meeting point and check your green tick here.',
    },
  ],
  guideQuickCards: [
    { step: 'Step 1', title: 'Tap your card', tip: 'Tap your badge on the kiosk when you arrive.' },
    { step: 'Step 2', title: 'Answer questions', tip: 'Tap Answer on each safety line and pick Yes/No.' },
    { step: 'Step 3', title: 'Report danger', tip: 'Tap Report concern if anything looks unsafe.' },
    { step: 'Step 4', title: 'Check drill & air', tip: 'See clean air status and drill confirmation here.' },
  ],
  toastSignedIn: 'Signed in safely',
  toastSignedOut: 'Signed out safely',
  toastLangChanged: 'Language updated',
  toastSavedTitle: 'Saved to FireGuard',
  checklistLabels: {
    'Helmet, gloves, and safety boots worn properly?': 'Helmet, gloves, and safety boots worn properly?',
    'Workstation clear of flammable material and spills?': 'Workstation clear of flammable material and spills?',
    'Emergency exit path unobstructed?': 'Emergency exit path unobstructed?',
    'Pre-shift safety briefing completed?': 'Pre-shift safety briefing completed?',
  },
};

const hi: TranslationDict = {
  ...en,
  opsConsole: 'संचालन कंसोल',
  empPortal: 'कर्मचारी पोर्टल',
  empPortalShort: 'FireGuard कर्मचारी',
  personalPortal: 'व्यक्तिगत सुरक्षा पोर्टल',
  staffOpsLabel: 'पर्यवेक्षक कंसोल',
  skipToContent: 'मुख्य सामग्री पर जाएं',
  languageLabel: 'भाषा',
  signIn: 'लॉग इन करें',
  signOut: 'लॉग आउट',
  signingIn: 'लॉग इन हो रहा है…',
  username: 'यूज़रनेम',
  password: 'पासवर्ड',
  apiUrl: 'API पता (URL)',
  hideApiUrl: 'API पता छुपाएं',
  saveApiUrl: 'API पता सहेजें',
  saveConnect: 'सहेजें और जोड़ें',
  done: 'हो गया',
  refreshRecords: 'रिफ्रेश करें',
  connectionSettings: 'कनेक्शन सेटिंग्स',
  serverConnection: 'सर्वर कनेक्शन',
  serverConnectionDesc: 'अपने FireGuard सर्वर का API पता दर्ज करें।',
  connected: 'जुड़ा हुआ',
  apiConnected: 'API जुड़ा है',
  connecting: 'जुड़ रहा है',
  offline: 'ऑफ़लाइन',
  apiReady: 'API तैयार',
  notConfigured: 'सेट नहीं है',
  notConnected: 'जुड़ा नहीं है',
  lastSync: 'अंतिम सिंक',
  notSignedIn: 'लॉग इन नहीं है',
  accountRequired: 'खाता आवश्यक है',
  noDataFound: (what) => `लाइव ${what} उपलब्ध नहीं`,
  retrieving: (what) => `${what} लोड हो रहा है`,
  noDataRecorded: (what) => `कोई ${what} दर्ज नहीं`,
  connectBackendHint: 'डेटा देखने के लिए साइन इन करें।',

  navGroupWorkspace: 'कार्यक्षेत्र',
  navGroupMonitoring: 'निगरानी',
  navGroupOperations: 'संचालन',
  navOverview: 'मुख्य डैशबोर्ड',
  navEmployees: 'कर्मचारी और शिफ्ट',
  navAi: 'लाइव AI और PPE',
  navEnvironment: 'वातावरण (हवा)',
  navQr: 'QR ट्रैकिंग',
  navDrills: 'आपातकालीन ड्रिल',
  navIncidents: 'घटनाएं / शिकायतें',
  navDevices: 'उपकरण (डिवाइस)',
  navAudit: 'ऑडिट इतिहास',
  navSettings: 'सेटिंग्स',

  opsWelcomeTitle: 'सुरक्षा निगरानी।\nसीधे लाइव रिकॉर्ड।',
  opsWelcomeDesc: 'कर्मचारियों, PPE जांच, हवा की गुणवत्ता, QR और ड्रिल की निगरानी के लिए लॉग इन करें।',
  staffSignIn: 'स्टाफ लॉग इन',
  connectAuthDesc: 'अपने FireGuard बैकएंड से जुड़ें और लॉग इन करें।',
  portalWelcomeTitle: 'आपकी शिफ्ट और सुरक्षा जांच।\nसीधे आपके फोन पर।',
  portalWelcomeDesc:
    'अपनी हाजिरी देखें, काम से पहले सुरक्षा जांच सूची भरें, अनिवार्य सुरक्षा जांच की स्थिति देखें और सुरक्षा समस्या की रिपोर्ट करें।',
  portalFeatRfid: 'RFID कार्ड से हाजिरी की पुष्टि',
  portalFeatChecklist: 'सुरक्षा जांच सूची और PPE समीक्षा',
  portalFeatDrill: 'आपातकालीन ड्रिल स्थिति',
  empSignInTitle: 'अपने कर्मचारी खाते में लॉग इन करें',
  empSignInDesc: 'जानकारी सीधे FireGuard सर्वर से आती है।',
  staffActiveTitle: 'स्टाफ खाता अभी सक्रिय है',
  staffActiveDesc: (alias, role) =>
    `${alias} (${role}) के रूप में लॉग इन हैं। कर्मचारी खाते के लिए पहले लॉग आउट करें।`,
  openOpsConsole: 'संचालन कंसोल खोलें',
  apiNotConfigured: 'API पता सेट नहीं है।',
  configureConnection: 'कनेक्शन सेट करें',

  connUnconfigured: 'साइट सर्वर अभी जुड़ा नहीं है',
  connUnauthorized: 'आगे बढ़ने के लिए लॉग इन करें',
  connConnecting: 'साइट सर्वर से जुड़ रहा है',
  connInterrupted: (at) => `नेटवर्क नहीं है — ${at} तक का सहेजा डेटा दिख रहा है`,
  connUnavailable: 'साइट सर्वर से संपर्क नहीं हो पा रहा',
  connFallbackDesc: 'नेटवर्क वापस आने तक बदलाव रुके रहेंगे।',
  installCompactTitle: 'FireGuard ऐप इंस्टॉल करें',
  installTitle: 'FireGuard को अपने फोन में सेव करें',
  installDesc: 'सीधे होम स्क्रीन से खोलने के लिए ऐप इंस्टॉल करें। कम नेटवर्क में भी आसानी से चलता है।',
  installBtn: 'इंस्टॉल करें',
  updateBtn: 'ऐप अपडेट करें',
  installAccepted: 'FireGuard आपके फोन की होम स्क्रीन पर जुड़ गया है।',
  installDismissed: 'इंस्टॉल रद्द किया गया। आप ब्राउज़र मेन्यू से कभी भी जोड़ सकते हैं।',

  welcomeName: (name) => `नमस्ते, ${name}`,
  portalPageDesc: 'आपकी शिफ्ट, सुरक्षा जांच सूची, PPE समीक्षा और ड्रिल जानकारी।',
  currentAttendance: 'आज की उपस्थिति',
  checkedIn: 'ड्यूटी पर (चेक-इन)',
  notCheckedIn: 'चेक-इन नहीं हुआ',
  shiftOpen: 'शिफ्ट चालू है',
  noOpenShift: 'शिफ्ट चालू नहीं',
  checkInRecorded: (at) => `चेक-इन समय: ${at}`,
  lastCheckOut: (at) => `पिछला चेक-आउट: ${at}`,
  tapBadgePrompt: 'अपनी शिफ्ट शुरू करने के लिए किओस्क पर अपना RFID कार्ड लगाएं।',
  myChecklist: 'मेरी सुरक्षा जांच सूची',
  checklistCount: (v, a, t) => `नियम ${v} · ${t} में से ${a} उत्तर दिए`,
  checklistWaitPrompt: 'शिफ्ट शुरू होते ही आपकी जांच सूची यहाँ दिखेगी।',
  notAnswered: 'अभी जवाब नहीं दिया',
  answerBtn: 'जवाब दें',
  submitChecklistDesc: 'अपना जवाब भेजें; किसी भी समस्या पर पर्यवेक्षक आपकी मदद करेंगे।',
  yourAnswer: 'आपका जवाब',
  yes: 'हाँ',
  no: 'नहीं',
  notApplicable: 'लागू नहीं',
  noOpenShiftTitle: 'कोई सक्रिय शिफ्ट नहीं',
  noOpenShiftDesc: 'किओस्क पर अपना कार्ड टैप करें या पर्यवेक्षक से शिफ्ट शुरू करने को कहें।',
  myPpeReview: 'मेरी PPE जांच',
  ppeDesc: 'आपकी शिफ्ट के लिए अनिवार्य सुरक्षा उपकरण जांच की स्थिति।',
  cameraInspection: 'अनिवार्य कैमरा जांच',
  manualInspection: 'मैन्युअल जांच',
  reviewPending: 'समीक्षा बाकी है',
  noInspectionTitle: 'कोई PPE जांच दर्ज नहीं',
  noInspectionDesc: 'शिफ्ट शुरू होने पर अनिवार्य सुरक्षा जांच दर्ज की जाती है।',
  myDrill: 'मेरी ड्रिल स्थिति',
  drillDesc: 'असेंबली पॉइंट पर कार्ड टैप या कोऑर्डिनेटर पुष्टि।',
  confirmed: 'पुष्टि हो गई',
  notConfirmed: 'पुष्टि बाकी है',
  recordedAt: (at) => `दर्ज समय: ${at}`,
  musterTapPrompt: 'असेंबली पॉइंट पर अपना कार्ड टैप करें या कोऑर्डिनेटर को बताएं।',
  rosterAccountabilityNote: 'यह सूची केवल सुरक्षा गिनती के लिए है।',
  noActiveDrillTitle: 'अभी कोई ड्रिल चालू नहीं है',
  noActiveDrillDesc: 'आपातकालीन ड्रिल शुरू होने पर आपकी स्थिति यहाँ दिखेगी।',
  myConcerns: 'मेरी सुरक्षा शिकायतें / सुझाव',
  concernsDesc: 'किसी भी खतरे की सूचना दें और कार्रवाई देखें।',
  reportConcern: 'समस्या बताएं',
  reportConcernTitle: 'सुरक्षा समस्या दर्ज करें',
  reportConcernDesc: 'जो आपने देखा वह लिखें। ऑफ़लाइन होने पर किओस्क का बटन दबाएं।',
  concernTitleLabel: 'समस्या क्या है?',
  detailsLabel: 'पूरी जानकारी',
  latestNote: 'नया अपडेट',
  noConcernsTitle: 'कोई समस्या दर्ज नहीं',
  noConcernsDesc: 'कोई भी खतरा दिखने पर "समस्या बताएं" दबाएं।',
  latestEnvTitle: 'कार्यक्षेत्र की हवा और तापमान',
  latestEnvDesc: 'सेंसर स्टेशन से ताज़ा जानकारी।',
  unavailable: 'उपलब्ध नहीं',
  noLiveEnvTitle: 'सेंसर डेटा उपलब्ध नहीं',
  noLiveEnvDesc: 'सेंसर स्टेशन अभी जुड़ा नहीं है।',
  myShiftHistory: 'मेरी पिछली शिफ्ट',
  openedCol: 'शुरू',
  closedCol: 'समाप्त',
  checklistCol: 'जांच सूची',

  metrics: {
    pm1: 'PM1 बारीक धूल',
    pm25: 'PM2.5 धूल स्तर',
    pm10: 'PM10 मोटी धूल',
    temperature: 'तापमान',
    humidity: 'नमी (आर्द्रता)',
    sound_amplitude: 'शोर स्तर',
  },
  statuses: {
    online: 'ऑनलाइन',
    offline: 'ऑफ़लाइन',
    stale: 'पुराना डेटा',
    unknown: 'अज्ञात',
    valid: 'सही',
    uncertain: 'अनिश्चित',
    missing: 'गायब',
    invalid: 'अमान्य',
    warming_up: 'तैयार हो रहा है',
    pending: 'बाकी',
    observed: 'देखा गया',
    not_observed: 'नहीं दिखा',
    manual_review: 'मैन्युअल जांच',
    active: 'सक्रिय',
    inactive: 'निष्क्रिय',
    completed: 'पूर्ण',
    cancelled: 'रद्द',
    confirmed: 'पुष्ट',
    open: 'खुला',
    acknowledged: 'स्वीकृत',
    resolved: 'समाधान हुआ',
    recorded: 'दर्ज',
    needs_review: 'समीक्षा जरूरी',
    yes: 'हाँ',
    no: 'नहीं',
    not_applicable: 'लागू नहीं',
  },

  overviewDesc: 'कर्मचारियों की उपस्थिति, सुरक्षा जांच, हवा की गुणवत्ता और ड्रिल की लाइव निगरानी।',
  statEmployeesIn: 'उपस्थित कर्मचारी',
  statEmployeesInDesc: 'सक्रिय शिफ्ट वाले कर्मचारी',
  statPendingReviews: 'बाकी समीक्षाएं',
  statPendingReviewsDesc: 'PPE और QR जांच प्रतीक्षारत',
  statOpenIncidents: 'खुली शिकायतें',
  statOpenIncidentsDesc: 'अनिर्णित सुरक्षा मामले',
  statDevicesOnline: 'ऑनलाइन डिवाइस',
  statDevicesOnlineDesc: 'अभी सक्रिय',
  envOverviewTitle: 'पर्यावरण सारांश',
  envOverviewDesc: 'सेंसर नोड्स से हवा के कणों का अनुमान',
  viewEnvironment: 'पर्यावरण देखें',
  reviewQueueTitle: 'समीक्षा कतार',
  reviewQueueDesc: 'समीक्षा के लिए प्रतीक्षारत जांच',
  viewReviews: 'समीक्षा देखें',
  drillAccTitle: 'ड्रिल गणना',
  drillAccDesc: 'RFID मस्टर स्टेशन और कोऑर्डिनेटर द्वारा रोस्टर सत्यापन',
  manageDrills: 'ड्रिल प्रबंधित करें',
  deviceHealthTitle: 'उपकरण स्थिति',
  deviceHealthDesc: 'कनेक्शन और सेंसर गुणवत्ता अलग से ट्रैक होती है',
  viewDevices: 'डिवाइस देखें',
  employeesPageDesc: 'कर्मचारियों, RFID कार्ड, शिफ्ट और सुरक्षा जांच सूची का प्रबंधन करें।',
  enrollEmployee: 'नया कर्मचारी जोड़ें',
  enrolledEmployees: 'कुल पंजीकृत कर्मचारी',
  checkedInLabel: 'चेक-इन हुए',
  openChecklists: 'बाकी जांच सूचियां',
  employeeRoster: 'कर्मचारी सूची',
  employeeRosterDesc: 'कर्मचारी खोजें और उनकी शिफ्ट या प्रोफ़ाइल देखें।',
  settingsTitle: 'सेटिंग्स और प्रशासन',
  settingsDesc: 'भाषा, लॉग इन और कार्यस्थल सुरक्षा नियम सेट करें।',

  guideBtn: 'मदद / कैसे चलाएं',
  guideCardTitle: 'फोन चलाने के 4 आसान कदम',
  guideCardDesc: 'रोज़ सुरक्षा जांच के सरल तरीके — सीखने के लिए "गाइड शुरू करें" दबाएं।',
  guideStartBtn: 'गाइड शुरू करें',
  guideHideBtn: 'छुपाएं',
  guideStepOf: (cur, total) => `कदम ${cur} / ${total}`,
  guidePrev: 'पीछे',
  guideNext: 'अगला कदम',
  guideFinish: 'समझ गया!',
  guideSteps: [
    {
      title: '1. ऊपर हरा डब्बा देखें',
      body: 'यह हरा डब्बा बताता है कि आज आपकी हाजिरी लगी है या नहीं। हरा मतलब आप काम पर चेक-इन हैं।',
    },
    {
      title: '2. रोज़ के सुरक्षा सवालों के जवाब दें',
      body: '"मेरी सुरक्षा जांच सूची" में हर सवाल के सामने हरा "जवाब दें" बटन दबाएं, हाँ या नहीं चुनें और भेजें।',
    },
    {
      title: '3. कोई भी खतरा तुरंत बताएं',
      body: 'कहीं धुआं, गिरा तेल, खुला तार या टूटी चीज़ दिखे तो "समस्या बताएं" दबाएं — पर्यवेक्षक को तुरंत खबर मिल जाएगी।',
    },
    {
      title: '4. हवा और ड्रिल जांचें',
      body: 'नीचे कार्यस्थल की हवा और तापमान देखें। ड्रिल के समय मीटिंग पॉइंट पर कार्ड लगाएं और यहाँ हरा निशान देखें।',
    },
  ],
  guideQuickCards: [
    { step: 'कदम 1', title: 'कार्ड लगाएं', tip: 'आते समय मशीन पर अपना कार्ड टैप करें।' },
    { step: 'कदम 2', title: 'जवाब दें', tip: 'हर सुरक्षा सवाल पर "जवाब दें" दबाकर हाँ/नहीं चुनें।' },
    { step: 'कदम 3', title: 'खतरा बताएं', tip: 'कुछ भी गड़बड़ लगे तो "समस्या बताएं" दबाएं।' },
    { step: 'कदम 4', title: 'हवा और ड्रिल', tip: 'यहाँ हवा की स्थिति और ड्रिल पुष्टि देखें।' },
  ],
  toastSignedIn: 'सफलतापूर्वक लॉग इन हो गए',
  toastSignedOut: 'सुरक्षित रूप से लॉग आउट हो गए',
  toastLangChanged: 'भाषा बदल गई है',
  toastSavedTitle: 'जानकारी सेव हो गई',
  checklistLabels: {
    'Helmet, gloves, and safety boots worn properly?': 'क्या हेलमेट, दस्ताने और सेफ्टी जूते सही से पहने हैं?',
    'Workstation clear of flammable material and spills?': 'क्या कार्यस्थल के पास कोई तेल रिसाव या आग लगने वाली चीज़ नहीं है?',
    'Emergency exit path unobstructed?': 'क्या आपातकालीन बाहर निकलने का रास्ता बिल्कुल खाली है?',
    'Pre-shift safety briefing completed?': 'क्या शिफ्ट शुरू होने से पहले की सुरक्षा जानकारी मिल गई है?',
  },
};

const ta: TranslationDict = {
  ...en,
  opsConsole: 'செயல்பாட்டு கன்சோல்',
  empPortal: 'ஊழியர் தளம்',
  empPortalShort: 'FireGuard ஊழியர்',
  personalPortal: 'தனிப்பட்ட பாதுகாப்பு தளம்',
  staffOpsLabel: 'மேற்பார்வையாளர் தளம்',
  skipToContent: 'முக்கிய பகுதிக்குச் செல்',
  languageLabel: 'மொழி',
  signIn: 'உள்நுழைக',
  signOut: 'வெளியேறு',
  signingIn: 'உள்நுழைகிறது…',
  username: 'பயனர் பெயர்',
  password: 'கடவுச்சொல்',
  apiUrl: 'API முகவரி (URL)',
  hideApiUrl: 'API முகவரியை மறை',
  saveApiUrl: 'API முகவரியை சேமி',
  saveConnect: 'சேமி & இணை',
  done: 'முடிந்தது',
  refreshRecords: 'புதுப்பி',
  connectionSettings: 'இணைப்பு அமைப்புகள்',
  serverConnection: 'சர்வர் இணைப்பு',
  serverConnectionDesc: 'உங்கள் FireGuard API முகவரியை உள்ளிடவும்.',
  connected: 'இணைக்கப்பட்டது',
  apiConnected: 'API இணைக்கப்பட்டது',
  connecting: 'இணைகிறது',
  offline: 'ஆஃப்லைன்',
  apiReady: 'API தயார்',
  notConfigured: 'அமைக்கப்படவில்லை',
  notConnected: 'இணைக்கப்படவில்லை',
  lastSync: 'கடைசி ஒத்திசைவு',
  notSignedIn: 'உள்நுழையவில்லை',
  accountRequired: 'கணக்கு தேவை',
  noDataFound: (what) => `நேரடி ${what} இல்லை`,
  retrieving: (what) => `${what} ஏற்றப்படுகிறது`,
  noDataRecorded: (what) => `${what} பதிவு இல்லை`,
  connectBackendHint: 'தகவலைக் காண உள்நுழையவும்.',

  navGroupWorkspace: 'பணியிடம்',
  navGroupMonitoring: 'கண்காணிப்பு',
  navGroupOperations: 'செயல்பாடுகள்',
  navOverview: 'முகப்புப் பலகை',
  navEmployees: 'ஊழியர்கள் & பணிநேரம்',
  navAi: 'நேரடி AI & PPE',
  navEnvironment: 'சூழல் (காற்று)',
  navQr: 'QR கண்காணிப்பு',
  navDrills: 'அவசர ஒத்திகை',
  navIncidents: 'புகார்கள்',
  navDevices: 'சாதனங்கள்',
  navAudit: 'தணிக்கை பதிவு',
  navSettings: 'அமைப்புகள்',

  opsWelcomeTitle: 'பாதுகாப்பு கண்காணிப்பு.\nஉடனடி பதிவுகள்.',
  opsWelcomeDesc: 'ஊழியர்கள், PPE ஆய்வு, காற்றின் தரம், QR மற்றும் ஒத்திகைகளை நிர்வகிக்க உள்நுழையவும்.',
  staffSignIn: 'அதிகாரி உள்நுழைவு',
  connectAuthDesc: 'FireGuard சேவையகத்தில் உள்நுழையவும்.',
  portalWelcomeTitle: 'உங்கள் பணி & பாதுகாப்பு சோதனை.\nஉங்கள் கைபேசியில்.',
  portalWelcomeDesc:
    'உங்கள் வருகையைப் பார்க்கவும், பாதுகாப்பு சரிபார்ப்பு பட்டியலை நிரப்பவும், கட்டாய பாதுகாப்பு ஆய்வு நிலையை பார்க்கவும், புகார் அளிக்கவும்.',
  portalFeatRfid: 'RFID அட்டை வருகை உறுதிப்படுத்தல்',
  portalFeatChecklist: 'பாதுகாப்பு சரிபார்ப்பு பட்டியல் & PPE',
  portalFeatDrill: 'அவசர ஒத்திகை நிலை',
  empSignInTitle: 'உங்கள் ஊழியர் கணக்கில் உள்நுழையவும்',
  empSignInDesc: 'தகவல்கள் FireGuard சேவையகத்திலிருந்து நேரடியாகப் பெறப்படுகின்றன.',
  staffActiveTitle: 'அதிகாரி கணக்கு தற்போது பயன்பாட்டில் உள்ளது',
  staffActiveDesc: (alias, role) =>
    `${alias} (${role}) ஆக உள்நுழைந்துள்ளீர்கள். ஊழியர் கணக்கிற்கு மாற வெளியேறவும்.`,
  openOpsConsole: 'செயல்பாட்டு கன்சோலைத் திற',
  apiNotConfigured: 'API முகவரி அமைக்கப்படவில்லை.',
  configureConnection: 'இணைப்பை அமைக்கவும்',

  connUnconfigured: 'தள சேவையகம் இணைக்கப்படவில்லை',
  connUnauthorized: 'தொடர உள்நுழையவும்',
  connConnecting: 'தள சேவையகத்துடன் இணைகிறது',
  connInterrupted: (at) => `சிக்னல் இல்லை — ${at} வரையிலான சேமித்த பதிவு காட்டப்படுகிறது`,
  connUnavailable: 'தள சேவையகத்தை அணுக முடியவில்லை',
  connFallbackDesc: 'இணைப்பு திரும்பும் வரை மாற்றங்கள் தற்காலிகமாக நிறுத்தப்படும்.',
  installCompactTitle: 'FireGuard செயலியை நிறுவு',
  installTitle: 'FireGuard-ஐ கைபேசியில் சேமிக்கவும்',
  installDesc: 'முழுத்திரை அணுகலுக்கு முகப்புத் திரையில் சேர்க்கவும். மெதுவான இணையத்திலும் சிறப்பாக இயங்கும்.',
  installBtn: 'நிறுவு',
  updateBtn: 'புதுப்பி',
  installAccepted: 'FireGuard உங்கள் முகப்புத் திரையில் சேர்க்கப்பட்டது.',
  installDismissed: 'நிறுவல் தவிர்க்கப்பட்டது. உலாவி மெனுவிலிருந்து எப்போது வேண்டுமானாலும் சேர்க்கலாம்.',

  welcomeName: (name) => `வணக்கம், ${name}`,
  portalPageDesc: 'உங்கள் பணிநேரம், பாதுகாப்பு பட்டியல், PPE ஆய்வு மற்றும் ஒத்திகை பதிவுகள்.',
  currentAttendance: 'தற்போதைய வருகை',
  checkedIn: 'பணியில் உள்ளார் (Check-in)',
  notCheckedIn: 'வரவில்லை (Check-in இல்லை)',
  shiftOpen: 'பணி நடப்பில் உள்ளது',
  noOpenShift: 'பணி தொடங்கவில்லை',
  checkInRecorded: (at) => `வருகைப் பதிவு: ${at}`,
  lastCheckOut: (at) => `கடைசி வெளியேற்றம்: ${at}`,
  tapBadgePrompt: 'பணியைத் தொடங்க ஊழியர் கியோஸ்கில் உங்கள் RFID அட்டையைத் தட்டவும்.',
  myChecklist: 'எனது பாதுகாப்பு சரிபார்ப்பு பட்டியல்',
  checklistCount: (v, a, t) => `விதி ${v} · ${t}-இல் ${a} பதிலளிக்கப்பட்டது`,
  checklistWaitPrompt: 'உங்கள் பணி தொடங்கியதும் பாதுகாப்பு பட்டியல் இங்கே தோன்றும்.',
  notAnswered: 'இன்னும் பதிலளிக்கவில்லை',
  answerBtn: 'பதிலளி',
  submitChecklistDesc: 'உங்கள் பதிலை அனுப்புங்கள்; எந்தப் பிரச்சனையிலும் மேற்பார்வையாளர் உதவுவார்.',
  yourAnswer: 'உங்கள் பதில்',
  yes: 'ஆம்',
  no: 'இல்லை',
  notApplicable: 'பொருந்தாது',
  noOpenShiftTitle: 'தற்போது பணி இல்லை',
  noOpenShiftDesc: 'கியோஸ்கில் உங்கள் அட்டையைத் தட்டவும் அல்லது மேற்பார்வையாளரிடம் கேட்கவும்.',
  myPpeReview: 'எனது PPE ஆய்வு',
  ppeDesc: 'உங்கள் பணிக்கான கட்டாய பாதுகாப்பு கவச ஆய்வு நிலை.',
  cameraInspection: 'கட்டாய கேமரா ஆய்வு',
  manualInspection: 'நேரடி ஆய்வு',
  reviewPending: 'ஆய்வு நிலுவையில்',
  noInspectionTitle: 'ஆய்வு பதிவு இல்லை',
  noInspectionDesc: 'பணித் தொடக்கத்தில் கட்டாய பாதுகாப்பு ஆய்வு பதிவு செய்யப்படும்.',
  myDrill: 'எனது ஒத்திகை நிலை',
  drillDesc: 'கூடும் இடத்தில் அட்டை தட்டுதல் அல்லது ஒருங்கிணைப்பாளர் உறுதிப்படுத்தல்.',
  confirmed: 'உறுதி செய்யப்பட்டது',
  notConfirmed: 'உறுதி செய்யப்படவில்லை',
  recordedAt: (at) => `பதிவு நேரம்: ${at}`,
  musterTapPrompt: 'கூடும் இடத்தில் அட்டையைத் தட்டவும் அல்லது ஒருங்கிணைப்பாளரிடம் தெரிவிக்கவும்.',
  rosterAccountabilityNote: 'இந்தப் பட்டியல் பாதுகாப்பு கணக்கெடுப்பிற்கு மட்டுமே.',
  noActiveDrillTitle: 'தற்போது ஒத்திகை எதுவும் இல்லை',
  noActiveDrillDesc: 'அவசர ஒத்திகை தொடங்கும் போது உங்கள் நிலை இங்கே காட்டப்படும்.',
  myConcerns: 'எனது பாதுகாப்பு புகார்கள்',
  concernsDesc: 'பாதுகாப்பு குறைபாடுகளைத் தெரிவித்து நடவடிக்கை நிலையை அறியவும்.',
  reportConcern: 'புகார் தெரிவி',
  reportConcernTitle: 'பாதுகாப்பு புகார் தெரிவிக்கவும்',
  reportConcernDesc: 'நீங்கள் கண்ட பிரச்சனையை எழுதுங்கள். இணையம் இல்லாவிட்டால் கியோஸ்க் பொத்தானை அழுத்தவும்.',
  concernTitleLabel: 'பிரச்சனை என்ன?',
  detailsLabel: 'விவரங்கள்',
  latestNote: 'புதிய தகவல்',
  noConcernsTitle: 'புகார்கள் எதுவும் இல்லை',
  noConcernsDesc: 'ஆபத்து ஏதேனும் கண்டால் "புகார் தெரிவி" என்பதைத் தட்டவும்.',
  latestEnvTitle: 'பணியிட காற்று & வெப்பநிலை',
  latestEnvDesc: 'இணைக்கப்பட்ட சென்சார்களின் நேரடி அளவீடுகள்.',
  unavailable: 'கிடைக்கவில்லை',
  noLiveEnvTitle: 'நேரடி சென்சார் தகவல் இல்லை',
  noLiveEnvDesc: 'சென்சார் நிலையம் இணைக்கப்படவில்லை.',
  myShiftHistory: 'முந்தைய பணிநேரங்கள்',
  openedCol: 'தொடக்கம்',
  closedCol: 'முடிவு',
  checklistCol: 'பட்டியல்',

  metrics: {
    pm1: 'PM1 நுண் தூசி',
    pm25: 'PM2.5 தூசி அளவு',
    pm10: 'PM10 தூசி',
    temperature: 'வெப்பநிலை',
    humidity: 'ஈரப்பதம்',
    sound_amplitude: 'ஒலி அளவு',
  },
  statuses: {
    online: 'இணைப்பில்',
    offline: 'ஆஃப்லைன்',
    stale: 'பழைய பதிவு',
    unknown: 'தெரியவில்லை',
    valid: 'சரி',
    uncertain: 'நிச்சயமற்றது',
    missing: 'இல்லை',
    invalid: 'தவறானது',
    warming_up: 'தயாராகிறது',
    pending: 'நிலுவையில்',
    observed: 'காணப்பட்டது',
    not_observed: 'காணப்படவில்லை',
    manual_review: 'நேரடி ஆய்வு',
    active: 'செயலில்',
    inactive: 'செயலற்றது',
    completed: 'முடிந்தது',
    cancelled: 'ரத்து',
    confirmed: 'உறுதியானது',
    open: 'திறந்துள்ளது',
    acknowledged: 'பார்க்கப்பட்டது',
    resolved: 'தீர்க்கப்பட்டது',
    recorded: 'பதிவானது',
    needs_review: 'ஆய்வு தேவை',
    yes: 'ஆம்',
    no: 'இல்லை',
    not_applicable: 'பொருந்தாது',
  },

  overviewDesc: 'ஊழியர்களின் வருகை, பாதுகாப்பு ஆய்வு, காற்றுத் தரம் மற்றும் ஒத்திகைகளைக் கண்காணிக்கவும்.',
  statEmployeesIn: 'வந்த ஊழியர்கள்',
  statEmployeesInDesc: 'நடப்பு பணியில் உள்ள ஊழியர்கள்',
  statPendingReviews: 'நிலுவையில் உள்ள ஆய்வுகள்',
  statPendingReviewsDesc: 'PPE மற்றும் QR ஆய்வுகள்',
  statOpenIncidents: 'திறந்த புகார்கள்',
  statOpenIncidentsDesc: 'தீர்க்கப்படாத புகார்கள்',
  statDevicesOnline: 'இணைந்த சாதனங்கள்',
  statDevicesOnlineDesc: 'தற்போது இயங்கும் கருவிகள்',
  envOverviewTitle: 'சூழல் சுருக்கம்',
  envOverviewDesc: 'சென்சார் கருவிகளின் காற்றுத் துகள் அளவு',
  viewEnvironment: 'சூழலைப் பார்',
  reviewQueueTitle: 'ஆய்வு வரிசை',
  reviewQueueDesc: 'மேற்பார்வையாளர் ஆய்வுக்கான பதிவுகள்',
  viewReviews: 'ஆய்வுகளைப் பார்',
  drillAccTitle: 'ஒத்திகை கணக்கு',
  drillAccDesc: 'RFID அட்டை மற்றும் ஒருங்கிணைப்பாளர் சரிபார்ப்பு பட்டியல்',
  manageDrills: 'ஒத்திகை நிர்வாகம்',
  deviceHealthTitle: 'சாதன நிலை',
  deviceHealthDesc: 'இணைப்பு மற்றும் அளவீட்டு தரம் தனித்தனியாக',
  viewDevices: 'சாதனங்களைப் பார்',
  employeesPageDesc: 'ஊழியர்கள், RFID அட்டைகள், பணிநேரம் மற்றும் சரிபார்ப்பு பட்டியலை நிர்வகிக்கவும்.',
  enrollEmployee: 'ஊழியரைச் சேர்',
  enrolledEmployees: 'பதிவான ஊழியர்கள்',
  checkedInLabel: 'பணியில் உள்ளோர்',
  openChecklists: 'நிரப்ப வேண்டிய பட்டியல்கள்',
  employeeRoster: 'ஊழியர் பட்டியல்',
  employeeRosterDesc: 'ஊழியர்களைத் தேடி அவர்களின் விவரங்களை நிர்வகிக்கவும்.',
  settingsTitle: 'அமைப்புகள் & நிர்வாகம்',
  settingsDesc: 'மொழி, உள்நுழைவு மற்றும் பணியிட பாதுகாப்பு விதிகளை அமைக்கவும்.',

  guideBtn: 'உதவி / பயன்படுத்துவது எப்படி',
  guideCardTitle: 'எளிய 4 படி கைபேசி வழிகாட்டி',
  guideCardDesc: 'தினசரி பாதுகாப்பு சோதனைக்கான எளிய வழிகள் — கற்றுக்கொள்ள "வழிகாட்டி தொடங்கு" என்பதைத் தட்டவும்.',
  guideStartBtn: 'வழிகாட்டி தொடங்கு',
  guideHideBtn: 'மறை',
  guideStepOf: (cur, total) => `படி ${cur} / ${total}`,
  guidePrev: 'பின்',
  guideNext: 'அடுத்த படி',
  guideFinish: 'புரிந்தது!',
  guideSteps: [
    {
      title: '1. மேலே உள்ள பச்சைப் பெட்டியைப் பார்க்கவும்',
      body: 'இன்று நீங்கள் அட்டை தட்டிப் பணிக்கு வந்துவிட்டீர்களா என்பதை இந்தப் பச்சைப் பெட்டி காட்டும்.',
    },
    {
      title: '2. தினசரி பாதுகாப்பு கேள்விகளுக்கு பதிலளிக்கவும்',
      body: '"எனது பாதுகாப்பு சரிபார்ப்பு பட்டியல்" பகுதியில் உள்ள "பதிலளி" பொத்தானை அழுத்தி ஆம் / இல்லை என அனுப்பவும்.',
    },
    {
      title: '3. ஆபத்து இருந்தால் உடனே தெரிவிக்கவும்',
      body: 'புகை, எண்ணெய் கசிவு, மின்கம்பி ஆபத்து அல்லது பாதுகாப்பு குறைபாடு கண்டால் "புகார் தெரிவி" பொத்தானை அழுத்தவும்.',
    },
    {
      title: '4. காற்று & ஒத்திகை நிலையைப் பார்க்கவும்',
      body: 'கீழே பணியிட காற்று மற்றும் வெப்பநிலையைப் பார்க்கலாம். அவசர ஒத்திகையின் போது கூடும் இடத்தில் அட்டையைத் தட்டவும்.',
    },
  ],
  guideQuickCards: [
    { step: 'படி 1', title: 'அட்டை தட்டுக', tip: 'வேலைக்கு வந்ததும் கியோஸ்கில் அட்டையைத் தட்டவும்.' },
    { step: 'படி 2', title: 'பதிலளிக்கவும்', tip: 'ஒவ்வொரு கேள்வியிலும் "பதிலளி" தட்டி ஆம்/இல்லை தேர்வு செய்யவும்.' },
    { step: 'படி 3', title: 'புகார் செய்க', tip: 'ஆபத்து கண்டால் உடனே "புகார் தெரிவி" பொத்தானை அழுத்தவும்.' },
    { step: 'படி 4', title: 'காற்று & ஒத்திகை', tip: 'பணியிட காற்றின் தரம் & ஒத்திகை நிலையை இங்கே பார்க்கவும்.' },
  ],
  toastSignedIn: 'பாதுகாப்பாக உள்நுழைந்துவிட்டீர்கள்',
  toastSignedOut: 'பாதுகாப்பாக வெளியேறிவிட்டீர்கள்',
  toastLangChanged: 'மொழி மாற்றப்பட்டது',
  toastSavedTitle: 'தகவல் சேமிக்கப்பட்டது',
  checklistLabels: {
    'Helmet, gloves, and safety boots worn properly?': 'தலைக்கவசம், கையுறை மற்றும் பாதுகாப்பு காலணி சரியாக அணிந்துள்ளீர்களா?',
    'Workstation clear of flammable material and spills?': 'பணியிடத்தில் எண்ணெய் கசிவு அல்லது எளிதில் தீப்பற்றும் பொருள் இல்லையா?',
    'Emergency exit path unobstructed?': 'அவசர வெளியேறும் வழி தடையின்றி காலியாக உள்ளதா?',
    'Pre-shift safety briefing completed?': 'பணி தொடங்கும் முன் பாதுகாப்பு விளக்கம் அளிக்கப்பட்டதா?',
  },
};

const te: TranslationDict = {
  ...en,
  opsConsole: 'ఆపరేషన్స్ కన్సోల్',
  empPortal: 'ఉద్యోగి పోర్టల్',
  empPortalShort: 'FireGuard ఉద్యోగి',
  personalPortal: 'వ్యక్తిగత భద్రతా పోర్టల్',
  staffOpsLabel: 'సూపర్‌వైజర్ కన్సోల్',
  skipToContent: 'ప్రధాన విషయానికి వెళ్ళండి',
  languageLabel: 'భాష',
  signIn: 'సైన్ ఇన్',
  signOut: 'సైన్ అవుట్',
  signingIn: 'సైన్ ఇన్ అవుతోంది…',
  username: 'యూజర్ పేరు',
  password: 'పాస్‌వర్డ్',
  apiUrl: 'API చిరునామా (URL)',
  hideApiUrl: 'API URL దాచు',
  saveApiUrl: 'API URL సేవ్ చేయి',
  saveConnect: 'సేవ్ & కనెక్ట్',
  done: 'పూర్తయింది',
  refreshRecords: 'రిఫ్రెష్',
  connectionSettings: 'కనెక్షన్ సెట్టింగ్స్',
  serverConnection: 'సర్వర్ కనెక్షన్',
  serverConnectionDesc: 'మీ FireGuard API చిరునామాను నమోదు చేయండి.',
  connected: 'కనెక్ట్ అయింది',
  apiConnected: 'API కనెక్ట్ అయింది',
  connecting: 'కనెక్ట్ అవుతోంది',
  offline: 'ఆఫ్‌లైన్',
  apiReady: 'API సిద్ధం',
  notConfigured: 'సెట్ కాలేదు',
  notConnected: 'కనెక్ట్ కాలేదు',
  lastSync: 'చివరి సింక్',
  notSignedIn: 'సైన్ ఇన్ కాలేదు',
  accountRequired: 'ఖాతా అవసరం',
  noDataFound: (what) => `లైవ్ ${what} అందుబాటులో లేదు`,
  retrieving: (what) => `${what} లోడ్ అవుతోంది`,
  noDataRecorded: (what) => `${what} నమోదు కాలేదు`,
  connectBackendHint: 'వివరాలు చూడటానికి సైన్ ఇన్ చేయండి.',

  navGroupWorkspace: 'కార్యక్షేత్రం',
  navGroupMonitoring: 'పర్యవేక్షణ',
  navGroupOperations: 'నిర్వహణ',
  navOverview: 'ప్రధాన డాష్‌బోర్డ్',
  navEmployees: 'ఉద్యోగులు & షిఫ్ట్‌లు',
  navAi: 'లైవ్ AI & PPE',
  navEnvironment: 'పర్యావరణం (గాలి)',
  navQr: 'QR ట్రాకింగ్',
  navDrills: 'అత్యవసర డ్రిల్',
  navIncidents: 'ఫిర్యాదులు / సమస్యలు',
  navDevices: 'పరికరాలు',
  navAudit: 'ఆడిట్ చరిత్ర',
  navSettings: 'సెట్టింగ్స్',

  opsWelcomeTitle: 'భద్రతా పర్యవేక్షణ.\nతక్షణ రికార్డులు.',
  opsWelcomeDesc: 'ఉద్యోగులు, PPE సమీక్ష, గాలి నాణ్యత, QR మరియు డ్రిల్స్ నిర్వహించడానికి సైన్ ఇన్ చేయండి.',
  staffSignIn: 'సిబ్బంది సైన్ ఇన్',
  connectAuthDesc: 'FireGuard సర్వర్‌లో సైన్ ఇన్ చేయండి.',
  portalWelcomeTitle: 'మీ షిఫ్ట్ & భద్రతా తనిఖీలు.\nమీ ఫోన్‌లోనే.',
  portalWelcomeDesc:
    'మీ హాజరును చూడండి, పని ముందు భద్రతా చెక్‌లిస్ట్ పూర్తి చేయండి, తప్పనిసరి భద్రతా తనిఖీని చూడండి మరియు సమస్యలను తెలియజేయండి.',
  portalFeatRfid: 'RFID కార్డు హాజరు నిర్ధారణ',
  portalFeatChecklist: 'భద్రతా చెక్‌లిస్ట్ & PPE సమీక్ష',
  portalFeatDrill: 'అత్యవసర డ్రిల్ స్థితి',
  empSignInTitle: 'మీ ఉద్యోగి ఖాతాలో సైన్ ఇన్ చేయండి',
  empSignInDesc: 'వివరాలు FireGuard సర్వర్ నుండి నేరుగా వస్తాయి.',
  staffActiveTitle: 'సిబ్బంది ఖాతా ప్రస్తుతం యాక్టివ్‌గా ఉంది',
  staffActiveDesc: (alias, role) =>
    `${alias} (${role}) గా సైన్ ఇన్ అయి ఉన్నారు. ఉద్యోగి ఖాతాకు మారడానికి సైన్ అవుట్ చేయండి.`,
  openOpsConsole: 'ఆపరేషన్స్ కన్సోల్ తెరవండి',
  apiNotConfigured: 'API URL సెట్ కాలేదు.',
  configureConnection: 'కనెక్షన్ సెట్ చేయండి',

  connUnconfigured: 'సైట్ సర్వర్ ఇంకా కనెక్ట్ కాలేదు',
  connUnauthorized: 'కొనసాగడానికి సైన్ ఇన్ చేయండి',
  connConnecting: 'సైట్ సర్వర్‌కు కనెక్ట్ అవుతోంది',
  connInterrupted: (at) => `సిగ్నల్ లేదు — ${at} నాటి సేవ్ చేసిన రికార్డులు చూపబడుతున్నాయి`,
  connUnavailable: 'సైట్ సర్వర్‌కు కనెక్ట్ కాలేకపోతోంది',
  connFallbackDesc: 'నెట్‌వర్క్ తిరిగి వచ్చేవరకు మార్పులు నిలిపివేయబడతాయి.',
  installCompactTitle: 'FireGuard యాప్ ఇన్‌స్టాల్ చేయండి',
  installTitle: 'FireGuard ను మీ ఫోన్‌లో ఉంచండి',
  installDesc: 'సులభమైన యాక్సెస్ కోసం హోమ్ స్క్రీన్‌లో యాడ్ చేయండి. స్లో నెట్‌వర్క్‌లో కూడా పనిచేస్తుంది.',
  installBtn: 'ఇన్‌స్టాల్',
  updateBtn: 'అప్‌డేట్',
  installAccepted: 'FireGuard మీ హోమ్ స్క్రీన్‌కు జోడించబడింది.',
  installDismissed: 'ఇన్‌స్టాల్ రద్దు చేయబడింది. బ్రౌజర్ మెను నుండి ఎప్పుడైనా యాడ్ చేయవచ్చు.',

  welcomeName: (name) => `స్వాగతం, ${name}`,
  portalPageDesc: 'మీ వ్యక్తిగత షిఫ్ట్, చెక్‌లిస్ట్, PPE తనిఖీ మరియు డ్రిల్ రికార్డులు.',
  currentAttendance: 'ప్రస్తుత హాజరు',
  checkedIn: 'డ్యూటీలో ఉన్నారు (Check-in)',
  notCheckedIn: 'చెక్-ఇన్ కాలేదు',
  shiftOpen: 'షిఫ్ట్ నడుస్తోంది',
  noOpenShift: 'షిఫ్ట్ లేదు',
  checkInRecorded: (at) => `చెక్-ఇన్ సమయం: ${at}`,
  lastCheckOut: (at) => `చివరి చెక్-అవుట్: ${at}`,
  tapBadgePrompt: 'షిఫ్ట్ ప్రారంభించడానికి కియోస్క్ వద్ద మీ RFID కార్డును ట్యాప్ చేయండి.',
  myChecklist: 'నా భద్రతా చెక్‌లిస్ట్',
  checklistCount: (v, a, t) => `నియమం ${v} · ${t} లో ${a} సమాధానాలు ఇచ్చారు`,
  checklistWaitPrompt: 'షిఫ్ట్ ప్రారంభమైన తర్వాత మీ చెక్‌లిస్ట్ ఇక్కడ కనిపిస్తుంది.',
  notAnswered: 'ఇంకా సమాధానం ఇవ్వలేదు',
  answerBtn: 'సమాధానం ఇవ్వండి',
  submitChecklistDesc: 'మీ సమాధానం పంపండి; ఏదైనా సమస్య ఉంటే సూపర్‌వైజర్ సహాయం చేస్తారు.',
  yourAnswer: 'మీ సమాధానం',
  yes: 'అవును',
  no: 'కాదు',
  notApplicable: 'వర్తించదు',
  noOpenShiftTitle: 'యాక్టివ్ షిఫ్ట్ లేదు',
  noOpenShiftDesc: 'కియోస్క్ వద్ద కార్డు ట్యాప్ చేయండి లేదా సూపర్‌వైజర్‌ను అడగండి.',
  myPpeReview: 'నా PPE సమీక్ష',
  ppeDesc: 'మీ షిఫ్ట్ కోసం తప్పనిసరి భద్రతా పరికరాల తనిఖీ స్థితి.',
  cameraInspection: 'తప్పనిసరి కెమెరా తనిఖీ',
  manualInspection: 'నేరుగా తనిఖీ',
  reviewPending: 'సమీక్ష పెండింగ్‌లో ఉంది',
  noInspectionTitle: 'తనిఖీ నమోదు కాలేదు',
  noInspectionDesc: 'షిఫ్ట్ ప్రారంభంలో తప్పనిసరి భద్రతా తనిఖీ నమోదవుతుంది.',
  myDrill: 'నా డ్రిల్ స్థితి',
  drillDesc: 'అసెంబ్లీ పాయింట్ వద్ద కార్డు ట్యాప్ లేదా కోఆర్డినేటర్ నిర్ధారణ.',
  confirmed: 'నిర్ధారించబడింది',
  notConfirmed: 'నిర్ధారించబడలేదు',
  recordedAt: (at) => `నమోదు సమయం: ${at}`,
  musterTapPrompt: 'అసెంబ్లీ పాయింట్ వద్ద కార్డు ట్యాప్ చేయండి లేదా కోఆర్డినేటర్‌కు చెప్పండి.',
  rosterAccountabilityNote: 'ఈ జాబితా భద్రతా లెక్కింపు కోసం మాత్రమే.',
  noActiveDrillTitle: 'ప్రస్తుతం డ్రిల్ ఏదీ లేదు',
  noActiveDrillDesc: 'అత్యవసర డ్రిల్ ఉన్నప్పుడు మీ స్థితి ఇక్కడ కనిపిస్తుంది.',
  myConcerns: 'నా భద్రతా ఫిర్యాదులు',
  concernsDesc: 'ఏదైనా ప్రమాదాన్ని తెలియజేసి పరిష్కారాన్ని ట్రాక్ చేయండి.',
  reportConcern: 'సమస్య తెలియజేయండి',
  reportConcernTitle: 'భద్రతా సమస్యను నివేదించండి',
  reportConcernDesc: 'మీరు గమనించిన విషయాన్ని రాయండి. ఆఫ్‌లైన్‌లో ఉంటే కియోస్క్ బటన్ నొక్కండి.',
  concernTitleLabel: 'సమస్య ఏమిటి?',
  detailsLabel: 'వివరాలు',
  latestNote: 'తాజా అప్‌డేట్',
  noConcernsTitle: 'ఫిర్యాదులు ఏవీ లేవు',
  noConcernsDesc: 'ఏదైనా ప్రమాదం కనిపిస్తే "సమస్య తెలియజేయండి" నొక్కండి.',
  latestEnvTitle: 'పని ప్రదేశం గాలి & ఉష్ణోగ్రత',
  latestEnvDesc: 'సెన్సార్ స్టేషన్ల నుండి లైవ్ రీడింగ్స్.',
  unavailable: 'అందుబాటులో లేదు',
  noLiveEnvTitle: 'సెన్సార్ రీడింగ్స్ లేవు',
  noLiveEnvDesc: 'సెన్సార్ స్టేషన్ కనెక్ట్ కాలేదు.',
  myShiftHistory: 'నా పాత షిఫ్ట్‌లు',
  openedCol: 'ప్రారంభం',
  closedCol: 'ముగింపు',
  checklistCol: 'చెక్‌లిస్ట్',

  metrics: {
    pm1: 'PM1 సూక్ష్మ ధూళి',
    pm25: 'PM2.5 ధూళి స్థాయి',
    pm10: 'PM10 ధూళి',
    temperature: 'ఉష్ణోగ్రత',
    humidity: 'తేమ శాతం',
    sound_amplitude: 'శబ్ద స్థాయి',
  },
  statuses: {
    online: 'ఆన్‌లైన్',
    offline: 'ఆఫ్‌లైన్',
    stale: 'పాత డేటా',
    unknown: 'తెలియదు',
    valid: 'సరైనది',
    uncertain: 'అనిశ్చితం',
    missing: 'లేదు',
    invalid: 'తప్పు',
    warming_up: 'సిద్ధమవుతోంది',
    pending: 'పెండింగ్',
    observed: 'కనిపించింది',
    not_observed: 'కనిపించలేదు',
    manual_review: 'మాన్యువల్ సమీక్ష',
    active: 'యాక్టివ్',
    inactive: 'నిష్క్రియం',
    completed: 'పూర్తయింది',
    cancelled: 'రద్దు',
    confirmed: 'నిర్ధారితం',
    open: 'తెరిచి ఉంది',
    acknowledged: 'గుర్తించబడింది',
    resolved: 'పరిష్కరించబడింది',
    recorded: 'నమోదైంది',
    needs_review: 'సమీక్ష అవసరం',
    yes: 'అవును',
    no: 'కాదు',
    not_applicable: 'వర్తించదు',
  },

  overviewDesc: 'ఉద్యోగుల హాజరు, భద్రతా సమీక్షలు, గాలి నాణ్యత మరియు డ్రిల్స్ పర్యవేక్షణ.',
  statEmployeesIn: 'హాజరైన ఉద్యోగులు',
  statEmployeesInDesc: 'యాక్టివ్ షిఫ్ట్ ఉన్న ఉద్యోగులు',
  statPendingReviews: 'పెండింగ్ సమీక్షలు',
  statPendingReviewsDesc: 'సమీక్ష కోసం వేచి ఉన్న PPE / QR రికార్డులు',
  statOpenIncidents: 'తెరిచిన సమస్యలు',
  statOpenIncidentsDesc: 'పరిష్కారం కాని ఫిర్యాదులు',
  statDevicesOnline: 'ఆన్‌లైన్ పరికరాలు',
  statDevicesOnlineDesc: 'ప్రస్తుతం సక్రియంగా ఉన్నాయి',
  envOverviewTitle: 'పర్యావరణ సారాంశం',
  envOverviewDesc: 'సెన్సార్ల నుండి గాలి కణాల అంచనా',
  viewEnvironment: 'పర్యావరణం చూడండి',
  reviewQueueTitle: 'సమీక్ష క్యూ',
  reviewQueueDesc: 'సూపర్‌వైజర్ సమీక్ష కోసం ఉన్న రికార్డులు',
  viewReviews: 'సమీక్షలు చూడండి',
  drillAccTitle: 'డ్రిల్ జవాబుదారీతనం',
  drillAccDesc: 'RFID మస్టర్ స్టేషన్ & కోఆర్డినేటర్ ద్వారా రోస్టర్ ధృవీకరణ',
  manageDrills: 'డ్రిల్స్ నిర్వహించు',
  deviceHealthTitle: 'పరికరాల ఆరోగ్యం',
  deviceHealthDesc: 'కనెక్టివిటీ & శాంపిల్ నాణ్యత వేరుగా',
  viewDevices: 'పరికరాలు చూడండి',
  employeesPageDesc: 'ఉద్యోగులు, RFID కార్డులు, షిఫ్ట్‌లు మరియు చెక్‌లిస్ట్‌లను నిర్వహించండి.',
  enrollEmployee: 'ఉద్యోగిని చేర్చు',
  enrolledEmployees: 'నమోదైన ఉద్యోగులు',
  checkedInLabel: 'చెక్-ఇన్ అయినవారు',
  openChecklists: 'పెండింగ్ చెక్‌లిస్ట్‌లు',
  employeeRoster: 'ఉద్యోగుల జాబితా',
  employeeRosterDesc: 'ఉద్యోగులను వెతకండి మరియు ప్రొఫైల్ నిర్వహించండి.',
  settingsTitle: 'సెట్టింగ్స్ & నిర్వహణ',
  settingsDesc: 'భాష, లాగిన్ మరియు భద్రతా విధానాలను సెట్ చేయండి.',

  guideBtn: 'సహాయం / ఎలా వాడాలి',
  guideCardTitle: 'సులభమైన 4 అడుగుల ఫోన్ గైడ్',
  guideCardDesc: 'రోజువారీ భద్రతా తనిఖీకి సులువైన దశలు — చూడటానికి "గైడ్ ప్రారంభించు" నొక్కండి.',
  guideStartBtn: 'గైడ్ ప్రారంభించు',
  guideHideBtn: 'దాచు',
  guideStepOf: (cur, total) => `దశ ${cur} / ${total}`,
  guidePrev: 'వెనక్కి',
  guideNext: 'తర్వాత దశ',
  guideFinish: 'అర్థమైంది!',
  guideSteps: [
    {
      title: '1. పైన ఉన్న ఆకుపచ్చ బాక్స్ చూడండి',
      body: 'ఈ రోజు మీరు కార్డు ట్యాప్ చేసి డ్యూటీలో చేరారో లేదో ఈ ఆకుపచ్చ బాక్స్ చూపిస్తుంది.',
    },
    {
      title: '2. భద్రతా ప్రశ్నలకు సమాధానం ఇవ్వండి',
      body: '"నా భద్రతా చెక్‌లిస్ట్" లో ప్రతి ప్రశ్న దగ్గర "సమాధానం ఇవ్వండి" నొక్కి అవును లేదా కాదు ఎంచుకోండి.',
    },
    {
      title: '3. ప్రమాదం కనిపిస్తే వెంటనే చెప్పండి',
      body: 'పొగ, నూనె పడిపోవడం, తెగిన వైర్లు లేదా సామాను పాడైతే వెంటనే "సమస్య తెలియజేయండి" బటన్ నొక్కండి.',
    },
    {
      title: '4. గాలి నాణ్యత & డ్రిల్ స్థితి చూడండి',
      body: 'కింద పని ప్రదేశపు గాలి & వేడి చూడండి. డ్రిల్ సమయంలో మీటింగ్ పాయింట్‌లో కార్డు ట్యాప్ చేయండి.',
    },
  ],
  guideQuickCards: [
    { step: 'దశ 1', title: 'కార్డు ట్యాప్', tip: 'పనికి వచ్చిన వెంటనే మెషీన్ వద్ద కార్డు ట్యాప్ చేయండి.' },
    { step: 'దశ 2', title: 'సమాధానం ఇవ్వండి', tip: 'ప్రతి ప్రశ్న దగ్గర అవును/కాదు ఎంచుకొని సేవ్ చేయండి.' },
    { step: 'దశ 3', title: 'సమస్య చెప్పండి', tip: 'ఏదైనా ప్రమాదం కనిపిస్తే వెంటనే నివేదించండి.' },
    { step: 'దశ 4', title: 'గాలి & డ్రిల్', tip: 'గాలి శుభ్రత మరియు డ్రిల్ నిర్ధారణ ఇక్కడ చూడండి.' },
  ],
  toastSignedIn: 'సురక్షితంగా సైన్ ఇన్ అయ్యారు',
  toastSignedOut: 'సురక్షితంగా సైన్ అవుట్ అయ్యారు',
  toastLangChanged: 'భాష మార్చబడింది',
  toastSavedTitle: 'వివరాలు సేవ్ అయ్యాయి',
  checklistLabels: {
    'Helmet, gloves, and safety boots worn properly?': 'హెల్మెట్, చేతి గ్లోవ్స్ మరియు సేఫ్టీ బూట్లు సరిగ్గా వేసుకున్నారా?',
    'Workstation clear of flammable material and spills?': 'పని స్థలంలో నూనె కారడం లేదా మంట వచ్చే వస్తువులు ఏవీ లేవా?',
    'Emergency exit path unobstructed?': 'అత్యవసర బయటకు వెళ్ళే దారి ఎటువంటి అడ్డంకి లేకుండా ఖాళీగా ఉందా?',
    'Pre-shift safety briefing completed?': 'షిఫ్ట్ ప్రారంభానికి ముందు భద్రతా సూచనలు పూర్తయ్యాయా?',
  },
};

const kn: TranslationDict = {
  ...en,
  opsConsole: 'ಕಾರ್ಯಾಚರಣೆ ಕನ್ಸೋಲ್',
  empPortal: 'ಉದ್ಯೋಗಿ ಪೋರ್ಟಲ್',
  empPortalShort: 'FireGuard ಉದ್ಯೋಗಿ',
  personalPortal: 'ವೈಯಕ್ತಿಕ ಸುರಕ್ಷತಾ ಪೋರ್ಟಲ್',
  staffOpsLabel: 'ಮೇಲ್ವಿಚಾರಕ ಕನ್ಸೋಲ್',
  skipToContent: 'ಮುಖ್ಯ ವಿಷಯಕ್ಕೆ ಹೋಗಿ',
  languageLabel: 'ಭಾಷೆ',
  signIn: 'ಸೈನ್ ಇನ್',
  signOut: 'ಸೈನ್ ಔಟ್',
  signingIn: 'ಸೈನ್ ಇನ್ ಆಗುತ್ತಿದೆ…',
  username: 'ಬಳಕೆದಾರ ಹೆಸರು',
  password: 'ಪಾಸ್‌ವರ್ಡ್',
  apiUrl: 'API ವಿಳಾಸ (URL)',
  hideApiUrl: 'API URL ಮರೆಮಾಡಿ',
  saveApiUrl: 'API URL ಉಳಿಸಿ',
  saveConnect: 'ಉಳಿಸಿ ಮತ್ತು ಸಂಪರ್ಕಿಸಿ',
  done: 'ಮುಗಿಯಿತು',
  refreshRecords: 'ರಿಫ್ರೆಶ್',
  connectionSettings: 'ಸಂಪರ್ಕ ಸೆಟ್ಟಿಂಗ್‌ಗಳು',
  serverConnection: 'ಸರ್ವರ್ ಸಂಪರ್ಕ',
  serverConnectionDesc: 'ನಿಮ್ಮ FireGuard API ವಿಳಾಸವನ್ನು ನಮೂದಿಸಿ.',
  connected: 'ಸಂಪರ್ಕಗೊಂಡಿದೆ',
  apiConnected: 'API ಸಂಪರ್ಕಗೊಂಡಿದೆ',
  connecting: 'ಸಂಪರ್ಕಿಸಲಾಗುತ್ತಿದೆ',
  offline: 'ಆಫ್‌ಲೈನ್',
  apiReady: 'API ಸಿದ್ಧ',
  notConfigured: 'ಹೊಂದಿಸಿಲ್ಲ',
  notConnected: 'ಸಂಪರ್ಕಗೊಂಡಿಲ್ಲ',
  lastSync: 'ಕೊನೆಯ ಸಿಂಕ್',
  notSignedIn: 'ಸೈನ್ ಇನ್ ಆಗಿಲ್ಲ',
  accountRequired: 'ಖಾತೆ ಅಗತ್ಯವಿದೆ',
  noDataFound: (what) => `ಲೈವ್ ${what} ಲಭ್ಯವಿಲ್ಲ`,
  retrieving: (what) => `${what} ಲೋಡ್ ಆಗುತ್ತಿದೆ`,
  noDataRecorded: (what) => `${what} ದಾಖಲಾಗಿಲ್ಲ`,
  connectBackendHint: 'ವಿವರಗಳನ್ನು ನೋಡಲು ಸೈನ್ ಇನ್ ಮಾಡಿ.',

  navGroupWorkspace: 'ಕಾರ್ಯಸ್ಥಳ',
  navGroupMonitoring: 'ಮೇಲ್ವಿಚಾರಣೆ',
  navGroupOperations: 'ಕಾರ್ಯಾಚರಣೆ',
  navOverview: 'ಮುಖ್ಯ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್',
  navEmployees: 'ಉದ್ಯೋಗಿಗಳು ಮತ್ತು ಶಿಫ್ಟ್',
  navAi: 'ಲೈವ್ AI ಮತ್ತು PPE',
  navEnvironment: 'ಪರಿಸರ (ಗಾಳಿ)',
  navQr: 'QR ಟ್ರ್ಯಾಕಿಂಗ್',
  navDrills: 'ತುರ್ತು ಡ್ರಿಲ್',
  navIncidents: 'ದೂರುಗಳು / ಘಟನೆಗಳು',
  navDevices: 'ಸಾಧನಗಳು',
  navAudit: 'ಆಡಿಟ್ ಇತಿಹಾಸ',
  navSettings: 'ಸೆಟ್ಟಿಂಗ್‌ಗಳು',

  opsWelcomeTitle: 'ಸುರಕ್ಷತಾ ಮೇಲ್ವಿಚಾರಣೆ.\nನೇರ ದಾಖಲೆಗಳು.',
  opsWelcomeDesc: 'ಉದ್ಯೋಗಿಗಳು, PPE ಪರಿಶೀಲನೆ, ಗಾಳಿ ಗುಣಮಟ್ಟ, QR ಮತ್ತು ಡ್ರಿಲ್‌ಗಳನ್ನು ನಿರ್ವಹಿಸಲು ಸೈನ್ ಇನ್ ಮಾಡಿ.',
  staffSignIn: 'ಸಿಬ್ಬಂದಿ ಸೈನ್ ಇನ್',
  connectAuthDesc: 'FireGuard ಬ್ಯಾಕ್‌ಎಂಡ್‌ಗೆ ಸಂಪರ್ಕಿಸಿ ಸೈನ್ ಇನ್ ಮಾಡಿ.',
  portalWelcomeTitle: 'ನಿಮ್ಮ ಶಿಫ್ಟ್ ಮತ್ತು ಸುರಕ್ಷತಾ ತಪಾಸಣೆ.\nನಿಮ್ಮ ಫೋನಿನಲ್ಲಿ.',
  portalWelcomeDesc:
    'ನಿಮ್ಮ ಹಾಜರಾತಿ ನೋಡಿ, ಕೆಲಸದ ಮುನ್ನ ಚೆಕ್‌ಲಿಸ್ಟ್ ಉತ್ತರಿಸಿ, ಕಡ್ಡಾಯ ಸುರಕ್ಷತಾ ತಪಾಸಣೆ ನೋಡಿ ಮತ್ತು ದೂರು ಸಲ್ಲಿಸಿ.',
  portalFeatRfid: 'RFID ಕಾರ್ಡ್ ಹಾಜರಾತಿ ದೃಢೀಕರಣ',
  portalFeatChecklist: 'ಸುರಕ್ಷತಾ ಚೆಕ್‌ಲಿಸ್ಟ್ ಮತ್ತು PPE ಪರಿಶೀಲನೆ',
  portalFeatDrill: 'ತುರ್ತು ಡ್ರಿಲ್ ಸ್ಥಿತಿ',
  empSignInTitle: 'ನಿಮ್ಮ ಉದ್ಯೋಗಿ ಖಾತೆಗೆ ಸೈನ್ ಇನ್ ಮಾಡಿ',
  empSignInDesc: 'ದಾಖಲೆಗಳು FireGuard ಸರ್ವರ್‌ನಿಂದ ನೇರವಾಗಿ ಬರುತ್ತವೆ.',
  staffActiveTitle: 'ಸಿಬ್ಬಂದಿ ಖಾತೆ ಸಕ್ರಿಯವಾಗಿದೆ',
  staffActiveDesc: (alias, role) =>
    `${alias} (${role}) ಆಗಿ ಸೈನ್ ಇನ್ ಆಗಿದ್ದೀರಿ. ಉದ್ಯೋಗಿ ಖಾತೆಗೆ ಬದಲಾಯಿಸಲು ಸೈನ್ ಔಟ್ ಮಾಡಿ.`,
  openOpsConsole: 'ಕಾರ್ಯಾಚರಣೆ ಕನ್ಸೋಲ್ ತೆರೆಯಿರಿ',
  apiNotConfigured: 'API ವಿಳಾಸ ಹೊಂದಿಸಿಲ್ಲ.',
  configureConnection: 'ಸಂಪರ್ಕ ಹೊಂದಿಸಿ',

  connUnconfigured: 'ಸೈಟ್ ಸರ್ವರ್ ಇನ್ನೂ ಸಂಪರ್ಕಗೊಂಡಿಲ್ಲ',
  connUnauthorized: 'ಮುಂದುವರಿಯಲು ಸೈನ್ ಇನ್ ಮಾಡಿ',
  connConnecting: 'ಸೈಟ್ ಸರ್ವರ್‌ಗೆ ಸಂಪರ್ಕಿಸಲಾಗುತ್ತಿದೆ',
  connInterrupted: (at) => `ಸಿಗ್ನಲ್ ಇಲ್ಲ — ${at} ವರೆಗಿನ ಉಳಿಸಿದ ದಾಖಲೆಗಳನ್ನು ತೋರಿಸಲಾಗುತ್ತಿದೆ`,
  connUnavailable: 'ಸೈಟ್ ಸರ್ವರ್ ಸಂಪರ್ಕಿಸಲು ಸಾಧ್ಯವಾಗುತ್ತಿಲ್ಲ',
  connFallbackDesc: 'ನೆಟ್‌ವರ್ಕ್ ಮರಳುವವರೆಗೆ ಬದಲಾವಣೆಗಳನ್ನು ನಿಲ್ಲಿಸಲಾಗಿದೆ.',
  installCompactTitle: 'FireGuard ಆ್ಯಪ್ ಇನ್‌ಸ್ಟಾಲ್ ಮಾಡಿ',
  installTitle: 'FireGuard ಅನ್ನು ನಿಮ್ಮ ಫೋನಿನಲ್ಲಿ ಇರಿಸಿ',
  installDesc: 'ಸುಲಭ ಪ್ರವೇಶಕ್ಕಾಗಿ ಹೋಮ್ ಸ್ಕ್ರೀನ್‌ಗೆ ಸೇರಿಸಿ. ನಿಧಾನ ನೆಟ್‌ವರ್ಕ್‌ನಲ್ಲೂ ಚೆನ್ನಾಗಿ ಕೆಲಸ ಮಾಡುತ್ತದೆ.',
  installBtn: 'ಇನ್‌ಸ್ಟಾಲ್',
  updateBtn: 'ಅಪ್‌ಡೇಟ್',
  installAccepted: 'FireGuard ನಿಮ್ಮ ಹೋಮ್ ಸ್ಕ್ರೀನ್‌ಗೆ ಸೇರಿಸಲಾಗಿದೆ.',
  installDismissed: 'ಇನ್‌ಸ್ಟಾಲ್ ರದ್ದಾಗಿದೆ. ಬ್ರೌಸರ್ ಮೆನುವಿನಿಂದ ಯಾವಾಗ ಬೇಕಾದರೂ ಸೇರಿಸಬಹುದು.',

  welcomeName: (name) => `ಸ್ವಾಗತ, ${name}`,
  portalPageDesc: 'ನಿಮ್ಮ ವೈಯಕ್ತಿಕ ಶಿಫ್ಟ್, ಚೆಕ್‌ಲಿಸ್ಟ್, PPE ಪರಿಶೀಲನೆ ಮತ್ತು ಡ್ರಿಲ್ ವಿವರಗಳು.',
  currentAttendance: 'ಇಂದಿನ ಹಾಜರಾತಿ',
  checkedIn: 'ಕೆಲಸದಲ್ಲಿದ್ದಾರೆ (Check-in)',
  notCheckedIn: 'ಚೆಕ್-ಇನ್ ಆಗಿಲ್ಲ',
  shiftOpen: 'ಶಿಫ್ಟ್ ಚಾಲನೆಯಲ್ಲಿದೆ',
  noOpenShift: 'ಶಿಫ್ಟ್ ಇಲ್ಲ',
  checkInRecorded: (at) => `ಚೆಕ್-ಇನ್ ಸಮಯ: ${at}`,
  lastCheckOut: (at) => `ಕೊನೆಯ ಚೆಕ್-ಔಟ್: ${at}`,
  tapBadgePrompt: 'ಶಿಫ್ಟ್ ಆರಂಭಿಸಲು ಕಿಯೋಸ್ಕ್‌ನಲ್ಲಿ ನಿಮ್ಮ RFID ಕಾರ್ಡ್ ಟ್ಯಾಪ್ ಮಾಡಿ.',
  myChecklist: 'ನನ್ನ ಸುರಕ್ಷತಾ ಚೆಕ್‌ಲಿಸ್ಟ್',
  checklistCount: (v, a, t) => `ನಿಯಮ ${v} · ${t} ರಲ್ಲಿ ${a} ಉತ್ತರಿಸಲಾಗಿದೆ`,
  checklistWaitPrompt: 'ನಿಮ್ಮ ಶಿಫ್ಟ್ ಆರಂಭವಾದ ನಂತರ ಚೆಕ್‌ಲಿಸ್ಟ್ ಇಲ್ಲಿ ಕಾಣಿಸುತ್ತದೆ.',
  notAnswered: 'ಇನ್ನೂ ಉತ್ತರಿಸಿಲ್ಲ',
  answerBtn: 'ಉತ್ತರಿಸಿ',
  submitChecklistDesc: 'ನಿಮ್ಮ ಉತ್ತರ ಕಳುಹಿಸಿ; ಯಾವುದೇ ಸಮಸ್ಯೆಯಲ್ಲಿ ಮೇಲ್ವಿಚಾರಕರು ಸಹಾಯ ಮಾಡುತ್ತಾರೆ.',
  yourAnswer: 'ನಿಮ್ಮ ಉತ್ತರ',
  yes: 'ಹೌದು',
  no: 'ಇಲ್ಲ',
  notApplicable: 'ಅನ್ವಯಿಸುವುದಿಲ್ಲ',
  noOpenShiftTitle: 'ಸಕ್ರಿಯ ಶಿಫ್ಟ್ ಇಲ್ಲ',
  noOpenShiftDesc: 'ಕಿಯೋಸ್ಕ್‌ನಲ್ಲಿ ಕಾರ್ಡ್ ಟ್ಯಾಪ್ ಮಾಡಿ ಅಥವಾ ಮೇಲ್ವಿಚಾರಕರನ್ನು ಕೇಳಿ.',
  myPpeReview: 'ನನ್ನ PPE ಪರಿಶೀಲನೆ',
  ppeDesc: 'ನಿಮ್ಮ ಶಿಫ್ಟ್‌ಗಾಗಿ ಕಡ್ಡಾಯ ಸುರಕ್ಷತಾ ಸಾಧನ ತಪಾಸಣೆ ಸ್ಥಿತಿ.',
  cameraInspection: 'ಕಡ್ಡಾಯ ಕ್ಯಾಮೆರಾ ತಪಾಸಣೆ',
  manualInspection: 'ನೇರ ತಪಾಸಣೆ',
  reviewPending: 'ಪರಿಶೀಲನೆ ಬಾಕಿ ಇದೆ',
  noInspectionTitle: 'ಯಾವುದೇ ತಪಾಸಣೆ ದಾಖಲಾಗಿಲ್ಲ',
  noInspectionDesc: 'ಶಿಫ್ಟ್ ಆರಂಭವಾದಾಗ ಕಡ್ಡಾಯ ಸುರಕ್ಷತಾ ತಪಾಸಣೆ ದಾಖಲಾಗುತ್ತದೆ.',
  myDrill: 'ನನ್ನ ಡ್ರಿಲ್ ಸ್ಥಿತಿ',
  drillDesc: 'ಸಭೆ ಸೇರುವ ಸ್ಥಳದಲ್ಲಿ ಕಾರ್ಡ್ ಟ್ಯಾಪ್ ಅಥವಾ ಸಂಯೋಜಕರ ದೃಢೀಕರಣ.',
  confirmed: 'ದೃಢೀಕರಿಸಲಾಗಿದೆ',
  notConfirmed: 'ದೃಢೀಕರಿಸಲಾಗಿಲ್ಲ',
  recordedAt: (at) => `ದಾಖಲಾದ ಸಮಯ: ${at}`,
  musterTapPrompt: 'ಸಭೆ ಸೇರುವ ಸ್ಥಳದಲ್ಲಿ ಕಾರ್ಡ್ ಟ್ಯಾಪ್ ಮಾಡಿ ಅಥವಾ ಸಂಯೋಜಕರಿಗೆ ತಿಳಿಸಿ.',
  rosterAccountabilityNote: 'ಈ ಪಟ್ಟಿ ಸುರಕ್ಷತಾ ಲೆಕ್ಕಕ್ಕಾಗಿ ಮಾತ್ರ.',
  noActiveDrillTitle: 'ಪ್ರಸ್ತುತ ಯಾವುದೇ ಡ್ರಿಲ್ ಇಲ್ಲ',
  noActiveDrillDesc: 'ತುರ್ತು ಡ್ರಿಲ್ ಸಮಯದಲ್ಲಿ ನಿಮ್ಮ ಸ್ಥಿತಿ ಇಲ್ಲಿ ಕಾಣಿಸುತ್ತದೆ.',
  myConcerns: 'ನನ್ನ ಸುರಕ್ಷತಾ ದೂರುಗಳು',
  concernsDesc: 'ಯಾವುದೇ ಅಪಾಯವನ್ನು ವರದಿ ಮಾಡಿ ಮತ್ತು ಕ್ರಮವನ್ನು ಗಮನಿಸಿ.',
  reportConcern: 'ಸಮಸ್ಯೆ ತಿಳಿಸಿ',
  reportConcernTitle: 'ಸುರಕ್ಷತಾ ಸಮಸ್ಯೆಯನ್ನು ವರದಿ ಮಾಡಿ',
  reportConcernDesc: 'ನೀವು ಗಮನಿಸಿದ ವಿಷಯವನ್ನು ಬರೆಯಿರಿ. ಆಫ್‌ಲೈನ್ ಇದ್ದರೆ ಕಿಯೋಸ್ಕ್ ಬಟನ್ ಒತ್ತಿರಿ.',
  concernTitleLabel: 'ಸಮಸ್ಯೆ ಏನು?',
  detailsLabel: 'ವಿವರಗಳು',
  latestNote: 'ಹೊಸ ಮಾಹಿತಿ',
  noConcernsTitle: 'ಯಾವುದೇ ದೂರುಗಳಿಲ್ಲ',
  noConcernsDesc: 'ಯಾವುದೇ ಅಪಾಯ ಕಂಡರೆ "ಸಮಸ್ಯೆ ತಿಳಿಸಿ" ಒತ್ತಿರಿ.',
  latestEnvTitle: 'ಕೆಲಸದ ಸ್ಥಳದ ಗಾಳಿ ಮತ್ತು ತಾಪಮಾನ',
  latestEnvDesc: 'ಸೆನ್ಸಾರ್ ಕೇಂದ್ರಗಳಿಂದ ನೇರ ಮಾಹಿತಿ.',
  unavailable: 'ಲಭ್ಯವಿಲ್ಲ',
  noLiveEnvTitle: 'ನೇರ ಸೆನ್ಸಾರ್ ಮಾಹಿತಿ ಇಲ್ಲ',
  noLiveEnvDesc: 'ಸೆನ್ಸಾರ್ ಕೇಂದ್ರ ಸಂಪರ್ಕಗೊಂಡಿಲ್ಲ.',
  myShiftHistory: 'ನನ್ನ ಹಿಂದಿನ ಶಿಫ್ಟ್‌ಗಳು',
  openedCol: 'ಆರಂಭ',
  closedCol: 'ಮುಕ್ತಾಯ',
  checklistCol: 'ಚೆಕ್‌ಲಿಸ್ಟ್',

  metrics: {
    pm1: 'PM1 ಸೂಕ್ಷ್ಮ ಧೂಳು',
    pm25: 'PM2.5 ಧೂಳಿನ ಮಟ್ಟ',
    pm10: 'PM10 ಧೂಳು',
    temperature: 'ತಾಪಮಾನ',
    humidity: 'ತೇವಾಂಶ',
    sound_amplitude: 'ಶಬ್ದದ ಮಟ್ಟ',
  },
  statuses: {
    online: 'ಆನ್‌ಲೈನ್',
    offline: 'ಆಫ್‌ಲೈನ್',
    stale: 'ಹಳೆಯ ಡೇಟಾ',
    unknown: 'ತಿಳಿದಿಲ್ಲ',
    valid: 'ಸರಿ',
    uncertain: 'ಅನಿಶ್ಚಿತ',
    missing: 'ಕಾಣೆಯಾಗಿದೆ',
    invalid: 'ಅಮಾನ್ಯ',
    warming_up: 'ಸಿದ್ಧವಾಗುತ್ತಿದೆ',
    pending: 'ಬಾಕಿ',
    observed: 'ಗಮನಿಸಲಾಗಿದೆ',
    not_observed: 'ಕಂಡುಬಂದಿಲ್ಲ',
    manual_review: 'ನೇರ ಪರಿಶೀಲನೆ',
    active: 'ಸಕ್ರಿಯ',
    inactive: 'ನಿಷ್ಕ್ರಿಯ',
    completed: 'ಪೂರ್ಣಗೊಂಡಿದೆ',
    cancelled: 'ರದ್ದಾಗಿದೆ',
    confirmed: 'ದೃಢೀಕೃತ',
    open: 'ತೆರೆದಿದೆ',
    acknowledged: 'ಪರಿಗಣಿಸಲಾಗಿದೆ',
    resolved: 'ಪರಿಹರಿಸಲಾಗಿದೆ',
    recorded: 'ದಾಖಲಾಗಿದೆ',
    needs_review: 'ಪರಿಶೀಲನೆ ಅಗತ್ಯ',
    yes: 'ಹೌದು',
    no: 'ಇಲ್ಲ',
    not_applicable: 'ಅನ್ವಯಿಸುವುದಿಲ್ಲ',
  },

  overviewDesc: 'ಉದ್ಯೋಗಿಗಳ ಹಾಜರಾತಿ, ಸುರಕ್ಷತಾ ಪರಿಶೀಲನೆ, ಗಾಳಿ ಗುಣಮಟ್ಟ ಮತ್ತು ಡ್ರಿಲ್‌ಗಳ ನೇರ ಮೇಲ್ವಿಚಾರಣೆ.',
  statEmployeesIn: 'ಹಾಜರಾದ ಉದ್ಯೋಗಿಗಳು',
  statEmployeesInDesc: 'ಸಕ್ರಿಯ ಶಿಫ್ಟ್ ಇರುವ ಉದ್ಯೋಗಿಗಳು',
  statPendingReviews: 'ಬಾಕಿ ಪರಿಶೀಲನೆಗಳು',
  statPendingReviewsDesc: 'PPE ಮತ್ತು QR ದಾಖಲೆಗಳು ಬಾಕಿ ಇವೆ',
  statOpenIncidents: 'ತೆರೆದ ದೂರುಗಳು',
  statOpenIncidentsDesc: 'ಪರಿಹಾರವಾಗದ ಸಮಸ್ಯೆಗಳು',
  statDevicesOnline: 'ಆನ್‌ಲೈನ್ ಸಾಧನಗಳು',
  statDevicesOnlineDesc: 'ಪ್ರಸ್ತುತ ಸಕ್ರಿಯವಾಗಿದೆ',
  envOverviewTitle: 'ಪರಿಸರ ಸಾರಾಂಶ',
  envOverviewDesc: 'ಸೆನ್ಸಾರ್ ಕೇಂದ್ರಗಳಿಂದ ಗಾಳಿಯ ಕಣಗಳ ಅಂದಾಜು',
  viewEnvironment: 'ಪರಿಸರ ನೋಡಿ',
  reviewQueueTitle: 'ಪರಿಶೀಲನಾ ಸರತಿ',
  reviewQueueDesc: 'ಮೇಲ್ವಿಚಾರಕರ ಪರಿಶೀಲನೆಗಾಗಿ ದಾಖಲೆಗಳು',
  viewReviews: 'ಪರಿಶೀಲನೆ ನೋಡಿ',
  drillAccTitle: 'ಡ್ರಿಲ್ ಲೆಕ್ಕಾಚಾರ',
  drillAccDesc: 'RFID ಮಸ್ಟರ್ ಸ್ಟೇಷನ್ ಮತ್ತು ಸಂಯೋಜಕರ ಮೂಲಕ ರೋಸ್ಟರ್ ದೃಢೀಕರಣ',
  manageDrills: 'ಡ್ರಿಲ್ ನಿರ್ವಹಿಸಿ',
  deviceHealthTitle: 'ಸಾಧನಗಳ ಸ್ಥಿತಿ',
  deviceHealthDesc: 'ಸಂಪರ್ಕ ಮತ್ತು ಮಾದರಿ ಗುಣಮಟ್ಟ ಪ್ರತ್ಯೇಕವಾಗಿ',
  viewDevices: 'ಸಾಧನಗಳನ್ನು ನೋಡಿ',
  employeesPageDesc: 'ಉದ್ಯೋಗಿಗಳು, RFID ಕಾರ್ಡ್‌ಗಳು, ಶಿಫ್ಟ್‌ಗಳು ಮತ್ತು ಚೆಕ್‌ಲಿಸ್ಟ್‌ಗಳನ್ನು ನಿರ್ವಹಿಸಿ.',
  enrollEmployee: 'ಉದ್ಯೋಗಿ ಸೇರಿಸಿ',
  enrolledEmployees: 'ನೋಂದಾಯಿತ ಉದ್ಯೋಗಿಗಳು',
  checkedInLabel: 'ಹಾಜರಾದವರು',
  openChecklists: 'ಬಾಕಿ ಚೆಕ್‌ಲಿಸ್ಟ್‌ಗಳು',
  employeeRoster: 'ಉದ್ಯೋಗಿಗಳ ಪಟ್ಟಿ',
  employeeRosterDesc: 'ಉದ್ಯೋಗಿಗಳನ್ನು ಹುಡುಕಿ ಮತ್ತು ವಿವರಗಳನ್ನು ನಿರ್ವಹಿಸಿ.',
  settingsTitle: 'ಸೆಟ್ಟಿಂಗ್‌ಗಳು ಮತ್ತು ಆಡಳಿತ',
  settingsDesc: 'ಭಾಷೆ, ಸೈನ್ ಇನ್ ಮತ್ತು ಸುರಕ್ಷತಾ ನೀತಿಗಳನ್ನು ಹೊಂದಿಸಿ.',

  guideBtn: 'ಸಹಾಯ / ಬಳಸುವುದು ಹೇಗೆ',
  guideCardTitle: 'ಸುಲಭದ 4 ಹಂತಗಳ ಫೋನ್ ಮಾರ್ಗದರ್ಶಿ',
  guideCardDesc: 'ಪ್ರತಿದಿನದ ಸುರಕ್ಷತಾ ತಪಾಸಣೆಯ ಸರಳ ಹಂತಗಳು — ನೋಡಲು "ಮಾರ್ಗದರ್ಶಿ ಪ್ರಾರಂಭಿಸಿ" ಒತ್ತಿರಿ.',
  guideStartBtn: 'ಮಾರ್ಗದರ್ಶಿ ಪ್ರಾರಂಭಿಸಿ',
  guideHideBtn: 'ಮರೆಮಾಡಿ',
  guideStepOf: (cur, total) => `ಹಂತ ${cur} / ${total}`,
  guidePrev: 'ಹಿಂದೆ',
  guideNext: 'ಮುಂದಿನ ಹಂತ',
  guideFinish: 'ಅರ್ಥವಾಯಿತು!',
  guideSteps: [
    {
      title: '1. ಮೇಲಿನ ಹಸಿರು ಬಾಕ್ಸ್ ನೋಡಿ',
      body: 'ನೀವು ಇಂದು ಕಾರ್ಡ್ ಟ್ಯಾಪ್ ಮಾಡಿ ಕೆಲಸಕ್ಕೆ ಬಂದಿದ್ದೀರಾ ಎಂಬುದನ್ನು ಈ ಹಸಿರು ಬಾಕ್ಸ್ ತೋರಿಸುತ್ತದೆ.',
    },
    {
      title: '2. ದಿನದ ಸುರಕ್ಷತಾ ಪ್ರಶ್ನೆಗಳಿಗೆ ಉತ್ತರಿಸಿ',
      body: '"ನನ್ನ ಸುರಕ್ಷತಾ ಚೆಕ್‌ಲಿಸ್ಟ್" ನಲ್ಲಿರುವ ಪ್ರತಿಯೊಂದು ಪ್ರಶ್ನೆಯ ಮುಂದೆ "ಉತ್ತರಿಸಿ" ಒತ್ತಿ, ಹೌದು ಅಥವಾ ಇಲ್ಲ ಆಯ್ಕೆಮಾಡಿ.',
    },
    {
      title: '3. ಅಪಾಯ ಕಂಡರೆ ತಕ್ಷಣ ತಿಳಿಸಿ',
      body: 'ಹೊಗೆ, ಎಣ್ಣೆ ಚೆಲ್ಲುವುದು ಅಥವಾ ತಂತಿ ತೊಂದರೆ ಕಂಡರೆ "ಸಮಸ್ಯೆ ತಿಳಿಸಿ" ಬಟನ್ ಒತ್ತಿರಿ — ಮೇಲ್ವಿಚಾರಕರಿಗೆ ತಕ್ಷಣ ಸಂದೇಶ ಹೋಗುತ್ತದೆ.',
    },
    {
      title: '4. ಗಾಳಿ ಮತ್ತು ಡ್ರಿಲ್ ಸ್ಥಿತಿ ನೋಡಿ',
      body: 'ಕೆಳಗೆ ಕೆಲಸದ ಸ್ಥಳದ ಗಾಳಿ ಮತ್ತು ತಾಪಮಾನ ನೋಡಿ. ಡ್ರಿಲ್ ಸಮಯದಲ್ಲಿ ಸೇರುವ ಸ್ಥಳದಲ್ಲಿ ಕಾರ್ಡ್ ಟ್ಯಾಪ್ ಮಾಡಿ.',
    },
  ],
  guideQuickCards: [
    { step: 'ಹಂತ 1', title: 'ಕಾರ್ಡ್ ಟ್ಯಾಪ್', tip: 'ಕೆಲಸಕ್ಕೆ ಬಂದಾಗ ಯಂತ್ರದ ಬಳಿ ಕಾರ್ಡ್ ಟ್ಯಾಪ್ ಮಾಡಿ.' },
    { step: 'ಹಂತ 2', title: 'ಉತ್ತರ ನೀಡಿ', tip: 'ಪ್ರತಿ ಪ್ರಶ್ನೆಗೆ ಹೌದು ಅಥವಾ ಇಲ್ಲ ಆಯ್ಕೆಮಾಡಿ ಉಳಿಸಿ.' },
    { step: 'ಹಂತ 3', title: 'ದೂರು ಸಲ್ಲಿಸಿ', tip: 'ಯಾವುದೇ ಅಪಾಯ ಕಂಡರೆ "ಸಮಸ್ಯೆ ತಿಳಿಸಿ" ಒತ್ತಿರಿ.' },
    { step: 'ಹಂತ 4', title: 'ಗಾಳಿ ಮತ್ತು ಡ್ರಿಲ್', tip: 'ಗಾಳಿಯ ಸ್ಥಿತಿ ಮತ್ತು ಡ್ರಿಲ್ ದೃಢೀಕರಣ ಇಲ್ಲಿ ನೋಡಿ.' },
  ],
  toastSignedIn: 'ಸುರಕ್ಷಿತವಾಗಿ ಸೈನ್ ಇನ್ ಆಗಿದ್ದೀರಿ',
  toastSignedOut: 'ಸುರಕ್ಷಿತವಾಗಿ ಸೈನ್ ಔಟ್ ಆಗಿದ್ದೀರಿ',
  toastLangChanged: 'ಭಾಷೆಯನ್ನು ಬದಲಾಯಿಸಲಾಗಿದೆ',
  toastSavedTitle: 'ಮಾಹಿತಿ ಉಳಿಸಲಾಗಿದೆ',
  checklistLabels: {
    'Helmet, gloves, and safety boots worn properly?': 'ಹೆಲ್ಮೆಟ್, ಕೈಗವಸು ಮತ್ತು ಸುರಕ್ಷತಾ ಬೂಟುಗಳನ್ನು ಸರಿಯಾಗಿ ಧರಿಸಿದ್ದೀರಾ?',
    'Workstation clear of flammable material and spills?': 'ಕೆಲಸದ ಸ್ಥಳದಲ್ಲಿ ಎಣ್ಣೆ ಸೋರಿಕೆ ಅಥವಾ ಬೆಂಕಿ ಹತ್ತುವ ವಸ್ತುಗಳು ಇಲ್ಲವೇ?',
    'Emergency exit path unobstructed?': 'ತುರ್ತು ಹೊರಹೋಗುವ ದಾರಿ ಯಾವುದೇ ಅಡಚಣೆಯಿಲ್ಲದೆ ಖಾಲಿಯಾಗಿದೆಯೇ?',
    'Pre-shift safety briefing completed?': 'ಶಿಫ್ಟ್ ಆರಂಭಕ್ಕೂ ಮುನ್ನ ಸುರಕ್ಷತಾ ಮಾಹಿತಿ ಪೂರ್ಣಗೊಂಡಿದೆಯೇ?',
  },
};

const dictionaries: Record<Language, TranslationDict> = { en, hi, ta, te, kn };

const STORAGE_KEY = 'fireguard.lang';
const MANUAL_KEY = 'fireguard.lang.manual';

function readInitialLang(): Language {
  try {
    const saved = localStorage.getItem(STORAGE_KEY) as Language | null;
    if (saved && languages.includes(saved)) return saved;
  } catch {
    // Ignore storage access errors in private contexts.
  }
  return 'en';
}

type I18nValue = {
  lang: Language;
  setLang: (next: Language, manual?: boolean) => void;
  t: TranslationDict;
  statusText: (raw: string) => string;
  hasManualChoice: () => boolean;
};

const I18nContext = createContext<I18nValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Language>(readInitialLang);

  function setLang(next: Language, manual = true) {
    setLangState(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
      if (manual) localStorage.setItem(MANUAL_KEY, '1');
    } catch {
      // Ignore storage access errors.
    }
  }

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const t = dictionaries[lang];

  function statusText(raw: string): string {
    const key = raw.toLowerCase();
    return t.statuses[key] ?? raw.replaceAll('_', ' ').replace(/^./, (c) => c.toUpperCase());
  }

  function hasManualChoice(): boolean {
    try {
      return localStorage.getItem(MANUAL_KEY) === '1';
    } catch {
      return false;
    }
  }

  return (
    <I18nContext.Provider value={{ lang, setLang, t, statusText, hasManualChoice }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('I18nProvider missing.');
  return ctx;
}

export function LanguagePicker({ variant = 'compact' }: { variant?: 'compact' | 'pills' }) {
  const { lang, setLang, t } = useI18n();
  const { show } = useToast();

  function pick(code: Language) {
    setLang(code, true);
    const chosen = languageOptions.find((l) => l.code === code);
    const nextDict = dictionaries[code];
    show({
      title: nextDict.toastLangChanged,
      description: chosen?.native,
      tone: 'info',
      duration: 2400,
    });
  }

  if (variant === 'pills') {
    return (
      <div className="flex flex-wrap gap-2" role="group" aria-label={t.languageLabel}>
        {languageOptions.map((opt) => (
          <button
            key={opt.code}
            type="button"
            aria-pressed={lang === opt.code}
            onClick={() => pick(opt.code)}
            className={`min-h-[38px] rounded-full border px-3.5 py-1.5 text-[13.5px] font-semibold transition-all active:scale-[0.97] ${
              lang === opt.code
                ? 'border-white bg-white text-sidebar shadow-sm'
                : 'border-white/25 bg-white/10 text-emerald-50 hover:bg-white/15'
            }`}
          >
            {opt.native}
          </button>
        ))}
      </div>
    );
  }

  return (
    <label
      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md border border-current/15 bg-white/95 px-2.5 text-xs font-semibold text-foreground shadow-xs"
      aria-label={t.languageLabel}
    >
      <Languages size={14} className="shrink-0 opacity-75" aria-hidden="true" />
      <select
        aria-label={t.languageLabel}
        value={lang}
        onChange={(e) => pick(e.target.value as Language)}
        className="cursor-pointer border-0 bg-transparent py-1 pr-1 text-xs font-semibold focus:outline-none"
      >
        {languageOptions.map((opt) => (
          <option key={opt.code} value={opt.code} className="text-foreground">
            {opt.native}
          </option>
        ))}
      </select>
    </label>
  );
}
