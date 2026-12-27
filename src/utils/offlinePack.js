const OFFLINE_CACHE_NAME = 'ae-eee-offline-pack-v1';

const CORE_URLS = [
  '/data/yct/index.json',
  '/data/yct-notes/index.json'
];

function extractAllNotePages(notesIdx) {
  const pages = new Set();
  for (const u of notesIdx?.units || []) {
    for (const ch of u?.chapters || []) {
      const start = Number(ch?.startPage || 0);
      const end = Number(ch?.endPage || 0);
      if (start > 0 && end >= start) {
        for (let p = start; p <= end; p += 1) pages.add(p);
      }
    }
    for (const p of u?.pages || []) {
      if (p) pages.add(Number(p));
    }
  }
  return Array.from(pages).sort((a, b) => a - b);
}

export async function getOfflinePackStatus() {
  if (typeof caches === 'undefined') return { supported: false, cachedCount: 0, notePagesCount: 0, estimatedFullMb: 18 };
  try {
    const cache = await caches.open(OFFLINE_CACHE_NAME);
    const keys = await cache.keys();
    const notePagesCount = keys.filter((req) => req.url.includes('/data/yct-notes/pages/')).length;
    return {
      supported: true,
      cachedCount: keys.length,
      notePagesCount,
      estimatedFullMb: 18
    };
  } catch {
    return { supported: false, cachedCount: 0, notePagesCount: 0, estimatedFullMb: 18 };
  }
}

export async function downloadOfflineStudyPack(onProgress = () => {}, options = {}) {
  const { includeAllNotes = false } = options;
  if (typeof caches === 'undefined') {
    throw new Error('Offline storage is not supported in this browser.');
  }

  const cache = await caches.open(OFFLINE_CACHE_NAME);
  const urls = [...CORE_URLS, '/api/topics-index'];

  try {
    const notesIdxRes = await fetch('/data/yct-notes/index.json');
    if (notesIdxRes.ok) {
      const notesIdx = await notesIdxRes.json();
      await cache.put('/data/yct-notes/index.json', notesIdxRes.clone());
      const tpl = notesIdx?.imagePathTemplate || '/data/yct-notes/pages/p-{page}.webp';
      const allPages = extractAllNotePages(notesIdx);
      const selected = includeAllNotes ? allPages : allPages.slice(0, 40);
      for (const p of selected) {
        urls.push(tpl.replace('{page}', String(p)));
      }
    }
  } catch {
    // ignore notes index error
  }

  const uniqueUrls = Array.from(new Set(urls));
  let done = 0;
  let failed = 0;

  // Fetch in small parallel batches of 6 for fast mobile downloads
  const batchSize = 6;
  for (let i = 0; i < uniqueUrls.length; i += batchSize) {
    const slice = uniqueUrls.slice(i, i + batchSize);
    await Promise.all(
      slice.map(async (u) => {
        try {
          const existing = await cache.match(u);
          if (!existing) {
            const res = await fetch(u);
            if (res.ok) await cache.put(u, res.clone());
            else failed += 1;
          }
        } catch {
          failed += 1;
        } finally {
          done += 1;
          onProgress({
            done,
            total: uniqueUrls.length,
            pct: Math.round((done / uniqueUrls.length) * 100)
          });
        }
      })
    );
  }

  const status = await getOfflinePackStatus();
  return {
    cachedCount: status.cachedCount || done - failed,
    notePagesCount: status.notePagesCount,
    total: uniqueUrls.length,
    failed
  };
}
