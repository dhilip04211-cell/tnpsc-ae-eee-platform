import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc
} from 'firebase/firestore';
import { auth, db } from './googleAuth';
import {
  OperationType,
  handleFirestoreError,
  isOfflineOrUnavailableError
} from './firebaseBackup';
import {
  getAllLocalExpectedEntries,
  getAllLocalTeacherEntries,
  saveLocalExpectedEntry,
  saveLocalTeacherEntry
} from './teacherLocalDb';

const MAX_PAYLOAD_CHARS = 190000;
const MAX_SYNC_DOCS = 100;

function makeSafeDocId(kind, lookupKey) {
  const input = `${kind}:${String(lookupKey || '')}`;
  // Deterministic 32-bit FNV-1a pair for collision-resistant Firestore-safe doc ID
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193) >>> 0;
    h2 ^= ch + i;
    h2 = Math.imul(h2, 0x85ebca6b) >>> 0;
  }
  const prefix = kind === 'expected' ? 'exp' : 'tch';
  return `${prefix}_${h1.toString(16).padStart(8, '0')}_${h2.toString(16).padStart(8, '0')}`;
}

function normalizeLang(lang) {
  const raw = String(lang || '').toLowerCase().trim();
  if (raw === 'ta' || raw === 'tamil') return 'ta';
  if (raw === 'ta-en' || raw === 'tanglish' || raw === 'ta+en') return 'ta-en';
  return 'en';
}

function getEffectiveUid(explicitUid) {
  return String(explicitUid || auth.currentUser?.uid || '').trim();
}

async function upsertSingleTeacherDoc(uid, kind, entry) {
  const lookupKey = String(entry?.lookupKey || '').slice(0, 240);
  if (!uid || !lookupKey) return false;
  const payloadObj =
    kind === 'expected'
      ? {
          expectedKey: String(entry.expectedKey || ''),
          hasWorldLevelData: Boolean(entry.hasWorldLevelData),
          worldToRegionalNote: String(entry.worldToRegionalNote || ''),
          questions: Array.isArray(entry.questions) ? entry.questions : []
        }
      : {
          explanationKey: String(entry.explanationKey || ''),
          explanation: entry.explanation || null,
          doubts: Array.isArray(entry.doubts) ? entry.doubts : []
        };

  const payloadJson = JSON.stringify(payloadObj);
  if (payloadJson.length > MAX_PAYLOAD_CHARS) return false;

  const entryId = makeSafeDocId(kind, lookupKey);
  const path = `users/${uid}/teacherEntries/${entryId}`;
  const docRef = doc(db, 'users', uid, 'teacherEntries', entryId);
  const docFields = {
    lookupKey,
    kind,
    questionId: String(entry.questionId || '').slice(0, 140),
    lang: normalizeLang(entry.lang),
    payloadJson,
    savedAt: String(entry.savedAt || new Date().toISOString()).slice(0, 40)
  };

  try {
    const existingSnap = await getDoc(docRef);
    if (existingSnap.exists()) {
      await updateDoc(docRef, {
        ...docFields,
        updatedAt: serverTimestamp()
      });
    } else {
      await setDoc(docRef, {
        ownerId: uid,
        ...docFields,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    }
    return true;
  } catch (error) {
    if (isOfflineOrUnavailableError(error)) {
      return false;
    }
    handleFirestoreError(error, OperationType.WRITE, path);
    return false;
  }
}

export async function syncTeacherEntriesToCloud(explicitUid) {
  const uid = getEffectiveUid(explicitUid);
  if (!uid || !auth.currentUser?.emailVerified) {
    throw new Error('Sign in with a verified Google account to sync saved AI teacher notes.');
  }
  const [explanations, expected] = await Promise.all([
    getAllLocalTeacherEntries(),
    getAllLocalExpectedEntries()
  ]);

  const combined = [
    ...explanations.map((e) => ({ kind: 'explanation', entry: e })),
    ...expected.map((e) => ({ kind: 'expected', entry: e }))
  ]
    .sort((a, b) => String(b.entry?.savedAt || '').localeCompare(String(a.entry?.savedAt || '')))
    .slice(0, MAX_SYNC_DOCS);

  let uploaded = 0;
  for (const item of combined) {
    const ok = await upsertSingleTeacherDoc(uid, item.kind, item.entry);
    if (ok) uploaded += 1;
  }
  return { uploaded, totalLocal: explanations.length + expected.length };
}

export async function restoreTeacherEntriesFromCloud(explicitUid) {
  const uid = getEffectiveUid(explicitUid);
  if (!uid || !auth.currentUser?.emailVerified) {
    throw new Error('Sign in with a verified Google account to restore saved AI teacher notes.');
  }
  const colPath = `users/${uid}/teacherEntries`;
  let snap;
  try {
    const q = query(collection(db, 'users', uid, 'teacherEntries'), limit(MAX_SYNC_DOCS));
    snap = await getDocs(q);
  } catch (error) {
    if (isOfflineOrUnavailableError(error)) {
      throw new Error('Offline — reconnect to restore cloud AI teacher notes.');
    }
    handleFirestoreError(error, OperationType.LIST, colPath);
  }

  let restoredExplanations = 0;
  let restoredExpected = 0;

  for (const docSnap of snap?.docs || []) {
    const raw = docSnap.data();
    if (!raw?.payloadJson || !raw?.lookupKey) continue;
    let parsed;
    try {
      parsed = JSON.parse(raw.payloadJson);
    } catch {
      continue;
    }
    if (raw.kind === 'expected' && Array.isArray(parsed?.questions) && parsed.questions.length > 0) {
      await saveLocalExpectedEntry({
        questionId: raw.questionId || '',
        questionText: raw.lookupKey,
        lang: raw.lang || 'en',
        expectedKey: parsed.expectedKey || '',
        hasWorldLevelData: Boolean(parsed.hasWorldLevelData),
        worldToRegionalNote: parsed.worldToRegionalNote || '',
        questions: parsed.questions,
        savedAt: raw.savedAt || new Date().toISOString()
      });
      restoredExpected += 1;
    } else if (raw.kind === 'explanation' && parsed?.explanation) {
      await saveLocalTeacherEntry({
        questionId: raw.questionId || '',
        questionText: raw.lookupKey,
        lang: raw.lang || 'en',
        explanationKey: parsed.explanationKey || '',
        explanation: parsed.explanation,
        doubts: Array.isArray(parsed.doubts) ? parsed.doubts : [],
        savedAt: raw.savedAt || new Date().toISOString()
      });
      restoredExplanations += 1;
    }
  }

  return { restoredExplanations, restoredExpected };
}
