import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs';
import { PYQ_DRIVE_PAPERS, PYQ_PAPER_BY_SLUG, resolvePyqPaper } from '../src/data/pyqDrivePapers.js';

const execFileAsync = promisify(execFile);

const RENDER_DPI = 135;
const CROP_DPI = 150;
const JPEG_Q = 86;

const inFlight = new Map();
const pdfMetaCache = new Map(); // slug -> { numPages, width, height }
let pyq600CropsCache = null;

function get600Crops(rootDir) {
  if (pyq600CropsCache) return pyq600CropsCache;
  try {
    const p = path.join(rootDir, 'public', 'data', 'pyq-600-crops.json');
    if (fs.existsSync(p)) {
      pyq600CropsCache = JSON.parse(fs.readFileSync(p, 'utf8'));
      return pyq600CropsCache;
    }
  } catch {}
  pyq600CropsCache = {};
  return pyq600CropsCache;
}

function ensureDir(dir) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

async function withLock(key, fn) {
  if (inFlight.has(key)) return inFlight.get(key);
  const p = Promise.resolve().then(fn).finally(() => inFlight.delete(key));
  inFlight.set(key, p);
  return p;
}

function getPaperOrThrow(slugOrYear) {
  const raw = String(slugOrYear || '').trim();
  if (PYQ_PAPER_BY_SLUG[raw]) return PYQ_PAPER_BY_SLUG[raw];
  const resolved = resolvePyqPaper({ source_pdf: raw, exam_year: Number(raw) || 0 });
  if (resolved) return resolved;
  const err = new Error(`Unknown PYQ paper: ${raw}`);
  err.statusCode = 404;
  throw err;
}

function isPdfValid(filePath, minBytes = 50 * 1024) {
  try {
    if (!fs.existsSync(filePath)) return false;
    const st = fs.statSync(filePath);
    if (!st.isFile() || st.size < minBytes) return false;
    const fd = fs.openSync(filePath, 'r');
    try {
      const head = Buffer.alloc(8);
      fs.readSync(fd, head, 0, head.length, 0);
      return head.toString('latin1').startsWith('%PDF-');
    } finally {
      fs.closeSync(fd);
    }
  } catch {
    return false;
  }
}

function getPdfPath(rootDir, paper) {
  return path.join(rootDir, 'data', 'pyq-pdfs', `${paper.slug}.pdf`);
}

// Reuse already-downloaded temp PDFs from /tmp/pyqs if present to avoid redundant Drive fetches
const TMP_SEED_MAP = {
  'int-400-2024': '/tmp/pyqs/interview_2024_400.pdf',
  'ceee-2022': '/tmp/pyqs/cese_2022.pdf',
  'ceee-2024': '/tmp/pyqs/cese_2024.pdf',
  'dip-336-2024': '/tmp/pyqs/diploma_2024_336.pdf'
};

export async function ensurePyqPdfFile(rootDir, slugOrYear) {
  const paper = getPaperOrThrow(slugOrYear);
  const pdfPath = getPdfPath(rootDir, paper);
  if (isPdfValid(pdfPath)) return { pdfPath, paper };

  ensureDir(path.dirname(pdfPath));
  await withLock(`pyq-dl:${paper.slug}`, async () => {
    if (isPdfValid(pdfPath)) return;

    const tmpSeed = TMP_SEED_MAP[paper.slug];
    if (tmpSeed && isPdfValid(tmpSeed)) {
      fs.copyFileSync(tmpSeed, pdfPath);
      return;
    }

    // Strict allowlist: ONLY download from known Drive File IDs in PYQ_DRIVE_PAPERS
    const url = `https://drive.usercontent.google.com/download?id=${encodeURIComponent(
      paper.driveFileId
    )}&export=download&confirm=t`;
    const tmpPath = `${pdfPath}.tmp.${process.pid}.${Date.now()}`;
    try {
      await execFileAsync(
        'curl',
        ['-sSL', '--fail', '--retry', '2', '--max-time', '180', '-o', tmpPath, url],
        { timeout: 190000 }
      );
      if (!isPdfValid(tmpPath)) {
        throw new Error(`Downloaded ${paper.sourcePdf} is not a valid PDF.`);
      }
      fs.renameSync(tmpPath, pdfPath);
    } catch (err) {
      try {
        if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
      } catch {}
      const outErr = new Error(
        `Could not download ${paper.shortLabel} from Google Drive (${err?.message || 'network error'}).`
      );
      outErr.statusCode = 503;
      throw outErr;
    }
  });

  return { pdfPath, paper };
}

