import { HEIGHT_SCALE, ISLAND_SCALE } from '../utils/terrain';

export type ZoneId =
  | 'arrival'
  | 'hub'
  | 'trading'
  | 'booking'
  | 'pilot'
  | 'observatory'
  | 'studio';

export type ProjectId = 'trading' | 'booking' | 'pilot';

export interface ZoneConfig {
  id: ZoneId;
  order: number;
  name: string;
  shortLabel: string;
  subtitle: string;
  position: [number, number, number];
  dockOffset: [number, number, number];
  cameraOffset: [number, number, number];
  teaser: string;
  accentColor: string;
  badgeColor: string;
  mapCoords: { x: number; y: number };
  interactiveOverlay: 'none' | ProjectId | 'observatory' | 'studio';
}

export interface CaseStudyDecision {
  title: string;
  rationale: string;
}

export interface ProjectCaseStudy {
  id: ProjectId;
  number: string;
  title: string;
  productName: string;
  zoneName: string;
  theme: string;
  teaser: string;
  accentColor: string;
  insightTitle: string;
  insightQuote: string;
  insightSummary: string;
  context: string;
  targetUsers: string;
  roleAndScope: string;
  keyFlows: string[];
  decisions: CaseStudyDecision[];
  previewHighlights: {
    label: string;
    detail: string;
  }[];
  // Optional: drop real PNG/JPG mockups in public/projects/ and list them here
  screenshotUrls?: {
    caption: string;
    src: string;
  }[];
  learnings: string[];
}

export interface ConnectingDotItem {
  projectId: ProjectId;
  label: string;
  challenge: string;
  principle: string;
  summary: string;
  accentColor: string;
}

export interface ExperienceItem {
  role: string;
  focus: string;
  description: string;
}

export const SITE_META = {
  title: 'A Journey Through What I Build',
  shortTitle: 'Taufiek Maulana',
  tagline: 'Every project starts with a problem. Every journey leads to a solution.',
  greeting:
    "Hi, I'm Taufiek Maulana — a Senior UI/UX & Graphic Designer at Astronacci International who loves making complicated things feel simple. Pilot the mini UFO rover across this floating island—or jump straight into the curated project overview.",
  disclaimer:
    'No timers, no scores, no locked content. Explore at your own pace or switch to Direct Portfolio anytime.',
};

export const JOURNAL_COPY = {
  empty: 'Every journey starts somewhere. Choose your first project.',
  partial: 'Every project tells a different story. Keep exploring, or revisit your favorites.',
  completed:
    'Three projects. Three perspectives. One belief: design should help people move forward.',
};

