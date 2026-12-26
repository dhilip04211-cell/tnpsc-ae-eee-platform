import fs from 'node:fs';
import path from 'node:path';
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';

const PDF_PATH = process.argv[2] || '/tmp/yct_notes.pdf';
const OUT_DIR = path.resolve(process.cwd(), 'public', 'data', 'yct-notes');
const SYLLABUS_PATH = path.resolve(process.cwd(), 'data', 'syllabus.json');
const DRIVE_FILE_ID = '1-5O1TIooQVzQWrB5fvwBpRfT6N9bSDhn';

if (!fs.existsSync(PDF_PATH)) {
  console.error(`PDF not found at ${PDF_PATH}`);
  process.exit(1);
}

const syllabus = JSON.parse(fs.readFileSync(SYLLABUS_PATH, 'utf8'));
fs.mkdirSync(OUT_DIR, { recursive: true });

// Exact YCT Electrical Engineering Capsule (209 pp.) chapter-to-unit mapping
// Verified directly from PDF Index (Page 2)
const UNIT_CHAPTER_MAP = [
  { unitNumber: 1, chapters: [{ title: 'Network Theory', start: 3, end: 13 }] },
  { unitNumber: 2, chapters: [{ title: 'Electromagnetic Field Theory', start: 14, end: 21 }] },
  {
    unitNumber: 3,
    chapters: [
      { title: 'Electrical Instruments and Measurements', start: 31, end: 47 },
      { title: 'PLC Architecture & Automation (Basics)', start: 194, end: 197 }
    ]
  },
  { unitNumber: 4, chapters: [{ title: 'Control System', start: 136, end: 141 }] },
  {
    unitNumber: 5,
    chapters: [
      { title: 'Electrical Machine–I (DC, Transformer, Alternator)', start: 107, end: 116 },
      { title: 'Electrical Machine–II (Induction & Synchronous Motors)', start: 117, end: 126 }
    ]
  },
  {
    unitNumber: 6,
    chapters: [
      { title: 'Power Plant Engineering', start: 48, end: 63 },
      { title: 'Transmission and Distribution', start: 64, end: 71 },
      { title: 'Electrical Switchgear and Protection', start: 72, end: 83 },
      { title: 'Energy Conservation & Auditing', start: 204, end: 208 }
    ]
  },
  {
    unitNumber: 7,
    chapters: [
      { title: 'Basic Electronics Engineering', start: 154, end: 161 },
      { title: 'Analog Electronics', start: 162, end: 171 },
      { title: 'Digital Electronics', start: 180, end: 188 }
    ]
  },
  {
    unitNumber: 8,
    chapters: [
      { title: 'Power Electronics & Drives', start: 127, end: 135 },
      { title: 'Electric Traction & Drives (Utilization Notes)', start: 102, end: 106 }
    ]
  },
  {
    unitNumber: 9,
    chapters: [
      { title: 'Signal and System', start: 142, end: 148 },
      { title: 'Communication Engineering', start: 172, end: 179 },
      { title: 'Microprocessor & 8051 Microcontroller', start: 189, end: 193 }
    ]
  },
  {
    unitNumber: 10,
    chapters: [
      { title: 'Electrochemical Processes & Batteries (Utilization Notes)', start: 98, end: 101 },
      { title: 'SCADA & Smart Grid Automation', start: 198, end: 199 }
    ]
  }
];

