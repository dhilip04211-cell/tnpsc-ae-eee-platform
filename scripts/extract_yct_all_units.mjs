import fs from 'node:fs';
import path from 'node:path';
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';

const PDF_PATH = process.argv[2] || '/tmp/yct_full.pdf';
const OUT_DIR = path.resolve(process.cwd(), 'public', 'data', 'yct');
const SYLLABUS_PATH = path.resolve(process.cwd(), 'data', 'syllabus.json');

if (!fs.existsSync(PDF_PATH)) {
  console.error(`PDF not found at ${PDF_PATH}`);
  process.exit(1);
}

const syllabus = JSON.parse(fs.readFileSync(SYLLABUS_PATH, 'utf8'));
const unitByNum = new Map(syllabus.map(u => [u.unitNumber, u]));
const topicBySlug = new Map();
for (const u of syllabus) {
  for (let i = 0; i < u.topics.length; i++) {
    const t = u.topics[i];
    topicBySlug.set(t.slug, {
      unitNumber: u.unitNumber,
      romanNumeral: u.romanNumeral,
      unitTitle: u.title,
      code: `${u.unitNumber}.${i + 1}`,
      slug: t.slug,
      title: t.title,
      subtopics: t.subtopics.map(st => st.title)
    });
  }
}

fs.mkdirSync(OUT_DIR, { recursive: true });

// Exact YCT Vol-II chapters relevant to TNPSC / TNEB AE EEE Subject Code 400
// (Verified directly from PDF Index on pages 2–3)
const CHAPTER_RANGES = [
  // ---- UNIT V: Electrical Machines ----
  { start: 15, end: 33, bookPart: 'Electrical Machine–I', chapter: 'General Concepts of Rotating Electrical Machine', unitHint: 5 },
  { start: 34, end: 81, bookPart: 'Electrical Machine–I', chapter: 'DC Generator', unitHint: 5 },
  { start: 82, end: 158, bookPart: 'Electrical Machine–I', chapter: 'DC Motor', unitHint: 5 },
  { start: 159, end: 280, bookPart: 'Electrical Machine–I', chapter: 'Transformer (Single Phase and Three Phase)', unitHint: 5 },
  { start: 281, end: 345, bookPart: 'Electrical Machine–I', chapter: 'Alternator (Synchronous Generator)', unitHint: 5 },
  { start: 346, end: 436, bookPart: 'Electrical Machine–II', chapter: 'Three Phase Induction Machine', unitHint: 5 },
  { start: 437, end: 480, bookPart: 'Electrical Machine–II', chapter: 'Single Phase Induction & Special Motors', unitHint: 5 },
  { start: 481, end: 509, bookPart: 'Electrical Machine–II', chapter: 'Synchronous Motor', unitHint: 5 },

  // ---- Utilization (Only Code 400 relevant chapters) ----
  { start: 561, end: 579, bookPart: 'Utilization of Electrical Energy', chapter: 'Electro Chemical Processes and Batteries', unitHint: 10 },
  { start: 580, end: 583, bookPart: 'Utilization of Electrical Energy', chapter: 'Economic Consideration of Electrical Power', unitHint: 6 },
  { start: 584, end: 602, bookPart: 'Utilization of Electrical Energy', chapter: 'Electric Traction and Drives', unitHint: 8 },

  // ---- Electronics–I (Unit VII: Analog Electronics) ----
  { start: 605, end: 633, bookPart: 'Electronics–I', chapter: 'Semiconductor Physics', unitHint: 7 },
  { start: 634, end: 685, bookPart: 'Electronics–I', chapter: 'Semiconductor Diode', unitHint: 7 },
  { start: 686, end: 720, bookPart: 'Electronics–I', chapter: 'Bi-Polar Transistor', unitHint: 7 },
  { start: 721, end: 729, bookPart: 'Electronics–I', chapter: 'Basic Transistor Amplifier', unitHint: 7 },
  { start: 730, end: 732, bookPart: 'Electronics–I', chapter: 'Single-Stage Transistor Amplifier', unitHint: 7 },
  { start: 733, end: 748, bookPart: 'Electronics–I', chapter: 'Field Effect Transistors (JFET, MOSFET, CMOS)', unitHint: 7 },
  { start: 749, end: 761, bookPart: 'Electronics–I', chapter: 'Multi-Stage and Power Amplifier', unitHint: 7 },
  { start: 762, end: 768, bookPart: 'Electronics–I', chapter: 'Feedback in Amplifiers', unitHint: 7 },
  { start: 769, end: 771, bookPart: 'Electronics–I', chapter: 'Regulated Power Supply', unitHint: 7 },
  { start: 772, end: 785, bookPart: 'Electronics–I', chapter: 'Oscillators, Multivibrator and Timer', unitHint: 7 },

  // ---- Electronics–II (Units III, VII, IX) ----
  { start: 786, end: 800, bookPart: 'Electronics–II', chapter: 'Number System', unitHint: 7 },
  { start: 801, end: 830, bookPart: 'Electronics–II', chapter: 'Logic Gate & Logic Circuits', unitHint: 7 },
  { start: 831, end: 837, bookPart: 'Electronics–II', chapter: 'Combinational Circuits', unitHint: 7 },
  { start: 838, end: 854, bookPart: 'Electronics–II', chapter: 'Sequential Circuits', unitHint: 7 },
  { start: 855, end: 862, bookPart: 'Electronics–II', chapter: 'A/D and D/A Converters', unitHint: 3 },
  { start: 863, end: 867, bookPart: 'Electronics–II', chapter: 'Logic Families', unitHint: 7 },
  { start: 868, end: 870, bookPart: 'Electronics–II', chapter: 'Display Devices', unitHint: 3 },
  { start: 871, end: 906, bookPart: 'Electronics–II', chapter: 'Microprocessors', unitHint: 9 },
  { start: 907, end: 928, bookPart: 'Electronics–II', chapter: 'Operational Amplifier', unitHint: 7 },
  { start: 929, end: 930, bookPart: 'Electronics–II', chapter: 'Integrated Circuits', unitHint: 7 },
  { start: 931, end: 970, bookPart: 'Electronics–II', chapter: 'Communication Engineering', unitHint: 9 },
  { start: 971, end: 983, bookPart: 'Electronics–II', chapter: 'Modern Methods of Communication', unitHint: 9 },

  // ---- Power Electronics & Drives (Unit VIII) ----
  { start: 984, end: 1016, bookPart: 'Power Electronics & Drives', chapter: 'Power Semiconductor Devices', unitHint: 8 },
  { start: 1017, end: 1021, bookPart: 'Power Electronics & Drives', chapter: 'Diode Rectifier', unitHint: 8 },
  { start: 1022, end: 1035, bookPart: 'Power Electronics & Drives', chapter: 'Phase Controlled Rectifier', unitHint: 8 },
  { start: 1036, end: 1049, bookPart: 'Power Electronics & Drives', chapter: 'Chopper', unitHint: 8 },
  { start: 1050, end: 1064, bookPart: 'Power Electronics & Drives', chapter: 'Inverters and Converter', unitHint: 8 },
  { start: 1065, end: 1066, bookPart: 'Power Electronics & Drives', chapter: 'Power Semiconductor Drives', unitHint: 8 },
  { start: 1067, end: 1070, bookPart: 'Power Electronics & Drives', chapter: 'Switched Mode Power Supply (SMPS)', unitHint: 8 },

  // ---- Control System (Unit IV) ----
  { start: 1071, end: 1084, bookPart: 'Control System', chapter: 'Mathematical Modeling of Dynamic Linear Continuous System', unitHint: 4 },
  { start: 1085, end: 1100, bookPart: 'Control System', chapter: 'Block Diagram & Signal Flow Graph', unitHint: 4 },
  { start: 1101, end: 1131, bookPart: 'Control System', chapter: 'Time Response Specification', unitHint: 4 },
  { start: 1132, end: 1147, bookPart: 'Control System', chapter: 'Concepts of Stability', unitHint: 4 },
  { start: 1148, end: 1158, bookPart: 'Control System', chapter: 'Root Locus Technique', unitHint: 4 },
  { start: 1159, end: 1181, bookPart: 'Control System', chapter: 'Frequency Response Analysis', unitHint: 4 },
  { start: 1182, end: 1197, bookPart: 'Control System', chapter: 'Compensator, Controller and Filter', unitHint: 4 },
  { start: 1198, end: 1209, bookPart: 'Control System', chapter: 'State Space Analysis', unitHint: 4 },
  { start: 1210, end: 1210, bookPart: 'Control System', chapter: 'Miscellaneous', unitHint: 4 },

  // ---- Energy Conservation & IMRE (Unit VI / Unit X) ----
  { start: 1245, end: 1250, bookPart: 'IMED, IMRE & Energy Conservation', chapter: 'IMRE', unitHint: 6, selective: true },
  { start: 1251, end: 1259, bookPart: 'IMED, IMRE & Energy Conservation', chapter: 'Energy Conservation', unitHint: 6 },

  // ---- PLC, SCADA, 8051 Microcontroller & Computer (Units III, IX, X) ----
  { start: 1260, end: 1274, bookPart: 'PLC, SCADA & 8051', chapter: 'Programmable Logic Controller', unitHint: 3 },
  { start: 1275, end: 1278, bookPart: 'PLC, SCADA & 8051', chapter: 'SCADA', unitHint: 10 },
  { start: 1279, end: 1289, bookPart: 'PLC, SCADA & 8051', chapter: '8051 Microcontroller', unitHint: 9 },
  { start: 1290, end: 1316, bookPart: 'PLC, SCADA & 8051', chapter: 'Computer', unitHint: 9, selective: true }
];

