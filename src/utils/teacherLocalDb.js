/**
 * Lightweight browser IndexedDB store for Teacher Explanations & Follow-Up Doubts.
 * Works identically on Vercel (stateless serverless) and local/AI Studio deployments
 * so every generated explanation and doubt loads instantly with zero repeat Gemini calls.
 */
const DB_NAME = 'tnpsc_ae_teacher_db';
const DB_VERSION = 1;
const STORE_NAME = 'explanations';

let dbPromise = null;

function openDb() {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'lookupKey' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
  return dbPromise;
}

export function makeTeacherLookupKey(questionId, questionText, lang) {
  const safeLang = lang === 'ta-en' ? 'ta-en' : 'en';
  const idPart = String(questionId || '').trim().slice(0, 120);
  if (idPart) return `${safeLang}|id:${idPart}`;
  const qNorm = String(questionText || '').trim().toLowerCase().replace(/\s+/g, ' ').slice(0, 180);
  return `${safeLang}|q:${qNorm}`;
}

export async function getLocalTeacherEntry(questionId, questionText, lang) {
  const db = await openDb();
  if (!db) return null;
  const lookupKey = makeTeacherLookupKey(questionId, questionText, lang);
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(lookupKey);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function saveLocalTeacherEntry({
  questionId,
  questionText,
  lang,
  explanationKey,
  explanation,
  doubts = [],
  savedAt = new Date().toISOString()
}) {
  const db = await openDb();
  if (!db || !explanation) return;
  const lookupKey = makeTeacherLookupKey(questionId, questionText, lang);
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.put({
        lookupKey,
        questionId: String(questionId || ''),
        lang: lang === 'ta-en' ? 'ta-en' : 'en',
        explanationKey: String(explanationKey || ''),
        explanation,
        doubts: Array.isArray(doubts) ? doubts : [],
        savedAt
      });
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}