// Standard Adobe Symbol font PUA -> Unicode map
const SYM = {
  0xf020:' ', 0xf021:'!', 0xf022:'∀', 0xf023:'#', 0xf024:'∃', 0xf025:'%', 0xf026:'&',
  0xf028:'(', 0xf029:')', 0xf02a:'*', 0xf02b:'+', 0xf02c:',', 0xf02d:'−', 0xf02e:'.', 0xf02f:'/',
  0xf030:'0', 0xf031:'1', 0xf032:'2', 0xf033:'3', 0xf034:'4', 0xf035:'5', 0xf036:'6', 0xf037:'7',
  0xf038:'8', 0xf039:'9', 0xf03a:':', 0xf03b:';', 0xf03c:'<', 0xf03d:'=', 0xf03e:'>', 0xf03f:'?',
  0xf040:'≅', 0xf041:'Α', 0xf042:'Β', 0xf043:'Χ', 0xf044:'Δ', 0xf045:'Ε', 0xf046:'Φ', 0xf047:'Γ',
  0xf048:'Η', 0xf049:'Ι', 0xf04a:'ϑ', 0xf04b:'Κ', 0xf04c:'Λ', 0xf04d:'Μ', 0xf04e:'Ν', 0xf04f:'Ο',
  0xf050:'Π', 0xf051:'Θ', 0xf052:'Ρ', 0xf053:'Σ', 0xf054:'Τ', 0xf055:'Υ', 0xf056:'ς', 0xf057:'Ω',
  0xf058:'Ξ', 0xf059:'Ψ', 0xf05a:'Ζ', 0xf05b:'[', 0xf05c:'∴', 0xf05d:']', 0xf05e:'⊥', 0xf05f:'_',
  0xf061:'α', 0xf062:'β', 0xf063:'χ', 0xf064:'δ', 0xf065:'ε', 0xf066:'φ', 0xf067:'γ', 0xf068:'η',
  0xf069:'ι', 0xf06a:'φ', 0xf06b:'κ', 0xf06c:'λ', 0xf06d:'μ', 0xf06e:'ν', 0xf06f:'ο', 0xf070:'π',
  0xf071:'θ', 0xf072:'ρ', 0xf073:'σ', 0xf074:'τ', 0xf075:'υ', 0xf076:'ϖ', 0xf077:'ω', 0xf078:'ξ',
  0xf079:'ψ', 0xf07a:'ζ', 0xf07b:'{', 0xf07c:'|', 0xf07d:'}', 0xf07e:'~',
  0xf0a3:'≤', 0xf0a5:'∞', 0xf0ab:'↔', 0xf0ac:'←', 0xf0ad:'↑', 0xf0ae:'→', 0xf0af:'↓',
  0xf0b0:'°', 0xf0b1:'±', 0xf0b2:'″', 0xf0b3:'≥', 0xf0b4:'×', 0xf0b5:'∝', 0xf0b6:'∂', 0xf0b7:'·',
  0xf0b8:'÷', 0xf0b9:'≠', 0xf0ba:'≡', 0xf0bb:'≈', 0xf0bc:'…', 0xf0bd:'|', 0xf0be:'−',
  0xf0d0:'∠', 0xf0d1:'∇', 0xf0d6:'√', 0xf0d7:'·', 0xf0d9:'∧', 0xf0da:'∨', 0xf0db:'⇔', 0xf0de:'⇒',
  0xf0e5:'∑', 0xf0f2:'∫', 0xf0e6:'(', 0xf0e7:'', 0xf0e8:'(', 0xf0f6:')', 0xf0f7:'', 0xf0f8:')',
  0xf0e9:'[', 0xf0ea:'', 0xf0eb:'[', 0xf0f9:']', 0xf0fa:'', 0xf0fb:']',
  0xf0ec:'{', 0xf0ed:'{', 0xf0ee:'{', 0xf0ef:'', 0xf0fc:'}', 0xf0fd:'}', 0xf0fe:'}', 0xf09f:'→'
};

