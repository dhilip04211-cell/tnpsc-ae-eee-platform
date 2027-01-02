import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const DATA_PATH = path.join(ROOT_DIR, 'public', 'data', 'tnpsc-extra-pyqs.json');

const DRY_RUN = process.argv.includes('--dry-run');

// Official TNPSC Code 400 mapping from old extracted unit order -> true Code 400 unit order:
//   old 1 (Electrical Circuits)                 -> 1 (Electrical Circuits)
//   old 2 (Electromagnetic Fields)              -> 2 (Electric and Magnetic Fields)
//   old 3 (Signals & Systems / Digital Comm)    -> 9 (Digital Processors and Communication)
//   old 4 (Electrical Machines)                 -> 5 (Electrical Machines)
//   old 5 (Measurements & Instrumentation)      -> 3 (Measurements and Instrumentation)
//   old 6 (Power Systems + Renewables/Storage)  -> 6 (Power Systems) OR 10 (Renewable Energy & Storage)
//   old 7 (Control Systems)                     -> 4 (Control Systems)
//   old 8 (Analog & Digital Electronics)        -> 7 (Analog and Digital Electronics)
//   old 9 (Power Electronics & Drives)          -> 8 (Power Electronics and Drives)
//   old 10 (Microprocessors & Microcontrollers) -> 9 (Digital Processors and Communication)
const OLD_TO_NEW_BASE = {
  1: 1,
  2: 2,
  3: 9,
  4: 5,
  5: 3,
  6: 6,
  7: 4,
  8: 7,
  9: 8,
  10: 9
};

const RE_U10_RENEWABLE_STORAGE =
  /\b(solar|photovoltaic|pv\s*(cell|module|array|panel|system|power)|mppt|maximum\s*power\s*point|fill\s*factor|insolation|irradiance|pyranometer|pyrheliometer|sunshine\s*recorder|wind\s*(turbine|energy|power|mill|speed|generator|farm|rotor|blade|plant|resource)|betz|cut[\s-]?in|cut[\s-]?out|furling|tip[\s-]?speed|micro[\s-]?hydel|micro[\s-]?hydro|small\s*hydro|mini[\s-]?hydro|fuel\s*cells?|pemfc|sofc|pafc|mcfc|afc|dmfc|electroly[sz]er|hydrogen\s*(power|fuel|electric)|batter(y|ies)|lead[\s-]?acid|lithium[\s-]?ion|li[\s-]?ion|ni[\s-]?cd|nickel[\s-]?cadmium|nimh|ampere[\s-]?hour|state\s*of\s*charge|\bsoc\b|depth\s*of\s*discharge|\bdod\b|vent\s*plug|specific\s*gravity|sulfation|trickle\s*charg|float\s*charg|primary\s*cell|secondary\s*cell|voltaic\s*cell|electrochemical\s*cell|supercapacitors?|ultracapacitors?|smart\s*grid|micro[\s-]?grid|v2g|g2v|vehicle[\s-]?to[\s-]?grid|grid[\s-]?to[\s-]?vehicle|electric\s*vehicles?|hybrid\s*electric\s*vehicle|\bev\s*charg|\bbev\b|\bphev\b|renewables?|biomass|biogas|tidal|geothermal|otec|ocean\s*thermal|wave\s*energy|energy\s*storage|battery\s*storage|battery\s*management)\b/i;

const RE_U10_STRONG_EXCLUDE =
  /\b(on[\s-]?line\s*ups|off[\s-]?line\s*ups|\bups\b|uninterruptible\s*power|battery\s*backup\s*time|book?holz|sf6|circuit\s*breaker|distance\s*relay|mho\s*relay|transmission\s*line|ferranti|corona|sag\s*of|insulator|hvdc|y[\s_-]?bus|z[\s_-]?bus|load\s*flow|newton[\s-]?raphson|gauss[\s-]?seidel|equal\s*area\s*criterion|aluminium\s*has\s*a\s*specific\s*gravity|copper\s*has\s*a\s*specific\s*gravity)\b/i;

