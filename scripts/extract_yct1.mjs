import fs from 'node:fs';
import path from 'node:path';
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';

const PDF_PATH = process.argv[2] || '/tmp/yct1.pdf';
const OUT_DIR = path.resolve(process.cwd(), 'public', 'data', 'yct1');

if (!fs.existsSync(PDF_PATH)) {
  console.error(`PDF not found at ${PDF_PATH}`);
  process.exit(1);
}

fs.mkdirSync(OUT_DIR, { recursive: true });

// Exact YCT Vol-II (file "yct 1") page ranges from Book Index (Page 2)
const CHAPTER_RANGES = [
  { start: 15, end: 33, bookPart: 'Electrical Machines I', chapter: 'General Concepts of Rotating Electrical Machine' },
  { start: 34, end: 81, bookPart: 'Electrical Machines I', chapter: 'DC Generator' },
  { start: 82, end: 158, bookPart: 'Electrical Machines I', chapter: 'DC Motor' },
  { start: 159, end: 280, bookPart: 'Electrical Machines I', chapter: 'Transformer (Single Phase and Three Phase)' },
  { start: 281, end: 345, bookPart: 'Electrical Machines I', chapter: 'Alternator (Synchronous Generator)' },
  { start: 346, end: 436, bookPart: 'Electrical Machines II', chapter: 'Three Phase Induction Machine' },
  { start: 437, end: 480, bookPart: 'Electrical Machines II', chapter: 'Single Phase Induction & Special Motors' },
  { start: 481, end: 509, bookPart: 'Electrical Machines II', chapter: 'Synchronous Motor' }
];

