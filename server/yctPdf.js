import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs';

const execFileAsync = promisify(execFile);

const VOL_FILES = {
  'Vol-I': {
    file: 'yct-vol1.pdf',
    slug: 'vol1',
    defaultPages: 1296,
    driveFileId: '1--sEfKOr6IlIF32cNueNNTnz6CBGVZaO',
    minValidBytes: 10 * 1024 * 1024
  },
  'Vol-II': {
    file: 'yct-vol2.pdf',
    slug: 'vol2',
    defaultPages: 1328,
    driveFileId: '1gFi-yhQ1mdPn9B_lErdRfOrn4vkcGHKY',
    minValidBytes: 10 * 1024 * 1024
  }
};

const RENDER_DPI = 140;
const CROP_DPI = 150;
const JPEG_Q = 86;

// Layout constants verified against Vol-I & Vol-II (612 x 792 pt US Letter, 2-column)
const COL_SPLIT_X = 306;
const TOP_CONTENT_Y = 744;
const BOTTOM_CONTENT_Y = 62;
const LEFT_X0 = 58;
const LEFT_X1 = 306;
const RIGHT_X0 = 304;
const RIGHT_X1 = 556;

const inFlight = new Map();
const docCache = new Map();
const layoutMemCache = new Map();

function normalizeVol(vol) {
  const s = String(vol || '').trim().toLowerCase();
  if (s === 'vol-ii' || s === 'vol2' || s === 'ii' || s === '2') return 'Vol-II';
  return 'Vol-I';
}

function getPdfPath(rootDir, vol) {
  const meta = VOL_FILES[vol];
  return path.join(rootDir, 'data', 'pdfs', meta.file);
}

function ensureDir(dir) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

async function withLock(key, fn) {
  if (inFlight.has(key)) return inFlight.get(key);
  const p = Promise.resolve().then(fn).finally(() => inFlight.delete(key));
  inFlight.set(key, p);
  return p;
}

function isPdfFileComplete(filePath, minBytes = 1024 * 1024) {
  try {
    if (!fs.existsSync(filePath)) return false;
    const st = fs.statSync(filePath);
    if (!st.isFile() || st.size < minBytes) return false;
    const fd = fs.openSync(filePath, 'r');
    try {
      const head = Buffer.alloc(16);
      fs.readSync(fd, head, 0, head.length, 0);
      if (!head.toString('latin1').startsWith('%PDF-')) return false;
      const tailLen = Math.min(8192, st.size);
      const tail = Buffer.alloc(tailLen);
      fs.readSync(fd, tail, 0, tailLen, st.size - tailLen);
      const tailText = tail.toString('latin1');
      return tailText.includes('startxref') && tailText.includes('%%EOF');
    } finally {
      fs.closeSync(fd);
    }
  } catch {
    return false;
  }
}

async function ensurePdfFile(rootDir, vol) {
  const meta = VOL_FILES[vol];
  const pdfPath = getPdfPath(rootDir, vol);
  if (isPdfFileComplete(pdfPath, meta.minValidBytes)) return pdfPath;

  ensureDir(path.dirname(pdfPath));
  await withLock(`download-pdf:${vol}`, async () => {
    if (isPdfFileComplete(pdfPath, meta.minValidBytes)) return;
    docCache.delete(vol);
    const tmpPath = `${pdfPath}.tmp.${process.pid}.${Date.now()}`;
    const url = `https://drive.usercontent.google.com/download?id=${encodeURIComponent(meta.driveFileId)}&export=download&confirm=t`;
    try {
      await execFileAsync('curl', [
        '-sSL',
        '--fail',
        '--retry', '2',
        '--max-time', '180',
        '-o', tmpPath,
        url
      ], { timeout: 190000 });
      if (!isPdfFileComplete(tmpPath, meta.minValidBytes)) {
        throw new Error(`Downloaded ${vol} PDF failed integrity verification.`);
      }
      fs.renameSync(tmpPath, pdfPath);
    } catch (err) {
      try { if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath); } catch {}
      const outErr = new Error(`PDF file for ${vol} is unavailable or incomplete (${err?.message || 'download failed'}).`);
      outErr.statusCode = 503;
      throw outErr;
    }
  });
  return pdfPath;
}

