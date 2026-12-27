const SHEETS_API = 'https://sheets.googleapis.com/v4/spreadsheets';
const CHUNK_SIZE = 40000;

export const SHEET_TABS = {
  AccountProfile: ['UID', 'Email', 'Display Name', 'Spreadsheet Title', 'Last Backed Up At', 'YCT Qs Done', 'YCT Notes Read', 'Videos Watched', 'Drive Notes', 'Bookmarks'],
  Catalog: ['Subject', 'Category', 'File Name', 'File ID', 'Folder Path', 'MIME Type', 'Size Bytes', 'Drive URL', 'Last Scanned'],
  ReadingProgress: ['File ID', 'Subject', 'Category', 'File Name', 'Last Page', 'Total Pages', 'Percent', 'Status', 'Time Seconds', 'Last Read At'],
  Notes: ['Note ID', 'Target Type', 'Target ID', 'Subject', 'Page', 'Title', 'Content', 'Updated At'],
  Attempts: ['Timestamp', 'Question Kind', 'Question ID', 'Selected Option', 'Correct Option', 'Is Correct', 'Mode', 'Time Seconds'],
  Bookmarks: ['Item Type', 'Item ID', 'Label', 'Subject', 'Note', 'Created At'],
  YctProgress: ['Question ID', 'Selected Option', 'Correct Option', 'Is Correct', 'Topic Slug', 'Unit Number', 'Timestamp', 'Bookmarked'],
  YctNotes: ['PDF Page', 'Read', 'Bookmarked'],
  VideoProgress: ['Key', 'Type', 'Value', 'Updated At'],
  LocalState: ['Key', 'Chunk Index', 'Value JSON', 'Updated At']
};

export function getAccountBackupSheetTitle(emailOrUid = '') {
  const clean = String(emailOrUid || '').trim() || 'Account';
  return `AE EEE Study Hub Backup — ${clean}`;
}

export function extractSpreadsheetId(input) {
  const trimmed = String(input || '').trim();
  if (!trimmed) return '';
  const match = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9_-]+)/);
  if (match) return match[1];
  return trimmed.replace(/[^a-zA-Z0-9_-]/g, '');
}

function createSheetsError(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}

async function fetchSheetsJson(url, accessToken, options = {}) {
  const res = await fetch(url, {
    ...options,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      ...(options.headers || {})
    }
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    const msg = body?.error?.message || `Google Sheets request failed (${res.status})`;
    throw createSheetsError(res.status, msg);
  }
  return res.json();
}

export async function getSpreadsheetMeta(accessToken, spreadsheetId) {
  const id = encodeURIComponent(spreadsheetId);
  return fetchSheetsJson(
    `${SHEETS_API}/${id}?fields=spreadsheetId,spreadsheetUrl,properties.title,sheets.properties(sheetId,title)`,
    accessToken
  );
}

export async function ensureSheetTabs(accessToken, spreadsheetId) {
  const meta = await getSpreadsheetMeta(accessToken, spreadsheetId);
  const existingTitles = new Set((meta.sheets || []).map((s) => s.properties.title));
  const missing = Object.keys(SHEET_TABS).filter((name) => !existingTitles.has(name));

  if (missing.length > 0) {
    await fetchSheetsJson(`${SHEETS_API}/${encodeURIComponent(spreadsheetId)}:batchUpdate`, accessToken, {
      method: 'POST',
      body: JSON.stringify({
        requests: missing.map((title) => ({
          addSheet: { properties: { title } }
        }))
      })
    });
  }

  return meta;
}

