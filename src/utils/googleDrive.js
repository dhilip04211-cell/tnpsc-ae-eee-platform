export const DEFAULT_DRIVE_FOLDER_ID = '1LvJtIbElYWJalgMa9ruSJMTUXSDEtMmp';
export const DEFAULT_DRIVE_FOLDER_URL = `https://drive.google.com/drive/folders/${DEFAULT_DRIVE_FOLDER_ID}`;

const DRIVE_API = 'https://www.googleapis.com/drive/v3';
const FOLDER_MIME = 'application/vnd.google-apps.folder';
const PDF_MIME = 'application/pdf';
const GDOC_MIME = 'application/vnd.google-apps.document';
const GSHEET_MIME = 'application/vnd.google-apps.spreadsheet';
const GSLIDES_MIME = 'application/vnd.google-apps.presentation';

const PDF_CACHE_DB = 'ae_eee_pdf_cache';
const PDF_CACHE_STORE = 'files';

export function extractDriveFolderId(input) {
  const trimmed = String(input || '').trim();
  if (!trimmed) return DEFAULT_DRIVE_FOLDER_ID;
  const folderMatch = trimmed.match(/\/folders\/([a-zA-Z0-9_-]+)/);
  if (folderMatch) return folderMatch[1];
  const idParamMatch = trimmed.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (idParamMatch) return idParamMatch[1];
  return trimmed.replace(/[^a-zA-Z0-9_-]/g, '');
}

