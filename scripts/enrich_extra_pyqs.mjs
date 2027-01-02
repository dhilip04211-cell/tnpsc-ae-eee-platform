import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const EXTRA_PATH = path.join(ROOT_DIR, 'public', 'data', 'tnpsc-extra-pyqs.json');
const BUNDLE_PATH = path.join(ROOT_DIR, 'public', 'data', 'bundle.json');

function cleanOcrText(str) {
  if (typeof str !== 'string' || !str) return str;
  let s = str;
  // 3-phase: 3ͦ -> 3-φ
  s = s.replace(/3\u0366/g, '3-φ');
  s = s.replace(/\u0366/g, 'φ');
  // Ohm: ̉ -> Ω
  s = s.replace(/\u0309/g, 'Ω');
  // Proportional vs alpha for combining acute accent \u0301
  s = s.replace(/T\s*\u0301\s*w/g, 'T ∝ w');
  s = s.replace(/T\s*\u0301\s*\(/g, 'T ∝ (');
  s = s.replace(/\u0301/g, 'α');
  // Any other stray combining marks or Latin Extended-A/B garble from PDF font extraction
  s = s.replace(/\u0100/g, 'A').replace(/\u0106/g, 'C').replace(/\u0386/g, 'Ω');
  // Normalize double spaces created around Ω/α
  s = s.replace(/  +/g, ' ');
  return s;
}

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'from', 'that', 'this', 'into', 'over', 'under',
  'basic', 'basics', 'general', 'introduction', 'study', 'analysis', 'system',
  'systems', 'theory', 'principles', 'principle', 'concept', 'concepts', 'type',
  'types', 'method', 'methods', 'performance', 'operation', 'characteristics',
  'applications', 'effect', 'effects', 'simple', 'single', 'phase', 'three',
  'power', 'electrical', 'electric', 'circuit', 'circuits', 'devices', 'device'
]);

function tokenize(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !STOP_WORDS.has(w));
}