function cleanLine(s) {
  let out = String(s || '')
    .replace(/[\uf000-\uf0ff]/g, ch => {
      const cp = ch.codePointAt(0);
      return Object.prototype.hasOwnProperty.call(SYM, cp) ? SYM[cp] : '';
    })
    .replace(/Electrical\s+Engineering\s+Capsule(?:\s+\d+\s+YCT)?/gi, '')
    .replace(/\b\d{1,3}\s+YCT\b/gi, '')
    .replace(/\u00a0/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  // Remove doubled decorative banner lines like "EL E LE EC CT TR RI IC CA AL L M"
  if (/^(?:[A-Z]{1,2}\s+){5,}/.test(out)) return '';
  return out;
}

function linesFromItems(items) {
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
  return lines.map(l => cleanLine(l.text)).filter(l => l.length >= 2);
}

async function extractPageColumns(doc, pageNum) {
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
    if (y > vp.height - 26 || y < 22) continue;
    const entry = { x, y, w, str: item.str.trim() };
    if (x < midX - 8) left.push(entry);
    else right.push(entry);
  }
  return {
    left: linesFromItems(left),
    right: linesFromItems(right)
  };
}

async function main() {
  console.log(`Loading ${PDF_PATH}...`);
  const data = new Uint8Array(fs.readFileSync(PDF_PATH));
  const doc = await pdfjsLib.getDocument({ data, verbosity: 0 }).promise;
  console.log(`Opened YCT Capsule Notes PDF: ${doc.numPages} pages`);

  const unitSummaries = [];
  let totalPagesMapped = 0;

  for (const entry of UNIT_CHAPTER_MAP) {
    const u = syllabus.find(x => x.unitNumber === entry.unitNumber);
    if (!u) continue;

    const chaptersOut = [];
    let unitPageCount = 0;
    let unitLineCount = 0;

    for (const ch of entry.chapters) {
      const pagesOut = [];
      for (let p = ch.start; p <= Math.min(ch.end, doc.numPages); p++) {
        const { left, right } = await extractPageColumns(doc, p);
        const lines = [...left, ...right];
        pagesOut.push({
          page: p,
          lineCount: lines.length,
          left,
          right
        });
        unitPageCount++;
        unitLineCount += lines.length;
        totalPagesMapped++;
      }
      chaptersOut.push({
        title: ch.title,
        startPage: ch.start,
        endPage: ch.end,
        pageCount: pagesOut.length,
        pages: pagesOut
      });
    }

    const outPath = path.join(OUT_DIR, `unit-${u.unitNumber}.json`);
    fs.writeFileSync(
      outPath,
      JSON.stringify({
        unitNumber: u.unitNumber,
        romanNumeral: u.romanNumeral,
        title: u.title,
        driveFileId: DRIVE_FILE_ID,
        sourceTitle: 'YCT Electrical Engineering Capsule Notes',
        totalPages: unitPageCount,
        chapters: chaptersOut
      })
    );

    unitSummaries.push({
      unitNumber: u.unitNumber,
      romanNumeral: u.romanNumeral,
      title: u.title,
      totalPages: unitPageCount,
      totalLines: unitLineCount,
      chapters: chaptersOut.map(c => ({
        title: c.title,
        startPage: c.startPage,
        endPage: c.endPage,
        pageCount: c.pageCount
      }))
    });

    console.log(`  Unit ${u.romanNumeral.padEnd(4)} (${u.title}): ${unitPageCount} pages, ${unitLineCount} lines`);
  }

  const indexPayload = {
    sourceTitle: 'YCT Electrical Engineering Capsule Notes (Code 400 Mapped)',
    syllabusRef: 'TNPSC / TNEB AE — EEE (Subject Code 400)',
    driveFileId: DRIVE_FILE_ID,
    driveViewUrl: `https://drive.google.com/file/d/${DRIVE_FILE_ID}/view`,
    drivePreviewUrl: `https://drive.google.com/file/d/${DRIVE_FILE_ID}/preview`,
    pdfTotalPages: doc.numPages,
    mappedPages: totalPagesMapped,
    generatedAt: new Date().toISOString(),
    units: unitSummaries
  };

  fs.writeFileSync(path.join(OUT_DIR, 'index.json'), JSON.stringify(indexPayload, null, 2));
  console.log(`\nDONE: Mapped ${totalPagesMapped} high-yield capsule pages across ${unitSummaries.length}/10 units.`);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