async function getPdfDoc(rootDir, vol) {
  if (docCache.has(vol)) return docCache.get(vol);
  const pdfPath = await ensurePdfFile(rootDir, vol);
  const promise = (async () => {
    const data = new Uint8Array(fs.readFileSync(pdfPath));
    return pdfjs.getDocument({ data, verbosity: 0, useSystemFonts: true }).promise;
  })();
  docCache.set(vol, promise);
  try {
    return await promise;
  } catch (err) {
    docCache.delete(vol);
    throw err;
  }
}

export function getYctPdfStatus(rootDir) {
  const out = {};
  for (const [vol, meta] of Object.entries(VOL_FILES)) {
    const pdfPath = getPdfPath(rootDir, vol);
    out[vol] = {
      available: isPdfFileComplete(pdfPath, meta.minValidBytes),
      totalPages: meta.defaultPages
    };
  }
  return out;
}

/**
 * Renders (and caches) a full exact PDF page as a crisp WebP image.
 */
export async function renderYctPage({ rootDir, vol: rawVol, page: rawPage }) {
  const vol = normalizeVol(rawVol);
  const meta = VOL_FILES[vol];
  const pdfPath = await ensurePdfFile(rootDir, vol);

  const pageNum = Math.floor(Number(rawPage));
  if (!Number.isFinite(pageNum) || pageNum < 1 || pageNum > meta.defaultPages) {
    const err = new Error(`Invalid page number (${rawPage}) for ${vol}. Must be 1–${meta.defaultPages}.`);
    err.statusCode = 400;
    throw err;
  }

  const outDir = path.join(rootDir, 'data', 'yct-pages', meta.slug);
  ensureDir(outDir);
  const outJpg = path.join(outDir, `p-${pageNum}.jpg`);
  const legacyWebp = path.join(outDir, `p-${pageNum}.webp`);

  if (fs.existsSync(outJpg) && fs.statSync(outJpg).size > 2000) {
    return { buffer: fs.readFileSync(outJpg), cached: true, contentType: 'image/jpeg', filePath: outJpg, vol, page: pageNum };
  }
  if (fs.existsSync(legacyWebp) && fs.statSync(legacyWebp).size > 2000) {
    return { buffer: fs.readFileSync(legacyWebp), cached: true, contentType: 'image/webp', filePath: legacyWebp, vol, page: pageNum };
  }

  await withLock(`page:${vol}:${pageNum}`, async () => {
    if (fs.existsSync(outJpg) && fs.statSync(outJpg).size > 2000) return;
    const tmpJpg = `${outJpg}.tmp.${process.pid}.${Date.now()}`;
    try {
      // Single direct Ghostscript JPEG render — matches PYQ cropper speed (zero ImageMagick re-encode)
      await execFileAsync('gs', [
        '-q', '-dNOPAUSE', '-dBATCH', '-dSAFER',
        '-sDEVICE=jpeg', `-dJPEGQ=${JPEG_Q}`, `-r${RENDER_DPI}`,
        `-dFirstPage=${pageNum}`, `-dLastPage=${pageNum}`,
        `-sOutputFile=${tmpJpg}`, pdfPath
      ]);
      fs.renameSync(tmpJpg, outJpg);
    } finally {
      try { if (fs.existsSync(tmpJpg)) fs.unlinkSync(tmpJpg); } catch {}
    }
  });

  return { buffer: fs.readFileSync(outJpg), cached: false, contentType: 'image/jpeg', filePath: outJpg, vol, page: pageNum };
}

/**
 * Extracts & caches question/answer anchor coordinates for a PDF page.
 */