export async function getPyqPdfMeta(rootDir, slugOrYear) {
  const { pdfPath, paper } = await ensurePyqPdfFile(rootDir, slugOrYear);
  if (pdfMetaCache.has(paper.slug)) return pdfMetaCache.get(paper.slug);

  const data = new Uint8Array(fs.readFileSync(pdfPath));
  const doc = await pdfjs.getDocument({ data, verbosity: 0 }).promise;
  const page = await doc.getPage(Math.min(2, doc.numPages));
  const vp = page.getViewport({ scale: 1 });
  const meta = {
    slug: paper.slug,
    numPages: doc.numPages,
    width: Math.round(vp.width),
    height: Math.round(vp.height)
  };
  try {
    if (typeof doc.destroy === 'function') await doc.destroy();
    else if (typeof doc.cleanup === 'function') await doc.cleanup();
  } catch {}
  pdfMetaCache.set(paper.slug, meta);
  return meta;
}

export function listPyqPapersStatus(rootDir) {
  return PYQ_DRIVE_PAPERS.map((p) => {
    const pdfPath = getPdfPath(rootDir, p);
    const cachedMeta = pdfMetaCache.get(p.slug);
    return {
      ...p,
      cached: isPdfValid(pdfPath) || (TMP_SEED_MAP[p.slug] ? isPdfValid(TMP_SEED_MAP[p.slug]) : false),
      totalPages: cachedMeta?.numPages || p.defaultPages
    };
  });
}

/**
 * Renders a crisp full PDF page as JPEG using Ghostscript (no ImageMagick required).
 */
export async function renderPyqPage({ rootDir, paper: slugOrYear, page: rawPage }) {
  const { pdfPath, paper } = await ensurePyqPdfFile(rootDir, slugOrYear);
  const meta = await getPyqPdfMeta(rootDir, paper.slug);
  const pageNum = Math.floor(Number(rawPage || 1));
  if (!Number.isFinite(pageNum) || pageNum < 1 || pageNum > meta.numPages) {
    const err = new Error(`Invalid page ${rawPage} for ${paper.shortLabel} (1–${meta.numPages}).`);
    err.statusCode = 400;
    throw err;
  }

  const outDir = path.join(rootDir, 'data', 'pyq-pages', paper.slug);
  ensureDir(outDir);
  const outJpg = path.join(outDir, `p-${pageNum}.jpg`);

  if (fs.existsSync(outJpg) && fs.statSync(outJpg).size > 1500) {
    return {
      buffer: fs.readFileSync(outJpg),
      cached: true,
      contentType: 'image/jpeg',
      numPages: meta.numPages,
      page: pageNum,
      paper: paper.slug
    };
  }

  await withLock(`pyq-page:${paper.slug}:${pageNum}`, async () => {
    if (fs.existsSync(outJpg) && fs.statSync(outJpg).size > 1500) return;
    const tmpJpg = `${outJpg}.tmp.${process.pid}.${Date.now()}`;
    await execFileAsync('gs', [
      '-q',
      '-dNOPAUSE',
      '-dBATCH',
      '-dSAFER',
      '-sDEVICE=jpeg',
      `-dJPEGQ=${JPEG_Q}`,
      `-r${RENDER_DPI}`,
      `-dFirstPage=${pageNum}`,
      `-dLastPage=${pageNum}`,
      `-sOutputFile=${tmpJpg}`,
      pdfPath
    ]);
    fs.renameSync(tmpJpg, outJpg);
  });

  return {
    buffer: fs.readFileSync(outJpg),
    cached: false,
    contentType: 'image/jpeg',
    numPages: meta.numPages,
    page: pageNum,
    paper: paper.slug
  };
}