function sub(slug, idx) {
  const t = topicBySlug.get(slug);
  return t?.subtopics?.[idx] || t?.subtopics?.[0] || '';
}

function classifyQuestion(q, meta) {
  const txt = `${q.question} ${q.options.A} ${q.options.B} ${q.options.C} ${q.options.D} ${q.explanation}`.toLowerCase();
  const has = re => re.test(txt);
  const ch = meta.chapter;

  // ---------------- UNIT III: Measurements & Instrumentation ----------------
  if (ch === 'Programmable Logic Controller') {
    const st = has(/\b(smart meter|ami\b|automatic meter|digital energy meter|net meter)\b/) ? 1 : 0;
    return { topicSlug: 'u3-plc-and-smart-meters', subtopic: sub('u3-plc-and-smart-meters', st) };
  }
  if (ch === 'A/D and D/A Converters') {
    const st = has(/\b(data acquisition|das\b|sample[\s-]?and[\s-]?hold|multiplexer.*adc)\b/)
      ? 0
      : has(/\b(telemetry|data transmission)\b/)
      ? 2
      : 1;
    return { topicSlug: 'u3-das-adc-dac-data-transmission', subtopic: sub('u3-das-adc-dac-data-transmission', st) };
  }
  if (ch === 'Display Devices') {
    return { topicSlug: 'u3-recorders-oscilloscopes-displays', subtopic: sub('u3-recorders-oscilloscopes-displays', 2) };
  }

  // ---------------- UNIT IV: Control Systems ----------------
  if (meta.unitHint === 4) {
    if (ch === 'Mathematical Modeling of Dynamic Linear Continuous System') {
      const st = has(/\b(analog|force[\s-]?voltage|force[\s-]?current|mechanical|damper|dashpot|spring|mass|rotational|inertia|translational)\b/) ? 0 : 1;
      return { topicSlug: 'u4-modelling-transfer-function', subtopic: sub('u4-modelling-transfer-function', st) };
    }
    if (ch === 'Block Diagram & Signal Flow Graph') {
      const st = has(/\b(signal flow|sfg\b|mason|non[\s-]?touching|forward path|loop gain|self[\s-]?loop)\b/) ? 1 : 0;
      return { topicSlug: 'u4-block-diagrams-sfg-masons-rule', subtopic: sub('u4-block-diagrams-sfg-masons-rule', st) };
    }
    if (ch === 'Time Response Specification') {
      const st = has(/\b(steady[\s-]?state|error constant|kp\b|kv\b|ka\b|type[\s-]?(0|1|2|zero|one|two)|ramp input|parabolic|step error|position error|velocity error|acceleration error)\b/) ? 1 : 0;
      return { topicSlug: 'u4-time-domain-analysis-steady-state-errors', subtopic: sub('u4-time-domain-analysis-steady-state-errors', st) };
    }
    if (ch === 'Concepts of Stability') {
      const st = has(/\b(routh|hurwitz|array|row of zero|auxiliary equation|sign change)\b/) ? 1 : 0;
      return { topicSlug: 'u4-stability-routh-hurwitz', subtopic: sub('u4-stability-routh-hurwitz', st) };
    }
    if (ch === 'Root Locus Technique') {
      const st = has(/\b(adding|addition of.*pole|addition of.*zero|stability.*range|marginally stable.*k)\b/) ? 1 : 0;
      return { topicSlug: 'u4-root-locus', subtopic: sub('u4-root-locus', st) };
    }
    if (ch === 'Frequency Response Analysis') {
      const st = has(/\b(gain margin|phase margin|crossover|ωgc|ωpc|gm\b|pm\b)\b/)
        ? 3
        : has(/\b(nyquist|polar plot|encirclement|m[\s-]?circle|n[\s-]?circle)\b/)
        ? 2
        : has(/\b(bode|db\/dec|corner frequency|break frequency|asymptot|slope)\b/)
        ? 1
        : 0;
      return { topicSlug: 'u4-frequency-domain-nyquist-bode-margins', subtopic: sub('u4-frequency-domain-nyquist-bode-margins', st) };
    }
    if (ch === 'Compensator, Controller and Filter') {
      const st = has(/\b(pid\b|pi\b|pd\b|proportional|integral|derivative|reset windup|controller)\b/) && !has(/\b(lead[\s-]?lag|phase lead|phase lag|lag[\s-]?lead)\b/) ? 1 : 0;
      return { topicSlug: 'u4-compensators-pi-pd-pid', subtopic: sub('u4-compensators-pi-pd-pid', st) };
    }
    if (ch === 'State Space Analysis') {
      const st = has(/\b(controllab|observab|kalman|gilbert|pbh)\b/)
        ? 3
        : has(/\b(free response|forced response|zero[\s-]?input|zero[\s-]?state)\b/)
        ? 2
        : has(/\b(state transition|stm\b|eigen|e\^at|φ\(t\)|characteristic value|modal)\b/)
        ? 1
        : 0;
      return { topicSlug: 'u4-state-space-analysis', subtopic: sub('u4-state-space-analysis', st) };
    }
    // Control Miscellaneous
    if (has(/\b(state|eigen|controllab|observab)\b/)) return { topicSlug: 'u4-state-space-analysis', subtopic: sub('u4-state-space-analysis', 0) };
    if (has(/\b(bode|nyquist|polar|phase margin|gain margin)\b/)) return { topicSlug: 'u4-frequency-domain-nyquist-bode-margins', subtopic: sub('u4-frequency-domain-nyquist-bode-margins', 0) };
    if (has(/\b(routh|hurwitz|stability)\b/)) return { topicSlug: 'u4-stability-routh-hurwitz', subtopic: sub('u4-stability-routh-hurwitz', 0) };
    if (has(/\b(root locus)\b/)) return { topicSlug: 'u4-root-locus', subtopic: sub('u4-root-locus', 0) };
    if (has(/\b(pid|lead|lag|compensat)\b/)) return { topicSlug: 'u4-compensators-pi-pd-pid', subtopic: sub('u4-compensators-pi-pd-pid', 0) };
    if (has(/\b(mason|signal flow|block diagram)\b/)) return { topicSlug: 'u4-block-diagrams-sfg-masons-rule', subtopic: sub('u4-block-diagrams-sfg-masons-rule', 0) };
    return { topicSlug: 'u4-time-domain-analysis-steady-state-errors', subtopic: sub('u4-time-domain-analysis-steady-state-errors', 0) };
  }

  // ---------------- UNIT V: Electrical Machines ----------------
  if (meta.unitHint === 5) {
    if (has(/\b(stepper|variable reluctance motor|hybrid motor|step angle|pmsm|pmbldc|bldc|brushless dc|v[\s-]?curve|inverted[\s-]?v|synchronous condenser|power factor improvement|hunting|damper winding.*synchronous|synchronous motor)\b/)) {
      if (ch === 'Synchronous Motor' || has(/\b(stepper|pmsm|pmbldc|bldc|brushless dc|v[\s-]?curve|inverted[\s-]?v|synchronous condenser)\b/)) {
        const st = has(/\b(stepper|step angle|vr motor|hybrid step|detent torque)\b/) ? 2
          : has(/\b(pmsm|pmbldc|bldc|brushless|permanent magnet synchronous|trapezoidal back)\b/) ? 1 : 0;
        return { topicSlug: 'u5-synchronous-motor-v-curves-pmsm-bldc-stepper', subtopic: sub('u5-synchronous-motor-v-curves-pmsm-bldc-stepper', st) };
      }
    }
    if (ch === 'Synchronous Motor') {
      const st = has(/\b(stepper|step angle)\b/) ? 2 : has(/\b(pmsm|bldc|brushless|permanent magnet)\b/) ? 1 : 0;
      return { topicSlug: 'u5-synchronous-motor-v-curves-pmsm-bldc-stepper', subtopic: sub('u5-synchronous-motor-v-curves-pmsm-bldc-stepper', st) };
    }
    if (ch === 'Alternator (Synchronous Generator)') {
      const st = has(/\b(synchroniz|synchroscope|dark lamp|bright lamp|parallel operation|infinite bus|load sharing|power[\s-]?angle|pull[\s-]?out power|governor)\b/) ? 2
        : has(/\b(voltage regulation|emf method|mmf method|zpf|potier|asa|synchronous impedance|two[\s-]?reaction|direct axis|quadrature axis|xd|xq|efficiency)\b/) ? 1 : 0;
      return { topicSlug: 'u5-synchronous-machines-regulation-parallel', subtopic: sub('u5-synchronous-machines-regulation-parallel', st) };
    }
    if (ch === 'Transformer (Single Phase and Three Phase)') {
      if (has(/\b(auto[\s-]?transformer|variac|copper saving|conductive|inductive power|three[\s-]?phase|3[\s-]?phase|3-phase|star[\s-]?delta|delta[\s-]?star|star[\s-]?star|delta[\s-]?delta|y[\s-]?y|y[\s-]?Δ|Δ[\s-]?y|open[\s-]?delta|v[\s-]?v connection|scott|t[\s-]?t connection|vector group|dyn11|dyn1|tertiary winding|zigzag|30° phase)\b/)) {
        const st = has(/\b(auto[\s-]?transformer|variac|copper saving|conductive|inductive power)\b/) ? 1 : 0;
        return { topicSlug: 'u5-three-phase-and-auto-transformers', subtopic: sub('u5-three-phase-and-auto-transformers', st) };
      }
      if (has(/\b(all[\s-]?day|energy efficiency|efficiency|iron loss|core loss|hysteresis loss|eddy current loss|copper loss|maximum efficiency|voltage regulation|zero regulation|negative regulation|parallel operation|load sharing|unequal impedance|per unit impedance)\b/)) {
        const st = has(/\b(regulation|parallel operation|load sharing|unequal impedance)\b/) ? 1 : 0;
        return { topicSlug: 'u5-transformers-losses-efficiency-regulation-parallel', subtopic: sub('u5-transformers-losses-efficiency-regulation-parallel', st) };
      }
      const st = has(/\b(open[\s-]?circuit|short[\s-]?circuit|oc test|sc test|sumpner|back[\s-]?to[\s-]?back|equivalent circuit|referred to|polarity test|magnetizing component|core loss component)\b/) ? 1 : 0;
      return { topicSlug: 'u5-transformers-construction-testing-equivalent', subtopic: sub('u5-transformers-construction-testing-equivalent', st) };
    }
    if (ch === 'Single Phase Induction & Special Motors') {
      if (has(/\b(stepper|step angle)\b/)) return { topicSlug: 'u5-synchronous-motor-v-curves-pmsm-bldc-stepper', subtopic: sub('u5-synchronous-motor-v-curves-pmsm-bldc-stepper', 2) };
      if (has(/\b(pmsm|pmbldc|bldc|brushless)\b/)) return { topicSlug: 'u5-synchronous-motor-v-curves-pmsm-bldc-stepper', subtopic: sub('u5-synchronous-motor-v-curves-pmsm-bldc-stepper', 1) };
      const st = has(/\b(linear induction|lim\b|hysteresis motor|reluctance motor|switched reluctance|srm\b|servo|schrage|repulsion|universal)\b/) ? 1 : 0;
      return { topicSlug: 'u5-single-phase-and-special-induction-motors', subtopic: sub('u5-single-phase-and-special-induction-motors', st) };
    }
    if (ch === 'Three Phase Induction Machine') {
      if (has(/\b(starter|starting|dol\b|direct on line|star[\s-]?delta|auto[\s-]?transformer start|stator resistor|rotor resistance start|speed control|pole changing|v\/f|cascade|kramer|scherbius|slip power recovery|braking|plugging|regenerative brak|dynamic brak)\b/)) {
        const st = has(/\b(starter|dol\b|direct on line|star[\s-]?delta|auto[\s-]?transformer start|stator resistor|rotor resistance start)\b/) ? 0 : 1;
        return { topicSlug: 'u5-induction-machines-starting-speed-braking', subtopic: sub('u5-induction-machines-starting-speed-braking', st) };
      }
      const st = has(/\b(no[\s-]?load test|blocked[\s-]?rotor|locked[\s-]?rotor|circle diagram|short[\s-]?circuit test.*induction)\b/) ? 2
        : has(/\b(torque|maximum torque|power flow|rotor copper loss|air[\s-]?gap power|equivalent circuit|crawling|cogging|pull[\s-]?out)\b/) ? 1 : 0;
      return { topicSlug: 'u5-induction-machines-rmf-equivalent-tests', subtopic: sub('u5-induction-machines-rmf-equivalent-tests', st) };
    }
    // DC Machines
    if (has(/\b(starter|3[\s-]?point|4[\s-]?point|three[\s-]?point|four[\s-]?point|no[\s-]?volt|nvc|speed control|field control|ward[\s-]?leonard|rheostatic control|braking|plugging|regenerative|dynamic brak|swinburne|hopkinson|brake test|field'?s test|retardation|efficiency|copper loss|iron loss|core loss|stray loss|friction.*loss|windage|losses)\b/)) {
      const st = has(/\b(swinburne|hopkinson|brake test|field'?s test|retardation|efficiency|copper loss|iron loss|core loss|stray loss|friction|windage|losses)\b/) ? 1 : 0;
      return { topicSlug: 'u5-dc-motors-starting-speed-braking-testing', subtopic: sub('u5-dc-motors-starting-speed-braking-testing', st) };
    }
    if (has(/\b(characteristic|occ\b|open circuit characteristic|magnetization curve|critical resistance|critical speed|build[\s-]?up|internal.*characteristic|external.*characteristic|parallel operation|equalizer|load sharing|back emf|maximum power|eb\s*=\s*v\/2|torque[\s-]?speed|speed[\s-]?current|load characteristic|drooping|rising characteristic|cumulative|differential|terminal voltage.*load|on loading|no[\s-]?load to full[\s-]?load|voltage drop.*shunt|constant voltage.*generator|level compound|over[\s-]?compound|under[\s-]?compound|flat compound|speed regulation|starting torque.*series)\b/)) {
      const st = ch === 'DC Motor' || has(/\b(back emf|torque[\s-]?speed|dc motor|speed[\s-]?current|eb\s*=\s*v\/2|maximum power|speed regulation|starting torque.*series)\b/) ? 1 : 0;
      return { topicSlug: 'u5-dc-generators-motors-characteristics', subtopic: sub('u5-dc-generators-motors-characteristics', st) };
    }
    const st = has(/\b(armature reaction|demagnetiz|cross[\s-]?magnetiz|mna\b|gna\b|brush shift|commutati|interpole|compole|compensating winding|reactance voltage|sparking)\b/) ? 1 : 0;
    return { topicSlug: 'u5-dc-machines-construction-excitation-emf', subtopic: sub('u5-dc-machines-construction-excitation-emf', st) };
  }

  // ---------------- UNIT VI: Power Systems (Economic Factors, Energy Conservation & selected IMRE) ----------------
  if (ch === 'Economic Consideration of Electrical Power') {
    return { topicSlug: 'u6-power-generation-stations-economic-factors', subtopic: sub('u6-power-generation-stations-economic-factors', 1) };
  }
  if (ch === 'Energy Conservation') {
    if (has(/\b(solar|photovoltaic|pv cell|pyranometer|pyrheliometer|mppt)\b/)) {
      const slug = has(/\b(pv|photovoltaic|mppt|fill factor)\b/) ? 'u10-solar-pv-cell-mppt' : 'u10-renewable-sources-solar-radiation';
      return { topicSlug: slug, subtopic: sub(slug, 0) };
    }
    if (has(/\b(wind|turbine|betz|hawt|vawt|anemometer)\b/)) {
      return { topicSlug: 'u10-wind-energy-turbines-mppt-generators', subtopic: sub('u10-wind-energy-turbines-mppt-generators', 0) };
    }
    if (has(/\b(micro[\s-]?hydel|hydro|pelton|kaplan|francis)\b/)) {
      return { topicSlug: 'u10-microhydel-power', subtopic: sub('u10-microhydel-power', 0) };
    }
    if (has(/\b(renewable|biomass|geothermal|tidal|ocean|non[\s-]?conventional)\b/)) {
      return { topicSlug: 'u10-renewable-sources-solar-radiation', subtopic: sub('u10-renewable-sources-solar-radiation', 0) };
    }
    if (has(/\b(co[\s-]?generation|cogeneration|waste heat)\b/)) {
      return { topicSlug: 'u6-power-generation-stations-economic-factors', subtopic: sub('u6-power-generation-stations-economic-factors', 0) };
    }
    return { topicSlug: 'u6-distribution-deregulation-energy-audit', subtopic: sub('u6-distribution-deregulation-energy-audit', 2) };
  }
  if (ch === 'IMRE') {
    // Only keep questions matching Code 400 topics (transformer/cable/protection/earthing/maintenance)
    if (has(/\b(buchholz|circuit breaker|relay|protection|substation|busbar)\b/)) {
      return { topicSlug: 'u6-equipment-protection', subtopic: sub('u6-equipment-protection', 0) };
    }
    if (has(/\b(cable|underground|transmission line|insulator|megger)\b/)) {
      return { topicSlug: 'u6-transmission-lines-cables-hvdc', subtopic: sub('u6-transmission-lines-cables-hvdc', 2) };
    }
    return null; // skip unrelated tools/accessories trivia
  }

  // ---------------- UNIT VII: Analog & Digital Electronics ----------------
  if (meta.unitHint === 7) {
    if (ch === 'Number System' || ch === 'Logic Gate & Logic Circuits' || ch === 'Logic Families') {
      const st = ch === 'Logic Families' || has(/\b(ttl\b|dtl\b|ecl\b|cmos\b|rtl\b|iil\b|fan[\s-]?out|fan[\s-]?in|noise margin|propagation delay|totem pole|open collector|schottky ttl)\b/) ? 0 : 1;
      return { topicSlug: 'u7-digital-logic-families-gates-simplification', subtopic: sub('u7-digital-logic-families-gates-simplification', st) };
    }
    if (ch === 'Combinational Circuits') {
      const st = has(/\b(mux\b|demux\b|multiplexer|demultiplexer|data selector|distributor)\b/) ? 1 : 0;
      return { topicSlug: 'u7-combinational-circuits-mux-demux', subtopic: sub('u7-combinational-circuits-mux-demux', st) };
    }
    if (ch === 'Sequential Circuits') {
      if (has(/\b(rom\b|ram\b|eprom|eeprom|pla\b|pal\b|fpga|cpld|sram|dram|memory)\b/)) {
        const st = has(/\b(pla\b|pal\b|fpga|cpld|programmable logic)\b/) ? 1 : 0;
        return { topicSlug: 'u7-memories-rom-pla-fpga', subtopic: sub('u7-memories-rom-pla-fpga', st) };
      }
      const st = has(/\b(counter|register|ring counter|johnson|ripple|shift register|schmitt|mod[\s-]?\d+|decade counter)\b/) ? 1 : 0;
      return { topicSlug: 'u7-sequential-circuits-counters-registers-schmitt', subtopic: sub('u7-sequential-circuits-counters-registers-schmitt', st) };
    }
    if (ch === 'Operational Amplifier' || ch === 'Integrated Circuits') {
      const st = has(/\b(precision rectifier|multivibrator|vco\b|voltage controlled oscillator|555|timer|schmitt|astable|monostable|bistable)\b/) ? 1 : 0;
      return { topicSlug: 'u7-opamp-applications-precision-vco-555', subtopic: sub('u7-opamp-applications-precision-vco-555', st) };
    }
    if (ch === 'Oscillators, Multivibrator and Timer') {
      if (has(/\b(multivibrator|555|timer|vco\b|astable|monostable|bistable|schmitt)\b/)) {
        return { topicSlug: 'u7-opamp-applications-precision-vco-555', subtopic: sub('u7-opamp-applications-precision-vco-555', 1) };
      }
      return { topicSlug: 'u7-large-signal-push-pull-feedback-oscillators', subtopic: sub('u7-large-signal-push-pull-feedback-oscillators', 1) };
    }
    if (ch === 'Regulated Power Supply') {
      return { topicSlug: 'u7-rectifiers-regulators-multipliers', subtopic: sub('u7-rectifiers-regulators-multipliers', 1) };
    }
    if (ch === 'Feedback in Amplifiers') {
      return { topicSlug: 'u7-large-signal-push-pull-feedback-oscillators', subtopic: sub('u7-large-signal-push-pull-feedback-oscillators', 1) };
    }
    if (ch === 'Multi-Stage and Power Amplifier') {
      if (has(/\b(class[\s-]?a|class[\s-]?b|class[\s-]?ab|class[\s-]?c|push[\s-]?pull|power amplifier|large signal|crossover distortion|harmonic distortion)\b/)) {
        return { topicSlug: 'u7-large-signal-push-pull-feedback-oscillators', subtopic: sub('u7-large-signal-push-pull-feedback-oscillators', 0) };
      }
      return { topicSlug: 'u7-biasing-small-signal-multistage-amplifiers', subtopic: sub('u7-biasing-small-signal-multistage-amplifiers', 2) };
    }
    if (ch === 'Basic Transistor Amplifier' || ch === 'Single-Stage Transistor Amplifier') {
      const st = has(/\b(bias|q[\s-]?point|operating point|stability factor|thermal runaway|fixed bias|voltage divider bias|self bias)\b/) ? 0 : 1;
      return { topicSlug: 'u7-biasing-small-signal-multistage-amplifiers', subtopic: sub('u7-biasing-small-signal-multistage-amplifiers', st) };
    }
    if (ch === 'Semiconductor Diode') {
      if (has(/\b(rectifier|half[\s-]?wave|full[\s-]?wave|bridge rectifier|ripple factor|piv\b|form factor|transformer utilization|tuf\b|filter capacitor|voltage doubler|voltage multiplier|voltage regulator|clamping|clipper)\b/)) {
        const st = has(/\b(regulator|multiplier|doubler|tripler|78\d\d|79\d\d)\b/) ? 1 : 0;
        return { topicSlug: 'u7-rectifiers-regulators-multipliers', subtopic: sub('u7-rectifiers-regulators-multipliers', st) };
      }
      return { topicSlug: 'u7-semiconductor-devices-pn-bjt-fet-zener-photo', subtopic: sub('u7-semiconductor-devices-pn-bjt-fet-zener-photo', 0) };
    }
    if (ch === 'Bi-Polar Transistor') {
      if (has(/\b(bias|q[\s-]?point|stability factor|thermal runaway|voltage divider bias|load line|operating point)\b/)) {
        return { topicSlug: 'u7-biasing-small-signal-multistage-amplifiers', subtopic: sub('u7-biasing-small-signal-multistage-amplifiers', 0) };
      }
      return { topicSlug: 'u7-semiconductor-devices-pn-bjt-fet-zener-photo', subtopic: sub('u7-semiconductor-devices-pn-bjt-fet-zener-photo', 1) };
    }
    if (ch === 'Field Effect Transistors (JFET, MOSFET, CMOS)') {
      if (has(/\b(cmos.*gate|cmos.*inverter|logic family|noise margin|fan[\s-]?out)\b/)) {
        return { topicSlug: 'u7-digital-logic-families-gates-simplification', subtopic: sub('u7-digital-logic-families-gates-simplification', 0) };
      }
      return { topicSlug: 'u7-semiconductor-devices-pn-bjt-fet-zener-photo', subtopic: sub('u7-semiconductor-devices-pn-bjt-fet-zener-photo', 1) };
    }
    // Semiconductor Physics
    return { topicSlug: 'u7-semiconductor-devices-pn-bjt-fet-zener-photo', subtopic: sub('u7-semiconductor-devices-pn-bjt-fet-zener-photo', 0) };
  }

  // ---------------- UNIT VIII: Power Electronics & Drives ----------------
  if (meta.unitHint === 8) {
    if (ch === 'Electric Traction and Drives') {
      const st = has(/\b(induction motor drive|ac drive|v\/f|synchronous motor drive|cycloconverter drive|slip power|variable frequency)\b/) ? 'u8-ac-drives-induction-synchronous' : 'u8-electrical-drives-dynamics-dc-drives';
      const idx = st === 'u8-ac-drives-induction-synchronous'
        ? (has(/\b(synchronous)\b/) ? 1 : 0)
        : (has(/\b(converter|chopper|thyristor|ward[\s-]?leonard|dc drive)\b/) ? 1 : 0);
      return { topicSlug: st, subtopic: sub(st, idx) };
    }
    if (ch === 'Power Semiconductor Devices') {
      const st = has(/\b(triac|gto\b|mosfet|igbt|igct|mct\b|power bjt)\b/) ? 1 : 0;
      return { topicSlug: 'u8-power-semiconductor-devices', subtopic: sub('u8-power-semiconductor-devices', st) };
    }
    if (ch === 'Diode Rectifier' || ch === 'Phase Controlled Rectifier') {
      if (has(/\b(cycloconverter|ac voltage controller|ac[\s-]?to[\s-]?ac|integral cycle)\b/)) {
        const st = has(/\b(cycloconverter)\b/) ? 1 : 0;
        return { topicSlug: 'u8-ac-to-ac-converters', subtopic: sub('u8-ac-to-ac-converters', st) };
      }
      const st = has(/\b(three[\s-]?phase|3[\s-]?phase|3-phase|6[\s-]?pulse|twelve[\s-]?pulse|overlap|midpoint.*3|bridge.*3)\b/) ? 1 : 0;
      return { topicSlug: 'u8-ac-to-dc-converters-rectifiers', subtopic: sub('u8-ac-to-dc-converters-rectifiers', st) };
    }
    if (ch === 'Chopper' || ch === 'Switched Mode Power Supply (SMPS)') {
      const st = ch === 'Switched Mode Power Supply (SMPS)' || has(/\b(smps|flyback|forward converter|push[\s-]?pull|switching loss|conduction loss|isolated)\b/) ? 1 : 0;
      return { topicSlug: 'u8-smps-dc-dc-converters-switching-losses', subtopic: sub('u8-smps-dc-dc-converters-switching-losses', st) };
    }
    if (ch === 'Inverters and Converter') {
      if (has(/\b(cycloconverter|ac voltage controller|ac[\s-]?to[\s-]?ac|dimmer|triac.*phase|integral cycle)\b/)) {
        const st = has(/\b(cycloconverter)\b/) ? 1 : 0;
        return { topicSlug: 'u8-ac-to-ac-converters', subtopic: sub('u8-ac-to-ac-converters', st) };
      }
      const st = has(/\b(ups\b|uninterruptible|online ups|offline ups)\b/) ? 2
        : has(/\b(pwm\b|pulse width modulation|harmonic|sinusoidal pwm|spwm|she\b|selective harmonic|notch)\b/) ? 1 : 0;
      return { topicSlug: 'u8-inverters-pwm-harmonics-ups', subtopic: sub('u8-inverters-pwm-harmonics-ups', st) };
    }
    if (ch === 'Power Semiconductor Drives') {
      if (has(/\b(ac drive|induction|synchronous|v\/f|kramer|scherbius|csi.*im|vsi.*im|self[\s-]?control|margin angle)\b/)) {
        const st = has(/\b(synchronous|margin angle|self[\s-]?control)\b/) ? 1 : 0;
        return { topicSlug: 'u8-ac-drives-induction-synchronous', subtopic: sub('u8-ac-drives-induction-synchronous', st) };
      }
      const st = has(/\b(converter|chopper|dual converter|dc motor)\b/) ? 1 : 0;
      return { topicSlug: 'u8-electrical-drives-dynamics-dc-drives', subtopic: sub('u8-electrical-drives-dynamics-dc-drives', st) };
    }
  }

  // ---------------- UNIT IX: Digital Processors & Communication ----------------
  if (ch === 'Microprocessors') {
    if (has(/\b(8255|8253|8254|8279|8257|8237|ppi\b|dma\b|timer interface|keyboard.*display|arm\b|pic\b|embedded)\b/)) {
      const st = has(/\b(arm\b|pic\b|risc\b|embedded)\b/) ? 2
        : has(/\b(8279|8257|8237|dma\b|keyboard|display interface)\b/) ? 1 : 0;
      return { topicSlug: 'u9-interfacing-8255-8253-8279-8257', subtopic: sub('u9-interfacing-8255-8253-8279-8257', st) };
    }
    const st = has(/\b(8051|microcontroller|sfr\b|psw\b|dptr)\b/) ? 2
      : has(/\b(8086|biu\b|eu\b|segment|pipelin|20[\s-]?bit address|1 mb|instruction queue)\b/) ? 1 : 0;
    return { topicSlug: 'u9-8085-8086-8051-architecture-alp', subtopic: sub('u9-8085-8086-8051-architecture-alp', st) };
  }
  if (ch === '8051 Microcontroller') {
    if (has(/\b(8255|8253|8279|8257|arm\b|pic\b)\b/)) {
      const st = has(/\b(arm\b|pic\b)\b/) ? 2 : has(/\b(8279|8257)\b/) ? 1 : 0;
      return { topicSlug: 'u9-interfacing-8255-8253-8279-8257', subtopic: sub('u9-interfacing-8255-8253-8279-8257', st) };
    }
    return { topicSlug: 'u9-8085-8086-8051-architecture-alp', subtopic: sub('u9-8085-8086-8051-architecture-alp', 2) };
  }
  if (ch === 'Communication Engineering' || ch === 'Modern Methods of Communication') {
    if (has(/\b(topology|bus topology|star topology|ring topology|mesh topology|lan\b|wan\b|man\b|osi\b|layer|tcp\/ip|protocol|iot\b|internet of things|mqtt|coap|sensor network|zigbee|bluetooth|wi[\s-]?fi|http|ftp|smtp|router|switch|hub|ethernet)\b/)) {
      const st = has(/\b(iot\b|internet of things|mqtt|coap|zigbee|sensor|smart grid)\b/) ? 2
        : has(/\b(osi\b|7[\s-]?layer|physical layer|data link|network layer|transport layer|session layer|presentation|application layer|tcp|udp|protocol|http|ftp)\b/) ? 1 : 0;
      return { topicSlug: 'u9-network-topologies-osi-iot', subtopic: sub('u9-network-topologies-osi-iot', st) };
    }
    if (has(/\b(dft\b|fft\b|fourier|lti\b|causal|energy signal|power signal|periodic signal|convolution|sampling|nyquist rate)\b/) && !has(/\b(pcm\b|delta modulation|tdm\b|fdm\b)\b/)) {
      const st = has(/\b(dft\b|fft\b|circular|butterfly|radix)\b/) ? 1 : 0;
      return { topicSlug: 'u9-signals-systems-dft-fft', subtopic: sub('u9-signals-systems-dft-fft', st) };
    }
    if (has(/\b(fir\b|iir\b|butterworth|chebyshev|window|bilinear|digital filter)\b/)) {
      const st = has(/\b(iir\b|butterworth|chebyshev|bilinear)\b/) ? 1 : 0;
      return { topicSlug: 'u9-fir-iir-butterworth-chebyshev', subtopic: sub('u9-fir-iir-butterworth-chebyshev', st) };
    }
    const st = has(/\b(fdm\b|tdm\b|frequency division|time division|multiplex)\b/) ? 2
      : has(/\b(delta modulation|adm\b|adaptive delta|slope overload|granular noise)\b/) ? 1 : 0;
    return { topicSlug: 'u9-digital-comm-pcm-adm-fdm-tdm', subtopic: sub('u9-digital-comm-pcm-adm-fdm-tdm', st) };
  }
  if (ch === 'Computer') {
    // Only keep questions directly relevant to Code 400 syllabus (OSI, topologies, IoT, ROM/RAM/FPGA/logic)
    if (has(/\b(osi\b|7[\s-]?layer|network layer|transport layer|data link|physical layer|topology|bus topology|star topology|ring topology|mesh topology|iot\b|internet of things|mqtt|tcp\/ip|protocol|ethernet)\b/)) {
      const st = has(/\b(iot\b|internet of things|mqtt)\b/) ? 2
        : has(/\b(osi\b|layer|tcp|udp|protocol|http|ftp|smtp)\b/) ? 1 : 0;
      return { topicSlug: 'u9-network-topologies-osi-iot', subtopic: sub('u9-network-topologies-osi-iot', st) };
    }
    if (has(/\b(rom\b|ram\b|eprom|eeprom|sram|dram|prom\b|cache memory|pla\b|pal\b|fpga)\b/)) {
      const st = has(/\b(pla\b|pal\b|fpga)\b/) ? 1 : 0;
      return { topicSlug: 'u7-memories-rom-pla-fpga', subtopic: sub('u7-memories-rom-pla-fpga', st) };
    }
    if (has(/\b(number system|binary|hexadecimal|octal|2's complement|gray code|bcd\b|ascii|k[\s-]?map|logic gate|boolean)\b/)) {
      return { topicSlug: 'u7-digital-logic-families-gates-simplification', subtopic: sub('u7-digital-logic-families-gates-simplification', 1) };
    }
    return null; // skip general MS Office/Windows trivia
  }

  // ---------------- UNIT X: Renewable Energy & Storage Devices ----------------
  if (ch === 'Electro Chemical Processes and Batteries') {
    if (has(/\b(fuel cell|pemfc|sofc|pafc|mcfc|afc\b|hydrogen.*oxygen.*cell)\b/)) {
      const st = has(/\b(pemfc|sofc|pafc|mcfc|afc\b|types)\b/) ? 1 : 0;
      return { topicSlug: 'u10-fuel-cells', subtopic: sub('u10-fuel-cells', st) };
    }
    const st = has(/\b(super[\s-]?capacitor|ultracapacitor|edlc|pseudocapacitor)\b/) ? 1 : 0;
    return { topicSlug: 'u10-batteries-and-supercapacitors', subtopic: sub('u10-batteries-and-supercapacitors', st) };
  }
  if (ch === 'SCADA') {
    return { topicSlug: 'u10-smart-grid-electric-vehicles-v2g-g2v', subtopic: sub('u10-smart-grid-electric-vehicles-v2g-g2v', 0) };
  }

  return null;
}

function cleanText(s) {
  return String(s || '')
    .replace(/\[\[PAGE_\d+\]\]/g, ' ')
    .replace(/(?:Electrical\s+Machine|Utilization\s+of\s+Electrical\s+Energy|Electronics|Power\s+Electronics(?:\s+&\s+Drives)?|Control\s+System|Energy\s+Conservation|PLC,\s*SCADA[^\n]{0,40})[\s\-–—]*I{0,2}(?:\s+\d{1,4})?(?=\s|$)/gi, ' ')
    .replace(/\b\d{1,4}\s+YCT\b/gi, ' ')
    .replace(/\bYCT\s+\d{1,4}\b/gi, ' ')
    .replace(/\u00a0/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractLinesFromItems(items) {
  if (!items.length) return [];
  items.sort((a, b) => (Math.abs(b.y - a.y) > 4.2 ? b.y - a.y : a.x - b.x));
  const lines = [];
  for (const it of items) {
    const last = lines[lines.length - 1];
    if (last && Math.abs(last.y - it.y) <= 4.2) {
      const gap = it.x - last.endX;
      const needsSpace =
        last.text.length > 0 &&
        !/[\s(\[-]$/.test(last.text) &&
        !/^[\s.,:;!?)\]]/.test(it.str) &&
        gap > -1.0;
      last.text += (needsSpace ? ' ' : '') + it.str;
      last.endX = Math.max(last.endX, it.x + it.w);
    } else {
      lines.push({ y: it.y, text: it.str, endX: it.x + it.w });
    }
  }
  return lines.map(l => cleanText(l.text)).filter(Boolean);
}

async function extractPageColumnText(doc, pageNum) {
  const page = await doc.getPage(pageNum);
  const vp = page.getViewport({ scale: 1 });
  const content = await page.getTextContent();
  const midX = vp.width / 2;
  const left = [];
  const right = [];
  for (const item of content.items) {
    if (!item.str || !item.str.trim()) continue;
    const x = item.transform[4];
    const y = item.transform[5];
    const w = item.width || 0;
    if (y > vp.height - 28 || y < 22) continue;
    const entry = { x, y, w, str: item.str.trim() };
    if (x < midX - 6) left.push(entry);
    else right.push(entry);
  }
  return [...extractLinesFromItems(left), ...extractLinesFromItems(right)].join('\n');
}

const EXAM_TOKEN = [
  'SSC JE', 'SSC\\b', 'UPPCL', 'UPRVUNL', 'UPPSC', 'UPSSSC', 'UPCL', 'PTCUL',
  'UJVNL', 'UJVN', 'UPJVNL', 'UKPSC', 'UKSSSC', 'ESE', 'IES', 'GATE', 'ISRO',
  'DMRC', 'LMRC', 'NMRC', 'JMRC', 'BMRCL', 'CMRL', 'MMRC', 'KMRCL', 'NMRCL',
  'BSNL', 'PGCIL', 'POWERGRID', 'POSOCO', 'PSTCL', 'PSPCL', 'DFCCIL', 'RVUNL',
  'RVPN', 'JVVNL', 'AVVNL', 'JDVVNL', 'JUVNL', 'JSEB', 'JPSC', 'KPTCL', 'KSEBL',
  'KSEB', 'BWSSB', 'MPSC', 'MSEDCL', 'MAHAGENCO', 'MAHATRANSCO', 'OPSC', 'OHPC',
  'OPTCL', 'RPSC', 'HPCL', 'HPSEB', 'NPCIL', 'NLC', 'NEEPCO', 'NHPC', 'THDC',
  'SJVN', 'DVC', 'DGVCL', 'MGVCL', 'PGVCL', 'UGVCL', 'GSECL', 'GETCO', 'GSSSB',
  'GPSC', 'APGCL', 'APPSC', 'APSPDCL', 'APTRANSCO', 'TSPSC', 'TSSPDCL', 'TSNPDCL',
  'TANGEDCO', 'TNEB', 'TNPSC', 'DSSSB', 'ESIC', 'FCI', 'CPWD', 'MES\\b', 'AAI\\b',
  'HAL\\b', 'BEL\\b', 'ECIL', 'BARC', 'ONGC', 'IOCL', 'VIZAG', 'BSPHCL', 'NBPDCL',
  'SBPDCL', 'DHBVN', 'UHBVN', 'HVPNL', 'HPGCL', 'CSPDCL', 'CSPHCL', 'WBSEDCL',
  'WBSETCL', 'MPPKVVCL', 'MPPGCL', 'JKSSB', 'JKPSC', 'IRCON', 'RITES', 'CONCOR',
  'Mizoram', 'Nagaland', 'Kerala', 'Karnataka', 'Gujarat', 'Punjab', 'Bihar',
  'Haryana', 'Madhya Pradesh', 'Maharashtra', 'Odisha', 'Rajasthan', 'Assam',
  'Chhattisgarh', 'Telangana', 'Andhra', 'Tamil Nadu', 'Uttar Pradesh', 'Uttarakhand',
  'RRB', 'CIL', 'BHEL', 'SAIL', 'NTPC', 'DRDO', 'RSEB', 'MPSEB', 'MSEB', 'PSEB',
  'HSEB', 'UPSEB', 'BSEB', 'WBSEB', 'APSEB', 'JTO\\b', 'AEE\\b', 'PSU\\b', 'AE\\b', 'JE\\b'
].join('|');

const EXAM_TAG_RE = new RegExp(`(?:\\n|\\s+)((?:${EXAM_TOKEN})[\\s\\S]*)$`, 'i');
const EXAM_LINE_START_RE = new RegExp(`^(?:${EXAM_TOKEN})`, 'i');
const EXAM_YEAR_HINT_RE = /(\b(19|20)\d{2}\b|shift|exam|paper|je\b|ae\b|ee\b|psc|pcl|rvunl|uppcl|ssc|rrb|gate|ese|isro|dmrc|pgcil|npcil|nlc|bhel|sail|ntpc|drdo)/i;
const TRAILING_BRACKET_EXAM_RE = /\s*[\[(]\s*((?:ESE|IES|GATE|ISRO|SSC|RRB|UPPCL|UPRVUNL|UPPSC|DMRC|PGCIL|BHEL|SAIL|NTPC|DRDO|NPCIL|NLC|KPTCL|KSEB|TNEB|TANGEDCO|UJVNL|RVUNL|MSEDCL|BSPHCL|DFCCIL|HPCL|IOCL|ONGC|BARC)[^\]\)]*?)[\]\)]?\s*$/i;
const TRAILING_AGENCY_RE = /\s+(?:UJVNL|UJVN|UPPCL|UPRVUNL|UPPSC|UKPSC|SJVN|NHPC|THDC|DVC|NLC|PGCIL|KPTCL|KSEB|TANGEDCO|TNEB|MSEDCL|BSPHCL|WBSEDCL|APSPDCL|TSSPDCL|RVUNL|JVVNL|AVVNL|JUVNL|JSEB|OHPC|OPTCL|CSPDCL|DHBVN|UHBVN|HVPNL|HPGCL|HPSEB|BMRCL|CMRL|DMRC|LMRC|NMRC|JMRC|SSC|RRB|ISRO|GATE|ESE|IES|BHEL|SAIL|NTPC|DRDO|NPCI|NPCIL|CIL|HPCL|IOCL|ONGC|BARC|HAL|BEL|ECIL|MES|CPWD|AAI|JKSSB|JKPSC)$/i;

function parseQuestionsFromChunk(rawText, meta) {
  const results = [];
  const normalized = rawText
    .replace(/\r/g, '')
    .replace(/Electrical\s+Machine[\s\-–—]*I{1,2}(?:\s+\d{1,4})?/gi, '')
    .replace(/\b\d{1,4}\s+YCT\b/gi, '')
    .replace(/\bYCT\s+\d{1,4}\b/gi, '');

  const qRegex = /(?:^|\n)(?:\[\[PAGE_(\d+)\]\]\n)?(\d{1,4})\.\s+([A-Z"'(\d][^]*?)(?=(?:\n(?:\[\[PAGE_\d+\]\]\n)?\d{1,4}\.\s+[A-Z"'(\d])|$)/g;
  const pagePositions = [];
  const pMarkerRe = /\[\[PAGE_(\d+)\]\]/g;
  let pm;
  while ((pm = pMarkerRe.exec(normalized)) !== null) {
    pagePositions.push({ idx: pm.index, page: Number(pm[1]) });
  }
  const pageAtIndex = idx => {
    let cur = meta.start;
    for (const pp of pagePositions) {
      if (pp.idx <= idx) cur = pp.page;
      else break;
    }
    return cur;
  };

  let m;
  while ((m = qRegex.exec(normalized)) !== null) {
    const qPage = m[1] ? Number(m[1]) : pageAtIndex(m.index);
    const qNo = Number(m[2]);
    const block = m[3].trim();
    if (block.length < 36) continue;

    const ansMatch = block.match(/Ans\.?\s*:?\s*\(([a-dA-D])\)\s*:?\s*([\s\S]*)$/);
    if (!ansMatch) continue;

    const correctKey = ansMatch[1].toUpperCase();
    const explanationRaw = cleanText(ansMatch[2] || '').slice(0, 900);
    const beforeAns = block.slice(0, ansMatch.index).trim();

    const optA = beforeAns.match(/\(a\)\s*/i);
    if (!optA) continue;
    const stem = cleanText(beforeAns.slice(0, optA.index));
    const afterA = beforeAns.slice(optA.index);

    const optMatch = afterA.match(
      /\(a\)\s*([\s\S]*?)\s*\(b\)\s*([\s\S]*?)\s*\(c\)\s*([\s\S]*?)\s*\(d\)\s*([\s\S]*)$/i
    );
    if (!optMatch) continue;

    let dAndTags = optMatch[4];
    let optD = dAndTags;
    let sourceExams = [];

    const linesD = dAndTags.split('\n');
    const tagStartLine = linesD.findIndex((ln, i) => {
      if (i === 0) return false;
      const t = ln.trim();
      return EXAM_LINE_START_RE.test(t) && EXAM_YEAR_HINT_RE.test(t);
    });
    if (tagStartLine > 0) {
      optD = linesD.slice(0, tagStartLine).join(' ');
      sourceExams = linesD.slice(tagStartLine)
        .map(s => cleanText(s))
        .filter(s => s.length >= 4 && s.length <= 85 && !/^\d+$/.test(s))
        .slice(0, 6);
    } else {
      const tagMatch = dAndTags.match(EXAM_TAG_RE);
      if (tagMatch && /(\b(19|20)\d{2}\b|shift|exam|paper|je\b|ae\b|ee\b)/i.test(tagMatch[1])) {
        optD = dAndTags.slice(0, tagMatch.index);
        sourceExams = tagMatch[1]
          .split('\n')
          .map(s => cleanText(s))
          .filter(s => s.length >= 4 && s.length <= 85 && !/^\d+$/.test(s))
          .slice(0, 6);
      }
    }

    optD = cleanText(optD).replace(TRAILING_BRACKET_EXAM_RE, (_, tag) => {
      if (tag && tag.length >= 4 && tag.length <= 85) sourceExams.unshift(cleanText(tag));
      return '';
    });
    optD = cleanText(optD).replace(TRAILING_AGENCY_RE, m0 => {
      if (!sourceExams.length) sourceExams.push(m0.trim());
      return '';
    });

    const options = {
      A: cleanText(optMatch[1]).slice(0, 260),
      B: cleanText(optMatch[2]).slice(0, 260),
      C: cleanText(optMatch[3]).slice(0, 260),
      D: cleanText(optD).slice(0, 260)
    };

    if (stem.length < 18 || stem.length > 720) continue;
    if (!options.A || !options.B || !options.C || !options.D) continue;
    if (!['A', 'B', 'C', 'D'].includes(correctKey)) continue;

    const qObj = {
      id: `yct-p${qPage}-q${qNo}`,
      yctNumber: qNo,
      bookPart: meta.bookPart,
      chapter: meta.chapter,
      page: qPage,
      question: stem,
      options,
      correctKey,
      explanation: explanationRaw || `Correct answer is (${correctKey}) ${options[correctKey]}.`,
      sourceExams
    };

    const cls = classifyQuestion(qObj, meta);
    if (!cls) continue;
    const tMeta = topicBySlug.get(cls.topicSlug);
    if (!tMeta) continue;

    qObj.unitNumber = tMeta.unitNumber;
    qObj.topicSlug = cls.topicSlug;
    qObj.subtopic = cls.subtopic;
    results.push(qObj);
  }
  return results;
}

async function main() {
  console.log(`Loading ${PDF_PATH}...`);
  const data = new Uint8Array(fs.readFileSync(PDF_PATH));
  const doc = await pdfjsLib.getDocument({ data, verbosity: 0 }).promise;
  console.log(`Opened PDF: ${doc.numPages} pages`);

  const allQuestions = [];
  const seenKeys = new Set();
  const usedIds = new Set();

  for (const ch of CHAPTER_RANGES) {
    const pageChunks = [];
    for (let p = ch.start; p <= Math.min(ch.end, doc.numPages); p++) {
      const pageText = await extractPageColumnText(doc, p);
      pageChunks.push(`[[PAGE_${p}]]\n${pageText}`);
    }
    const parsed = parseQuestionsFromChunk(pageChunks.join('\n'), ch);
    let chCount = 0;
    for (const q of parsed) {
      const dedupKey = q.question.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 72);
      if (seenKeys.has(dedupKey)) continue;
      seenKeys.add(dedupKey);
      let finalId = q.id;
      let suffix = 2;
      while (usedIds.has(finalId)) {
        finalId = `${q.id}-${suffix++}`;
      }
      usedIds.add(finalId);
      q.id = finalId;
      allQuestions.push(q);
      chCount++;
    }
    console.log(`  [${ch.bookPart}] ${ch.chapter} (p.${ch.start}-${ch.end}) => ${chCount} Qs`);
  }

  // Group strictly by unit & topic slug from official syllabus.json
  const byTopic = new Map();
  for (const q of allQuestions) {
    if (!byTopic.has(q.topicSlug)) byTopic.set(q.topicSlug, []);
    byTopic.get(q.topicSlug).push(q);
  }

  // Clear old topic files in public/data/yct/ so stale slugs never linger
  for (const f of fs.readdirSync(OUT_DIR)) {
    if (f.endsWith('.json')) fs.unlinkSync(path.join(OUT_DIR, f));
  }

  const unitSummaries = [];
  for (const u of syllabus) {
    const topicSummaries = [];
    let unitTotal = 0;
    const bookPartCounts = {};

    for (let i = 0; i < u.topics.length; i++) {
      const t = u.topics[i];
      const qs = byTopic.get(t.slug) || [];
      const subCounts = {};
      const tParts = {};
      for (const q of qs) {
        subCounts[q.subtopic] = (subCounts[q.subtopic] || 0) + 1;
        tParts[q.bookPart] = (tParts[q.bookPart] || 0) + 1;
        bookPartCounts[q.bookPart] = (bookPartCounts[q.bookPart] || 0) + 1;
      }

      if (qs.length > 0) {
        fs.writeFileSync(
          path.join(OUT_DIR, `${t.slug}.json`),
          JSON.stringify({
            unitNumber: u.unitNumber,
            romanNumeral: u.romanNumeral,
            unitTitle: u.title,
            topicSlug: t.slug,
            code: `${u.unitNumber}.${i + 1}`,
            title: t.title,
            total: qs.length,
            bookParts: tParts,
            subtopics: t.subtopics.map(st => ({ title: st.title, count: subCounts[st.title] || 0 })),
            questions: qs
          })
        );
      }

      unitTotal += qs.length;
      topicSummaries.push({
        slug: t.slug,
        code: `${u.unitNumber}.${i + 1}`,
        title: t.title,
        total: qs.length,
        bookParts: tParts,
        subtopics: t.subtopics.map(st => ({ title: st.title, count: subCounts[st.title] || 0 }))
      });
    }

    const vol1Note =
      u.unitNumber === 1 ? 'Network Theory is in YCT Vol-I (not inside this Vol-II PDF).'
      : u.unitNumber === 2 ? 'Electromagnetic Field Theory is in YCT Vol-I (not inside this Vol-II PDF).'
      : u.unitNumber === 3 ? 'Includes A/D & D/A, Display Devices & PLC from Vol-II; remaining instruments/bridges are in YCT Vol-I.'
      : u.unitNumber === 6 ? 'Includes Economic Factors, Energy Conservation & selected protection/cables from Vol-II; Power Plant, T&D & Switchgear are in YCT Vol-I.'
      : u.unitNumber === 9 ? 'Includes Microprocessors (8085/8086/8255), 8051 Microcontroller, Communication & OSI/IoT from Vol-II; Signal Processing basics are in YCT Vol-I.'
      : null;

    unitSummaries.push({
      unitNumber: u.unitNumber,
      romanNumeral: u.romanNumeral,
      title: u.title,
      questionWeightage: u.questionWeightage,
      totalQuestions: unitTotal,
      bookParts: bookPartCounts,
      vol1Note,
      topics: topicSummaries
    });
  }

  const indexPayload = {
    sourceTitle: 'YCT Electrical Engineering Vol-II (Full PDF Analysis — Units III to X)',
    syllabusRef: 'TNPSC / TNEB AE — EEE (Subject Code 400)',
    pdfTotalPages: doc.numPages,
    generatedAt: new Date().toISOString(),
    totalQuestions: allQuestions.length,
    coveredUnits: unitSummaries.filter(u => u.totalQuestions > 0).length,
    units: unitSummaries
  };

  fs.writeFileSync(path.join(OUT_DIR, 'index.json'), JSON.stringify(indexPayload, null, 2));

  console.log('\n=== FULL YCT VOL-II → CODE 400 EEE SUMMARY ===');
  console.log(`TOTAL EXTRACTED & MAPPED: ${allQuestions.length} clean MCQs`);
  for (const u of unitSummaries) {
    console.log(`  Unit ${u.romanNumeral.padEnd(4)} (${u.title}): ${u.totalQuestions} Qs`);
  }
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