function main() {
  const bundle = JSON.parse(fs.readFileSync(BUNDLE_PATH, 'utf8'));
  const store = JSON.parse(fs.readFileSync(EXTRA_PATH, 'utf8'));

  const unitById = new Map(bundle.units.map((u) => [u.id, u]));
  const subtopicsByTopic = new Map();
  for (const st of bundle.subtopics || []) {
    if (!subtopicsByTopic.has(st.topic_id)) subtopicsByTopic.set(st.topic_id, []);
    subtopicsByTopic.get(st.topic_id).push(st);
  }

  // Group official topics by unitNumber
  const topicsByUnit = new Map();
  for (const t of bundle.topics || []) {
    const unit = unitById.get(t.unit_id);
    if (!unit) continue;
    const uNum = Number(unit.unit_number);
    if (!topicsByUnit.has(uNum)) topicsByUnit.set(uNum, []);
    const subs = subtopicsByTopic.get(t.id) || [];
    const titleTokens = tokenize(t.title);
    const subTokens = tokenize(subs.map((s) => s.title).join(' '));
    const phraseTokens = tokenize(t.official_phrase || '');
    const allPhrases = [t.title, ...subs.map((s) => s.title)]
      .map((p) => String(p || '').toLowerCase().trim())
      .filter((p) => p.length >= 5);

    topicsByUnit.get(uNum).push({
      id: t.id,
      slug: t.slug,
      title: t.title,
      orderIndex: Number(t.order_index || 0),
      titleTokens: new Set(titleTokens),
      subTokens: new Set(subTokens),
      phraseTokens: new Set(phraseTokens),
      allPhrases
    });
  }

  // Domain-specific high-precision keyword boosts per Code 400 topic slug fragment
  const BOOST_RULES = [
    // Unit 1
    { unit: 1, match: /star[\s-]?delta|3[\s-]?phase|three[\s-]?phase|balanced\s*load/i, key: 'three-phase' },
    { unit: 1, match: /thevenin|norton/i, key: 'thevenin' },
    { unit: 1, match: /superposition|maximum\s*power\s*transfer|\bmpt\b/i, key: 'superposition' },
    { unit: 1, match: /resonanc|quality\s*factor|q[\s-]?factor|bandwidth/i, key: 'resonant' },
    { unit: 1, match: /transient|time\s*constant|initial\s*condition|laplace/i, key: 'transient' },
    { unit: 1, match: /two[\s-]?port|z[\s-]?param|y[\s-]?param|abcd|h[\s-]?param/i, key: 'two-port' },
    { unit: 1, match: /mesh|nodal|kvl|kcl|kirchhoff/i, key: 'mesh' },
    { unit: 1, match: /power\s*factor|reactive\s*power|apparent\s*power/i, key: 'real-power' },
    // Unit 2
    { unit: 2, match: /biot[\s-]?savart|ampere/i, key: 'biot-savart' },
    { unit: 2, match: /gauss|divergence/i, key: 'gauss' },
    { unit: 2, match: /coulomb|electric\s*flux\s*density/i, key: 'coulomb' },
    { unit: 2, match: /dielectric|capacit/i, key: 'dielectric' },
    { unit: 2, match: /reluctance|\bmmf\b|magnetic\s*circuit|ferromagnetic|permeability/i, key: 'magnetic-circuits' },
    { unit: 2, match: /faraday|lenz/i, key: 'faraday' },
    { unit: 2, match: /fleming|lorentz/i, key: 'fleming' },
    { unit: 2, match: /self[\s-]?induct|mutual[\s-]?induct|coupling\s*coeff|dot\s*convention/i, key: 'inductance' },
    // Unit 3
    { unit: 3, match: /\bplc\b|ladder\s*logic|smart\s*meter/i, key: 'plc' },
    { unit: 3, match: /\badc\b|\bdac\b|data\s*acquisition|dual\s*slope|a\/d|d\/a/i, key: 'data-acquisition' },
    { unit: 3, match: /bridge|wheatstone|kelvin|schering|maxwell|hay'?s|wien|anderson|desauty/i, key: 'bridge' },
    { unit: 3, match: /current\s*transformer|potential\s*transformer|\bct\b|\bpt\b/i, key: 'instrument-transformers' },
    { unit: 3, match: /\bcro\b|\bdso\b|oscilloscope|lissajous|led|lcd/i, key: 'oscilloscope' },
    { unit: 3, match: /lvdt|strain\s*gauge|thermocouple|thermistor|rtd|transducer|piezoelectric/i, key: 'transducer' },
    { unit: 3, match: /spectrum\s*analy|true\s*rms|multimeter|power\s*quality/i, key: 'electronic-measuring' },
    { unit: 3, match: /pmmc|moving\s*iron|dynamometer|wattmeter|energy\s*meter|synchroscope|megger/i, key: 'indicating' },
    { unit: 3, match: /error|threshold|precision|accuracy|sensitivity|resolution|standard/i, key: 'error' },
    // Unit 4
    { unit: 4, match: /routh|hurwitz/i, key: 'routh' },
    { unit: 4, match: /root\s*locus|breakaway|asymptote/i, key: 'root-locus' },
    { unit: 4, match: /bode|nyquist|gain\s*margin|phase\s*margin|polar\s*plot/i, key: 'frequency' },
    { unit: 4, match: /compensat|lead[\s-]?lag|phase\s*lead|phase\s*lag|\bpid\b|\bpi\b\s*control|\bpd\b\s*control/i, key: 'compensator' },
    { unit: 4, match: /state[\s-]?space|state\s*variable|controllab|observab|eigenvalue|\bstm\b/i, key: 'state-variable' },
    { unit: 4, match: /mason|signal\s*flow|block\s*diagram/i, key: 'block-diagram' },
    { unit: 4, match: /overshoot|settling\s*time|damping|steady[\s-]?state\s*error|rise\s*time/i, key: 'time-domain' },
    // Unit 5
    { unit: 5, match: /stepper|pmsm|bldc|v[\s-]?curve|hunting/i, key: 'stepper' },
    { unit: 5, match: /alternator|synchronous\s*(gen|motor|mach)|short\s*pitch|distribution\s*factor/i, key: 'synchronous' },
    { unit: 5, match: /autotransformer|auto[\s-]?transformer|3[\s-]?phase\s*transformer|scott|open\s*delta/i, key: 'autotransformer' },
    { unit: 5, match: /transformer/i, key: 'transformer' },
    { unit: 5, match: /single[\s-]?phase\s*induction|hysteresis\s*motor|reluctance\s*motor|shaded\s*pole|linear\s*induction/i, key: 'single-phase' },
    { unit: 5, match: /induction\s*motor|slip|rotor\s*freq|crawling|cogging/i, key: 'induction' },
    { unit: 5, match: /dc\s*(gen|motor|shunt|series|compound|machine)|armature\s*reaction|commutator|interpoles/i, key: 'dc-' },
    // Unit 6
    { unit: 6, match: /buchholz|differential\s*relay|distance\s*relay|mho|circuit\s*breaker|sf6|relay/i, key: 'protection' },
    { unit: 6, match: /y[\s_-]?bus|z[\s_-]?bus|load\s*flow|newton[\s-]?raphson|gauss[\s-]?seidel/i, key: 'load-flow' },
    { unit: 6, match: /fault|symmetrical\s*component|positive\s*sequence|zero\s*sequence/i, key: 'fault' },
    { unit: 6, match: /swing\s*equation|equal\s*area|stability\s*limit/i, key: 'stability' },
    { unit: 6, match: /sag|suspension\s*insulator|string\s*efficiency|pin\s*insulator/i, key: 'sag' },
    { unit: 6, match: /hvdc|underground\s*cable|ferranti|corona|transmission\s*line|abcd\s*const/i, key: 'transmission' },
    { unit: 6, match: /per[\s-]?unit|single\s*line\s*diagram/i, key: 'per-unit' },
    { unit: 6, match: /tariff|load\s*factor|diversity\s*factor|hydro|thermal|nuclear|boiler|cogeneration/i, key: 'generation' },
    { unit: 6, match: /energy\s*audit|energy\s*conservation|distribution|ring\s*main|radial/i, key: 'distribution' },
    // Unit 7
    { unit: 7, match: /flip[\s-]?flop|counter|register|schmitt|latch|sequential/i, key: 'sequential' },
    { unit: 7, match: /boolean|k[\s-]?map|logic\s*gate|ttl|cmos|ecl|sop|pos/i, key: 'boolean' },
    { unit: 7, match: /multiplexer|\bmux\b|demux|encoder|decoder|adder|subtractor|combinational/i, key: 'combinational' },
    { unit: 7, match: /\brom\b|\bpla\b|\bpal\b|fpga|eprom|flash\s*memory/i, key: 'memor' },
    { unit: 7, match: /op[\s-]?amp|555|vco|multivibrator|precision\s*rectifier|slew\s*rate|cmrr/i, key: 'operational-amplifier' },
    { unit: 7, match: /oscillator|push[\s-]?pull|class[\s-]?[abc]|feedback\s*amp|barkhausen/i, key: 'oscillator' },
    { unit: 7, match: /zener|rectifier|voltage\s*regulator|clipper|clamper|voltage\s*multiplier/i, key: 'rectifier' },
    { unit: 7, match: /bjt|fet|mosfet|jfet|pn\s*junction|diode|photodiode/i, key: 'semiconductor' },
    // Unit 8
    { unit: 8, match: /scr|thyristor|triac|diac|gto|igbt|snubber|latching\s*current|holding\s*current/i, key: 'power-semiconductor' },
    { unit: 8, match: /cycloconverter|ac[\s-]?to[\s-]?ac|ac\s*voltage\s*controller/i, key: 'ac-to-ac' },
    { unit: 8, match: /smps|chopper|buck|boost|dc[\s-]?to[\s-]?dc|duty\s*cycle/i, key: 'smps' },
    { unit: 8, match: /inverter|\bpwm\b|\bups\b|harmonic\s*elimin/i, key: 'inverter' },
    { unit: 8, match: /stator\s*voltage|v\/f|slip\s*power|scherbius|kramer|ac\s*drive/i, key: 'ac-drives' },
    { unit: 8, match: /braking|four[\s-]?quadrant|dc\s*drive|ward[\s-]?leonard|chopping\s*freq/i, key: 'drives-dynamics' },
    { unit: 8, match: /bridge\s*rectifier|controlled\s*rectifier|firing\s*angle|ac[\s-]?to[\s-]?dc/i, key: 'ac-to-dc' },
    // Unit 9
    { unit: 9, match: /8255|8253|8254|8279|8257|8251|8155|arm\s|pic\s|interfac/i, key: 'interfacing' },
    { unit: 9, match: /8085|8086|8051|opcode|t[\s-]?states|interrupt|accumulator|stack\s*pointer|flag/i, key: '8085' },
    { unit: 9, match: /dft|fft|z[\s-]?transform|fourier|lti|sampling|nyquist|signal/i, key: 'dft' },
    { unit: 9, match: /fir\s*filter|iir\s*filter|butterworth|chebyshev|digital\s*filter/i, key: 'digital-filter' },
    { unit: 9, match: /pcm|pulse\s*code|delta\s*modulat|\bfdm\b|\btdm\b|quantiz/i, key: 'pcm' },
    { unit: 9, match: /osi|tcp\/ip|topology|mesh|star|ring|iot|rs[\s-]?232/i, key: 'osi' },
    // Unit 10
    { unit: 10, match: /mppt|pv\s*(cell|module|array)|photovoltaic|solar\s*cell|fill\s*factor|i[\s-]?v\s*curve/i, key: 'photovoltaic' },
    { unit: 10, match: /solar\s*radiation|insolation|irradiance|pyranometer|sunshine|hour\s*angle|extraterrestrial/i, key: 'radiation' },
    { unit: 10, match: /micro[\s-]?hydel|micro[\s-]?hydro|small\s*hydro|igc/i, key: 'microhydel' },
    { unit: 10, match: /wind|betz|darrieus|yaw|cut[\s-]?in|cut[\s-]?out/i, key: 'wind' },
    { unit: 10, match: /smart\s*grid|v2g|g2v|electric\s*vehicle|\bev\b|hybrid\s*vehicle/i, key: 'smart-grid' },
    { unit: 10, match: /fuel\s*cell|pemfc|sofc|mcfc|pafc|afc|hydrogen/i, key: 'fuel-cell' },
    { unit: 10, match: /batter|lead[\s-]?acid|lithium|nickel|sulfation|vent\s*plug|supercapacitor|ultracapacitor/i, key: 'batter' }
  ];

  let ocrFixedCount = 0;
  let topicMappedCount = 0;

  const updated = (store.questions || []).map((q) => {
    const cleanQ = cleanOcrText(q.questionText);
    const cleanExp = cleanOcrText(q.explanation);
    const cleanOpts = {};
    let changedOcr = cleanQ !== q.questionText || cleanExp !== q.explanation;
    for (const [k, v] of Object.entries(q.options || {})) {
      const cv = cleanOcrText(v);
      if (cv !== v) changedOcr = true;
      cleanOpts[k] = cv;
    }
    if (changedOcr) ocrFixedCount++;

    const next = {
      ...q,
      questionText: cleanQ,
      explanation: cleanExp,
      options: cleanOpts
    };

    if (q.inSyllabus !== false && q.unitNumber) {
      const candidates = topicsByUnit.get(Number(q.unitNumber)) || [];
      if (candidates.length > 0) {
        const hay = `${cleanQ} ${cleanExp}`.toLowerCase();
        const hayTokens = new Set(tokenize(hay));

        let best = candidates[0];
        let bestScore = -1;

        for (const t of candidates) {
          let score = 0;
          for (const tok of t.titleTokens) {
            if (hayTokens.has(tok)) score += 3;
          }
          for (const tok of t.subTokens) {
            if (hayTokens.has(tok)) score += 2;
          }
          for (const tok of t.phraseTokens) {
            if (hayTokens.has(tok)) score += 1;
          }
          for (const ph of t.allPhrases) {
            if (hay.includes(ph)) score += 6;
          }
          for (const rule of BOOST_RULES) {
            if (rule.unit === Number(q.unitNumber) && rule.match.test(cleanQ)) {
              const tKey = `${t.slug} ${t.title}`.toLowerCase();
              if (tKey.includes(rule.key)) score += 12;
            }
          }
          if (score > bestScore) {
            bestScore = score;
            best = t;
          }
        }

        next.topicId = best.id;
        next.topicSlug = best.slug;
        next.topicTitle = best.title;
        topicMappedCount++;
      }
    }

    return next;
  });

  const nextStore = {
    ...store,
    generatedAt: new Date().toISOString(),
    questions: updated
  };
  fs.writeFileSync(EXTRA_PATH, JSON.stringify(nextStore));

  // Verify zero OCR garble left
  const remainingGarble = updated.filter((q) =>
    /[\u0100-\u024F\u0300-\u036F]/.test(`${q.questionText || ''} ${JSON.stringify(q.options || {})}`)
  ).length;

  console.log(`OCR fixed: ${ocrFixedCount} questions | Remaining OCR garble: ${remainingGarble}`);
  console.log(`Topic-mapped Drive PYQs: ${topicMappedCount}`);
  for (let u = 1; u <= 10; u++) {
    const sample = updated.filter((q) => q.inSyllabus !== false && Number(q.unitNumber) === u);
    const byTopic = {};
    for (const s of sample) byTopic[s.topicTitle || 'NONE'] = (byTopic[s.topicTitle || 'NONE'] || 0) + 1;
    console.log(`U${u} (${sample.length}):`, Object.entries(byTopic).map(([k, v]) => `${k.slice(0, 28)}=${v}`).join(' | '));
  }
}

main();
