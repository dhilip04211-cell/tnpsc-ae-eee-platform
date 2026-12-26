import fs from 'node:fs';
import path from 'node:path';
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';

const PDF_PATH = process.argv[2] || '/tmp/yct_vol1.pdf';
const OUT_DIR = path.resolve(process.cwd(), 'public', 'data', 'yct');
const SYLLABUS_PATH = path.resolve(process.cwd(), 'data', 'syllabus.json');

if (!fs.existsSync(PDF_PATH)) {
  console.error(`PDF not found at ${PDF_PATH}`);
  process.exit(1);
}

const syllabus = JSON.parse(fs.readFileSync(SYLLABUS_PATH, 'utf8'));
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

// Exact YCT Volume-I chapters relevant to TNPSC / TNEB AE EEE Subject Code 400
// (Verified directly from PDF Index on pages 2–3)
const CHAPTER_RANGES = [
  // ---- UNIT I & II: Network Theory & Magnetic Coupled Circuits ----
  { start: 15, end: 279, bookPart: 'Network Theory', chapter: 'Basic Circuit', unitHint: 1 },
  { start: 280, end: 307, bookPart: 'Network Theory', chapter: 'Steady State and Transient State Analysis', unitHint: 1 },
  { start: 308, end: 359, bookPart: 'Network Theory', chapter: 'Network Theorems', unitHint: 1 },
  { start: 360, end: 382, bookPart: 'Network Theory', chapter: 'Two Port & Network Function', unitHint: 1 },
  { start: 383, end: 412, bookPart: 'Network Theory', chapter: 'Magnetic Coupled Circuit, Duality', unitHint: 2 },
  { start: 415, end: 517, bookPart: 'Network Theory', chapter: 'AC Circuit', unitHint: 1 },
  { start: 518, end: 539, bookPart: 'Network Theory', chapter: 'Resonance', unitHint: 1 },
  { start: 540, end: 568, bookPart: 'Network Theory', chapter: 'Three Phase Circuit', unitHint: 1 },
  { start: 569, end: 570, bookPart: 'Network Theory', chapter: 'Network Miscellaneous', unitHint: 1 },

  // ---- UNIT II: Electromagnetic Field Theory ----
  { start: 571, end: 702, bookPart: 'EMFT', chapter: 'Electromagnetic Field Theory', unitHint: 2 },

  // ---- UNIT III: Electrical Instruments & Measurements ----
  { start: 755, end: 758, bookPart: 'Measurements', chapter: 'Introduction to Measuring Instruments', unitHint: 3 },
  { start: 759, end: 766, bookPart: 'Measurements', chapter: 'Measurements and Errors', unitHint: 3 },
  { start: 767, end: 792, bookPart: 'Measurements', chapter: 'Instruments and Their Requirements', unitHint: 3 },
  { start: 793, end: 830, bookPart: 'Measurements', chapter: 'Ammeters and Voltmeters', unitHint: 3 },
  { start: 831, end: 857, bookPart: 'Measurements', chapter: 'Wattmeters', unitHint: 3 },
  { start: 858, end: 868, bookPart: 'Measurements', chapter: 'Energy Meter', unitHint: 3 },
  { start: 869, end: 880, bookPart: 'Measurements', chapter: 'Miscellaneous Measuring Instruments', unitHint: 3 },
  { start: 881, end: 901, bookPart: 'Measurements', chapter: 'Electronic Instruments', unitHint: 3 },
  { start: 902, end: 926, bookPart: 'Measurements', chapter: 'Measurement of R, L and C', unitHint: 3 },
  { start: 927, end: 950, bookPart: 'Measurements', chapter: 'Elements of Process Instrumentation', unitHint: 3 },

  // ---- UNIT VI & X: Power Plant ----
  { start: 954, end: 967, bookPart: 'Power Plant', chapter: 'Thermal Power Plant', unitHint: 6 },
  { start: 968, end: 977, bookPart: 'Power Plant', chapter: 'Hydro Power Plant', unitHint: 6 },
  { start: 978, end: 983, bookPart: 'Power Plant', chapter: 'Nuclear Power Plant', unitHint: 6 },
  { start: 989, end: 989, bookPart: 'Power Plant', chapter: 'Combined Working of Power Plant', unitHint: 6 },
  { start: 990, end: 1003, bookPart: 'Power Plant', chapter: 'Non-conventional Sources of Energy', unitHint: 10 },
  { start: 1004, end: 1036, bookPart: 'Power Plant', chapter: 'Economics of Power Generation', unitHint: 6 },

  // ---- UNIT VI: Transmission & Distribution ----
  { start: 1037, end: 1045, bookPart: 'Transmission & Distribution', chapter: 'Design of Electrical Lines', unitHint: 6 },
  { start: 1046, end: 1060, bookPart: 'Transmission & Distribution', chapter: 'Parameters of Lines', unitHint: 6 },
  { start: 1061, end: 1068, bookPart: 'Transmission & Distribution', chapter: 'Performance of Short Lines', unitHint: 6 },
  { start: 1069, end: 1077, bookPart: 'Transmission & Distribution', chapter: 'Constructional Features of Transmission Lines', unitHint: 6 },
  { start: 1078, end: 1099, bookPart: 'Transmission & Distribution', chapter: 'Mechanical Design of Lines', unitHint: 6 },
  { start: 1100, end: 1111, bookPart: 'Transmission & Distribution', chapter: 'Underground Cables', unitHint: 6 },
  { start: 1112, end: 1112, bookPart: 'Transmission & Distribution', chapter: 'Cable Faults and Tests', unitHint: 6 },
  { start: 1113, end: 1114, bookPart: 'Transmission & Distribution', chapter: 'Economic Principle of Transmission', unitHint: 6 },
  { start: 1115, end: 1116, bookPart: 'Transmission & Distribution', chapter: 'DC Distribution System', unitHint: 6 },
  { start: 1117, end: 1117, bookPart: 'Transmission & Distribution', chapter: 'AC Distribution', unitHint: 6 },
  { start: 1118, end: 1121, bookPart: 'Transmission & Distribution', chapter: 'Power Factor Improvement', unitHint: 6 },
  { start: 1122, end: 1123, bookPart: 'Transmission & Distribution', chapter: 'PLCC System', unitHint: 6 },
  { start: 1124, end: 1131, bookPart: 'Transmission & Distribution', chapter: 'Construction of Distribution Lines', unitHint: 6 },
  { start: 1132, end: 1137, bookPart: 'Transmission & Distribution', chapter: 'Voltage Control', unitHint: 6 },
  { start: 1138, end: 1141, bookPart: 'Transmission & Distribution', chapter: 'Electrical Faults and Protection', unitHint: 6 },
  { start: 1142, end: 1153, bookPart: 'Transmission & Distribution', chapter: 'Bus Bar and Load Flow Analysis', unitHint: 6 },
  { start: 1154, end: 1155, bookPart: 'Transmission & Distribution', chapter: 'Substation', unitHint: 6 },
  { start: 1156, end: 1163, bookPart: 'Transmission & Distribution', chapter: 'Electric Power System Management', unitHint: 6 },

  // ---- UNIT VI: Electrical Switchgear & Protection ----
  { start: 1164, end: 1177, bookPart: 'Switchgear & Protection', chapter: 'Electrical Faults', unitHint: 6 },
  { start: 1178, end: 1179, bookPart: 'Switchgear & Protection', chapter: 'Switches and Isolators', unitHint: 6 },
  { start: 1180, end: 1187, bookPart: 'Switchgear & Protection', chapter: 'Fuse', unitHint: 6 },
  { start: 1188, end: 1206, bookPart: 'Switchgear & Protection', chapter: 'Circuit Breaker', unitHint: 6 },
  { start: 1207, end: 1209, bookPart: 'Switchgear & Protection', chapter: 'Introduction to Protective Relaying', unitHint: 6 },
  { start: 1210, end: 1217, bookPart: 'Switchgear & Protection', chapter: 'Construction and Operating Principle of Relays', unitHint: 6 },
  { start: 1218, end: 1218, bookPart: 'Switchgear & Protection', chapter: 'Electrical Protecting Schemes', unitHint: 6 },
  { start: 1219, end: 1226, bookPart: 'Switchgear & Protection', chapter: 'Protection of Alternators', unitHint: 6 },
  { start: 1227, end: 1231, bookPart: 'Switchgear & Protection', chapter: 'Protection of Power Transformers', unitHint: 6 },
  { start: 1232, end: 1232, bookPart: 'Switchgear & Protection', chapter: 'Protection of Motors', unitHint: 6 },
  { start: 1233, end: 1234, bookPart: 'Switchgear & Protection', chapter: 'Protection of Feeders', unitHint: 6 },
  { start: 1235, end: 1241, bookPart: 'Switchgear & Protection', chapter: 'Protection Against Overvoltage', unitHint: 6 },
  { start: 1242, end: 1243, bookPart: 'Switchgear & Protection', chapter: 'Reactors', unitHint: 6 },

  // ---- UNIT IX: System and Signal Processing ----
  { start: 1275, end: 1296, bookPart: 'Signals & Systems', chapter: 'System and Signal Processing', unitHint: 9 }
];