async function getPageLayout(rootDir, vol, pageNum) {
  const memKey = `${vol}:${pageNum}`;
  if (layoutMemCache.has(memKey)) return layoutMemCache.get(memKey);

  const meta = VOL_FILES[vol];
  const cacheDir = path.join(rootDir, 'data', 'yct-crops', meta.slug);
  ensureDir(cacheDir);
  const cacheFile = path.join(cacheDir, `layout-p${pageNum}.json`);

  if (fs.existsSync(cacheFile)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(cacheFile, 'utf8'));
      layoutMemCache.set(memKey, parsed);
      return parsed;
    } catch {}
  }

  const doc = await getPdfDoc(rootDir, vol);
  if (pageNum < 1 || pageNum > doc.numPages) {
    const err = new Error(`Page ${pageNum} out of range for ${vol}.`);
    err.statusCode = 400;
    throw err;
  }

  const page = await doc.getPage(pageNum);
  const vp = page.getViewport({ scale: 1 });
  const tc = await page.getTextContent();

  const qAnchors = [];
  const ansAnchors = [];
  const items = [];

  for (const it of tc.items) {
    const s = String(it.str || '').trim();
    if (!s) continue;
    const x = Number(it.transform?.[4] || 0);
    const y = Number(it.transform?.[5] || 0);
    if (y < BOTTOM_CONTENT_Y - 10 || y > TOP_CONTENT_Y + 20) continue;

    const col = x < COL_SPLIT_X ? 'L' : 'R';
    items.push({ s, col, x, y });

    // Match question number anchored at left margin of either column
    const qm = s.match(/^(\d{1,4})\.$/);
    if (qm && ((col === 'L' && x >= 60 && x <= 96) || (col === 'R' && x >= 298 && x <= 336))) {
      qAnchors.push({ num: Number(qm[1]), col, x: +x.toFixed(1), y: +y.toFixed(1) });
    }

    // Match "Ans : (c)" / "Ans. (b) :" / "Ans. :"
    if (/^Ans\.?\s*[:(]/i.test(s) && ((col === 'L' && x >= 60 && x <= 115) || (col === 'R' && x >= 298 && x <= 355))) {
      ansAnchors.push({ col, x: +x.toFixed(1), y: +y.toFixed(1) });
    }
  }

  // Sort reading order: column L top->bottom, then column R top->bottom
  const sortOrder = (a, b) => {
    if (a.col !== b.col) return a.col === 'L' ? -1 : 1;
    return b.y - a.y;
  };
  qAnchors.sort(sortOrder);
  ansAnchors.sort(sortOrder);

  // Deduplicate accidental double question numbers at same position
  const dedupQ = [];
  for (const q of qAnchors) {
    const prev = dedupQ[dedupQ.length - 1];
    if (prev && prev.col === q.col && Math.abs(prev.y - q.y) < 4 && prev.num === q.num) continue;
    dedupQ.push(q);
  }

  // Estimate column bottom & top visual boundaries
  const layout = {
    page: pageNum,
    width: vp.width,
    height: vp.height,
    qAnchors: dedupQ,
    ansAnchors
  };

  layoutMemCache.set(memKey, layout);
  try {
    fs.writeFileSync(cacheFile, JSON.stringify(layout), 'utf8');
  } catch {}
  return layout;
}

function pdfBoxToPixelGeometry(layout, pageHeightPx, pageWidthPx, col, yTopPdf, yBottomPdf) {
  const sx = pageWidthPx / layout.width;
  const sy = pageHeightPx / layout.height;
  const x0Pdf = col === 'L' ? LEFT_X0 : RIGHT_X0;
  const x1Pdf = col === 'L' ? LEFT_X1 : RIGHT_X1;

  const clampedTop = Math.min(TOP_CONTENT_Y + 6, Math.max(BOTTOM_CONTENT_Y + 18, yTopPdf));
  const clampedBot = Math.max(BOTTOM_CONTENT_Y - 2, Math.min(clampedTop - 18, yBottomPdf));

  const x = Math.max(0, Math.floor(x0Pdf * sx));
  const y = Math.max(0, Math.floor((layout.height - clampedTop) * sy));
  const w = Math.min(pageWidthPx - x, Math.ceil((x1Pdf - x0Pdf) * sx));
  const h = Math.min(pageHeightPx - y, Math.max(24, Math.ceil((clampedTop - clampedBot) * sy)));

  return { x, y, w, h };
}

async function getImageDims(filePath) {
  const { stdout } = await execFileAsync('identify', ['-format', '%w %h', filePath]);
  const [w, h] = stdout.trim().split(/\s+/).map(Number);
  return { w: w || 1275, h: h || 1650 };
}

/**
 * Finds the exact slice(s) for question, answer, or full block.
 * Returns array of slices: [{ page, col, yTop, yBottom }]
 */
