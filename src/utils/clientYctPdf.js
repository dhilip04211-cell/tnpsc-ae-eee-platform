import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

const DRIVE_API = 'https://www.googleapis.com/drive/v3';

export const YCT_VOL_DRIVE_FILES = {
  'Vol-I': {
    driveFileId: '1--sEfKOr6IlIF32cNueNNTnz6CBGVZaO',
    defaultPages: 1296
  },
  'Vol-II': {
    driveFileId: '1gFi-yhQ1mdPn9B_lErdRfOrn4vkcGHKY',
    defaultPages: 1328
  }
};

// Same verified 2-column layout geometry as server/yctPdf.js (612 x 792 pt US Letter)
const COL_SPLIT_X = 306;
const TOP_CONTENT_Y = 744;
const BOTTOM_CONTENT_Y = 62;
const LEFT_X0 = 58;
const LEFT_X1 = 306;
const RIGHT_X0 = 304;
const RIGHT_X1 = 556;
const RENDER_SCALE = 2.0; // ~144 DPI crisp text & diagrams

const docCache = new Map(); // vol -> { token, promise }
const layoutCache = new Map(); // `${vol}:${page}` -> layout
const pageCanvasCache = new Map(); // `${vol}:${page}` -> HTMLCanvasElement (LRU max 8)
const pageUrlCache = new Map(); // `${vol}:${page}` -> blobUrl (LRU max 24)
const cropUrlCache = new Map(); // `${vol}:${page}:${yct}:${part}` -> blobUrl (LRU max 80)
const inFlight = new Map();

function normalizeVol(vol) {
  const s = String(vol || '').trim().toLowerCase();
  if (s === 'vol-ii' || s === 'vol2' || s === 'ii' || s === '2') return 'Vol-II';
  return 'Vol-I';
}

function lruSet(map, key, val, max, onEvict) {
  if (map.has(key)) map.delete(key);
  map.set(key, val);
  while (map.size > max) {
    const oldestKey = map.keys().next().value;
    const oldestVal = map.get(oldestKey);
    map.delete(oldestKey);
    if (onEvict) onEvict(oldestVal);
  }
}

async function withLock(key, fn) {
  if (inFlight.has(key)) return inFlight.get(key);
  const p = Promise.resolve().then(fn).finally(() => inFlight.delete(key));
  inFlight.set(key, p);
  return p;
}

function makeAuthError(message) {
  const err = new Error(message || 'Connect Google Drive to load live PDF crops.');
  err.code = 'NEED_DRIVE_AUTH';
  return err;
}

function isDriveAuthErr(err) {
  const status = Number(err?.status || 0);
  const msg = String(err?.message || '');
  return (
    err?.code === 'NEED_DRIVE_AUTH' ||
    status === 401 ||
    status === 403 ||
    /\b401\b|\b403\b|Invalid Credentials|unauthorized/i.test(msg)
  );
}

async function getPdfDoc(vol, accessToken) {
  if (!accessToken) {
    throw makeAuthError('Tap "Connect Drive" once to crop directly from your Google Drive PDF.');
  }
  const meta = YCT_VOL_DRIVE_FILES[vol];
  const cached = docCache.get(vol);
  if (cached && cached.token === accessToken) {
    return cached.promise;
  }

  const url = `${DRIVE_API}/files/${encodeURIComponent(meta.driveFileId)}?alt=media&supportsAllDrives=true`;
  const loadingTask = pdfjsLib.getDocument({
    url,
    httpHeaders: {
      Authorization: `Bearer ${accessToken}`
    },
    rangeChunkSize: 65536,
    disableAutoFetch: true,
    disableStream: true,
    verbosity: 0
  });

  const promise = loadingTask.promise.catch((err) => {
    docCache.delete(vol);
    if (isDriveAuthErr(err)) {
      throw makeAuthError('Google Drive session expired (~1 hr). Tap "Reconnect Drive" to load live crops.');
    }
    throw err;
  });

  docCache.set(vol, { token: accessToken, promise });
  return promise;
}