const RE_U3_PLC =
  /\b(\bplc\b|programmable\s*logic\s*controller|ladder\s*logic|retentive\s*timer|plc\s*timer|smart\s*meter|data\s*acquisition|\bdas\b|a\/d\s*converter|d\/a\s*converter|\badc\b|\bdac\b|digital[\s-]to[\s-]analog|analog[\s-]to[\s-]digital|r[\s-]?2r\s*ladder|successive\s*approximation)\b/i;

const RE_U8_UPS_CONVERTER =
  /\b(on[\s-]?line\s*ups|off[\s-]?line\s*ups|uninterruptible\s*power\s*supply|\bups\b|dc[\s-]?to[\s-]?dc\s*convert|dc\s*chopper|buck[\s-]?boost|cycloconverter|smps|switched[\s-]?mode\s*power|pulse\s*width\s*modulat|\bpwm\b\s*inverter|stator\s*voltage\s*control|regenerative\s*braking|four[\s-]?quadrant\s*drive|chopper\s*circuit|thyristor\s*controlled)\b/i;

const RE_U9_PROC_COMM =
  /\b(8085|8086|8051|8255|8253|8254|8279|8257|8259|8251|8155|microprocessor|microcontroller|arm\s*processor|pic\s*micro|instruction\s*set|t[\s-]?states|address\s*lines|memory\s*mapped\s*i\/o|interrupt\s*service|opcode|mnemonic|dft|fft|fir\s*filter|iir\s*filter|butterworth|chebyshev|pulse\s*code\s*modulat|\bpcm\b|adaptive\s*delta\s*modulat|delta\s*modulat|\bfdm\b|\btdm\b|iso\/osi|osi\s*model|osi\s*layer|7[\s-]?layer|tcp\/ip|mesh\s*topolog|star\s*topolog|ring\s*topolog|bus\s*topolog|internet\s*of\s*things|\biot\b|rs[\s-]?232)\b/i;