export async function createSyncSpreadsheet(accessToken, title = 'AE EEE Study Hub — Sync Sheet') {
  const created = await fetchSheetsJson(SHEETS_API, accessToken, {
    method: 'POST',
    body: JSON.stringify({
      properties: { title },
      sheets: Object.keys(SHEET_TABS).map((tabTitle) => ({
        properties: { title: tabTitle }
      }))
    })
  });

  const spreadsheetId = created.spreadsheetId;
  const headerData = Object.entries(SHEET_TABS).map(([tab, cols]) => ({
    range: `'${tab}'!A1`,
    values: [cols]
  }));

  await fetchSheetsJson(
    `${SHEETS_API}/${encodeURIComponent(spreadsheetId)}/values:batchUpdate`,
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify({
        valueInputOption: 'RAW',
        data: headerData
      })
    }
  );

  return {
    spreadsheetId,
    spreadsheetUrl: created.spreadsheetUrl || `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`,
    title: created.properties?.title || title
  };
}

async function replaceTabRows(accessToken, spreadsheetId, tabName, rows) {
  const header = SHEET_TABS[tabName];
  const encodedRange = encodeURIComponent(`'${tabName}'!A:Z`);
  await fetchSheetsJson(
    `${SHEETS_API}/${encodeURIComponent(spreadsheetId)}/values/${encodedRange}:clear`,
    accessToken,
    { method: 'POST', body: '{}' }
  );

  const values = [header, ...rows];
  await fetchSheetsJson(
    `${SHEETS_API}/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(`'${tabName}'!A1`)}?valueInputOption=RAW`,
    accessToken,
    {
      method: 'PUT',
      body: JSON.stringify({ values })
    }
  );
}

function chunkJsonEntries(entries) {
  const rows = [];
  const nowIso = new Date().toISOString();
  for (const [key, obj] of Object.entries(entries)) {
    const serialized = JSON.stringify(obj ?? null);
    if (serialized.length <= CHUNK_SIZE) {
      rows.push([key, '0', serialized, nowIso]);
    } else {
      for (let i = 0; i < serialized.length; i += CHUNK_SIZE) {
        rows.push([key, String(Math.floor(i / CHUNK_SIZE)), serialized.slice(i, i + CHUNK_SIZE), nowIso]);
      }
    }
  }
  return rows;
}

function buildYctProgressRows(yctProgress) {
  const answers = yctProgress?.answers || {};
  const bookmarks = yctProgress?.bookmarks || {};
  const ids = new Set([...Object.keys(answers), ...Object.keys(bookmarks)]);
  const rows = [];
  for (const id of ids) {
    const a = answers[id];
    rows.push([
      id,
      a?.selected || '',
      a?.correct || '',
      a ? String(Boolean(a.isCorrect)) : '',
      a?.topicSlug || '',
      a?.unitNumber != null ? String(a.unitNumber) : '',
      a?.ts ? new Date(a.ts).toISOString() : '',
      bookmarks[id] ? 'true' : 'false'
    ]);
  }
  return rows.slice(-4000);
}

function buildYctNotesRows(yctNotesProgress) {
  const readPages = yctNotesProgress?.readPages || {};
  const bookmarks = yctNotesProgress?.bookmarks || {};
  const pages = Array.from(new Set([...Object.keys(readPages), ...Object.keys(bookmarks)])).sort(
    (a, b) => Number(a) - Number(b)
  );
  return pages.map((pg) => [pg, readPages[pg] ? 'true' : 'false', bookmarks[pg] ? 'true' : 'false']);
}

function buildVideoProgressRows(videoProgress) {
  const rows = [];
  const nowIso = new Date().toISOString();
  for (const [k, v] of Object.entries(videoProgress?.watchedScenes || {})) {
    rows.push([k, 'watched_scene', String(v), nowIso]);
  }
  for (const [k, v] of Object.entries(videoProgress?.completedLessons || {})) {
    rows.push([k, 'completed_lesson', String(v), nowIso]);
  }
  if (videoProgress?.lastLessonSlug) {
    rows.push(['lastLessonSlug', 'resume', String(videoProgress.lastLessonSlug), nowIso]);
    rows.push(['lastSceneIdx', 'resume', String(videoProgress.lastSceneIdx || 0), nowIso]);
  }
  return rows;
}