async function resolveSlices({ rootDir, vol, startPage, yctNumber, part }) {
  const meta = VOL_FILES[vol];
  let layout = await getPageLayout(rootDir, vol, startPage);
  let targetPage = startPage;
  let qIdx = layout.qAnchors.findIndex(q => q.num === yctNumber);

  // If slightly shifted by ±1 page, check adjacent pages automatically
  if (qIdx === -1) {
    for (const delta of [1, -1]) {
      const p = startPage + delta;
      if (p < 1 || p > meta.defaultPages) continue;
      const alt = await getPageLayout(rootDir, vol, p);
      const ai = alt.qAnchors.findIndex(q => q.num === yctNumber);
      if (ai !== -1) {
        layout = alt;
        targetPage = p;
        qIdx = ai;
        break;
      }
    }
  }

  if (qIdx === -1) {
    return { slices: null, page: startPage, layout };
  }

  const qAnchor = layout.qAnchors[qIdx];
  const nextQ = layout.qAnchors[qIdx + 1] || null;
  const orderIdx = (col, y) => (col === 'L' ? 0 : 10000) + (1000 - y);
  const qPos = orderIdx(qAnchor.col, qAnchor.y);
  const nextQPos = nextQ ? orderIdx(nextQ.col, nextQ.y) : Infinity;

  // Find Ans anchor belonging to this question (between qAnchor and nextQ)
  const ansAnchor = layout.ansAnchors.find(a => {
    const pos = orderIdx(a.col, a.y);
    return pos > qPos && pos < nextQPos;
  }) || null;

  // Helper to get tight, clean column boundaries (avoid previous box bottom & preserve exam tag)
  const qPadTop = 10;
  const qBotPad = 9;
  const ansPadTop = 12;
  const nextPadTop = 12;

  const fullSlices = () => {
    const slices = [];
    if (!nextQ) {
      slices.push({ page: targetPage, col: qAnchor.col, yTop: qAnchor.y + qPadTop, yBottom: BOTTOM_CONTENT_Y });
      if (qAnchor.col === 'L' && ansAnchor?.col === 'R') {
        slices.push({ page: targetPage, col: 'R', yTop: TOP_CONTENT_Y, yBottom: BOTTOM_CONTENT_Y });
      }
      return slices;
    }
    if (nextQ.col === qAnchor.col) {
      slices.push({ page: targetPage, col: qAnchor.col, yTop: qAnchor.y + qPadTop, yBottom: nextQ.y + nextPadTop });
    } else {
      // Wraps from L to R
      slices.push({ page: targetPage, col: 'L', yTop: qAnchor.y + qPadTop, yBottom: BOTTOM_CONTENT_Y });
      if (nextQ.y < TOP_CONTENT_Y - 26) {
        slices.push({ page: targetPage, col: 'R', yTop: TOP_CONTENT_Y, yBottom: nextQ.y + nextPadTop });
      }
    }
    return slices;
  };

  if (part === 'full') {
    return { slices: fullSlices(), page: targetPage, layout };
  }

  if (part === 'question') {
    if (!ansAnchor) {
      // Fallback: show up to nextQ if same column, else cap height to avoid answer spill
      const slices = fullSlices();
      if (slices.length > 0 && slices[0].yTop - slices[0].yBottom > 280) {
        slices[0].yBottom = Math.max(BOTTOM_CONTENT_Y, slices[0].yTop - 250);
      }
      return { slices: slices.slice(0, 1), page: targetPage, layout };
    }
    if (ansAnchor.col === qAnchor.col) {
      return {
        slices: [{ page: targetPage, col: qAnchor.col, yTop: qAnchor.y + qPadTop, yBottom: ansAnchor.y + qBotPad }],
        page: targetPage,
        layout
      };
    }
    // Question ends at bottom of L, answer begins in R (maybe with options at top of R)
    const slices = [{ page: targetPage, col: 'L', yTop: qAnchor.y + qPadTop, yBottom: BOTTOM_CONTENT_Y }];
    if (ansAnchor.y < TOP_CONTENT_Y - 24) {
      slices.push({ page: targetPage, col: 'R', yTop: TOP_CONTENT_Y, yBottom: ansAnchor.y + qBotPad });
    }
    return { slices, page: targetPage, layout };
  }

  // part === 'answer'
  if (ansAnchor) {
    if (!nextQ) {
      return {
        slices: [{ page: targetPage, col: ansAnchor.col, yTop: ansAnchor.y + ansPadTop, yBottom: BOTTOM_CONTENT_Y }],
        page: targetPage,
        layout
      };
    }
    if (nextQ.col === ansAnchor.col) {
      return {
        slices: [{ page: targetPage, col: ansAnchor.col, yTop: ansAnchor.y + ansPadTop, yBottom: nextQ.y + nextPadTop }],
        page: targetPage,
        layout
      };
    }
    // Answer starts in L and continues at top of R until nextQ
    const slices = [{ page: targetPage, col: 'L', yTop: ansAnchor.y + ansPadTop, yBottom: BOTTOM_CONTENT_Y }];
    if (nextQ.y < TOP_CONTENT_Y - 24) {
      slices.push({ page: targetPage, col: 'R', yTop: TOP_CONTENT_Y, yBottom: nextQ.y + nextPadTop });
    }
    return { slices, page: targetPage, layout };
  }

  // Answer wrapped onto next page top! Check page + 1
  if (targetPage + 1 <= meta.defaultPages) {
    const nextLay = await getPageLayout(rootDir, vol, targetPage + 1);
    const firstNextQ = nextLay.qAnchors[0];
    const nextAns = nextLay.ansAnchors[0];
    if (nextAns && (!firstNextQ || orderIdx(nextAns.col, nextAns.y) < orderIdx(firstNextQ.col, firstNextQ.y))) {
      const yBot = firstNextQ && firstNextQ.col === nextAns.col ? firstNextQ.y + nextPadTop : BOTTOM_CONTENT_Y;
      return {
        slices: [{ page: targetPage + 1, col: nextAns.col, yTop: nextAns.y + ansPadTop, yBottom: yBot }],
        page: targetPage + 1,
        layout: nextLay
      };
    }
  }

  return { slices: null, page: targetPage, layout };
}