export const ZONES: ZoneConfig[] = [
  {
    id: 'arrival',
    order: 1,
    name: 'Arrival Landing Pad',
    shortLabel: 'Landing Pad',
    subtitle: 'Scene 01 · Arrival',
    position: [0, 0, 17.5 * ISLAND_SCALE],
    dockOffset: [0, 0, 0],
    cameraOffset: [4.8, 3.6, 8.8],
    teaser: 'Your floating island journey begins right here.',
    accentColor: '#ffd276',
    badgeColor: '#ffd276',
    mapCoords: { x: 50, y: 84 },
    interactiveOverlay: 'none',
  },
  {
    id: 'hub',
    order: 2,
    name: 'Compass Plaza',
    shortLabel: 'Compass Hub',
    subtitle: 'Scene 02 · Choose Your Journey',
    position: [0, 0, 6.2 * ISLAND_SCALE],
    dockOffset: [0, 0, 2.2],
    cameraOffset: [0, 11.5, 13.5],
    teaser: 'Pick a glowing trail to explore Orbi Trade, Booka, or 14daypilot.',
    accentColor: '#ffe29a',
    badgeColor: '#ffe29a',
    mapCoords: { x: 50, y: 63 },
    interactiveOverlay: 'none',
  },
  {
    id: 'trading',
    order: 3,
    name: 'Orbi Trade Outpost',
    shortLabel: 'Orbi Trade',
    subtitle: 'Scene 03 · Clarity in Complexity',
    position: [-15.8 * ISLAND_SCALE, 0, 5.2 * ISLAND_SCALE],
    dockOffset: [3.2, 0, 2.6],
    cameraOffset: [6.5, 7.2, 11.5],
    teaser:
      'When everything moves fast, how do you make the right information easier to find?',
    accentColor: '#38e8ff',
    badgeColor: '#67e8f9',
    mapCoords: { x: 22, y: 62 },
    interactiveOverlay: 'trading',
  },
  {
    id: 'booking',
    order: 4,
    name: 'Booka Pavilion',
    shortLabel: 'Booka',
    subtitle: 'Scene 04 · Simplicity in Action',
    position: [15.5 * ISLAND_SCALE, 0, 3.2 * ISLAND_SCALE],
    dockOffset: [-3.8, 0, 3.4],
    cameraOffset: [-7.0, 7.4, 11.8],
    teaser: "What if making a reservation didn't feel like a task?",
    accentColor: '#7dd3fc',
    badgeColor: '#bae6fd',
    mapCoords: { x: 78, y: 58 },
    interactiveOverlay: 'booking',
  },
  {
    id: 'pilot',
    order: 5,
    name: '14daypilot Airfield',
    shortLabel: '14daypilot',
    subtitle: 'Scene 05 · Confidence Through Progress',
    position: [-13.2 * ISLAND_SCALE, 1.5 * HEIGHT_SCALE, -10.8 * ISLAND_SCALE],
    dockOffset: [2.15, 0, 6.35],
    cameraOffset: [7.2, 8.2, 12.2],
    teaser: 'Every pilot starts somewhere. How do you make the next step clear?',
    accentColor: '#f87171',
    badgeColor: '#fca5a5',
    mapCoords: { x: 27, y: 31 },
    interactiveOverlay: 'pilot',
  },
  {
    id: 'observatory',
    order: 6,
    name: 'Constellation Observatory',
    shortLabel: 'Observatory',
    subtitle: 'Scene 06 · Connecting the Dots',
    position: [0.5 * ISLAND_SCALE, 2.8 * HEIGHT_SCALE, -7.8 * ISLAND_SCALE],
    dockOffset: [0, 0, 3.8],
    cameraOffset: [0, 9.6, 13.0],
    teaser: 'Three industries, one unifying design philosophy.',
    accentColor: '#facc15',
    badgeColor: '#fde68a',
    mapCoords: { x: 51, y: 37 },
    interactiveOverlay: 'observatory',
  },
  {
    id: 'studio',
    order: 7,
    name: 'Designer Studio Basecamp',
    shortLabel: 'Meet Me',
    subtitle: 'Scene 07 · Meet the Designer',
    position: [4.8 * ISLAND_SCALE, 4.5 * HEIGHT_SCALE, -18.5 * ISLAND_SCALE],
    dockOffset: [-1.4, 0, 3.2],
    cameraOffset: [-5.4, 5.8, 10.6],
    teaser: 'Step up to the geodesic studio dome overlooking the aurora sky.',
    accentColor: '#fbbf24',
    badgeColor: '#fcd34d',
    mapCoords: { x: 58, y: 16 },
    interactiveOverlay: 'studio',
  },
];