function buildProfileRows({ account = null, spreadsheetTitle = '', syncedAt, yctProgress, yctNotesProgress, videoProgress, extraVideoProgress, notes, bookmarks }) {
  const yctDone = Object.keys(yctProgress?.answers || {}).length;
  const notesRead = Object.keys(yctNotesProgress?.readPages || {}).length;
  const videosWatched =
    Object.keys(videoProgress?.watchedScenes || {}).length +
    Object.keys(extraVideoProgress?.watchedScenes || {}).length;
  return [[
    account?.uid || '',
    account?.email || '',
    account?.displayName || '',
    spreadsheetTitle || '',
    syncedAt,
    String(yctDone),
    String(notesRead),
    String(videosWatched),
    String((notes || []).length),
    String((bookmarks || []).length)
  ]];
}

export async function pushFullStateToSheet(accessToken, spreadsheetId, payload) {
  await ensureSheetTabs(accessToken, spreadsheetId);
  const syncedAt = new Date().toISOString();

  const {
    account = null,
    spreadsheetTitle = '',
    catalog = null,
    readingProgress = {},
    notes = [],
    bookmarks = [],
    attempts = [],
    localSyllabusState = null,
    yctProgress = { answers: {}, bookmarks: {} },
    yctNotesProgress = { readPages: {}, bookmarks: {} },
    videoProgress = { watchedScenes: {}, completedLessons: {}, lastLessonSlug: '', lastSceneIdx: 0 },
    extraVideoProgress = { watchedScenes: {}, completedLessons: {} },
    mistakes = { items: {} },
    goals = { dailyTarget: 25, examDate: '', log: {} },
    theme = 'light'
  } = payload;

  const catalogRows = (catalog?.files || []).map((f) => [
    f.subject || '',
    f.category || '',
    f.name || '',
    f.id || '',
    f.folderPath || '',
    f.mimeType || '',
    String(f.size || 0),
    f.webViewLink || '',
    catalog?.scannedAt || syncedAt
  ]);

  const progressRows = Object.entries(readingProgress).map(([fileId, p]) => [
    fileId,
    p.subject || '',
    p.category || '',
    p.fileName || '',
    String(p.lastPage || 1),
    String(p.totalPages || 0),
    String(p.percent || 0),
    p.status || 'reading',
    String(p.timeSeconds || 0),
    p.lastReadAt || ''
  ]);

  const noteRows = notes.map((n) => [
    n.id || '',
    n.targetType || 'file',
    n.targetId || '',
    n.subject || '',
    n.page != null ? String(n.page) : '',
    n.title || '',
    n.content || '',
    n.updatedAt || ''
  ]);

  const bookmarkRows = bookmarks.map((b) => [
    b.itemType || '',
    String(b.itemId || ''),
    b.label || '',
    b.subject || '',
    b.note || '',
    b.createdAt || ''
  ]);

  const attemptRows = attempts.slice(-1000).map((a) => [
    a.attempted_at || a.timestamp || '',
    a.question_kind || a.questionKind || '',
    String(a.question_id ?? a.questionId ?? ''),
    a.selected_option || a.selectedOption || '',
    a.correct_option || a.correctOption || '',
    String(Boolean(a.is_correct ?? a.isCorrect)),
    a.practice_mode || a.mode || '',
    String(a.time_spent_seconds || a.timeSeconds || 0)
  ]);

  const profileRows = buildProfileRows({
    account,
    spreadsheetTitle,
    syncedAt,
    yctProgress,
    yctNotesProgress,
    videoProgress,
    extraVideoProgress,
    notes,
    bookmarks
  });

  const stateRows = chunkJsonEntries({
    account_uid: account?.uid || '',
    account_email: account?.email || '',
    backup_updated_at: syncedAt,
    theme,
    drive_folder_id: catalog?.rootFolder?.id || '',
    drive_catalog_meta: catalog
      ? {
          rootFolder: catalog.rootFolder,
          subjects: catalog.subjects,
          scannedAt: catalog.scannedAt
        }
      : null,
    reading_progress: readingProgress,
    notes,
    bookmarks,
    syllabus_local_state: localSyllabusState,
    yct_progress: yctProgress,
    yct_notes_progress: yctNotesProgress,
    video_progress: videoProgress,
    extra_video_progress: extraVideoProgress,
    mistakes,
    goals
  });

  await Promise.all([
    replaceTabRows(accessToken, spreadsheetId, 'AccountProfile', profileRows),
    replaceTabRows(accessToken, spreadsheetId, 'Catalog', catalogRows),
    replaceTabRows(accessToken, spreadsheetId, 'ReadingProgress', progressRows),
    replaceTabRows(accessToken, spreadsheetId, 'Notes', noteRows),
    replaceTabRows(accessToken, spreadsheetId, 'Bookmarks', bookmarkRows),
    replaceTabRows(accessToken, spreadsheetId, 'Attempts', attemptRows),
    replaceTabRows(accessToken, spreadsheetId, 'YctProgress', buildYctProgressRows(yctProgress)),
    replaceTabRows(accessToken, spreadsheetId, 'YctNotes', buildYctNotesRows(yctNotesProgress)),
    replaceTabRows(accessToken, spreadsheetId, 'VideoProgress', buildVideoProgressRows(videoProgress)),
    replaceTabRows(accessToken, spreadsheetId, 'LocalState', stateRows)
  ]);

  return { syncedAt };
}

