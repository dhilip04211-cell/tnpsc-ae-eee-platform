import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const VERIFY_CACHE_TTL_MS = 5 * 60 * 1000;
const verifyCache = new Map();

function loadFirebaseApiKey(rootDir) {
  try {
    const cfgPath = path.join(rootDir, 'firebase-applet-config.json');
    if (!fs.existsSync(cfgPath)) return '';
    const cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
    return String(cfg.apiKey || '').trim();
  } catch {
    return '';
  }
}

function getBackupDir(rootDir) {
  const dir = path.join(rootDir, 'data', 'account-backups');
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  return dir;
}

function uidToFilename(uid) {
  const hash = crypto.createHash('sha256').update(String(uid)).digest('hex');
  return `${hash}.json`;
}

/**
 * Verifies a Firebase Auth ID token against Identity Toolkit accounts:lookup.
 * Returns { uid, email, displayName, photoUrl } or throws with statusCode 401.
 */
export async function verifyFirebaseIdToken({ rootDir, authHeader }) {
  const match = String(authHeader || '').match(/^Bearer\s+(.+)$/i);
  const idToken = match ? match[1].trim() : '';
  if (!idToken || idToken.length < 40) {
    const err = new Error('Missing or invalid authorization token.');
    err.statusCode = 401;
    throw err;
  }

  const tokenHash = crypto.createHash('sha256').update(idToken).digest('hex');
  const cached = verifyCache.get(tokenHash);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.user;
  }

  const apiKey = loadFirebaseApiKey(rootDir);
  if (!apiKey) {
    const err = new Error('Firebase configuration missing on server.');
    err.statusCode = 500;
    throw err;
  }

  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken })
    }
  );

  if (!res.ok) {
    const err = new Error('Authentication token expired or invalid. Please sign in again.');
    err.statusCode = 401;
    throw err;
  }

  const data = await res.json().catch(() => ({}));
  const record = data?.users?.[0];
  if (!record?.localId) {
    const err = new Error('Could not verify Google account identity.');
    err.statusCode = 401;
    throw err;
  }

  const user = {
    uid: String(record.localId),
    email: String(record.email || ''),
    displayName: String(record.displayName || ''),
    photoUrl: String(record.photoUrl || '')
  };

  verifyCache.set(tokenHash, { user, expiresAt: Date.now() + VERIFY_CACHE_TTL_MS });
  // Prune cache occasionally
  if (verifyCache.size > 500) {
    const now = Date.now();
    for (const [k, v] of verifyCache.entries()) {
      if (v.expiresAt <= now) verifyCache.delete(k);
    }
  }

  return user;
}

export function getAccountBackup({ rootDir, uid }) {
  const filePath = path.join(getBackupDir(rootDir), uidToFilename(uid));
  if (!fs.existsSync(filePath)) {
    return null;
  }
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch {
    return null;
  }
}

export function saveAccountBackup({ rootDir, user, snapshot }) {
  if (!user?.uid) {
    const err = new Error('Verified user identity is required.');
    err.statusCode = 401;
    throw err;
  }
  if (!snapshot || typeof snapshot !== 'object') {
    const err = new Error('Valid backup snapshot object is required.');
    err.statusCode = 400;
    throw err;
  }

  const updatedAt = new Date().toISOString();
  const payload = {
    uid: user.uid,
    email: user.email,
    displayName: user.displayName,
    updatedAt,
    snapshot
  };

  const filePath = path.join(getBackupDir(rootDir), uidToFilename(user.uid));
  const tmpPath = `${filePath}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(payload), 'utf8');
  fs.renameSync(tmpPath, filePath);

  return {
    ok: true,
    uid: user.uid,
    email: user.email,
    updatedAt
  };
}