export const PROJECTS: Record<ProjectId, ProjectCaseStudy> = {
  trading: {
    id: 'trading',
    number: '01',
    title: 'Orbi Trade',
    productName: 'Orbi Trade — Forex & Stocks Trading Platform',
    zoneName: 'Orbi Trade Outpost',
    theme: 'Clarity in complexity',
    teaser:
      'When everything moves fast, how do you make the right information easier to find?',
    accentColor: '#38e8ff',
    insightTitle: 'Designing for rapid clarity',
    insightQuote: 'Make the important things easier to understand.',
    insightSummary:
      'When interfaces serve dense market and education data, visual calm and strict hierarchy help users read state first and act with confidence second.',
    context:
      'Trading and financial education platforms combine live signals, learning content, and account status in one space. This project explores how structured visual hierarchy reduces scanning fatigue for everyday learners and active members inspired by Astronacci Superapp & A-Club.',
    targetUsers:
      'Retail learners, club members, and intermediate traders who check market direction and educational insights on the move.',
    roleAndScope:
      'UI/UX Design & Graphic Design — information architecture, navigation patterns, mobile/web card hierarchy, visual states, and supporting interface graphics.',
    keyFlows: [
      'Home snapshot separating account readiness from market noise',
      'Instrument selection with calm, scannable trend & level summaries',
      'Structured review step before confirming any simulated action or alert',
      'Contextual learning cues paired directly beside chart states',
    ],
    decisions: [
      {
        title: 'Progressive density over all-at-once dashboards',
        rationale:
          'Surface trend direction, key level, and risk reminder at the top level while tucking deeper notes into expandable views.',
      },
      {
        title: 'Consistent color semantics',
        rationale:
          'Reserve saturated cyan and warm amber for meaningful states and focal signals rather than decorative chrome.',
      },
      {
        title: 'Clear feedback after every action',
        rationale:
          'Pair simulated reviews with plain-language confirmation states so users always know what happened next.',
      },
    ],
    previewHighlights: [
      {
        label: 'Account Snapshot',
        detail: 'Calm top card separating readiness status from watchlist feeds.',
      },
      {
        label: 'Instrument Detail',
        detail: 'Forex & Stocks candlestick chart with EMA-9 trend, support/resistance, and OHLC readout.',
      },
      {
        label: 'Action Review',
        detail: 'Structured summary screen that slows down hasty mistakes.',
      },
    ],
    screenshotUrls: [],
    learnings: [
      'Calm typography and generous spacing often do more for comprehension than extra visual indicators.',
      'Education belongs near the decision moment rather than buried inside a separate library tab.',
      'All sample figures inside this interactive demo are strictly fictitious placeholders for UX demonstration.',
    ],
  },
  booking: {
    id: 'booking',
    number: '02',
    title: 'Booka',
    productName: 'booka.id — Multi-Tenant Clinic Booking & Scheduling',
    zoneName: 'Booka Pavilion',
    theme: 'Simplicity in action',
    teaser: "What if making a reservation didn't feel like a task?",
    accentColor: '#7dd3fc',
    insightTitle: 'Removing friction, keeping clarity',
    insightQuote: 'Remove unnecessary steps, not useful information.',
    insightSummary:
      'A good booking flow feels light without hiding details people care about—duration, availability state, and what to expect remain clear at every step.',
    context:
      'Multi-tenant clinic scheduling platforms need to serve different clinics and services while keeping appointment booking effortless for patients. This case study focuses on booka—turning multi-step scheduling into a serene, predictable journey.',
    targetUsers:
      'Patients booking consultations from their phone, and clinic staff who rely on accurate, clear appointment summaries.',
    roleAndScope:
      'UI/UX Design & Visual Direction — search-to-confirmation flow, service selection cards, availability calendar states, confirmation clarity, and multi-clinic theming foundations.',
    keyFlows: [
      'Browse and select a clinic service with duration & quick context upfront',
      'Pick an available date and time slot with clear open vs. booked states',
      'Review a single uncluttered summary before confirming',
      'Receive a calm confirmation card with clear next-step expectations',
    ],
    decisions: [
      {
        title: 'Show availability honestly',
        rationale:
          'Differentiate open, limited, and unavailable slots with both contrast and labels so users never guess why a button is disabled.',
      },
      {
        title: 'Keep essential details visible during selection',
        rationale:
          'Display service name and duration persistently in the summary so users never backtrack just to verify what they picked.',
      },
      {
        title: 'Calm white-space rhythm',
        rationale:
          'Healthcare and clinic booking benefits from reassuring, airy spacing rather than urgent countdown patterns.',
      },
    ],
    previewHighlights: [
      {
        label: 'Service Picker',
        detail: 'Clean cards highlighting purpose, duration, and visit type.',
      },
      {
        label: 'Slot Selector',
        detail: 'Unambiguous time grid distinguishing open vs. full sessions.',
      },
      {
        label: 'Summary & Confirmation',
        detail: 'One-glance review before finishing the reservation.',
      },
    ],
    screenshotUrls: [],
    learnings: [
      'Simplifying a form is rarely about deleting fields—it is about grouping them in the order people naturally think.',
      'Reassuring empty and unavailable states matter just as much as the happy path.',
      'This interactive demo simulates a reservation locally; no real appointments or payments are made.',
    ],
  },
  pilot: {
    id: 'pilot',
    number: '03',
    title: '14daypilot',
    productName: '14DAYPILOT Flight Academy LMS',
    zoneName: '14daypilot Airfield',
    theme: 'Confidence through progress',
    teaser: 'Every pilot starts somewhere. How do you make the next step clear?',
    accentColor: '#f87171',
    insightTitle: 'Structuring long journeys into small wins',
    insightQuote: 'Make big goals feel achievable, one step at a time.',
    insightSummary:
      'Learning complex subjects feels less intimidating when progress is visible, feedback is encouraging, and the very next step is unmistakable.',
    context:
      'Aviation theory and exam preparation demand steady focus across many lessons. For 14DAYPILOT Flight Academy LMS, the design goal was organizing dense curriculum material into clear, motivating milestones that help students always know where to continue.',
    targetUsers:
      'Student pilots and aviation learners balancing structured study modules, practice checkpoints, and self-paced review.',
    roleAndScope:
      'UI/UX Design & Graphic Design — LMS dashboard layout, module structure, checkpoint interaction states, progress feedback patterns, and visual learning aids.',
    keyFlows: [
      'Learning dashboard showing current track and one highlighted next step',
      'Module overview breaking lessons into approachable checkpoints',
      'Quick knowledge check with immediate, constructive feedback',
      'Visible progress update reinforcing momentum after each completion',
    ],
    decisions: [
      {
        title: 'One primary "Next Step" cue',
        rationale:
          'Prevent decision paralysis by spotlighting the most helpful lesson to continue rather than listing dozens of equal options.',
      },
      {
        title: 'Supportive checkpoint feedback',
        rationale:
          'Explain why an answer fits instead of simply marking it right or wrong, reinforcing real understanding.',
      },
      {
        title: 'Visible milestone progress',
        rationale:
          'Clear module progress bars help learners appreciate steady effort across a long syllabus.',
      },
    ],
    previewHighlights: [
      {
        label: 'Study Dashboard',
        detail: 'Calm overview anchored by the recommended next module.',
      },
      {
        label: 'Module Checkpoint',
        detail: 'Low-pressure practice question with instant plain-English feedback.',
      },
      {
        label: 'Progress View',
        detail: 'Immediate visual reinforcement showing forward movement.',
      },
    ],
    screenshotUrls: [],
    learnings: [
      'Clarity of sequence matters even more in learning apps than visual novelty.',
      'Encouraging micro-feedback turns checkpoints into confidence builders rather than anxiety triggers.',
      'Note: The interactive quiz here is a UX demonstration of a learning app, not official flight training.',
    ],
  },
};