async function getPageLayout(vol, pageNum, accessToken) {
  const memKey = `${vol}:${pageNum}`;
  if (layoutCache.has(memKey)) return layoutCache.get(memKey);

  const doc = await getPdfDoc(vol, accessToken);
  if (pageNum < 1 || pageNum > doc.numPages) {
    throw new Error(`Page ${pageNum} out of range for ${vol}.`);
  }

  const page = await doc.getPage(pageNum);
  const vp = page.getViewport({ scale: 1 });
  const tc = await page.getTextContent();

  const qAnchors = [];
  const ansAnchors = [];

  for (const it of tc.items) {
    const s = String(it.str || '').trim();
    if (!s) continue;
    const x = Number(it.transform?.[4] || 0);
    const y = Number(it.transform?.[5] || 0);
    if (y < BOTTOM_CONTENT_Y - 10 || y > TOP_CONTENT_Y + 20) continue;

    const col = x < COL_SPLIT_X ? 'L' : 'R';

    const qm = s.match(/^(\d{1,4})\.$/);
    if (qm && ((col === 'L' && x >= 60 && x <= 96) || (col === 'R' && x >= 298 && x <= 336))) {
      qAnchors.push({ num: Number(qm[1]), col, x: +x.toFixed(1), y: +y.toFixed(1) });
    }

    if (/^Ans\.?\s*[:(]/i.test(s) && ((col === 'L' && x >= 60 && x <= 115) || (col === 'R' && x >= 298 && x <= 355))) {
      ansAnchors.push({ col, x: +x.toFixed(1), y: +y.toFixed(1) });
    }
  }

  const sortOrder = (a, b) => {
    if (a.col !== b.col) return a.col === 'L' ? -1 : 1;
    return b.y - a.y;
  };
  qAnchors.sort(sortOrder);
  ansAnchors.sort(sortOrder);

  const dedupQ = [];
  for (const q of qAnchors) {
    const prev = dedupQ[dedupQ.length - 1];
    if (prev && prev.col === q.col && Math.abs(prev.y - q.y) < 4 && prev.num === q.num) continue;
    dedupQ.push(q);
  }

  const layout = {
    page: pageNum,
    width: vp.width,
    height: vp.height,
    qAnchors: dedupQ,
    ansAnchors
  };
  lruSet(layoutCache, memKey, layout, 40);
  return layout;
}

async function renderPageCanvas(vol, pageNum, accessToken) {
  const key = `${vol}:${pageNum}`;
  if (pageCanvasCache.has(key)) {
    const c = pageCanvasCache.get(key);
    lruSet(pageCanvasCache, key, c, 8);
    return c;
  }

  return withLock(`client-canvas:${key}`, async () => {
    if (pageCanvasCache.has(key)) return pageCanvasCache.get(key);
    const doc = await getPdfDoc(vol, accessToken);
    const page = await doc.getPage(pageNum);
    const viewport = page.getViewport({ scale: RENDER_SCALE });
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(viewport.width);
    canvas.height = Math.ceil(viewport.height);
    const ctx = canvas.getContext('2d', { alpha: false });
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvasContext: ctx, viewport }).promise;
    lruSet(pageCanvasCache, key, canvas, 8);
    return canvas;
  });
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

async function resolveSlices({ vol, startPage, yctNumber, part, accessToken }) {
  const meta = YCT_VOL_DRIVE_FILES[vol];
  let layout = await getPageLayout(vol, startPage, accessToken);
  let targetPage = startPage;
  let qIdx = layout.qAnchors.findIndex((q) => q.num === yctNumber);

  if (qIdx === -1) {
    for (const delta of [1, -1]) {
      const p = startPage + delta;
      if (p < 1 || p > meta.defaultPages) continue;
      const alt = await getPageLayout(vol, p, accessToken);
      const ai = alt.qAnchors.findIndex((q) => q.num === yctNumber);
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

  const ansAnchor =
    layout.ansAnchors.find((a) => {
      const pos = orderIdx(a.col, a.y);
      return pos > qPos && pos < nextQPos;
    }) || null;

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
      slices.push({ page: targetPage, col: 'L', yTop: qAnchor.y + qPadTop, yBottom: BOTTOM_CONTENT_Y });
      if (nextQ.y < TOP_CONTENT_Y - 26) {
        slices.push({ page: targetPage, col: 'R', yTop: TOP_CONTENT_Y, yBottom: nextQ.y + nextPadTop });
      }
    }
    return slices;
  };

  if (part === 'full') return { slices: fullSlices(), page: targetPage, layout };

  if (part === 'question') {
    if (!ansAnchor) {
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
    const slices = [{ page: targetPage, col: 'L', yTop: ansAnchor.y + ansPadTop, yBottom: BOTTOM_CONTENT_Y }];
    if (nextQ.y < TOP_CONTENT_Y - 24) {
      slices.push({ page: targetPage, col: 'R', yTop: TOP_CONTENT_Y, yBottom: nextQ.y + nextPadTop });
    }
    return { slices, page: targetPage, layout };
  }

  if (targetPage + 1 <= meta.defaultPages) {
    const nextLay = await getPageLayout(vol, targetPage + 1, accessToken);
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

function canvasToBlobUrl(canvas) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          try {
            resolve(canvas.toDataURL('image/png'));
          } catch (e) {
            reject(e);
          }
          return;
        }
        resolve(URL.createObjectURL(blob));
      },
      'image/webp',
      0.86
    );
  });
}