export async function findBackupSpreadsheetByTitle(accessToken, title) {
  const safeTitle = String(title || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'");
  if (!safeTitle) return null;
  const q = `mimeType = '${GSHEET_MIME}' and name = '${safeTitle}' and trashed = false`;
  const qs = new URLSearchParams({
    q,
    fields: 'files(id,name,webViewLink,modifiedTime)',
    pageSize: '5',
    orderBy: 'modifiedTime desc'
  });
  const data = await fetchDriveJson(`${DRIVE_API}/files?${qs.toString()}`, accessToken);
  const file = data?.files?.[0];
  if (!file?.id) return null;
  return {
    spreadsheetId: file.id,
    spreadsheetUrl: file.webViewLink || `https://docs.google.com/spreadsheets/d/${file.id}/edit`,
    title: file.name || title,
    modifiedTime: file.modifiedTime || ''
  };
}

export function classifyStudyCategory(fileName = '', folderPath = '') {
  const combined = `${folderPath} ${fileName}`.toLowerCase();
  if (
    /\b(revis|quick|short\s*note|formula|cheat|summary|one\s*liner|last\s*minute|glance|flash|synopsis)\b/.test(
      combined
    )
  ) {
    return 'revision';
  }
  if (
    /\b(q\s*&\s*a|qa|question|answer|pyq|mcq|quiz|test|mock|bank|practice|solved|paper|2024|2025|2026|previous\s*year|prob|exercise)\b/.test(
      combined
    )
  ) {
    return 'qa';
  }
  if (/\b(note|theory|concept|chapter|unit|material|lecture|handbook|guide|study|book|syllabus)\b/.test(combined)) {
    return 'notes';
  }
  return 'notes';
}

export function isReadableFile(mimeType = '') {
  return (
    mimeType === PDF_MIME ||
    mimeType === GDOC_MIME ||
    mimeType === GSHEET_MIME ||
    mimeType === GSLIDES_MIME ||
    mimeType.startsWith('text/') ||
    mimeType === 'application/json'
  );
}

export function formatFileSize(bytes) {
  const num = Number(bytes || 0);
  if (!num) return '';
  if (num < 1024) return `${num} B`;
  if (num < 1024 * 1024) return `${(num / 1024).toFixed(0)} KB`;
  return `${(num / (1024 * 1024)).toFixed(1)} MB`;
}

export function createDriveError(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}

async function fetchDriveJson(url, accessToken) {
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` }
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    const msg = body?.error?.message || `Google Drive request failed (${res.status})`;
    throw createDriveError(res.status, msg);
  }
  return res.json();
}

async function listFolderChildren(accessToken, folderId) {
  const files = [];
  let pageToken = '';
  const query = `'${folderId}' in parents and trashed = false`;
  const fields =
    'nextPageToken,files(id,name,mimeType,size,modifiedTime,webViewLink,iconLink,parents,shortcutDetails)';

  do {
    const qs = new URLSearchParams({
      q: query,
      fields,
      pageSize: '200',
      orderBy: 'folder,name',
      includeItemsFromAllDrives: 'true',
      supportsAllDrives: 'true'
    });
    if (pageToken) qs.set('pageToken', pageToken);
    const data = await fetchDriveJson(`${DRIVE_API}/files?${qs.toString()}`, accessToken);
    files.push(...(data.files || []));
    pageToken = data.nextPageToken || '';
  } while (pageToken);

  return files;
}

export async function scanDriveFolderTree(accessToken, rootFolderId = DEFAULT_DRIVE_FOLDER_ID, onProgress) {
  const cleanRootId = extractDriveFolderId(rootFolderId);
  onProgress?.('Connecting to Google Drive folder...');

  const rootMeta = await fetchDriveJson(
    `${DRIVE_API}/files/${encodeURIComponent(cleanRootId)}?fields=id,name,mimeType,webViewLink&supportsAllDrives=true`,
    accessToken
  );

  if (rootMeta.mimeType !== FOLDER_MIME) {
    throw createDriveError(400, 'The specified Drive link is not a folder.');
  }

  const allFiles = [];
  const subjectMap = new Map();
  const visitedFolders = new Set();

  async function walk(folderId, subjectName, relativePath, depth) {
    if (depth > 5 || visitedFolders.has(folderId)) return;
    visitedFolders.add(folderId);

    const children = await listFolderChildren(accessToken, folderId);

    for (const item of children) {
      let effectiveId = item.id;
      let effectiveMime = item.mimeType;

      // Follow Drive shortcuts cleanly
      if (item.mimeType === 'application/vnd.google-apps.shortcut' && item.shortcutDetails) {
        effectiveId = item.shortcutDetails.targetId;
        effectiveMime = item.shortcutDetails.targetMimeType;
      }

      if (effectiveMime === FOLDER_MIME) {
        const nextSubject = depth === 0 ? item.name : subjectName;
        const nextPath = relativePath ? `${relativePath} / ${item.name}` : item.name;
        if (depth === 0 && !subjectMap.has(nextSubject)) {
          subjectMap.set(nextSubject, {
            id: effectiveId,
            name: nextSubject,
            fileCount: 0,
            notesCount: 0,
            qaCount: 0,
            revisionCount: 0,
            otherCount: 0
          });
        }
        onProgress?.(`Scanning ${nextPath}...`);
        await walk(effectiveId, nextSubject, nextPath, depth + 1);
      } else {
        const subj = subjectName || 'General';
        if (!subjectMap.has(subj)) {
          subjectMap.set(subj, {
            id: folderId,
            name: subj,
            fileCount: 0,
            notesCount: 0,
            qaCount: 0,
            revisionCount: 0,
            otherCount: 0
          });
        }

        const category = classifyStudyCategory(item.name, relativePath);
        const sEntry = subjectMap.get(subj);
        sEntry.fileCount += 1;
        if (category === 'notes') sEntry.notesCount += 1;
        else if (category === 'qa') sEntry.qaCount += 1;
        else if (category === 'revision') sEntry.revisionCount += 1;
        else sEntry.otherCount += 1;

        allFiles.push({
          id: effectiveId,
          originalId: item.id,
          name: item.name,
          mimeType: effectiveMime,
          size: Number(item.size || 0),
          modifiedTime: item.modifiedTime || '',
          webViewLink: item.webViewLink || `https://drive.google.com/file/d/${effectiveId}/view`,
          subject: subj,
          folderPath: relativePath || rootMeta.name,
          category,
          readable: isReadableFile(effectiveMime)
        });
      }
    }
  }

  await walk(cleanRootId, '', '', 0);

  const subjects = Array.from(subjectMap.values()).sort((a, b) =>
    a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' })
  );
  allFiles.sort((a, b) => {
    const sCmp = a.subject.localeCompare(b.subject, undefined, { numeric: true, sensitivity: 'base' });
    if (sCmp !== 0) return sCmp;
    return a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' });
  });

  return {
    rootFolder: {
      id: rootMeta.id,
      name: rootMeta.name,
      webViewLink: rootMeta.webViewLink || `https://drive.google.com/drive/folders/${rootMeta.id}`
    },
    subjects,
    files: allFiles,
    scannedAt: new Date().toISOString()
  };
}