export const CONNECTING_DOTS: ConnectingDotItem[] = [
  {
    projectId: 'trading',
    label: 'Orbi Trade',
    challenge: 'Complexity of information',
    principle: 'Clarity',
    summary:
      'Organizing fast-moving data and learning cues so the signal stands out above the noise.',
    accentColor: '#38e8ff',
  },
  {
    projectId: 'booking',
    label: 'Booka',
    challenge: 'Friction in completing a goal',
    principle: 'Simplicity',
    summary:
      'Trimming unnecessary detours while keeping every detail users actually rely on easy to scan.',
    accentColor: '#7dd3fc',
  },
  {
    projectId: 'pilot',
    label: '14daypilot',
    challenge: 'Long learning journey',
    principle: 'Progress',
    summary:
      'Turning ambitious curricula into approachable steps with clear feedback and momentum.',
    accentColor: '#f87171',
  },
];

export const DESIGNER_PROFILE = {
  name: 'Taufiek Maulana',
  company: 'Astronacci International',
  location: 'Jakarta, Indonesia',
  heading: 'Taufiek Maulana',
  role: 'Senior UI/UX Designer · Astronacci International',
  intro:
    "I'm Taufiek Maulana, a Jakarta-based Senior UI/UX & Graphic Designer and tech enthusiast at Astronacci International. I build clear, intuitive web and mobile products that make dense information feel calmer and easier to navigate—across financial & trading tools, clinic booking SaaS (booka), and aviation learning platforms (14DAYPILOT Flight Academy LMS).",
  coreStrengths: [
    {
      title: 'UI/UX Design for Web & Mobile',
      detail: 'Information architecture, user flows, design systems, and crisp interactive prototypes.',
    },
    {
      title: 'Graphic & Visual Communication',
      detail: 'Clear visual hierarchy, marketing graphics, and cohesive brand-aligned assets.',
    },
    {
      title: 'Product Thinking Across Industries',
      detail: 'Hands-on focus spanning financial/trading interfaces, booking SaaS, and aviation LMS.',
    },
  ],
  tools: ['Figma', 'Adobe Photoshop', 'Canva', 'Next.js', 'TypeScript', 'Vite'],
  timelineHooks: [
    {
      role: 'Senior UI/UX Designer · Astronacci International',
      focus: 'Trading Tools, Superapp & A-Club Ecosystem',
      description:
        'Designing and refining user-friendly web & mobile trading tools, financial education flows, and high-density dashboards aligned with the Astronacci ecosystem.',
    },
    {
      role: 'Multi-Tenant Booking SaaS',
      focus: 'Frictionless reservation flows',
      description:
        'Designing patient-friendly scheduling, availability states, and service clarity for booka.',
    },
    {
      role: 'Aviation Learning Platforms',
      focus: 'Structured curriculum & progress UX',
      description:
        'Crafting approachable modules, progress cues, and supportive study dashboards for 14DAYPILOT Flight Academy LMS.',
    },
  ] as ExperienceItem[],
  // Update these fields with your real contact details and CV URL when ready.
  contact: {
    email: 'taufiek.maulana@gmail.com' as string | null,
    cvUrl: null as string | null,
    availabilityNote:
      'Open to UI/UX Design, Graphic Design, and Product Design collaborations.',
    links: [] as { label: string; url: string }[],
  },
};

export type MarketCategory = 'Forex' | 'Stocks';
export type TimeframeKey = '15M' | '1H' | '4H' | '1D';

export interface CandlePoint {
  t: string;
  o: number;
  h: number;
  l: number;
  c: number;
  v: number;
}

export interface TradingSampleInstrument {
  symbol: string;
  name: string;
  market: MarketCategory;
  exchange: string;
  category: string;
  decimals: number;
  samplePrice: string;
  deltaLabel: string;
  trend: 'Bullish' | 'Consolidating' | 'Bearish';
  supportPrice: number;
  resistancePrice: number;
  keyLevel: string;
  entryZone: string;
  stopZone: string;
  targetZone: string;
  rrRatio: string;
  riskNote: string;
  candles: CandlePoint[];
  summary: string;
}