/**
 * Crops a normalized vertical band [y0, y1] (0 = top of page, 1 = bottom of page)
 * directly from the PDF via Ghostscript `<</Install {0 -yShift translate}>> setpagedevice`.
 * Preserves razor-sharp scanned question text + official printed ✓ answer tick mark!
 */
export async function renderPyqCrop({
  rootDir,
  paper: slugOrYear,
  page: rawPage,
  q: rawQ,
  y0: rawY0,
  y1: rawY1
}) {
  const { pdfPath, paper } = await ensurePyqPdfFile(rootDir, slugOrYear);
  const meta = await getPyqPdfMeta(rootDir, paper.slug);
  const pageNum = Math.floor(Number(rawPage || 1));
  if (!Number.isFinite(pageNum) || pageNum < 1 || pageNum > meta.numPages) {
    const err = new Error(`Invalid page ${rawPage} for ${paper.shortLabel} (1–${meta.numPages}).`);
    err.statusCode = 400;
    throw err;
  }

  let y0 = Number(rawY0);
  let y1 = Number(rawY1);
  if ((!Number.isFinite(y0) || !Number.isFinite(y1) || y1 <= y0) && rawQ) {
    const qNum = Math.floor(Number(rawQ));
    const crops = get600Crops(rootDir);
    const band = crops[`${paper.year}:${qNum}:${pageNum}`];
    if (Array.isArray(band) && band.length === 2) {
      y0 = Number(band[0]);
      y1 = Number(band[1]);
    }
  }
  if (!Number.isFinite(y0) || !Number.isFinite(y1) || y1 <= y0) {
    // Fallback to full page when no explicit crop bounds were provided
    return renderPyqPage({ rootDir, paper: paper.slug, page: pageNum });
  }

  // Clamp & add tiny breathing margin so ticks/letters never touch the border
  y0 = Math.max(0, Math.min(0.92, y0));
  y1 = Math.max(y0 + 0.08, Math.min(1.0, y1));

  const y0Key = Math.round(y0 * 1000);
  const y1Key = Math.round(y1 * 1000);
  const outDir = path.join(rootDir, 'data', 'pyq-crops', paper.slug);
  ensureDir(outDir);
  const outJpg = path.join(outDir, `p${pageNum}-${y0Key}-${y1Key}.jpg`);

  if (fs.existsSync(outJpg) && fs.statSync(outJpg).size > 1200) {
    return {
      buffer: fs.readFileSync(outJpg),
      cached: true,
      contentType: 'image/jpeg',
      numPages: meta.numPages,
      page: pageNum,
      paper: paper.slug
    };
  }

  await withLock(`pyq-crop:${paper.slug}:${pageNum}:${y0Key}:${y1Key}`, async () => {
    if (fs.existsSync(outJpg) && fs.statSync(outJpg).size > 1200) return;
    const cropH = Math.max(60, Math.round(meta.height * (y1 - y0)));
    const yShift = Math.round(meta.height * (1 - y1));
    const pxW = Math.round((meta.width * CROP_DPI) / 72);
    const pxH = Math.round((cropH * CROP_DPI) / 72);
    const tmpJpg = `${outJpg}.tmp.${process.pid}.${Date.now()}`;
    await execFileAsync('gs', [
      '-q',
      '-dNOPAUSE',
      '-dBATCH',
      '-dSAFER',
      '-sDEVICE=jpeg',
      `-dJPEGQ=${JPEG_Q + 2}`,
      `-r${CROP_DPI}`,
      `-g${pxW}x${pxH}`,
      `-dFirstPage=${pageNum}`,
      `-dLastPage=${pageNum}`,
      `-sOutputFile=${tmpJpg}`,
      '-c',
      `<</Install {0 -${yShift} translate}>> setpagedevice`,
      '-f',
      pdfPath
    ]);
    fs.renameSync(tmpJpg, outJpg);
  });

  return {
    buffer: fs.readFileSync(outJpg),
    cached: false,
    contentType: 'image/jpeg',
    numPages: meta.numPages,
    page: pageNum,
    paper: paper.slug
  };
}