export async function downloadDriveFileContent(accessToken, file) {
  const mime = file.mimeType || '';
  const id = encodeURIComponent(file.id);

  // Google Docs -> plain text for built-in reader
  if (mime === GDOC_MIME) {
    const res = await fetch(`${DRIVE_API}/files/${id}/export?mimeType=text%2Fplain`, {
      headers: { Authorization: `Bearer ${accessToken}` }
    });
    if (!res.ok) throw createDriveError(res.status, `Failed to export document (${res.status})`);
    const text = await res.text();
    return { kind: 'text', text, mimeType: 'text/plain' };
  }

  // Google Sheets -> CSV text preview
  if (mime === GSHEET_MIME) {
    const res = await fetch(`${DRIVE_API}/files/${id}/export?mimeType=text%2Fcsv`, {
      headers: { Authorization: `Bearer ${accessToken}` }
    });
    if (!res.ok) throw createDriveError(res.status, `Failed to export spreadsheet (${res.status})`);
    const text = await res.text();
    return { kind: 'csv', text, mimeType: 'text/csv' };
  }

  // Google Slides -> PDF for built-in PDF viewer
  if (mime === GSLIDES_MIME) {
    const res = await fetch(`${DRIVE_API}/files/${id}/export?mimeType=application%2Fpdf`, {
      headers: { Authorization: `Bearer ${accessToken}` }
    });
    if (!res.ok) throw createDriveError(res.status, `Failed to export slides (${res.status})`);
    const blob = await res.blob();
    return { kind: 'pdf', blob, mimeType: PDF_MIME };
  }

  // Raw PDF or binary/text file
  const res = await fetch(`${DRIVE_API}/files/${id}?alt=media&supportsAllDrives=true`, {
    headers: { Authorization: `Bearer ${accessToken}` }
  });
  if (!res.ok) throw createDriveError(res.status, `Failed to load file (${res.status})`);

  if (mime.startsWith('text/') || mime === 'application/json') {
    const text = await res.text();
    return { kind: 'text', text, mimeType: mime };
  }

  const blob = await res.blob();
  const effectivePdf = mime === PDF_MIME || file.name.toLowerCase().endsWith('.pdf');
  return { kind: effectivePdf ? 'pdf' : 'binary', blob, mimeType: mime || blob.type };
}

function openPdfCacheDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      return resolve(null);
    }
    const req = indexedDB.open(PDF_CACHE_DB, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(PDF_CACHE_STORE)) {
        db.createObjectStore(PDF_CACHE_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function getCachedDriveFile(fileId) {
  try {
    const db = await openPdfCacheDb();
    if (!db) return null;
    return await new Promise((resolve) => {
      const tx = db.transaction(PDF_CACHE_STORE, 'readonly');
      const req = tx.objectStore(PDF_CACHE_STORE).get(fileId);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

export async function putCachedDriveFile(fileId, payload) {
  try {
    const db = await openPdfCacheDb();
    if (!db) return;
    await new Promise((resolve) => {
      const tx = db.transaction(PDF_CACHE_STORE, 'readwrite');
      tx.objectStore(PDF_CACHE_STORE).put(
        { ...payload, cachedAt: Date.now() },
        fileId
      );
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // Ignore cache write errors on constrained storage
  }
}

export async function removeCachedDriveFile(fileId) {
  try {
    const db = await openPdfCacheDb();
    if (!db) return;
    await new Promise((resolve) => {
      const tx = db.transaction(PDF_CACHE_STORE, 'readwrite');
      tx.objectStore(PDF_CACHE_STORE).delete(fileId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // Ignore
  }
}