// Official TNPSC / TNEB AE EEE Code 400 — Unit V Syllabus Topics (exact slugs from data/syllabus.json)
const UNIT5_TOPICS = [
  {
    slug: 'u5-dc-machines-construction-excitation-emf',
    code: '5.1',
    title: 'DC Machines: Construction, Excitation Methods, Armature Reaction & Commutation',
    subtopics: [
      'Construction, Lap & Wave Windings, EMF & Torque Equations',
      'Armature Reaction (Demagnetizing & Cross-Magnetizing) and Commutation'
    ]
  },
  {
    slug: 'u5-dc-generators-motors-characteristics',
    code: '5.2',
    title: 'DC Generators & Motors: Characteristics and Performance Analysis',
    subtopics: [
      'DC Generator Characteristics (OCC, Internal & External, Critical Resistance)',
      'DC Motor Characteristics (Shunt, Series, Compound) & Torque-Speed Curves'
    ]
  },
  {
    slug: 'u5-dc-motors-starting-speed-braking-testing',
    code: '5.3',
    title: 'DC Machines: Starting, Speed Control, Braking, Testing, Losses & Efficiency',
    subtopics: [
      '3-Point & 4-Point Starters, Speed Control (Flux, Armature, Ward-Leonard) & Braking',
      'Swinburne\'s, Hopkinson\'s, Brake Test, Losses & Maximum Efficiency'
    ]
  },
  {
    slug: 'u5-transformers-construction-testing-equivalent',
    code: '5.4',
    title: 'Transformers: Types, Construction, Operation, Testing & Equivalent Circuit',
    subtopics: [
      'Types, Core/Shell Construction, EMF Equation & Phasor Diagram',
      'OC, SC, Sumpner\'s Tests & Exact/Approximate Equivalent Circuits'
    ]
  },
  {
    slug: 'u5-transformers-losses-efficiency-regulation-parallel',
    code: '5.5',
    title: 'Transformers: Losses, Efficiency, All-Day Efficiency, Regulation & Parallel Operation',
    subtopics: [
      'Core & Copper Losses, Commercial Efficiency & All-Day Efficiency',
      'Voltage Regulation & Conditions for Parallel Operation (Load Sharing)'
    ]
  },
  {
    slug: 'u5-three-phase-and-auto-transformers',
    code: '5.6',
    title: 'Three-Phase Transformers and Autotransformers',
    subtopics: [
      'Three-Phase Connections (Y-Y, Y-Δ, Δ-Y, Δ-Δ, Scott, Open-Delta, Vector Groups)',
      'Autotransformers: VA Rating, Copper Saving & Conductive/Inductive Power'
    ]
  },
  {
    slug: 'u5-induction-machines-rmf-equivalent-tests',
    code: '5.7',
    title: 'Three-Phase Induction Motors: Principle, RMF, Torque-Speed, Tests & Equivalent Circuit',
    subtopics: [
      'Construction, Rotating Magnetic Field (RMF) & Slip',
      'Torque-Speed Characteristics, Maximum Torque, Power Flow & Equivalent Circuit',
      'No-Load and Blocked Rotor Tests & Circle Diagram'
    ]
  },
  {
    slug: 'u5-induction-machines-starting-speed-braking',
    code: '5.8',
    title: 'Induction Motors: Starting, Speed Control, and Braking',
    subtopics: [
      'DOL, Stator Resistor, Autotransformer, Star-Delta & Rotor Resistance Starters',
      'Speed Control (Pole Changing, Frequency, Rotor EMF Injection, Kramer/Scherbius) & Braking'
    ]
  },
  {
    slug: 'u5-single-phase-and-special-induction-motors',
    code: '5.9',
    title: 'Single-Phase Induction Motors, Linear Induction, Hysteresis & Reluctance Motors',
    subtopics: [
      'Double Revolving Field Theory & Single-Phase IM Types (Split-Phase, Capacitor, Shaded-Pole)',
      'Linear Induction Motors (LIM), Hysteresis Motors & Reluctance Motors'
    ]
  },
  {
    slug: 'u5-synchronous-machines-regulation-parallel',
    code: '5.10',
    title: 'Synchronous Machines: Construction, Performance, Regulation & Parallel Operation',
    subtopics: [
      'Construction (Salient/Cylindrical), Pitch/Distribution Factors & Armature Reaction',
      'Voltage Regulation (EMF, MMF, ZPF/Potier, ASA) & Two-Reaction Theory',
      'Synchronization, Parallel Operation & Power-Angle Characteristics'
    ]
  },
  {
    slug: 'u5-synchronous-motor-v-curves-pmsm-bldc-stepper',
    code: '5.11',
    title: 'Synchronous Motor V-Curves, Power Factor Improvement, PMSM, BLDC & Stepper Motor',
    subtopics: [
      'V and Inverted-V Curves, Synchronous Condenser & Power Factor Improvement',
      'Permanent Magnet Synchronous Motor (PMSM) & PMBLDC Motor',
      'Stepper Motors (VR, PM, Hybrid) & Step Angle'
    ]
  }
];

function getChapterMeta(pageNum) {
  return CHAPTER_RANGES.find(c => pageNum >= c.start && pageNum <= c.end) || null;
}

