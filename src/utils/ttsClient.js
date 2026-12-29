// Client-side TTS helper with memory + IndexedDB WAV caching.
// Calls server-side POST /api/tts (native clear Tamil / Thanglish / English voice)
// and rejects cleanly when unavailable (e.g., static Vercel deployment) so caller can fall back.
import { getApiBase, isApiAvailable } from './runtimeEnv';

const DB_NAME = 'ae_eee_tts_cache_v1';
const STORE_NAME = 'clips';
const memCache = new Map(); // cacheKey -> objectUrl

function openCacheDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') return reject(new Error('No IndexedDB'));
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function getCachedBlob(key) {
  try {
    const db = await openCacheDb();
    return await new Promise(resolve => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(key);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

async function putCachedBlob(key, blob) {
  try {
    const db = await openCacheDb();
    await new Promise(resolve => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(blob, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // Ignore cache write errors
  }
}

function makeClipKey({ text, language, voice }) {
  const snippet = String(text || '').trim();
  let hash = 0;
  for (let i = 0; i < snippet.length; i++) {
    hash = (hash * 31 + snippet.charCodeAt(i)) | 0;
  }
  return `v2-bold|${language}|${voice}|${snippet.length}|${hash}`;
}

export async function checkServerTtsAvailable() {
  if (!isApiAvailable()) return false;
  try {
    const res = await fetch(`${getApiBase()}/tts/status`, { cache: 'no-store' });
    if (!res.ok) return false;
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) return false;
    const data = await res.json();
    return Boolean(data?.available);
  } catch {
    return false;
  }
}

export async function fetchTtsAudioUrl({ text, language = 'tamil', voice = 'Fenrir', signal }) {
  const cleanText = String(text || '').replace(/\s+/g, ' ').trim();
  if (!cleanText) throw new Error('Empty narration text');

  const key = makeClipKey({ text: cleanText, language, voice });
  if (memCache.has(key)) {
    return { url: memCache.get(key), cached: true };
  }

  const stored = await getCachedBlob(key);
  if (stored instanceof Blob && stored.size > 200) {
    const url = URL.createObjectURL(stored);
    memCache.set(key, url);
    return { url, cached: true };
  }

  const res = await fetch(`${getApiBase()}/tts`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text: cleanText, language, voice }),
    signal
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`TTS HTTP ${res.status}: ${errText.slice(0, 120)}`);
  }

  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('audio')) {
    throw new Error('TTS returned non-audio response');
  }

  const blob = await res.blob();
  if (!blob || blob.size < 200) {
    throw new Error('TTS returned empty audio clip');
  }

  await putCachedBlob(key, blob);
  const url = URL.createObjectURL(blob);
  memCache.set(key, url);
  return { url, cached: false };
}