export const TRADING_DEMO_INSTRUMENTS: TradingSampleInstrument[] = [
  {
    symbol: 'XAU/USD',
    name: 'Gold Spot / US Dollar',
    market: 'Forex',
    exchange: 'Spot Metal',
    category: 'Forex · Spot Metal',
    decimals: 2,
    samplePrice: '2,642.50',
    deltaLabel: '+0.84%',
    trend: 'Bullish',
    supportPrice: 2618,
    resistancePrice: 2658,
    keyLevel: 'Support 2,618 · Resistance 2,658',
    entryZone: '2,632 – 2,638',
    stopZone: '2,616.00',
    targetZone: '2,668.00',
    rrRatio: '1 : 2.1',
    riskNote: 'Wait for a clean retest above support before sizing conviction.',
    candles: [
      { t: '01:00', o: 2615.0, h: 2621.2, l: 2612.8, c: 2619.6, v: 42 },
      { t: '02:00', o: 2619.6, h: 2624.5, l: 2617.1, c: 2618.4, v: 36 },
      { t: '03:00', o: 2618.4, h: 2626.8, l: 2616.9, c: 2625.1, v: 58 },
      { t: '04:00', o: 2625.1, h: 2629.4, l: 2622.2, c: 2627.8, v: 49 },
      { t: '05:00', o: 2627.8, h: 2630.6, l: 2621.8, c: 2623.5, v: 44 },
      { t: '06:00', o: 2623.5, h: 2632.0, l: 2622.5, c: 2630.9, v: 63 },
      { t: '07:00', o: 2630.9, h: 2637.4, l: 2629.0, c: 2635.8, v: 74 },
      { t: '08:00', o: 2635.8, h: 2638.9, l: 2631.2, c: 2632.6, v: 51 },
      { t: '09:00', o: 2632.6, h: 2641.5, l: 2631.8, c: 2639.7, v: 82 },
      { t: '10:00', o: 2639.7, h: 2646.2, l: 2638.1, c: 2644.0, v: 76 },
      { t: '11:00', o: 2644.0, h: 2647.8, l: 2639.5, c: 2640.8, v: 55 },
      { t: '12:00', o: 2640.8, h: 2644.9, l: 2636.4, c: 2637.9, v: 48 },
      { t: '13:00', o: 2637.9, h: 2645.6, l: 2636.8, c: 2643.8, v: 68 },
      { t: '14:00', o: 2643.8, h: 2650.4, l: 2642.1, c: 2648.6, v: 86 },
      { t: '15:00', o: 2648.6, h: 2652.2, l: 2639.0, c: 2640.2, v: 61 },
      { t: '16:00', o: 2640.2, h: 2646.8, l: 2638.5, c: 2642.5, v: 64 },
    ],
    summary:
      'Higher lows hold comfortably above the 2,618 demand zone, keeping educational focus on momentum near the 2,658 resistance band.',
  },
  {
    symbol: 'EUR/USD',
    name: 'Euro / US Dollar',
    market: 'Forex',
    exchange: 'FX Major',
    category: 'Forex · FX Major',
    decimals: 4,
    samplePrice: '1.0842',
    deltaLabel: '+0.14%',
    trend: 'Consolidating',
    supportPrice: 1.079,
    resistancePrice: 1.0885,
    keyLevel: 'Range 1.0790 – 1.0885',
    entryZone: '1.0800 – 1.0815',
    stopZone: '1.0772',
    targetZone: '1.0885',
    rrRatio: '1 : 2.2',
    riskNote: 'Mid-range price action favors patience near clear band edges.',
    candles: [
      { t: '01:00', o: 1.0812, h: 1.0836, l: 1.0804, c: 1.0829, v: 46 },
      { t: '02:00', o: 1.0829, h: 1.0858, l: 1.0824, c: 1.0851, v: 54 },
      { t: '03:00', o: 1.0851, h: 1.0879, l: 1.0842, c: 1.0866, v: 62 },
      { t: '04:00', o: 1.0866, h: 1.0882, l: 1.0835, c: 1.0841, v: 59 },
      { t: '05:00', o: 1.0841, h: 1.0849, l: 1.0808, c: 1.0815, v: 52 },
      { t: '06:00', o: 1.0815, h: 1.0826, l: 1.0792, c: 1.0801, v: 68 },
      { t: '07:00', o: 1.0801, h: 1.0834, l: 1.0795, c: 1.0828, v: 71 },
      { t: '08:00', o: 1.0828, h: 1.0864, l: 1.0821, c: 1.0857, v: 66 },
      { t: '09:00', o: 1.0857, h: 1.0884, l: 1.0846, c: 1.0873, v: 74 },
      { t: '10:00', o: 1.0873, h: 1.0881, l: 1.0838, c: 1.0844, v: 58 },
      { t: '11:00', o: 1.0844, h: 1.0852, l: 1.0810, c: 1.0819, v: 49 },
      { t: '12:00', o: 1.0819, h: 1.0835, l: 1.0794, c: 1.0806, v: 55 },
      { t: '13:00', o: 1.0806, h: 1.0838, l: 1.0801, c: 1.0832, v: 63 },
      { t: '14:00', o: 1.0832, h: 1.0861, l: 1.0826, c: 1.0854, v: 69 },
      { t: '15:00', o: 1.0854, h: 1.0865, l: 1.0824, c: 1.0831, v: 47 },
      { t: '16:00', o: 1.0831, h: 1.0853, l: 1.0822, c: 1.0842, v: 53 },
    ],
    summary:
      'Price oscillates cleanly between 1.0790 support and 1.0885 resistance. Highlighting range boundaries keeps setups disciplined.',
  },
  {
    symbol: 'GBP/JPY',
    name: 'British Pound / Japanese Yen',
    market: 'Forex',
    exchange: 'FX Cross',
    category: 'Forex · FX Cross',
    decimals: 2,
    samplePrice: '193.40',
    deltaLabel: '-0.62%',
    trend: 'Bearish',
    supportPrice: 191.8,
    resistancePrice: 195.2,
    keyLevel: 'Resistance 195.20 · Support 191.80',
    entryZone: '194.10 – 194.55',
    stopZone: '195.55',
    targetZone: '191.80',
    rrRatio: '1 : 2.0',
    riskNote: 'Volatile cross—respect invalidation above 195.55 and trim risk.',
    candles: [
      { t: '01:00', o: 195.1, h: 195.48, l: 194.72, c: 194.88, v: 58 },
      { t: '02:00', o: 194.88, h: 195.26, l: 194.45, c: 194.62, v: 64 },
      { t: '03:00', o: 194.62, h: 194.95, l: 194.08, c: 194.18, v: 73 },
      { t: '04:00', o: 194.18, h: 194.58, l: 193.92, c: 194.46, v: 51 },
      { t: '05:00', o: 194.46, h: 194.7, l: 193.84, c: 193.96, v: 67 },
      { t: '06:00', o: 193.96, h: 194.2, l: 193.35, c: 193.52, v: 79 },
      { t: '07:00', o: 193.52, h: 194.05, l: 193.4, c: 193.9, v: 56 },
      { t: '08:00', o: 193.9, h: 194.34, l: 193.66, c: 194.16, v: 52 },
      { t: '09:00', o: 194.16, h: 194.28, l: 193.42, c: 193.58, v: 71 },
      { t: '10:00', o: 193.58, h: 193.78, l: 192.95, c: 193.12, v: 84 },
      { t: '11:00', o: 193.12, h: 193.44, l: 192.58, c: 192.76, v: 88 },
      { t: '12:00', o: 192.76, h: 193.35, l: 192.62, c: 193.18, v: 60 },
      { t: '13:00', o: 193.18, h: 193.82, l: 193.02, c: 193.64, v: 55 },
      { t: '14:00', o: 193.64, h: 193.75, l: 192.98, c: 193.14, v: 66 },
      { t: '15:00', o: 193.14, h: 193.6, l: 192.84, c: 193.52, v: 49 },
      { t: '16:00', o: 193.52, h: 193.74, l: 193.18, c: 193.4, v: 57 },
    ],
    summary:
      'Lower highs beneath 195.20 keep downside caution prominent, making clear invalidation placement the primary design cue.',
  },
  {
    symbol: 'NVDA',
    name: 'NVIDIA Corporation',
    market: 'Stocks',
    exchange: 'NASDAQ',
    category: 'Stocks · NASDAQ',
    decimals: 2,
    samplePrice: '138.60',
    deltaLabel: '+2.15%',
    trend: 'Bullish',
    supportPrice: 131.5,
    resistancePrice: 142.0,
    keyLevel: 'Support 131.50 · Resistance 142.00',
    entryZone: '135.20 – 137.00',
    stopZone: '131.20',
    targetZone: '145.50',
    rrRatio: '1 : 2.2',
    riskNote: 'Elevated equity volatility—avoid chasing extended green candles.',
    candles: [
      { t: '01:00', o: 130.8, h: 132.4, l: 130.2, c: 131.9, v: 48 },
      { t: '02:00', o: 131.9, h: 133.5, l: 131.4, c: 132.8, v: 53 },
      { t: '03:00', o: 132.8, h: 134.1, l: 132.0, c: 132.3, v: 41 },
      { t: '04:00', o: 132.3, h: 134.9, l: 132.1, c: 134.4, v: 69 },
      { t: '05:00', o: 134.4, h: 136.0, l: 133.8, c: 135.5, v: 74 },
      { t: '06:00', o: 135.5, h: 136.2, l: 133.4, c: 133.9, v: 59 },
      { t: '07:00', o: 133.9, h: 135.8, l: 133.2, c: 135.2, v: 62 },
      { t: '08:00', o: 135.2, h: 137.4, l: 134.8, c: 136.9, v: 83 },
      { t: '09:00', o: 136.9, h: 138.6, l: 136.0, c: 137.8, v: 79 },
      { t: '10:00', o: 137.8, h: 138.9, l: 135.7, c: 136.2, v: 65 },
      { t: '11:00', o: 136.2, h: 137.5, l: 134.9, c: 135.6, v: 52 },
      { t: '12:00', o: 135.6, h: 138.1, l: 135.1, c: 137.6, v: 71 },
      { t: '13:00', o: 137.6, h: 139.8, l: 137.2, c: 139.3, v: 91 },
      { t: '14:00', o: 139.3, h: 141.2, l: 138.5, c: 140.4, v: 88 },
      { t: '15:00', o: 140.4, h: 140.9, l: 137.4, c: 137.9, v: 67 },
      { t: '16:00', o: 137.9, h: 139.5, l: 137.2, c: 138.6, v: 72 },
    ],
    summary:
      'Constructive breakout structure above 131.50 with expanding sample volume on green impulse bars ahead of 142.00 supply.',
  },
  {
    symbol: 'BBCA.JK',
    name: 'Bank Central Asia Tbk',
    market: 'Stocks',
    exchange: 'IDX',
    category: 'Stocks · IDX',
    decimals: 0,
    samplePrice: '9,875',
    deltaLabel: '+0.51%',
    trend: 'Consolidating',
    supportPrice: 9650,
    resistancePrice: 10050,
    keyLevel: 'Range 9,650 – 10,050',
    entryZone: '9,700 – 9,800',
    stopZone: '9,575',
    targetZone: '10,125',
    rrRatio: '1 : 2.1',
    riskNote: 'Accumulation band requires patience near support rather than chasing.',
    candles: [
      { t: '01:00', o: 9700, h: 9800, l: 9675, c: 9775, v: 44 },
      { t: '02:00', o: 9775, h: 9875, l: 9750, c: 9850, v: 51 },
      { t: '03:00', o: 9850, h: 9975, l: 9825, c: 9950, v: 63 },
      { t: '04:00', o: 9950, h: 10025, l: 9875, c: 9900, v: 57 },
      { t: '05:00', o: 9900, h: 9925, l: 9775, c: 9800, v: 49 },
      { t: '06:00', o: 9800, h: 9825, l: 9675, c: 9700, v: 62 },
      { t: '07:00', o: 9700, h: 9800, l: 9650, c: 9775, v: 68 },
      { t: '08:00', o: 9775, h: 9900, l: 9750, c: 9875, v: 58 },
      { t: '09:00', o: 9875, h: 9975, l: 9850, c: 9950, v: 66 },
      { t: '10:00', o: 9950, h: 10050, l: 9900, c: 9925, v: 74 },
      { t: '11:00', o: 9925, h: 9950, l: 9800, c: 9825, v: 47 },
      { t: '12:00', o: 9825, h: 9850, l: 9700, c: 9725, v: 53 },
      { t: '13:00', o: 9725, h: 9825, l: 9675, c: 9800, v: 61 },
      { t: '14:00', o: 9800, h: 9925, l: 9775, c: 9900, v: 69 },
      { t: '15:00', o: 9900, h: 9950, l: 9800, c: 9825, v: 46 },
      { t: '16:00', o: 9825, h: 9925, l: 9800, c: 9875, v: 55 },
    ],
    summary:
      'Steady large-cap consolidation between 9,650 and 10,050 IDR ticks. Clean horizontal levels help retail learners plan calmly.',
  },
];