export async function pushIncrementalTabsToSheet(accessToken, spreadsheetId, payload) {
  await ensureSheetTabs(accessToken, spreadsheetId);
  const syncedAt = new Date().toISOString();
  const {
    account = null,
    spreadsheetTitle = '',
    readingProgress,
    notes,
    bookmarks,
    attempts,
    localSyllabusState,
    yctProgress,
    yctNotesProgress,
    videoProgress,
    extraVideoProgress,
    mistakes,
    goals,
    theme = 'light',
    catalog
  } = payload;

  const jobs = [];

  if (readingProgress !== undefined) {
    const progressRows = Object.entries(readingProgress).map(([fileId, p]) => [
      fileId,
      p.subject || '',
      p.category || '',
      p.fileName || '',
      String(p.lastPage || 1),
      String(p.totalPages || 0),
      String(p.percent || 0),
      p.status || 'reading',
      String(p.timeSeconds || 0),
      p.lastReadAt || ''
    ]);
    jobs.push(replaceTabRows(accessToken, spreadsheetId, 'ReadingProgress', progressRows));
  }

  if (notes !== undefined) {
    const noteRows = notes.map((n) => [
      n.id || '',
      n.targetType || 'file',
      n.targetId || '',
      n.subject || '',
      n.page != null ? String(n.page) : '',
      n.title || '',
      n.content || '',
      n.updatedAt || ''
    ]);
    jobs.push(replaceTabRows(accessToken, spreadsheetId, 'Notes', noteRows));
  }

  if (bookmarks !== undefined) {
    const bookmarkRows = bookmarks.map((b) => [
      b.itemType || '',
      String(b.itemId || ''),
      b.label || '',
      b.subject || '',
      b.note || '',
      b.createdAt || ''
    ]);
    jobs.push(replaceTabRows(accessToken, spreadsheetId, 'Bookmarks', bookmarkRows));
  }

  if (attempts !== undefined) {
    const attemptRows = attempts.slice(-1000).map((a) => [
      a.attempted_at || a.timestamp || '',
      a.question_kind || a.questionKind || '',
      String(a.question_id ?? a.questionId ?? ''),
      a.selected_option || a.selectedOption || '',
      a.correct_option || a.correctOption || '',
      String(Boolean(a.is_correct ?? a.isCorrect)),
      a.practice_mode || a.mode || '',
      String(a.time_spent_seconds || a.timeSeconds || 0)
    ]);
    jobs.push(replaceTabRows(accessToken, spreadsheetId, 'Attempts', attemptRows));
  }

  if (yctProgress !== undefined) {
    jobs.push(replaceTabRows(accessToken, spreadsheetId, 'YctProgress', buildYctProgressRows(yctProgress)));
  }

  if (yctNotesProgress !== undefined) {
    jobs.push(replaceTabRows(accessToken, spreadsheetId, 'YctNotes', buildYctNotesRows(yctNotesProgress)));
  }

  if (videoProgress !== undefined) {
    jobs.push(replaceTabRows(accessToken, spreadsheetId, 'VideoProgress', buildVideoProgressRows(videoProgress)));
  }

  // Always update AccountProfile + LocalState snapshot so any device restores the complete state
  jobs.push(
    replaceTabRows(
      accessToken,
      spreadsheetId,
      'AccountProfile',
      buildProfileRows({
        account,
        spreadsheetTitle,
        syncedAt,
        yctProgress,
        yctNotesProgress,
        videoProgress,
        extraVideoProgress,
        notes,
        bookmarks
      })
    )
  );

  const stateRows = chunkJsonEntries({
    account_uid: account?.uid || '',
    account_email: account?.email || '',
    backup_updated_at: syncedAt,
    theme,
    drive_folder_id: catalog?.rootFolder?.id || '',
    reading_progress: readingProgress || {},
    notes: notes || [],
    bookmarks: bookmarks || [],
    syllabus_local_state: localSyllabusState ?? null,
    yct_progress: yctProgress || { answers: {}, bookmarks: {} },
    yct_notes_progress: yctNotesProgress || { readPages: {}, bookmarks: {} },
    video_progress: videoProgress || { watchedScenes: {}, completedLessons: {}, lastLessonSlug: '', lastSceneIdx: 0 },
    extra_video_progress: extraVideoProgress || { watchedScenes: {}, completedLessons: {} },
    mistakes: mistakes || { items: {} },
    goals: goals || { dailyTarget: 25, examDate: '', log: {} }
  });
  jobs.push(replaceTabRows(accessToken, spreadsheetId, 'LocalState', stateRows));

  await Promise.all(jobs);
  return { syncedAt };
}