async function renderSliceWithGs({ pdfPath, pageNum, col, yTopPdf, yBottomPdf, outPath }) {
  const x0Pdf = col === 'L' ? LEFT_X0 : RIGHT_X0;
  const x1Pdf = col === 'L' ? LEFT_X1 : RIGHT_X1;
  const clampedTop = Math.min(TOP_CONTENT_Y + 8, Math.max(BOTTOM_CONTENT_Y + 18, yTopPdf));
  const clampedBot = Math.max(BOTTOM_CONTENT_Y - 4, Math.min(clampedTop - 18, yBottomPdf));
  const padX = 6;
  const padY = 4;
  const cropW = Math.max(60, (x1Pdf - x0Pdf) + padX * 2);
  const cropH = Math.max(24, (clampedTop - clampedBot) + padY * 2);
  const xShift = Math.max(0, x0Pdf - padX);
  const yShift = Math.max(0, clampedBot - padY);
  const pxW = Math.round((cropW * CROP_DPI) / 72);
  const pxH = Math.round((cropH * CROP_DPI) / 72);

  await execFileAsync('gs', [
    '-q', '-dNOPAUSE', '-dBATCH', '-dSAFER',
    '-sDEVICE=jpeg', `-dJPEGQ=${JPEG_Q + 2}`,
    `-r${CROP_DPI}`,
    `-g${pxW}x${pxH}`,
    `-dFirstPage=${pageNum}`, `-dLastPage=${pageNum}`,
    `-sOutputFile=${outPath}`,
    '-c', `<</Install {-${xShift.toFixed(1)} -${yShift.toFixed(1)} translate}>> setpagedevice`,
    '-f', pdfPath
  ]);
}

/**
 * Crops exact original PDF question, answer, or full block directly via Ghostscript JPEG
 * (1 subprocess for single-column blocks — matches PYQ cropper speed!).
 */