export interface BookingServiceOption {
  id: string;
  name: string;
  duration: string;
  format: string;
  description: string;
  priceLabel: string;
}

export const BOOKING_DEMO_SERVICES: BookingServiceOption[] = [
  {
    id: 'general',
    name: 'General Wellness Check',
    duration: '30 min',
    format: 'In-clinic visit',
    description: 'Routine checkup, health review, and clear follow-up guidance.',
    priceLabel: 'Sample fee',
  },
  {
    id: 'skin',
    name: 'Skin Consultation',
    duration: '45 min',
    format: 'In-clinic visit',
    description: 'Dedicated skin assessment and personalized care plan walkthrough.',
    priceLabel: 'Sample fee',
  },
  {
    id: 'dental',
    name: 'Dental Checkup & Care',
    duration: '40 min',
    format: 'In-clinic visit',
    description: 'Gentle routine examination with clear next-visit recommendations.',
    priceLabel: 'Sample fee',
  },
];

export const BOOKING_DEMO_SLOTS = [
  { id: 's1', day: 'Tue', date: '14', time: '09:30 AM', available: true },
  { id: 's2', day: 'Tue', date: '14', time: '11:00 AM', available: false },
  { id: 's3', day: 'Wed', date: '15', time: '10:00 AM', available: true },
  { id: 's4', day: 'Wed', date: '15', time: '02:00 PM', available: true },
  { id: 's5', day: 'Thu', date: '16', time: '03:30 PM', available: false },
  { id: 's6', day: 'Fri', date: '17', time: '10:30 AM', available: true },
];