const RE_U2_EMFT =
  /\b(biot[\s-]?savart|ampere'?s?\s*circuital|gauss'?s?\s*law|coulomb'?s?\s*law|lorentz\s*force|faraday'?s?\s*law|lenz'?s?\s*law|fleming'?s?\s*(left|right)|maxwell'?s?\s*equation|divergence|curl\s*of|electric\s*flux\s*density|magnetic\s*flux\s*density|magnetomotive\s*force|\bmmf\b|reluctance|permeance|ferromagnetic|paramagnetic|diamagnetic|hysteresis\s*loop|dot\s*convention|line\s*charge|surface\s*charge|uniform\s*plane\s*wave|poynting)\b/i;

const RE_U6_POWER_SYSTEM =
  /\b(transmission\s*line|underground\s*cable|hvdc|ferranti|corona\s*loss|string\s*efficiency|suspension\s*insulator|sag\s*in|y[\s_-]?bus|z[\s_-]?bus|load\s*flow|fault\s*analysis|symmetrical\s*fault|unsymmetrical\s*fault|single\s*line\s*to\s*ground|short\s*circuit\s*mva|per[\s-]?unit|swing\s*equation|equal\s*area\s*criterion|buchholz|circuit\s*breaker|sf6|vacuum\s*breaker|air\s*blast|mho\s*relay|impedance\s*relay|distance\s*relay|differential\s*relay|overcurrent\s*relay|relay\s*coordination|lightning\s*arrester|surge\s*arrester|load\s*factor|diversity\s*factor|demand\s*factor|plant\s*capacity\s*factor|tariff|economic\s*dispatch|incremental\s*fuel\s*cost|hydro[\s-]?electric|thermal\s*power\s*plant|nuclear\s*power\s*plant|boiler|economizer|superheater|cogeneration|pumped\s*storage|ring\s*main\s*distribution|radial\s*distribution|interconnector|energy\s*audit|energy\s*conservation)\b/i;

const RE_U3_MEASURE_GENERAL =
  /\b(lux\s*meter|illumination\s*of\s*one\s*lumen|stroboscopic\s*effect\s*in\s*illumination|level\s*of\s*illumination|lux|lumens?\s*per\s*sq|threshold\s*of\s*an\s*instrument|lvdt|strain\s*gauge|thermocouple|thermistor|rtd|pyrometer|piezoelectric\s*transducer|pmmc|moving\s*iron|dynamometer\s*type|synchroscope|megger|wheatstone\s*bridge|kelvin\s*double\s*bridge|schering\s*bridge|hay'?s?\s*bridge|maxwell'?s?\s*bridge|wien\s*bridge|anderson\s*bridge|desauty|current\s*transformer|potential\s*transformer|spectrum\s*analyser|spectrum\s*analyzer|cro\b|cathode\s*ray\s*oscilloscope|dso\b|true\s*rms|q[\s-]?meter|energy\s*meter|creeping\s*in\s*energy|phantom\s*loading|wattmeter|two[\s-]?wattmeter)\b/i;

function classifyQuestion(q) {
  const txt = `${q.questionText || ''}`;
  const full = `${q.questionText || ''} ${q.explanation || ''}`;
  const oldUnit = Number(q.unitNumber || 0);

  // 1) Rescue clearly in-syllabus unmatched questions (Code 400 Units 9 & 3)
  if (q.inSyllabus === false) {
    // Only rescue high-confidence Code 400 Unit 9 / Unit 3 matches
    if (/\b(plc|ladder\s*logic|smart\s*meter)\b/i.test(txt)) {
      return { inSyllabus: true, unitNumber: 3, unmatchedCategory: '', reason: 'rescued-u3-plc' };
    }
    if (/\b(iso\/osi|osi\s*model|tcp\/ip|mesh\s*topolog|star\s*topolog|ring\s*topolog|bus\s*topolog|pulse\s*code\s*modulat|\bpcm\b|adaptive\s*delta\s*modulat|delta\s*modulat|8051|8085|8086|8255|8253|8279|8257|dft|fft|fir\s*filter|iir\s*filter|\biot\b|internet\s*of\s*things)\b/i.test(txt)) {
      // Skip pure organizational/cable-redundancy word puzzles unless truly topology/protocol
      if (!/frequent\s*cable\s*failures/i.test(txt)) {
        return { inSyllabus: true, unitNumber: 9, unmatchedCategory: '', reason: 'rescued-u9' };
      }
    }
    return { inSyllabus: false, unitNumber: null, unmatchedCategory: q.unmatchedCategory || 'Outside Code 400 Syllabus', reason: 'stay-unmatched' };
  }

  // 2) Start with the exact base remapping of oldUnit -> official TNPSC Code 400 unitNumber
  let nextUnit = OLD_TO_NEW_BASE[oldUnit] || oldUnit;
  let reason = `remap-${oldUnit}->${nextUnit}`;

  // 3) Split OLD Unit 6 (which bundled BOTH Power Systems AND Renewables/Storage!)
  if (oldUnit === 6) {
    if (RE_U8_UPS_CONVERTER.test(txt) && !RE_U6_POWER_SYSTEM.test(txt)) {
      return { inSyllabus: true, unitNumber: 8, unmatchedCategory: '', reason: 'split-u6->u8-ups' };
    }
    if (RE_U3_MEASURE_GENERAL.test(txt) && !RE_U10_RENEWABLE_STORAGE.test(txt)) {
      return { inSyllabus: true, unitNumber: 3, unmatchedCategory: '', reason: 'split-u6->u3-meas' };
    }
    if (RE_U10_RENEWABLE_STORAGE.test(full) && !RE_U10_STRONG_EXCLUDE.test(txt)) {
      return { inSyllabus: true, unitNumber: 10, unmatchedCategory: '', reason: 'split-u6->u10-renew' };
    }
    return { inSyllabus: true, unitNumber: 6, unmatchedCategory: '', reason: 'stay-u6-ps' };
  }

  // 4) Specific cross-unit surgical cleanups verified in data audit
  //   - PLC questions placed in old U9/U6 -> Unit 3 (PLC & Smart Meters)
  if (RE_U3_PLC.test(txt) && (oldUnit === 9 || oldUnit === 8 || oldUnit === 5)) {
    return { inSyllabus: true, unitNumber: 3, unmatchedCategory: '', reason: 'fix-plc-das->u3' };
  }

  //   - Pure UPS / DC-DC chopper / converter questions mistakenly placed in old U4/U6/U10 -> Unit 8
  if (oldUnit === 9 && /\b(battery|solar|fuel\s*cell|wind)\b/i.test(txt) && /dc\s*to\s*dc\s*convert|chopper|buck|boost|inverter/i.test(txt)) {
    return { inSyllabus: true, unitNumber: 8, unmatchedCategory: '', reason: 'keep-u8-conv' };
  }

  //   - Pure illumination / LVDT / instrument threshold questions mistakenly placed in old U2/U4/U5
  if ((oldUnit === 1 || oldUnit === 2) && /\b(threshold\s*of\s*an\s*instrument|lvdt|lux\s*meter|strain\s*gauge|wheatstone|kelvin\s*double)\b/i.test(txt)) {
    return { inSyllabus: true, unitNumber: 3, unmatchedCategory: '', reason: 'fix-meas->u3' };
  }

  //   - Pure EMFT questions mistakenly in old U1
  if (oldUnit === 1 && RE_U2_EMFT.test(txt) && !/\b(star[\s-]?delta|thevenin|norton|superposition|mesh\s*analysis|nodal\s*analysis|two[\s-]?port)\b/i.test(txt)) {
    return { inSyllabus: true, unitNumber: 2, unmatchedCategory: '', reason: 'fix-emft->u2' };
  }

  //   - Pure 8085/8086/8051/8279/8255/8253/PCM/OSI questions mistakenly in old U3/U8/U9/U10
  if ((oldUnit === 8 || oldUnit === 9) && /\b(8085|8086|8051|8255|8253|8279|8257|8251|8155|t[\s-]?states|memory\s*mapped\s*i\/o)\b/i.test(txt)) {
    return { inSyllabus: true, unitNumber: 9, unmatchedCategory: '', reason: 'fix-proc->u9' };
  }

  //   - Pure Unit 10 (Renewable/Battery/Fuel Cell/Wind/Solar/Smart Grid/EV) mistakenly in old U1-U5, U7-U10
  if (
    oldUnit !== 6 &&
    oldUnit !== 9 &&
    RE_U10_RENEWABLE_STORAGE.test(txt) &&
    !RE_U10_STRONG_EXCLUDE.test(txt) &&
    !/\b(chopper|buck|boost|inverter|rectifier|scr|thyristor|induction\s*motor|synchronous\s*generator|transformer|8085|8086|8051|op[\s-]?amp)\b/i.test(txt)
  ) {
    return { inSyllabus: true, unitNumber: 10, unmatchedCategory: '', reason: 'fix-renew->u10' };
  }

  //   - Pure Power System questions mistakenly in old U5/U4/U9
  if (oldUnit === 5 && /\b(buchholz|circuit\s*breaker|distance\s*relay|mho\s*relay|ferranti|transmission\s*line|y[\s_-]?bus|z[\s_-]?bus|load\s*flow)\b/i.test(txt)) {
    return { inSyllabus: true, unitNumber: 6, unmatchedCategory: '', reason: 'fix-ps->u6' };
  }

  //   - Check if a question in old U5 (Measurements) is actually pure Electrical Machines (old U4)
  if (oldUnit === 10 && RE_U9_PROC_COMM.test(full)) {
    return { inSyllabus: true, unitNumber: 9, unmatchedCategory: '', reason: 'remap-10->9' };
  }

  //   - Check old U10 stray memory/hardware questions
  if (oldUnit === 8 && /\b(rom\b|pla\b|fpga|flip[\s-]?flop|boolean|k[\s-]?map|counter|register|op[\s-]?amp|bjt|mosfet|diode|zener|oscillator|multivibrator|555|schmitt|mux|multiplexer|decoder|adder)\b/i.test(txt)) {
    return { inSyllabus: true, unitNumber: 7, unmatchedCategory: '', reason: 'remap-8->7' };
  }

  return { inSyllabus: true, unitNumber: nextUnit, unmatchedCategory: '', reason };
}

function main() {
  const store = JSON.parse(fs.readFileSync(DATA_PATH, 'utf8'));
  const questions = Array.isArray(store?.questions) ? store.questions : [];

  const beforeCounts = {};
  const afterCounts = {};
  const reasons = {};
  let changed = 0;

  const updated = questions.map((q) => {
    const bk = q.inSyllabus === false ? 'unmatched' : `U${q.unitNumber}`;
    beforeCounts[bk] = (beforeCounts[bk] || 0) + 1;

    const res = classifyQuestion(q);
    const ak = res.inSyllabus === false ? 'unmatched' : `U${res.unitNumber}`;
    afterCounts[ak] = (afterCounts[ak] || 0) + 1;
    reasons[res.reason] = (reasons[res.reason] || 0) + 1;

    const same =
      Boolean(q.inSyllabus !== false) === Boolean(res.inSyllabus) &&
      (res.inSyllabus ? Number(q.unitNumber) === Number(res.unitNumber) : q.unitNumber == null);
    if (!same) changed++;

    return {
      ...q,
      inSyllabus: res.inSyllabus,
      unitNumber: res.inSyllabus ? res.unitNumber : null,
      unmatchedCategory: res.inSyllabus ? '' : res.unmatchedCategory
    };
  });

  console.log('Total questions:', questions.length, '| Changed:', changed);
  console.log('Before:', beforeCounts);
  console.log('After :', afterCounts);
  console.log('Reasons:', reasons);

  const unitNames = {
    1: 'Electrical Circuits',
    2: 'Electric & Magnetic Fields',
    3: 'Measurements & Instrumentation',
    4: 'Control Systems',
    5: 'Electrical Machines',
    6: 'Power Systems',
    7: 'Analog & Digital Electronics',
    8: 'Power Electronics & Drives',
    9: 'Digital Processors & Communication',
    10: 'Renewable Energy & Storage'
  };

  for (let u = 1; u <= 10; u++) {
    const sample = updated.filter((q) => q.inSyllabus && Number(q.unitNumber) === u);
    console.log(`\nUnit ${u} — ${unitNames[u]} (${sample.length} Qs):`);
    for (const q of sample.slice(0, 4)) {
      console.log(`  [${q.paperLabel} Q${q.questionNumber}] ${String(q.questionText || '').replace(/\s+/g, ' ').slice(0, 105)}`);
    }
  }

  if (DRY_RUN) {
    console.log('\n[DRY RUN] No file written.');
    return;
  }

  const papers = {};
  const unmatchedPapers = {};
  let totalMatched = 0;
  let totalUnmatched = 0;
  for (const q of updated) {
    if (q.inSyllabus === false) {
      unmatchedPapers[q.paperSlug] = (unmatchedPapers[q.paperSlug] || 0) + 1;
      totalUnmatched++;
    } else {
      papers[q.paperSlug] = (papers[q.paperSlug] || 0) + 1;
      totalMatched++;
    }
  }

  const nextStore = {
    ...store,
    generatedAt: new Date().toISOString(),
    papers,
    unmatchedPapers,
    totalQuestions: updated.length,
    totalMatched,
    totalUnmatched,
    questions: updated
  };

  fs.writeFileSync(DATA_PATH, JSON.stringify(nextStore));
  console.log(`\nWROTE ${DATA_PATH} (matched=${totalMatched}, unmatched=${totalUnmatched})`);
}

main();
