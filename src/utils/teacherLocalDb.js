/**
 * Lightweight browser IndexedDB store for Teacher Explanations, Follow-Up Doubts,
 * and AI Expected Questions (in English, Tamil + English, and pure Tamil).
 */
const DB_NAME = 'tnpsc_ae_teacher_db';
const DB_VERSION = 2;
const STORE_NAME = 'explanations';
const EXPECTED_STORE = 'expected';

let dbPromise = null;

function normalizeLang(lang) {
  const raw = String(lang || '').toLowerCase().trim();
  if (raw === 'ta' || raw === 'tamil') return 'ta';
  if (raw === 'ta-en' || raw === 'tanglish' || raw === 'ta+en') return 'ta-en';
  return 'en';
}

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
        if (!db.objectStoreNames.contains(EXPECTED_STORE)) {
          db.createObjectStore(EXPECTED_STORE, { keyPath: 'lookupKey' });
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
  const safeLang = normalizeLang(lang);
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
  const safeLang = normalizeLang(lang);
  const lookupKey = makeTeacherLookupKey(questionId, questionText, safeLang);
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.put({
        lookupKey,
        questionId: String(questionId || ''),
        lang: safeLang,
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

export async function getLocalExpectedEntry(questionId, questionText, lang) {
  const db = await openDb();
  if (!db || !db.objectStoreNames.contains(EXPECTED_STORE)) return null;
  const lookupKey = makeTeacherLookupKey(questionId, questionText, lang);
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(EXPECTED_STORE, 'readonly');
      const store = tx.objectStore(EXPECTED_STORE);
      const req = store.get(lookupKey);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function saveLocalExpectedEntry({
  questionId,
  questionText,
  lang,
  expectedKey = '',
  hasWorldLevelData = false,
  worldToRegionalNote = '',
  questions = [],
  savedAt = new Date().toISOString()
}) {
  const db = await openDb();
  if (!db || !db.objectStoreNames.contains(EXPECTED_STORE) || !Array.isArray(questions) || !questions.length) {
    return false;
  }
  const safeLang = normalizeLang(lang);
  const lookupKey = makeTeacherLookupKey(questionId, questionText, safeLang);
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(EXPECTED_STORE, 'readwrite');
      const store = tx.objectStore(EXPECTED_STORE);
      store.put({
        lookupKey,
        questionId: String(questionId || ''),
        lang: safeLang,
        expectedKey: String(expectedKey || ''),
        hasWorldLevelData: Boolean(hasWorldLevelData),
        worldToRegionalNote: String(worldToRegionalNote || ''),
        questions,
        savedAt
      });
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

export async function getAllLocalTeacherEntries() {
  const db = await openDb();
  if (!db || !db.objectStoreNames.contains(STORE_NAME)) return [];
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).getAll();
      req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
      req.onerror = () => resolve([]);
    } catch {
      resolve([]);
    }
  });
}

export async function getAllLocalExpectedEntries() {
  const db = await openDb();
  if (!db || !db.objectStoreNames.contains(EXPECTED_STORE)) return [];
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(EXPECTED_STORE, 'readonly');
      const req = tx.objectStore(EXPECTED_STORE).getAll();
      req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
      req.onerror = () => resolve([]);
    } catch {
      resolve([]);
    }
  });
}