export interface PilotModuleOption {
  id: string;
  code: string;
  title: string;
  duration: string;
  status: string;
  description: string;
  nextStepNote: string;
  question: {
    prompt: string;
    options: { id: string; label: string; isBest: boolean; feedback: string }[];
  };
}

export const PILOT_DEMO_MODULES: PilotModuleOption[] = [
  {
    id: 'm1',
    code: 'Module 01',
    title: 'Preflight Mindset & Checklist Flow',
    duration: '12 min demo',
    status: 'Recommended Next',
    description:
      'Practice how a calm, ordered study checklist prevents missed essentials before moving into theory lessons.',
    nextStepNote: 'Airspace & Visual Cues Overview',
    question: {
      prompt: 'When starting a structured learning session, what makes the first step easiest to act on?',
      options: [
        {
          id: 'a',
          label: 'Opening every syllabus PDF at once',
          isBest: false,
          feedback:
            'Opening everything together adds friction. Clear learning UX highlights one focused starting point first.',
        },
        {
          id: 'b',
          label: 'Following one clear recommended module with visible progress',
          isBest: true,
          feedback:
            'Exactly! Focusing on a single next step reduces overwhelm and turns a long journey into steady wins.',
        },
        {
          id: 'c',
          label: 'Skipping feedback until the final exam',
          isBest: false,
          feedback:
            'Waiting too long delays clarity. Frequent low-pressure checkpoints build confidence along the way.',
        },
      ],
    },
  },
  {
    id: 'm2',
    code: 'Module 02',
    title: 'Weather Briefs Made Readable',
    duration: '15 min demo',
    status: 'Available',
    description:
      'Sample walkthrough of breaking dense briefings into scannable visual cards inside a learning app.',
    nextStepNote: 'Instrument Scan Foundations',
    question: {
      prompt: 'Which interface pattern best helps a beginner review a dense briefing screen?',
      options: [
        {
          id: 'a',
          label: 'Grouping key takeaways at the top with plain-language cues',
          isBest: true,
          feedback:
            'Spot on. Progressive hierarchy lets learners absorb the headline before exploring raw details.',
        },
        {
          id: 'b',
          label: 'Putting all terms into a single wall of monospace text',
          isBest: false,
          feedback:
            'Dense walls slow scanning. Structured cards and spacing help learners spot what matters quickly.',
        },
        {
          id: 'c',
          label: 'Hiding context explanations behind unlabeled icons',
          isBest: false,
          feedback:
            'Unlabeled icons create guesswork. Clear labels support confidence during early learning stages.',
        },
      ],
    },
  },
  {
    id: 'm3',
    code: 'Module 03',
    title: 'Steady Review & Milestone Tracking',
    duration: '10 min demo',
    status: 'Available',
    description:
      'Explore how calm progress bars and gentle reminders keep learners returning without pressure.',
    nextStepNote: 'Course Readiness Summary',
    question: {
      prompt: 'What kind of progress feedback encourages students to keep going?',
      options: [
        {
          id: 'a',
          label: 'Penalizing missed days with harsh red warnings',
          isBest: false,
          feedback:
            'Punitive cues often discourage learners. Supportive phrasing keeps momentum positive.',
        },
        {
          id: 'b',
          label: 'Showing zero progress until 100% is complete',
          isBest: false,
          feedback:
            'Big all-or-nothing leaps feel daunting. Small visible milestones keep motivation steady.',
        },
        {
          id: 'c',
          label: 'Recognizing completed checkpoints and naming the next tiny step',
          isBest: true,
          feedback:
            'Yes! Visible milestones paired with a gentle next step help big goals feel achievable.',
        },
      ],
    },
  },
];

export const ZONE_BY_ID: Record<ZoneId, ZoneConfig> = ZONES.reduce(
  (acc, zone) => {
    acc[zone.id] = zone;
    return acc;
  },
  {} as Record<ZoneId, ZoneConfig>
);