export async function renderYctCrop({ rootDir, vol: rawVol, page: rawPage, yctNumber: rawYct, part: rawPart = 'question' }) {
  const vol = normalizeVol(rawVol);
  const meta = VOL_FILES[vol];
  const pdfPath = await ensurePdfFile(rootDir, vol);
  const pageNum = Math.floor(Number(rawPage));
  const yctNumber = Math.floor(Number(rawYct));
  const part = ['question', 'answer', 'full'].includes(rawPart) ? rawPart : 'question';

  if (!Number.isFinite(pageNum) || pageNum < 1 || pageNum > meta.defaultPages) {
    const err = new Error(`Invalid page number (${rawPage}) for ${vol}.`);
    err.statusCode = 400;
    throw err;
  }
  if (!Number.isFinite(yctNumber) || yctNumber < 1) {
    const err = new Error('Valid yct question number is required.');
    err.statusCode = 400;
    throw err;
  }

  const outDir = path.join(rootDir, 'data', 'yct-crops', meta.slug);
  ensureDir(outDir);
  const outJpg = path.join(outDir, `p${pageNum}-q${yctNumber}-${part}.jpg`);
  const legacyWebp = path.join(outDir, `p${pageNum}-q${yctNumber}-${part}.webp`);

  if (fs.existsSync(outJpg) && fs.statSync(outJpg).size > 1000) {
    return { buffer: fs.readFileSync(outJpg), cached: true, contentType: 'image/jpeg', vol, page: pageNum, part, fallbackFullPage: false };
  }
  if (fs.existsSync(legacyWebp) && fs.statSync(legacyWebp).size > 1000) {
    return { buffer: fs.readFileSync(legacyWebp), cached: true, contentType: 'image/webp', vol, page: pageNum, part, fallbackFullPage: false };
  }

  let fallbackFullPage = false;

  await withLock(`crop:${vol}:${pageNum}:${yctNumber}:${part}`, async () => {
    if (fs.existsSync(outJpg) && fs.statSync(outJpg).size > 1000) return;

    const resolved = await resolveSlices({ rootDir, vol, startPage: pageNum, yctNumber, part });
    if (!resolved.slices || !resolved.slices.length) {
      fallbackFullPage = true;
      const fullRes = await renderYctPage({ rootDir, vol, page: resolved.page || pageNum });
      fs.copyFileSync(fullRes.filePath, outJpg);
      return;
    }

    if (resolved.slices.length === 1) {
      // Single ultra-fast Ghostscript clipped JPEG render — zero ImageMagick, zero PNG, zero WebP encode!
      const sl = resolved.slices[0];
      const tmpJpg = `${outJpg}.tmp.${process.pid}.${Date.now()}`;
      try {
        await renderSliceWithGs({
          pdfPath,
          pageNum: sl.page,
          col: sl.col,
          yTopPdf: sl.yTop,
          yBottomPdf: sl.yBottom,
          outPath: tmpJpg
        });
        fs.renameSync(tmpJpg, outJpg);
      } finally {
        try { if (fs.existsSync(tmpJpg)) fs.unlinkSync(tmpJpg); } catch {}
      }
      return;
    }

    // Multi-slice (column wrap L -> R): render JPEG slices directly with Ghostscript and append once
    const tmpFiles = [];
    const tmpOut = `${outJpg}.tmp.${process.pid}.${Date.now()}`;
    try {
      for (let i = 0; i < resolved.slices.length; i++) {
        const sl = resolved.slices[i];
        const tmpSlice = path.join(os.tmpdir(), `yct_slice_${meta.slug}_${pageNum}_${yctNumber}_${i}_${Date.now()}.jpg`);
        tmpFiles.push(tmpSlice);
        await renderSliceWithGs({
          pdfPath,
          pageNum: sl.page,
          col: sl.col,
          yTopPdf: sl.yTop,
          yBottomPdf: sl.yBottom,
          outPath: tmpSlice
        });
      }
      await execFileAsync('convert', [
        ...tmpFiles,
        '-background', 'white',
        '-gravity', 'west',
        '-append',
        '-quality', String(JPEG_Q),
        tmpOut
      ]);
      fs.renameSync(tmpOut, outJpg);
    } finally {
      for (const tf of tmpFiles) {
        try { if (fs.existsSync(tf)) fs.unlinkSync(tf); } catch {}
      }
      try { if (fs.existsSync(tmpOut)) fs.unlinkSync(tmpOut); } catch {}
    }
  });

  return { buffer: fs.readFileSync(outJpg), cached: false, contentType: 'image/jpeg', vol, page: pageNum, part, fallbackFullPage };
}