function classifyQuestion(q, chapter) {
  const txt = `${q.question} ${q.options.A} ${q.options.B} ${q.options.C} ${q.options.D} ${q.explanation}`.toLowerCase();

  // Helper regex check
  const has = re => re.test(txt);

  // 1. Synchronous Motor / V-Curve / PMSM / BLDC / Stepper
  if (has(/\b(stepper|variable reluctance motor|hybrid motor|step angle|pmsm|pmbldc|bldc|brushless dc|v[\s-]?curve|inverted[\s-]?v|synchronous condenser|power factor improvement|hunting|damper winding.*synchronous|synchronous motor)\b/)) {
    if (chapter === 'Synchronous Motor' || has(/\b(stepper|pmsm|pmbldc|bldc|brushless dc|v[\s-]?curve|inverted[\s-]?v|synchronous condenser)\b/)) {
      let subtopic = UNIT5_TOPICS[10].subtopics[0];
      if (has(/\b(stepper|step angle|vr motor|hybrid step|detent torque)\b/)) subtopic = UNIT5_TOPICS[10].subtopics[2];
      else if (has(/\b(pmsm|pmbldc|bldc|brushless|permanent magnet synchronous|trapezoidal back)\b/)) subtopic = UNIT5_TOPICS[10].subtopics[1];
      return { topicSlug: 'u5-synchronous-motor-v-curves-pmsm-bldc-stepper', subtopic };
    }
  }

  // 2. Alternator / Synchronous Machine
  if (chapter === 'Alternator (Synchronous Generator)' || chapter === 'Synchronous Motor') {
    if (chapter === 'Synchronous Motor') {
      let subtopic = UNIT5_TOPICS[10].subtopics[0];
      if (has(/\b(stepper|step angle)\b/)) subtopic = UNIT5_TOPICS[10].subtopics[2];
      else if (has(/\b(pmsm|bldc|brushless|permanent magnet)\b/)) subtopic = UNIT5_TOPICS[10].subtopics[1];
      return { topicSlug: 'u5-synchronous-motor-v-curves-pmsm-bldc-stepper', subtopic };
    }
    let subtopic = UNIT5_TOPICS[9].subtopics[0];
    if (has(/\b(synchroniz|synchroscope|dark lamp|bright lamp|parallel operation|infinite bus|load sharing|power[\s-]?angle|pull[\s-]?out power|governor)\b/)) {
      subtopic = UNIT5_TOPICS[9].subtopics[2];
    } else if (has(/\b(voltage regulation|emf method|mmf method|zpf|potier|asa|synchronous impedance|two[\s-]?reaction|direct axis|quadrature axis|xd|xq|efficiency)\b/)) {
      subtopic = UNIT5_TOPICS[9].subtopics[1];
    }
    return { topicSlug: 'u5-synchronous-machines-regulation-parallel', subtopic };
  }

  // 3. Transformers (3-phase / auto vs losses/eff/reg/parallel vs construction/tests/equiv)
  if (chapter === 'Transformer (Single Phase and Three Phase)') {
    if (has(/\b(auto[\s-]?transformer|variac|copper saving|conductive|inductive power|three[\s-]?phase|3[\s-]?phase|3-phase|star[\s-]?delta|delta[\s-]?star|star[\s-]?star|delta[\s-]?delta|y[\s-]?y|y[\s-]?Δ|Δ[\s-]?y|open[\s-]?delta|v[\s-]?v connection|scott|t[\s-]?t connection|vector group|dyn11|dyn1|tertiary winding|zigzag|30° phase)\b/)) {
      const subtopic = has(/\b(auto[\s-]?transformer|variac|copper saving|conductive|inductive power)\b/)
        ? UNIT5_TOPICS[5].subtopics[1]
        : UNIT5_TOPICS[5].subtopics[0];
      return { topicSlug: 'u5-three-phase-and-auto-transformers', subtopic };
    }
    if (has(/\b(all[\s-]?day|energy efficiency|efficiency|iron loss|core loss|hysteresis loss|eddy current loss|copper loss|maximum efficiency|voltage regulation|zero regulation|negative regulation|parallel operation|load sharing|unequal impedance|per unit impedance)\b/)) {
      const subtopic = has(/\b(regulation|parallel operation|load sharing|unequal impedance)\b/)
        ? UNIT5_TOPICS[4].subtopics[1]
        : UNIT5_TOPICS[4].subtopics[0];
      return { topicSlug: 'u5-transformers-losses-efficiency-regulation-parallel', subtopic };
    }
    const subtopic = has(/\b(open[\s-]?circuit|short[\s-]?circuit|oc test|sc test|sumpner|back[\s-]?to[\s-]?back|equivalent circuit|referred to|polarity test|magnetizing component|core loss component)\b/)
      ? UNIT5_TOPICS[3].subtopics[1]
      : UNIT5_TOPICS[3].subtopics[0];
    return { topicSlug: 'u5-transformers-construction-testing-equivalent', subtopic };
  }

  // 4. Single-Phase IM & Special Motors
  if (chapter === 'Single Phase Induction & Special Motors') {
    if (has(/\b(stepper|step angle)\b/)) {
      return { topicSlug: 'u5-synchronous-motor-v-curves-pmsm-bldc-stepper', subtopic: UNIT5_TOPICS[10].subtopics[2] };
    }
    if (has(/\b(pmsm|pmbldc|bldc|brushless)\b/)) {
      return { topicSlug: 'u5-synchronous-motor-v-curves-pmsm-bldc-stepper', subtopic: UNIT5_TOPICS[10].subtopics[1] };
    }
    const subtopic = has(/\b(linear induction|lim\b|hysteresis motor|reluctance motor|switched reluctance|srm\b|servo|schrage|repulsion|universal)\b/)
      ? UNIT5_TOPICS[8].subtopics[1]
      : UNIT5_TOPICS[8].subtopics[0];
    return { topicSlug: 'u5-single-phase-and-special-induction-motors', subtopic };
  }

  // 5. Three-Phase Induction Machine
  if (chapter === 'Three Phase Induction Machine') {
    if (has(/\b(starter|starting|dol\b|direct on line|star[\s-]?delta|auto[\s-]?transformer start|stator resistor|rotor resistance start|speed control|pole changing|v\/f|cascade|kramer|scherbius|slip power recovery|braking|plugging|regenerative brak|dynamic brak)\b/)) {
      const subtopic = has(/\b(starter|dol\b|direct on line|star[\s-]?delta|auto[\s-]?transformer start|stator resistor|rotor resistance start)\b/)
        ? UNIT5_TOPICS[7].subtopics[0]
        : UNIT5_TOPICS[7].subtopics[1];
      return { topicSlug: 'u5-induction-machines-starting-speed-braking', subtopic };
    }
    let subtopic = UNIT5_TOPICS[6].subtopics[0];
    if (has(/\b(no[\s-]?load test|blocked[\s-]?rotor|locked[\s-]?rotor|circle diagram|short[\s-]?circuit test.*induction)\b/)) {
      subtopic = UNIT5_TOPICS[6].subtopics[2];
    } else if (has(/\b(torque|maximum torque|power flow|rotor copper loss|air[\s-]?gap power|equivalent circuit|crawling|cogging|pull[\s-]?out)\b/)) {
      subtopic = UNIT5_TOPICS[6].subtopics[1];
    }
    return { topicSlug: 'u5-induction-machines-rmf-equivalent-tests', subtopic };
  }

  // 6. DC Generator / DC Motor / General Concepts
  if (has(/\b(starter|3[\s-]?point|4[\s-]?point|three[\s-]?point|four[\s-]?point|no[\s-]?volt|nvc|speed control|field control|ward[\s-]?leonard|rheostatic control|braking|plugging|regenerative|dynamic brak|swinburne|hopkinson|brake test|field'?s test|retardation|efficiency|copper loss|iron loss|core loss|stray loss|friction.*loss|windage|losses)\b/)) {
    const subtopic = has(/\b(swinburne|hopkinson|brake test|field'?s test|retardation|efficiency|copper loss|iron loss|core loss|stray loss|friction|windage|losses)\b/)
      ? UNIT5_TOPICS[2].subtopics[1]
      : UNIT5_TOPICS[2].subtopics[0];
    return { topicSlug: 'u5-dc-motors-starting-speed-braking-testing', subtopic };
  }

  if (has(/\b(characteristic|occ\b|open circuit characteristic|magnetization curve|critical resistance|critical speed|build[\s-]?up|internal.*characteristic|external.*characteristic|parallel operation|equalizer|load sharing|back emf|maximum power|eb\s*=\s*v\/2|torque[\s-]?speed|speed[\s-]?current|load characteristic|drooping|rising characteristic|cumulative|differential|terminal voltage.*load|on loading|no[\s-]?load to full[\s-]?load|voltage drop.*shunt|constant voltage.*generator|level compound|over[\s-]?compound|under[\s-]?compound|flat compound|speed regulation|starting torque.*series)\b/)) {
    const subtopic = chapter === 'DC Motor' || has(/\b(back emf|torque[\s-]?speed|dc motor|speed[\s-]?current|eb\s*=\s*v\/2|maximum power|speed regulation|starting torque.*series)\b/)
      ? UNIT5_TOPICS[1].subtopics[1]
      : UNIT5_TOPICS[1].subtopics[0];
    return { topicSlug: 'u5-dc-generators-motors-characteristics', subtopic };
  }

  // Default DC construction / winding / EMF / AR / commutation
  const subtopic = has(/\b(armature reaction|demagnetiz|cross[\s-]?magnetiz|mna\b|gna\b|brush shift|commutati|interpole|compole|compensating winding|reactance voltage|sparking)\b/)
    ? UNIT5_TOPICS[0].subtopics[1]
    : UNIT5_TOPICS[0].subtopics[0];
  return { topicSlug: 'u5-dc-machines-construction-excitation-emf', subtopic };
}

function cleanText(s) {
  return String(s || '')
    .replace(/\[\[PAGE_\d+\]\]/g, ' ')
    .replace(/Electrical\s+Machine[\s\-–—]*I{1,2}(?:\s+\d{1,4})?/gi, ' ')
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
      // Join with space when gap between items is meaningful (prevents "isutilised"!)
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
    // Skip tiny running headers/footers at top/bottom margins
    if (y > vp.height - 28 || y < 22) continue;
    const entry = { x, y, w, str: item.str.trim() };
    if (x < midX - 6) left.push(entry);
    else right.push(entry);
  }
  return [...extractLinesFromItems(left), ...extractLinesFromItems(right)].join('\n');
}

function parseQuestionsFromChunk(rawText, meta) {
  const results = [];
  // Normalize answer marker variants and strip running headers while preserving [[PAGE_N]] markers
  const normalized = rawText
    .replace(/\r/g, '')
    .replace(/Electrical\s+Machine[\s\-–—]*I{1,2}(?:\s+\d{1,4})?/gi, '')
    .replace(/\b\d{1,4}\s+YCT\b/gi, '')
    .replace(/\bYCT\s+\d{1,4}\b/gi, '');

  // Split by question starts: line beginning with 1–4 digits + ". " + uppercase/quote/digit
  const qRegex = /(?:^|\n)(?:\[\[PAGE_(\d+)\]\]\n)?(\d{1,4})\.\s+([A-Z"'(\d][^]*?)(?=(?:\n(?:\[\[PAGE_\d+\]\]\n)?\d{1,4}\.\s+[A-Z"'(\d])|$)/g;
  // Track current page as we walk the full chapter text
  const pagePositions = [];
  const pMarkerRe = /\[\[PAGE_(\d+)\]\]/g;
  let pm;
  while ((pm = pMarkerRe.exec(normalized)) !== null) {
    pagePositions.push({ idx: pm.index, page: Number(pm[1]) });
  }
  const pageAtIndex = idx => {
    let cur = meta.page;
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
    if (block.length < 40) continue;

    // Require Answer marker: Ans. (a) : / Ans : (d) / Ans (b) / Ans.(c)
    const ansMatch = block.match(/Ans\.?\s*:?\s*\(([a-dA-D])\)\s*:?\s*([\s\S]*)$/);
    if (!ansMatch) continue;

    const correctKey = ansMatch[1].toUpperCase();
    const explanationRaw = cleanText(ansMatch[2] || '').slice(0, 900);
    const beforeAns = block.slice(0, ansMatch.index).trim();

    // Separate exam source tags from options (search first occurrence of (a) ... (b) ... (c) ... (d))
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
    const examToken = [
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
    const examTagRe = new RegExp(`(?:\\n|\\s+)((?:${examToken})[\\s\\S]*)$`, 'i');
    // Match exam tag only when it looks like a real exam label (contains year/shift/JE/AE/EE/Exam or starts after newline)
    const linesD = dAndTags.split('\n');
    const tagStartLine = linesD.findIndex((ln, i) => {
      if (i === 0) return false;
      const t = ln.trim();
      return new RegExp(`^(?:${examToken})`, 'i').test(t) && /(\b(19|20)\d{2}\b|shift|exam|paper|je\b|ae\b|ee\b|psc|pcl|rvunl|uppcl|ssc|rrb|gate|ese|isro|dmrc|pgcil|npcil|nlc|bhel|sail|ntpc|drdo)/i.test(t);
    });
    if (tagStartLine > 0) {
      optD = linesD.slice(0, tagStartLine).join(' ');
      sourceExams = linesD.slice(tagStartLine)
        .map(s => cleanText(s))
        .filter(s => s.length >= 4 && s.length <= 85 && !/^\d+$/.test(s))
        .slice(0, 6);
    } else {
      const tagMatch = dAndTags.match(examTagRe);
      if (tagMatch && /(\b(19|20)\d{2}\b|shift|exam|paper|je\b|ae\b|ee\b)/i.test(tagMatch[1])) {
        optD = dAndTags.slice(0, tagMatch.index);
        sourceExams = tagMatch[1]
          .split('\n')
          .map(s => cleanText(s))
          .filter(s => s.length >= 4 && s.length <= 85 && !/^\d+$/.test(s))
          .slice(0, 6);
      }
    }

    // Extra trailing bracketed/parenthesized exam tag cleanup (e.g., "[ESE-2003]", "(RRB SSE ...)")
    optD = cleanText(optD).replace(/\s*[\[(]\s*((?:ESE|IES|GATE|ISRO|SSC|RRB|UPPCL|UPRVUNL|UPPSC|DMRC|PGCIL|BHEL|SAIL|NTPC|DRDO|NPCIL|NLC|KPTCL|KSEB|TNEB|TANGEDCO|UJVNL|RVUNL|MSEDCL|BSPHCL|DFCCIL|HPCL|IOCL|ONGC|BARC)[^\]\)]*?)[\]\)]?\s*$/i, (_, tag) => {
      if (tag && tag.length >= 4 && tag.length <= 85) sourceExams.unshift(cleanText(tag));
      return '';
    });

    // Extra trailing agency acronym cleanup on option D (e.g., "None of the above UJVNL")
    optD = cleanText(optD).replace(/\s+(?:UJVNL|UJVN|UPPCL|UPRVUNL|UPPSC|UKPSC|SJVN|NHPC|THDC|DVC|NLC|PGCIL|KPTCL|KSEB|TANGEDCO|TNEB|MSEDCL|BSPHCL|WBSEDCL|APSPDCL|TSSPDCL|RVUNL|JVVNL|AVVNL|JUVNL|JSEB|OHPC|OPTCL|CSPDCL|DHBVN|UHBVN|HVPNL|HPGCL|HPSEB|BMRCL|CMRL|DMRC|LMRC|NMRC|JMRC|SSC|RRB|ISRO|GATE|ESE|IES|BHEL|SAIL|NTPC|DRDO|NPCI|NPCIL|CIL|HPCL|IOCL|ONGC|BARC|HAL|BEL|ECIL|MES|CPWD|AAI|JKSSB|JKPSC)$/i, m0 => {
      if (!sourceExams.length) sourceExams.push(m0.trim());
      return '';
    });

    const options = {
      A: cleanText(optMatch[1]).slice(0, 260),
      B: cleanText(optMatch[2]).slice(0, 260),
      C: cleanText(optMatch[3]).slice(0, 260),
      D: cleanText(optD).slice(0, 260)
    };

    // Validation gates to keep ONLY clean, readable, exam-ready MCQs
    if (stem.length < 18 || stem.length > 720) continue;
    if (!options.A || !options.B || !options.C || !options.D) continue;
    if (options.A.length < 1 || options.B.length < 1 || options.C.length < 1 || options.D.length < 1) continue;
    if (!['A', 'B', 'C', 'D'].includes(correctKey)) continue;

    const qObj = {
      id: `yct1-${meta.bookPart.includes('II') ? 'em2' : 'em1'}-${qPage}-${qNo}`,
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

    const { topicSlug, subtopic } = classifyQuestion(qObj, meta.chapter);
    qObj.topicSlug = topicSlug;
    qObj.subtopic = subtopic;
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

  for (const ch of CHAPTER_RANGES) {
    const pageChunks = [];
    for (let p = ch.start; p <= Math.min(ch.end, doc.numPages); p++) {
      const pageText = await extractPageColumnText(doc, p);
      pageChunks.push(`[[PAGE_${p}]]\n${pageText}`);
    }
    const fullChapterText = pageChunks.join('\n');
    const parsed = parseQuestionsFromChunk(fullChapterText, {
      bookPart: ch.bookPart,
      chapter: ch.chapter,
      page: ch.start
    });
    let chCount = 0;
    for (const q of parsed) {
      const dedupKey = q.question.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 72);
      if (seenKeys.has(dedupKey)) continue;
      seenKeys.add(dedupKey);
      // Ensure strictly unique IDs even if two distinct questions share page + qNo
      let finalId = q.id;
      if (allQuestions.some(existing => existing.id === finalId)) {
        finalId = `${q.id}-${chCount + 1}`;
      }
      q.id = finalId;
      allQuestions.push(q);
      chCount++;
    }
    console.log(`Done: ${ch.bookPart} | ${ch.chapter} (p.${ch.start}-${ch.end}) => ${chCount} clean MCQs`);
  }

  // Group strictly by Code 400 EEE Unit V syllabus topic slug
  const byTopic = Object.fromEntries(UNIT5_TOPICS.map(t => [t.slug, []]));
  for (const q of allQuestions) {
    if (!byTopic[q.topicSlug]) byTopic[q.topicSlug] = [];
    byTopic[q.topicSlug].push(q);
  }

  // Write one compact lazy-load JSON per Unit V topic slug
  const topicSummaries = [];
  for (const topic of UNIT5_TOPICS) {
    const qs = byTopic[topic.slug] || [];
    // Compute subtopic counts
    const subCounts = {};
    let em1Count = 0;
    let em2Count = 0;
    for (const q of qs) {
      subCounts[q.subtopic] = (subCounts[q.subtopic] || 0) + 1;
      if (q.bookPart === 'Electrical Machines I') em1Count++;
      else em2Count++;
    }
    const outPath = path.join(OUT_DIR, `${topic.slug}.json`);
    fs.writeFileSync(
      outPath,
      JSON.stringify({
        topicSlug: topic.slug,
        code: topic.code,
        title: topic.title,
        total: qs.length,
        em1Count,
        em2Count,
        subtopics: topic.subtopics.map(st => ({ title: st, count: subCounts[st] || 0 })),
        questions: qs
      })
    );
    topicSummaries.push({
      slug: topic.slug,
      code: topic.code,
      title: topic.title,
      total: qs.length,
      em1Count,
      em2Count,
      subtopics: topic.subtopics.map(st => ({ title: st, count: subCounts[st] || 0 }))
    });
  }

  const totalEm1 = allQuestions.filter(q => q.bookPart === 'Electrical Machines I').length;
  const totalEm2 = allQuestions.filter(q => q.bookPart === 'Electrical Machines II').length;

  const indexPayload = {
    sourceTitle: 'YCT 1 — Electrical Engineering (Vol-II): Electrical Machines I & II',
    syllabusRef: 'TNPSC / TNEB AE — EEE (Subject Code 400) · Unit V: Electrical Machines',
    pdfPages: '15–509 (EM-I: 15–345, EM-II: 346–509)',
    generatedAt: new Date().toISOString(),
    totalQuestions: allQuestions.length,
    em1Count: totalEm1,
    em2Count: totalEm2,
    topics: topicSummaries
  };

  fs.writeFileSync(path.join(OUT_DIR, 'index.json'), JSON.stringify(indexPayload, null, 2));
  console.log('\n=== SUMMARY ===');
  console.log(`TOTAL CLEAN QUESTIONS: ${allQuestions.length} (EM-I: ${totalEm1}, EM-II: ${totalEm2})`);
  for (const t of topicSummaries) {
    console.log(`  ${t.code} ${t.slug}: ${t.total} Qs (EM-I: ${t.em1Count}, EM-II: ${t.em2Count})`);
  }
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