function sub(slug, idx) {
  const t = topicBySlug.get(slug);
  return t?.subtopics?.[idx] || t?.subtopics?.[0] || '';
}

function classifyQuestion(q, meta) {
  const txt = `${q.question} ${q.options.A} ${q.options.B} ${q.options.C} ${q.options.D} ${q.explanation}`.toLowerCase();
  const has = re => re.test(txt);
  const ch = meta.chapter;

  // ---------------- UNIT I: Electrical Circuits ----------------
  if (meta.unitHint === 1) {
    if (ch === 'Resonance') {
      const st = has(/\b(parallel resonan|tank circuit|anti[\s-]?resonan|rejector)\b/) ? 1 : 0;
      return { topicSlug: 'u1-resonant-circuits', subtopic: sub('u1-resonant-circuits', st) };
    }
    if (ch === 'Two Port & Network Function') {
      const st = has(/\b(symmetr|reciproc|cascade|parallel connect|series connect|ad[\s-]?bc|z11\s*=\s*z22)\b/) ? 1 : 0;
      return { topicSlug: 'u1-two-port-networks', subtopic: sub('u1-two-port-networks', st) };
    }
    if (ch === 'Steady State and Transient State Analysis') {
      const st = has(/\b(under[\s-]?damp|over[\s-]?damp|critically damp|rlc\b|damping ratio|natural frequency|second[\s-]?order)\b/) ? 2
        : has(/\b(time constant|l\/r|rc\b|charging|discharging|first[\s-]?order|transient)\b/) ? 1 : 0;
      return { topicSlug: 'u1-natural-forced-transient-response', subtopic: sub('u1-natural-forced-transient-response', st) };
    }
    if (ch === 'Network Theorems') {
      if (has(/\b(superposition|maximum power|max power|rth\s*=\s*rl|zth\s*=\s*zl|conjugate|efficiency at max)\b/)) {
        const st = has(/\b(maximum power|max power|rth\s*=\s*rl|conjugate|load resistance.*maximum|50%)\b/) ? 1 : 0;
        return { topicSlug: 'u1-superposition-max-power-transfer', subtopic: sub('u1-superposition-max-power-transfer', st) };
      }
      const st = has(/\b(norton|source transform|rn\b|in\b|short[\s-]?circuit current)\b/) ? 1 : 0;
      return { topicSlug: 'u1-thevenin-norton-theorems', subtopic: sub('u1-thevenin-norton-theorems', st) };
    }
    if (ch === 'Three Phase Circuit') {
      if (has(/\b(two[\s-]?wattmeter|wattmeter|power factor|active power|reactive power|apparent power|kvar|kva|power triangle)\b/)) {
        const st = has(/\b(two[\s-]?wattmeter|wattmeter|power factor|cos\s*φ|cosφ)\b/) ? 1 : 0;
        return { topicSlug: 'u1-real-reactive-power-power-factor', subtopic: sub('u1-real-reactive-power-power-factor', st) };
      }
      const st = has(/\b(star[\s-]?to[\s-]?delta|delta[\s-]?to[\s-]?star|wye[\s-]?delta|transform|convert.*star|convert.*delta)\b/) ? 1 : 0;
      return { topicSlug: 'u1-three-phase-circuits-star-delta', subtopic: sub('u1-three-phase-circuits-star-delta', st) };
    }
    if (ch === 'AC Circuit') {
      if (has(/\b(resonan|q[\s-]?factor|bandwidth|selectivity|tank circuit)\b/)) {
        const st = has(/\b(parallel|tank|rejector)\b/) ? 1 : 0;
        return { topicSlug: 'u1-resonant-circuits', subtopic: sub('u1-resonant-circuits', st) };
      }
      if (has(/\b(active power|real power|true power|reactive power|apparent power|power factor|kvar|kva|wattless|power triangle|complex power)\b/)) {
        const st = has(/\b(power factor|complex power|two[\s-]?wattmeter|leading pf|lagging pf)\b/) ? 1 : 0;
        return { topicSlug: 'u1-real-reactive-power-power-factor', subtopic: sub('u1-real-reactive-power-power-factor', st) };
      }
      const st = has(/\b(series|parallel|rl circuit|rc circuit|rlc circuit|impedance triangle)\b/) ? 1 : 0;
      return { topicSlug: 'u1-sinusoidal-steady-state-rl-rc-rlc', subtopic: sub('u1-sinusoidal-steady-state-rl-rc-rlc', st) };
    }
    // Basic Circuit / Misc
    if (has(/\b(star[\s-]?to[\s-]?delta|delta[\s-]?to[\s-]?star|star[\s-]?delta|delta[\s-]?star|wye[\s-]?delta)\b/)) {
      return { topicSlug: 'u1-three-phase-circuits-star-delta', subtopic: sub('u1-three-phase-circuits-star-delta', 1) };
    }
    if (has(/\b(nodal|node voltage|supernode|mesh analysis|mesh current|supermesh|loop current)\b/)) {
      const st = has(/\b(nodal|node voltage|supernode)\b/) ? 1 : 0;
      return { topicSlug: 'u1-mesh-and-nodal-analysis', subtopic: sub('u1-mesh-and-nodal-analysis', st) };
    }
    if (has(/\b(thevenin|norton|source transform)\b/)) {
      const st = has(/\b(norton|source transform)\b/) ? 1 : 0;
      return { topicSlug: 'u1-thevenin-norton-theorems', subtopic: sub('u1-thevenin-norton-theorems', st) };
    }
    if (has(/\b(superposition|maximum power)\b/)) {
      const st = has(/\b(maximum power)\b/) ? 1 : 0;
      return { topicSlug: 'u1-superposition-max-power-transfer', subtopic: sub('u1-superposition-max-power-transfer', st) };
    }
    if (has(/\b(power factor|active power|reactive power|apparent power|real power)\b/)) {
      return { topicSlug: 'u1-real-reactive-power-power-factor', subtopic: sub('u1-real-reactive-power-power-factor', 0) };
    }
    const st = has(/\b(kcl|kvl|kirchhoff|current law|voltage law|junction rule|loop rule)\b/) ? 1 : 0;
    return { topicSlug: 'u1-circuit-elements-kirchhoffs-laws', subtopic: sub('u1-circuit-elements-kirchhoffs-laws', st) };
  }

  // ---------------- UNIT II: Electric and Magnetic Fields ----------------
  if (meta.unitHint === 2) {
    if (ch === 'Magnetic Coupled Circuit, Duality') {
      if (has(/\b(dot convention|aiding|opposing|coupled coil|coupled circuit|t[\s-]?equivalent)\b/)) {
        const st = has(/\b(series|parallel|aiding|opposing|t[\s-]?equivalent)\b/) ? 1 : 0;
        return { topicSlug: 'u2-dot-convention-coupled-circuits', subtopic: sub('u2-dot-convention-coupled-circuits', st) };
      }
      if (has(/\b(self[\s-]?induct|mutual induct|coupling coefficient|coefficient of coupling|henry|energy stored.*inductor)\b/)) {
        const st = has(/\b(mutual|coupling)\b/) ? 1 : 0;
        return { topicSlug: 'u2-inductance-self-mutual', subtopic: sub('u2-inductance-self-mutual', st) };
      }
      if (has(/\b(faraday|lenz|induced emf|dynamically induced|statically induced)\b/)) {
        const st = has(/\b(lenz)\b/) ? 1 : 0;
        return { topicSlug: 'u2-faradays-lenz-laws', subtopic: sub('u2-faradays-lenz-laws', st) };
      }
      const st = has(/\b(mmf|reluctance|permeance|b[\s-]?h curve|hysteresis|magnetomotive|ampere[\s-]?turn)\b/) ? 1 : 0;
      return { topicSlug: 'u2-magnetic-circuits-mmf-reluctance', subtopic: sub('u2-magnetic-circuits-mmf-reluctance', st) };
    }
    // Full EMFT chapter classification
    if (has(/\b(gauss'?s? law|divergence|maxwell'?s first|∇\.d|div d|electric flux.*closed)\b/)) {
      const st = has(/\b(divergence|∇\.|div)\b/) ? 1 : 0;
      return { topicSlug: 'u2-gauss-law-and-divergence', subtopic: sub('u2-gauss-law-and-divergence', st) };
    }
    if (has(/\b(biot[\s-]?savart|ampere'?s? law|ampere'?s? circuital|curl\s*h|∇×h|straight conductor|circular loop.*magnetic)\b/)) {
      const st = has(/\b(ampere|curl|∇×)\b/) ? 1 : 0;
      return { topicSlug: 'u2-biot-savart-amperes-law', subtopic: sub('u2-biot-savart-amperes-law', st) };
    }
    if (has(/\b(fleming|left[\s-]?hand|right[\s-]?hand|lorentz|q\s*\(v\s*×\s*b\)|force on.*conductor.*magnetic|b\s*i\s*l)\b/)) {
      const st = has(/\b(lorentz|q\s*v\s*b|moving charge|force.*charge)\b/) ? 1 : 0;
      return { topicSlug: 'u2-flemings-rules-lorentz-force', subtopic: sub('u2-flemings-rules-lorentz-force', st) };
    }
    if (has(/\b(faraday|lenz|e\s*=\s*-?\s*n\s*dφ|induced emf|electromagnetic induction)\b/)) {
      const st = has(/\b(lenz)\b/) ? 1 : 0;
      return { topicSlug: 'u2-faradays-lenz-laws', subtopic: sub('u2-faradays-lenz-laws', st) };
    }
    if (has(/\b(dot convention|coupled circuit|aiding|opposing)\b/)) {
      return { topicSlug: 'u2-dot-convention-coupled-circuits', subtopic: sub('u2-dot-convention-coupled-circuits', 0) };
    }
    if (has(/\b(self[\s-]?induct|mutual induct|coupling|solenoid.*induct|toroid.*induct|inductance)\b/)) {
      const st = has(/\b(mutual|coupling)\b/) ? 1 : 0;
      return { topicSlug: 'u2-inductance-self-mutual', subtopic: sub('u2-inductance-self-mutual', st) };
    }
    if (has(/\b(dielectric|polarization|permittivity|capacit|parallel[\s-]?plate|coaxial|spherical capacitor|boundary condition)\b/)) {
      const st = has(/\b(capacit|parallel[\s-]?plate|coaxial|two[\s-]?wire|spherical)\b/) ? 1 : 0;
      return { topicSlug: 'u2-dielectric-medium-capacitance', subtopic: sub('u2-dielectric-medium-capacitance', st) };
    }
    if (has(/\b(potential|equipotential|gradient|work done|line charge|sheet charge|surface charge|plane charge|spherical charge|dipole)\b/)) {
      const st = has(/\b(potential|gradient|work done|equipotential)\b/) ? 2
        : has(/\b(plane|sheet|surface|spherical)\b/) ? 1 : 0;
      return { topicSlug: 'u2-charge-distributions-field-potential', subtopic: sub('u2-charge-distributions-field-potential', st) };
    }
    if (has(/\b(mmf|reluctance|permeance|magnetic circuit|b[\s-]?h curve|magnetic flux|weber|tesla|magnetic field|magneto)\b/)) {
      const st = has(/\b(mmf|reluctance|permeance|b[\s-]?h)\b/) ? 1 : 0;
      return { topicSlug: 'u2-magnetic-circuits-mmf-reluctance', subtopic: sub('u2-magnetic-circuits-mmf-reluctance', st) };
    }
    const st = has(/\b(flux density|coulomb\/m|d\s*=\s*εe)\b/) ? 2
      : has(/\b(field intensity|v\/m|n\/c)\b/) ? 1 : 0;
    return { topicSlug: 'u2-coulombs-law-electric-field-flux-density', subtopic: sub('u2-coulombs-law-electric-field-flux-density', st) };
  }

  // ---------------- UNIT III: Measurements & Instrumentation ----------------
  if (meta.unitHint === 3) {
    if (ch === 'Introduction to Measuring Instruments' || ch === 'Measurements and Errors') {
      const st = ch === 'Measurements and Errors' || has(/\b(error|gross|systematic|random|standard deviation|variance|limiting error|probable error|uncertainty)\b/) ? 2
        : has(/\b(accuracy|precision|sensitivity|resolution|linearity|hysteresis|dead zone|threshold|drift|static|dynamic|repeatability|reproducibility)\b/) ? 1 : 0;
      return { topicSlug: 'u3-units-standards-characteristics-errors', subtopic: sub('u3-units-standards-characteristics-errors', st) };
    }
    if (ch === 'Measurement of R, L and C') {
      const st = has(/\b(ac bridge|maxwell|hay'?s?|anderson|schering|wien|de[\s-]?sauty|owen|heaviside|inductance.*bridge|capacitance.*bridge|frequency.*bridge|q[\s-]?meter)\b/) ? 1 : 0;
      return { topicSlug: 'u3-measurement-rlcf-bridges', subtopic: sub('u3-measurement-rlcf-bridges', st) };
    }
    if (ch === 'Electronic Instruments') {
      if (has(/\b(cro\b|cathode ray|oscilloscope|dso\b|lissajous|time base|deflection sensitivity|crt\b|recorder|x[\s-]?y recorder|magnetic recorder|strip chart|led\b|lcd\b|display)\b/)) {
        const st = has(/\b(led\b|lcd\b|seven[\s-]?segment|display)\b/) ? 2
          : has(/\b(recorder|x[\s-]?y|strip chart|magnetic tape)\b/) ? 0 : 1;
        return { topicSlug: 'u3-recorders-oscilloscopes-displays', subtopic: sub('u3-recorders-oscilloscopes-displays', st) };
      }
      const st = has(/\b(spectrum analyz|power quality|harmonic analyz|distortion analyz)\b/) ? 1 : 0;
      return { topicSlug: 'u3-electronic-measuring-instruments', subtopic: sub('u3-electronic-measuring-instruments', st) };
    }
    if (ch === 'Elements of Process Instrumentation') {
      if (has(/\b(adc\b|dac\b|a\/d|d\/a|data acquisition|das\b|sample[\s-]?and[\s-]?hold|telemetry|data transmission)\b/)) {
        const st = has(/\b(telemetry|data transmission)\b/) ? 2 : has(/\b(adc|dac|a\/d|d\/a)\b/) ? 1 : 0;
        return { topicSlug: 'u3-das-adc-dac-data-transmission', subtopic: sub('u3-das-adc-dac-data-transmission', st) };
      }
      const st = has(/\b(rtd\b|thermocouple|thermistor|pyrometer|temperature|seebeck|pt[\s-]?100)\b/) ? 0
        : has(/\b(lvdt\b|strain gauge|displacement|acceleromet|piezoelectric|potentiometer.*transducer)\b/) ? 2 : 1;
      return { topicSlug: 'u3-transducers-non-electrical-quantities', subtopic: sub('u3-transducers-non-electrical-quantities', st) };
    }
    if (has(/\b(current transformer|potential transformer|instrument transformer|ct\b|pt\b|burden|ratio error|phase angle error|nominal ratio)\b/)) {
      const st = has(/\b(potential transformer|pt\b)\b/) ? 1 : 0;
      return { topicSlug: 'u3-instrument-transformers', subtopic: sub('u3-instrument-transformers', st) };
    }
    if (has(/\b(megger|kelvin|wheatstone|ohmmeter|earth tester|loss of charge)\b/)) {
      return { topicSlug: 'u3-measurement-rlcf-bridges', subtopic: sub('u3-measurement-rlcf-bridges', 0) };
    }
    if (has(/\b(smart meter|plc\b|ladder)\b/)) {
      const st = has(/\b(smart meter)\b/) ? 1 : 0;
      return { topicSlug: 'u3-plc-and-smart-meters', subtopic: sub('u3-plc-and-smart-meters', st) };
    }
    const st = ch === 'Wattmeters' || ch === 'Energy Meter' || has(/\b(wattmeter|energy meter|power factor meter|creeping|two[\s-]?wattmeter|phantom load)\b/) ? 2
      : ch === 'Ammeters and Voltmeters' || has(/\b(shunt|multiplier|ammeter|voltmeter|extension of range)\b/) ? 1 : 0;
    return { topicSlug: 'u3-indicating-instruments-v-i-p-pf-e', subtopic: sub('u3-indicating-instruments-v-i-p-pf-e', st) };
  }

  // ---------------- UNIT VI: Power Systems ----------------
  if (meta.unitHint === 6) {
    if (ch === 'Thermal Power Plant' || ch === 'Hydro Power Plant' || ch === 'Nuclear Power Plant' || ch === 'Combined Working of Power Plant' || ch === 'Economics of Power Generation') {
      const st = ch === 'Economics of Power Generation' || has(/\b(load factor|diversity factor|demand factor|plant use|capacity factor|utilization factor|tariff|depreciation|economic dispatch|penalty factor|incremental cost|base load|peak load)\b/) ? 1 : 0;
      return { topicSlug: 'u6-power-generation-stations-economic-factors', subtopic: sub('u6-power-generation-stations-economic-factors', st) };
    }
    if (ch === 'Mechanical Design of Lines') {
      const st = has(/\b(insulator|string efficiency|suspension|pin type|strain type|shackle|guard ring|flashover|puncture|grading ring)\b/) ? 1 : 0;
      return { topicSlug: 'u6-mechanical-design-sag-insulators', subtopic: sub('u6-mechanical-design-sag-insulators', st) };
    }
    if (ch === 'Electrical Faults' || ch === 'Electrical Faults and Protection' || ch === 'Reactors') {
      const st = has(/\b(unsymmetrical|symmetrical component|positive sequence|negative sequence|zero sequence|l-g|l-l|double line|single line to ground|fortescue)\b/) ? 1 : 0;
      return { topicSlug: 'u6-symmetrical-unsymmetrical-faults', subtopic: sub('u6-symmetrical-unsymmetrical-faults', st) };
    }
    if (ch === 'Switches and Isolators' || ch === 'Fuse' || ch === 'Circuit Breaker' || ch === 'Introduction to Protective Relaying' || ch === 'Construction and Operating Principle of Relays' || ch === 'Electrical Protecting Schemes') {
      const st = has(/\b(relay|overcurrent|distance|mho|impedance relay|reactance relay|differential|carrier|directional|psm\b|tms\b|plug setting|idmt|buchholz)\b/) ? 1 : 0;
      return { topicSlug: 'u6-circuit-breakers-and-relays', subtopic: sub('u6-circuit-breakers-and-relays', st) };
    }
    if (ch === 'Protection of Alternators' || ch === 'Protection of Power Transformers' || ch === 'Protection of Motors' || ch === 'Protection of Feeders') {
      const st = ch === 'Protection of Motors' || ch === 'Protection of Feeders' || has(/\b(busbar|feeder|motor protection|transmission line protection|zone protection)\b/) ? 1 : 0;
      return { topicSlug: 'u6-equipment-protection', subtopic: sub('u6-equipment-protection', st) };
    }
    if (ch === 'Protection Against Overvoltage' || ch === 'Voltage Control') {
      const st = ch === 'Protection Against Overvoltage' || has(/\b(lightning|surge|arrest|travelling wave|horn gap|valve type|znO|overvoltage|insulation coordination|bil\b|peterson coil)\b/) ? 1 : 0;
      return { topicSlug: 'u6-voltage-frequency-control-transients', subtopic: sub('u6-voltage-frequency-control-transients', st) };
    }
    if (ch === 'Bus Bar and Load Flow Analysis') {
      if (has(/\b(per[\s-]?unit|p\.u\.|single line diagram|sld\b|base mva|change of base)\b/)) {
        const st = has(/\b(per[\s-]?unit|p\.u\.|base)\b/) ? 1 : 0;
        return { topicSlug: 'u6-sld-and-per-unit-quantities', subtopic: sub('u6-sld-and-per-unit-quantities', st) };
      }
      const st = has(/\b(shunt.*compensat|series.*compensat|facts|statcom|svc\b|tcsc|upfc)\b/) ? 2
        : has(/\b(gauss[\s-]?seidel|newton[\s-]?raphson|fast decoupled|load flow|slack bus|pv bus|pq bus|swing bus)\b/) ? 1 : 0;
      return { topicSlug: 'u6-zbus-ybus-load-flow-compensation', subtopic: sub('u6-zbus-ybus-load-flow-compensation', st) };
    }
    if (ch === 'Electric Power System Management') {
      if (has(/\b(stability|equal area|swing equation|inertia constant|clearing angle|clearing time|steady[\s-]?state stability|transient stability)\b/)) {
        const st = has(/\b(equal area|clearing)\b/) ? 1 : 0;
        return { topicSlug: 'u6-power-system-stability-equal-area', subtopic: sub('u6-power-system-stability-equal-area', st) };
      }
      if (has(/\b(deregulat|market|pool|iso\b|energy audit|conservation)\b/)) {
        const st = has(/\b(audit|conservation)\b/) ? 2 : 1;
        return { topicSlug: 'u6-distribution-deregulation-energy-audit', subtopic: sub('u6-distribution-deregulation-energy-audit', st) };
      }
      return { topicSlug: 'u6-voltage-frequency-control-transients', subtopic: sub('u6-voltage-frequency-control-transients', 0) };
    }
    if (ch === 'Substation') {
      return { topicSlug: 'u6-sld-and-per-unit-quantities', subtopic: sub('u6-sld-and-per-unit-quantities', 0) };
    }
    if (ch === 'DC Distribution System' || ch === 'AC Distribution' || ch === 'Power Factor Improvement' || ch === 'Economic Principle of Transmission' || ch === 'Construction of Distribution Lines') {
      const st = has(/\b(deregulat|market)\b/) ? 1 : has(/\b(energy audit|payback|conservation)\b/) ? 2 : 0;
      return { topicSlug: 'u6-distribution-deregulation-energy-audit', subtopic: sub('u6-distribution-deregulation-energy-audit', st) };
    }
    // Transmission lines & cables
    if (ch === 'Underground Cables' || ch === 'Cable Faults and Tests' || has(/\b(hvdc|underground cable|cable grading|sheath|murray loop|varley loop)\b/)) {
      return { topicSlug: 'u6-transmission-lines-cables-hvdc', subtopic: sub('u6-transmission-lines-cables-hvdc', 2) };
    }
    if (ch === 'Performance of Short Lines' || has(/\b(abcd|surge impedance|sil\b|characteristic impedance|medium line|long line|nominal pi|nominal t|short line)\b/)) {
      return { topicSlug: 'u6-transmission-lines-cables-hvdc', subtopic: sub('u6-transmission-lines-cables-hvdc', 1) };
    }
    return { topicSlug: 'u6-transmission-lines-cables-hvdc', subtopic: sub('u6-transmission-lines-cables-hvdc', 0) };
  }

  // ---------------- UNIT IX: Signals & Systems ----------------
  if (meta.unitHint === 9) {
    if (has(/\b(fir\b|iir\b|butterworth|chebyshev|bilinear|window|digital filter|hamming|hanning|kaiser)\b/)) {
      const st = has(/\b(iir\b|butterworth|chebyshev|bilinear)\b/) ? 1 : 0;
      return { topicSlug: 'u9-fir-iir-butterworth-chebyshev', subtopic: sub('u9-fir-iir-butterworth-chebyshev', st) };
    }
    const st = has(/\b(dft\b|fft\b|discrete fourier|butterfly|radix|twiddle|circular convolution|parseval)\b/) ? 1 : 0;
    return { topicSlug: 'u9-signals-systems-dft-fft', subtopic: sub('u9-signals-systems-dft-fft', st) };
  }

  // ---------------- UNIT X: Non-conventional Sources of Energy ----------------
  if (meta.unitHint === 10) {
    if (has(/\b(solar cell|photovoltaic|pv\b|mppt|fill factor|mono[\s-]?crystal|poly[\s-]?crystal|thin[\s-]?film)\b/)) {
      const st = has(/\b(mppt|mono|poly|thin[\s-]?film|types)\b/) ? 1 : 0;
      return { topicSlug: 'u10-solar-pv-cell-mppt', subtopic: sub('u10-solar-pv-cell-mppt', st) };
    }
    if (has(/\b(wind|turbine|betz|hawt|vawt|dfig|pmsg|scig|tip[\s-]?speed|anemometer)\b/)) {
      const st = has(/\b(dfig|pmsg|scig|generator)\b/) ? 2
        : has(/\b(hawt|vawt|tip[\s-]?speed|mppt|turbine type)\b/) ? 1 : 0;
      return { topicSlug: 'u10-wind-energy-turbines-mppt-generators', subtopic: sub('u10-wind-energy-turbines-mppt-generators', st) };
    }
    if (has(/\b(micro[\s-]?hydel|small hydro|pelton|kaplan|francis|head.*flow)\b/)) {
      return { topicSlug: 'u10-microhydel-power', subtopic: sub('u10-microhydel-power', 0) };
    }
    if (has(/\b(fuel cell|pemfc|sofc|pafc|mcfc|afc\b|hydrogen)\b/)) {
      const st = has(/\b(pemfc|sofc|pafc|mcfc|afc\b|types)\b/) ? 1 : 0;
      return { topicSlug: 'u10-fuel-cells', subtopic: sub('u10-fuel-cells', st) };
    }
    if (has(/\b(battery|lead[\s-]?acid|li[\s-]?ion|lithium|super[\s-]?capacitor|ultracapacitor)\b/)) {
      const st = has(/\b(super[\s-]?capacitor|ultracapacitor)\b/) ? 1 : 0;
      return { topicSlug: 'u10-batteries-and-supercapacitors', subtopic: sub('u10-batteries-and-supercapacitors', st) };
    }
    if (has(/\b(smart grid|electric vehicle|ev\b|v2g|g2v|microgrid)\b/)) {
      const st = has(/\b(ev\b|electric vehicle|v2g|g2v)\b/) ? 1 : 0;
      return { topicSlug: 'u10-smart-grid-electric-vehicles-v2g-g2v', subtopic: sub('u10-smart-grid-electric-vehicles-v2g-g2v', st) };
    }
    const st = has(/\b(pyranometer|pyrheliometer|radiation|spectrum|insolation|air mass)\b/) ? 1 : 0;
    return { topicSlug: 'u10-renewable-sources-solar-radiation', subtopic: sub('u10-renewable-sources-solar-radiation', st) };
  }

  return null;
}

function cleanText(s) {
  return String(s || '')
    .replace(/\[\[PAGE_\d+\]\]/g, ' ')
    .replace(/(?:Network\s+Theory|Electromagnetic\s+Field\s+Theory|Electrical\s+Instruments(?:\s+&\s+Measurements)?|Power\s+Plant|Transmission\s+&\s+Distribution|Electrical\s+Switchgear(?:\s+&\s+Protection)?|System\s+and\s+Signal\s+Processing)[\s\-–—]*(?:\d{1,4})?(?=\s|$)/gi, ' ')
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

const AGENCY = '(?:HPSSSC|HRRL|MPMKVVCL|MPPKVVCL|MPPGCL|UPJVNL|UPRVUNL|UPPCL|UPPSC|UPSSSC|UKPSC|UKSSSC|UJVNL|UJVN|UPCL|PTCUL|PGCIL|POWERGRID|PSTCL|PSPCL|DFCCIL|RVUNL|RVPN|JVVNL|AVVNL|JDVVNL|JUVNL|JSEB|JPSC|KPTCL|KSEBL|KSEB|BWSSB|MPSC|MSEDCL|MAHAGENCO|MAHATRANSCO|OPSC|OHPC|OPTCL|RPSC|RSMSSB|HPCL|HPSEB|NPCIL|NLC|NEEPCO|NHPC|THDC|SJVN|DVC|DGVCL|MGVCL|PGVCL|UGVCL|GSECL|GETCO|GSSSB|GPSC|APGCL|APPSC|APSPDCL|APTRANSCO|TSPSC|TSSPDCL|TSNPDCL|TANGEDCO|TNEB|TNPSC|TRB|DSSSB|ESIC|FCI|CPWD|AAI|ECIL|BARC|ONGC|IOCL|BPCL|GAIL|VIZAG|BSPHCL|NBPDCL|SBPDCL|DHBVN|UHBVN|HVPNL|HPGCL|CSPDCL|CSPHCL|WBSEDCL|WBSETCL|WBPSC|JKSSB|JKPSC|BPSC|HSSC|KPSC|MPPSC|MPPEB|VYAPAM|BSNL|SSC|RRB|ISRO|GATE|ESE|IES|BHEL|SAIL|NTPC|DRDO|DMRC|LMRC|NMRC|JMRC|BMRCL|CMRL|MMRC|KMRCL|NCL|WCL|ECL|CCL|BCCL|SECL|RITES|IRCON|NBCC|CIL)';
const EXAM_LINE_START_RE = new RegExp(`^(?:${AGENCY})\\b`, 'i');
const EXAM_TAG_RE = new RegExp(`(?:\\n|\\s+)((?:${AGENCY})(?:\\b[\\s\\S]*))$`, 'i');
const EXAM_YEAR_HINT_RE = /(\b(19|20)\d{2}\b|shift|exam|paper|je\b|ae\b|e1|e2|code|sse|tta|psc|pcl)/i;
const TRAILING_BRACKET_EXAM_RE = new RegExp(`\\s*[\\[(]\\s*((?:${AGENCY})[^\\]\\)]*?)[\\]\\)]?\\s*$`, 'i');
const TRAILING_AGENCY_RE = new RegExp(`\\s+(${AGENCY})$`, 'i');

function parseQuestionsFromChunk(rawText, meta) {
  const results = [];
  const normalized = rawText
    .replace(/\r/g, '')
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
      if (tagMatch && EXAM_YEAR_HINT_RE.test(tagMatch[1])) {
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
    optD = cleanText(optD).replace(TRAILING_AGENCY_RE, (_, tag) => {
      if (!sourceExams.length) sourceExams.push(tag.trim());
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
      id: `yct1-p${qPage}-q${qNo}`,
      yctNumber: qNo,
      volume: 'Vol-I',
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
  // 1. Load existing Vol-II questions from public/data/yct/*.json so we MERGE cleanly
  const byTopic = new Map();
  const seenKeys = new Set();
  const usedIds = new Set();
  let existingVol2 = 0;

  if (fs.existsSync(OUT_DIR)) {
    for (const f of fs.readdirSync(OUT_DIR)) {
      if (!f.endsWith('.json') || f === 'index.json') continue;
      const d = JSON.parse(fs.readFileSync(path.join(OUT_DIR, f), 'utf8'));
      const slug = d.topicSlug;
      // Only keep existing Vol-II items (idempotent if re-run!)
      const vol2Items = (d.questions || []).filter(q => q.volume !== 'Vol-I');
      for (const q of vol2Items) {
        q.volume = 'Vol-II';
        const dedupKey = q.question.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 72);
        seenKeys.add(dedupKey);
        usedIds.add(q.id);
        if (!byTopic.has(slug)) byTopic.set(slug, []);
        byTopic.get(slug).push(q);
        existingVol2++;
      }
    }
  }
  console.log(`Loaded ${existingVol2} existing YCT Vol-II questions.`);

  // 2. Extract Vol-I questions
  console.log(`Loading ${PDF_PATH}...`);
  const data = new Uint8Array(fs.readFileSync(PDF_PATH));
  const doc = await pdfjsLib.getDocument({ data, verbosity: 0 }).promise;
  console.log(`Opened Vol-I PDF: ${doc.numPages} pages`);

  let addedVol1 = 0;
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
      while (usedIds.has(finalId)) finalId = `${q.id}-${suffix++}`;
      usedIds.add(finalId);
      q.id = finalId;
      if (!byTopic.has(q.topicSlug)) byTopic.set(q.topicSlug, []);
      byTopic.get(q.topicSlug).push(q);
      chCount++;
      addedVol1++;
    }
    if (chCount > 0) console.log(`  [${ch.bookPart}] ${ch.chapter} (p.${ch.start}-${ch.end}) => +${chCount} Qs`);
  }

  // 3. Rewrite all merged topic JSONs & master index.json
  for (const f of fs.readdirSync(OUT_DIR)) {
    if (f.endsWith('.json')) fs.unlinkSync(path.join(OUT_DIR, f));
  }

  const unitSummaries = [];
  let grandTotal = 0;
  for (const u of syllabus) {
    const topicSummaries = [];
    let unitTotal = 0;
    const bookPartCounts = {};
    let vol1Count = 0;
    let vol2Count = 0;

    for (let i = 0; i < u.topics.length; i++) {
      const t = u.topics[i];
      const qs = byTopic.get(t.slug) || [];
      const subCounts = {};
      const tParts = {};
      for (const q of qs) {
        subCounts[q.subtopic] = (subCounts[q.subtopic] || 0) + 1;
        tParts[q.bookPart] = (tParts[q.bookPart] || 0) + 1;
        bookPartCounts[q.bookPart] = (bookPartCounts[q.bookPart] || 0) + 1;
        if (q.volume === 'Vol-I') vol1Count++;
        else vol2Count++;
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

    grandTotal += unitTotal;
    unitSummaries.push({
      unitNumber: u.unitNumber,
      romanNumeral: u.romanNumeral,
      title: u.title,
      questionWeightage: u.questionWeightage,
      totalQuestions: unitTotal,
      vol1Count,
      vol2Count,
      bookParts: bookPartCounts,
      vol1Note: null,
      topics: topicSummaries
    });
  }

  const indexPayload = {
    sourceTitle: 'YCT Electrical Engineering Vol-I & Vol-II (Complete Code 400 Question Bank)',
    syllabusRef: 'TNPSC / TNEB AE — EEE (Subject Code 400)',
    pdfTotalPages: 1296 + 1328,
    vol1Questions: addedVol1,
    vol2Questions: existingVol2,
    generatedAt: new Date().toISOString(),
    totalQuestions: grandTotal,
    coveredUnits: unitSummaries.filter(u => u.totalQuestions > 0).length,
    units: unitSummaries
  };

  fs.writeFileSync(path.join(OUT_DIR, 'index.json'), JSON.stringify(indexPayload, null, 2));

  console.log('\n=== COMPLETE YCT VOL-I + VOL-II → CODE 400 EEE SUMMARY ===');
  console.log(`VOL-I ADDED: ${addedVol1} | VOL-II KEPT: ${existingVol2} | GRAND TOTAL: ${grandTotal} MCQs`);
  for (const u of unitSummaries) {
    console.log(`  Unit ${u.romanNumeral.padEnd(4)} (${u.title}): ${String(u.totalQuestions).padStart(4)} Qs  (Vol-I: ${u.vol1Count}, Vol-II: ${u.vol2Count})`);
  }
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