function trimCanvasWhitespace(sourceCanvas, padX = 16, padY = 12) {
  const w = sourceCanvas.width;
  const h = sourceCanvas.height;
  const ctx = sourceCanvas.getContext('2d');
  const img = ctx.getImageData(0, 0, w, h).data;

  let top = 0;
  let bottom = h - 1;
  const isRowBlank = (y) => {
    const rowOff = y * w * 4;
    for (let x = 0; x < w; x += 3) {
      const i = rowOff + x * 4;
      if (img[i] < 245 || img[i + 1] < 245 || img[i + 2] < 245) return false;
    }
    return true;
  };

  while (top < h - 20 && isRowBlank(top)) top += 2;
  while (bottom > top + 20 && isRowBlank(bottom)) bottom -= 2;

  const cropH = Math.max(24, bottom - top + 1);
  const out = document.createElement('canvas');
  out.width = w + padX * 2;
  out.height = cropH + padY * 2;
  const outCtx = out.getContext('2d', { alpha: false });
  outCtx.fillStyle = '#ffffff';
  outCtx.fillRect(0, 0, out.width, out.height);
  outCtx.drawImage(sourceCanvas, 0, top, w, cropH, padX, padY, w, cropH);
  return out;
}

/**
 * Renders a full YCT PDF page right inside the browser (via Drive API Range requests).
 */
export async function renderClientYctPage({ vol: rawVol, page: rawPage, accessToken }) {
  const vol = normalizeVol(rawVol);
  const pageNum = Math.floor(Number(rawPage));
  const key = `${vol}:${pageNum}`;
  if (pageUrlCache.has(key)) return pageUrlCache.get(key);

  return withLock(`client-page-url:${key}`, async () => {
    if (pageUrlCache.has(key)) return pageUrlCache.get(key);
    const canvas = await renderPageCanvas(vol, pageNum, accessToken);
    const blobUrl = await canvasToBlobUrl(canvas);
    lruSet(pageUrlCache, key, blobUrl, 24, (evicted) => {
      if (String(evicted).startsWith('blob:')) URL.revokeObjectURL(evicted);
    });
    return blobUrl;
  });
}

/**
 * Crops an exact YCT question/answer block right inside the browser on static hosts like Vercel.
 */
export async function renderClientYctCrop({
  vol: rawVol,
  page: rawPage,
  yctNumber: rawYct,
  part: rawPart = 'question',
  accessToken
}) {
  const vol = normalizeVol(rawVol);
  const pageNum = Math.floor(Number(rawPage));
  const yctNumber = Math.floor(Number(rawYct));
  const part = ['question', 'answer', 'full'].includes(rawPart) ? rawPart : 'question';
  const cacheKey = `${vol}:${pageNum}:${yctNumber}:${part}`;
  if (cropUrlCache.has(cacheKey)) return cropUrlCache.get(cacheKey);

  return withLock(`client-crop:${cacheKey}`, async () => {
    if (cropUrlCache.has(cacheKey)) return cropUrlCache.get(cacheKey);
    const resolved = await resolveSlices({ vol, startPage: pageNum, yctNumber, part, accessToken });

    if (!resolved.slices || !resolved.slices.length) {
      return renderClientYctPage({ vol, page: resolved.page || pageNum, accessToken });
    }

    const sliceCanvases = [];
    for (const sl of resolved.slices) {
      const pageCanvas = await renderPageCanvas(vol, sl.page, accessToken);
      const lay =
        sl.page === resolved.layout.page
          ? resolved.layout
          : await getPageLayout(vol, sl.page, accessToken);
      const geo = pdfBoxToPixelGeometry(lay, pageCanvas.height, pageCanvas.width, sl.col, sl.yTop, sl.yBottom);
      const sc = document.createElement('canvas');
      sc.width = Math.max(1, geo.w);
      sc.height = Math.max(1, geo.h);
      const sctx = sc.getContext('2d', { alpha: false });
      sctx.fillStyle = '#ffffff';
      sctx.fillRect(0, 0, sc.width, sc.height);
      sctx.drawImage(pageCanvas, geo.x, geo.y, geo.w, geo.h, 0, 0, geo.w, geo.h);
      sliceCanvases.push(sc);
    }

    let combined;
    if (sliceCanvases.length === 1) {
      combined = sliceCanvases[0];
    } else {
      const maxW = Math.max(...sliceCanvases.map((c) => c.width));
      const totalH = sliceCanvases.reduce((sum, c) => sum + c.height, 0);
      combined = document.createElement('canvas');
      combined.width = maxW;
      combined.height = totalH;
      const cctx = combined.getContext('2d', { alpha: false });
      cctx.fillStyle = '#ffffff';
      cctx.fillRect(0, 0, maxW, totalH);
      let yOff = 0;
      for (const sc of sliceCanvases) {
        cctx.drawImage(sc, 0, yOff);
        yOff += sc.height;
      }
    }

    const trimmed = trimCanvasWhitespace(combined);
    const blobUrl = await canvasToBlobUrl(trimmed);
    lruSet(cropUrlCache, cacheKey, blobUrl, 80, (evicted) => {
      if (String(evicted).startsWith('blob:')) URL.revokeObjectURL(evicted);
    });
    return blobUrl;
  });
}