export async function pullStateFromSheet(accessToken, spreadsheetId) {
  const meta = await getSpreadsheetMeta(accessToken, spreadsheetId);
  const existingTitles = new Set((meta.sheets || []).map((s) => s.properties.title));

  const tabsToRead = Object.keys(SHEET_TABS).filter((t) => existingTitles.has(t));
  if (tabsToRead.length === 0) {
    return {
      readingProgress: {},
      notes: [],
      bookmarks: [],
      localSyllabusState: null,
      yctProgress: { answers: {}, bookmarks: {} },
      yctNotesProgress: { readPages: {}, bookmarks: {} },
      videoProgress: { watchedScenes: {}, completedLessons: {}, lastLessonSlug: '', lastSceneIdx: 0 },
      updatedAt: null
    };
  }

  const qs = new URLSearchParams();
  tabsToRead.forEach((tab) => qs.append('ranges', `'${tab}'!A1:Z5000`));

  const data = await fetchSheetsJson(
    `${SHEETS_API}/${encodeURIComponent(spreadsheetId)}/values:batchGet?${qs.toString()}`,
    accessToken
  );

  const byTab = {};
  (data.valueRanges || []).forEach((vr, idx) => {
    const tabName = tabsToRead[idx];
    const rows = vr.values || [];
    byTab[tabName] = rows.slice(1);
  });

  const stateChunks = new Map();
  for (const row of byTab.LocalState || []) {
    const [key, chunkIdx, val] = row;
    if (!key) continue;
    if (!stateChunks.has(key)) stateChunks.set(key, []);
    stateChunks.get(key).push({ idx: Number(chunkIdx || 0), val: val || '' });
  }
  const reconstructed = {};
  for (const [key, chunks] of stateChunks.entries()) {
    chunks.sort((a, b) => a.idx - b.idx);
    const joined = chunks.map((c) => c.val).join('');
    try {
      reconstructed[key] = JSON.parse(joined);
    } catch {
      // Ignore malformed chunk
    }
  }

  const readingProgress = {};
  for (const r of byTab.ReadingProgress || []) {
    const [fileId, subject, category, fileName, lastPage, totalPages, percent, status, timeSeconds, lastReadAt] = r;
    if (!fileId) continue;
    readingProgress[fileId] = {
      subject: subject || '',
      category: category || '',
      fileName: fileName || '',
      lastPage: Number(lastPage || 1),
      totalPages: Number(totalPages || 0),
      percent: Number(percent || 0),
      status: status || 'reading',
      timeSeconds: Number(timeSeconds || 0),
      lastReadAt: lastReadAt || ''
    };
  }

  const notes = (byTab.Notes || [])
    .filter((r) => r[0])
    .map((r) => ({
      id: r[0],
      targetType: r[1] || 'file',
      targetId: r[2] || '',
      subject: r[3] || '',
      page: r[4] ? Number(r[4]) : null,
      title: r[5] || '',
      content: r[6] || '',
      updatedAt: r[7] || ''
    }));

  const bookmarks = (byTab.Bookmarks || [])
    .filter((r) => r[0] && r[1])
    .map((r) => ({
      itemType: r[0],
      itemId: r[1],
      label: r[2] || '',
      subject: r[3] || '',
      note: r[4] || '',
      createdAt: r[5] || ''
    }));

  // Rebuild YCT progress & notes from reconstructed snapshot (with tab fallback)
  let yctProgress = reconstructed.yct_progress;
  if (!yctProgress && byTab.YctProgress?.length) {
    const answers = {};
    const bm = {};
    for (const r of byTab.YctProgress) {
      const [qid, selected, correct, isCorrect, topicSlug, unitNum, ts, bookmarked] = r;
      if (!qid) continue;
      if (selected) {
        answers[qid] = {
          selected,
          correct,
          isCorrect: String(isCorrect) === 'true',
          topicSlug: topicSlug || '',
          unitNumber: unitNum ? Number(unitNum) : null,
          ts: ts ? new Date(ts).getTime() : Date.now()
        };
      }
      if (String(bookmarked) === 'true') bm[qid] = true;
    }
    yctProgress = { answers, bookmarks: bm };
  }

  let yctNotesProgress = reconstructed.yct_notes_progress;
  if (!yctNotesProgress && byTab.YctNotes?.length) {
    const readPages = {};
    const bm = {};
    for (const r of byTab.YctNotes) {
      const [pg, isRead, isBm] = r;
      if (!pg) continue;
      if (String(isRead) === 'true') readPages[pg] = true;
      if (String(isBm) === 'true') bm[pg] = true;
    }
    yctNotesProgress = { readPages, bookmarks: bm };
  }

  const videoProgress = reconstructed.video_progress || {
    watchedScenes: {},
    completedLessons: {},
    lastLessonSlug: '',
    lastSceneIdx: 0
  };

  return {
    spreadsheetTitle: meta.properties?.title || 'Google Sheet',
    updatedAt: reconstructed.backup_updated_at || null,
    theme: reconstructed.theme || null,
    readingProgress:
      Object.keys(readingProgress).length > 0
        ? readingProgress
        : reconstructed.reading_progress || {},
    notes: notes.length > 0 ? notes : reconstructed.notes || [],
    bookmarks: bookmarks.length > 0 ? bookmarks : reconstructed.bookmarks || [],
    localSyllabusState: reconstructed.syllabus_local_state || null,
    yctProgress: yctProgress || { answers: {}, bookmarks: {} },
    yctNotesProgress: yctNotesProgress || { readPages: {}, bookmarks: {} },
    videoProgress,
    extraVideoProgress: reconstructed.extra_video_progress || { watchedScenes: {}, completedLessons: {} },
    mistakes: reconstructed.mistakes || { items: {} },
    goals: reconstructed.goals || { dailyTarget: 25, examDate: '', log: {} }
  };
}
