import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FolderOpen,
  FileText,
  FileQuestion,
  RotateCcw,
  Bookmark,
  BookmarkCheck,
  RefreshCw,
  ExternalLink,
  Search,
  CheckCircle2,
  Clock,
  FileSpreadsheet,
  UploadCloud,
  DownloadCloud,
  LogOut,
  Plus,
  Trash2,
  Edit3,
  Link2,
  Unlink,
  BookOpen,
  AlertCircle,
  StickyNote,
  FolderEdit,
  X
} from 'lucide-react';
import { useGoogleWorkspace } from '../context/GoogleWorkspaceContext';
import { GoogleConnectScreen } from '../components/GoogleSignInButton';
import ConfirmDialog from '../components/ConfirmDialog';
import { DEFAULT_DRIVE_FOLDER_URL, formatFileSize } from '../utils/googleDrive';

function formatRelativeTime(iso) {
  if (!iso) return 'Never';
  try {
    const diff = Date.now() - new Date(iso).getTime();
    if (diff < 60000) return 'Just now';
    if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
    if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
    return new Date(iso).toLocaleDateString();
  } catch {
    return 'Unknown';
  }
}

function getCategoryMeta(category) {
  if (category === 'qa') return { label: 'Q&A', className: 'cat-qa', icon: FileQuestion };
  if (category === 'revision') return { label: 'Revision', className: 'cat-rev', icon: RotateCcw };
  return { label: 'Notes', className: 'cat-notes', icon: FileText };
}

function getFileTypeLabel(mimeType = '', name = '') {
  if (mimeType === 'application/pdf' || name.toLowerCase().endsWith('.pdf')) return 'PDF';
  if (mimeType === 'application/vnd.google-apps.document') return 'Google Doc';
  if (mimeType === 'application/vnd.google-apps.spreadsheet') return 'Google Sheet';
  if (mimeType === 'application/vnd.google-apps.presentation') return 'Slides';
  if (mimeType.startsWith('text/')) return 'Text';
  return 'File';
}

export default function DriveLibraryPage() {
  const {
    user,
    isSignedIn,
    isAuthenticated,
    needsSheetRefresh,
    serverBackedUpAt,
    pendingSheetSync,
    isCheckingAuth,
    isLoggingIn,
    authNotice,
    store,
    syncStatus,
    syncError,
    scanStatus,
    scanProgress,
    scanError,
    signIn,
    refreshSheetAuth,
    signOut,
    scanFolder,
    createSheet,
    linkSheet,
    disconnectSheet,
    toggleAutoSync,
    syncAllToSheet,
    restoreFromSheet,
    toggleDriveBookmark,
    toggleDriveRevision,
    saveNote,
    deleteNote
  } = useGoogleWorkspace();

  const [selectedSubject, setSelectedSubject] = useState('ALL');
  const [activeTab, setActiveTab] = useState('all'); // all | notes | qa | revision | my-notes
  const [statusFilter, setStatusFilter] = useState('all'); // all | unread | reading | completed | bookmarked
  const [searchQuery, setSearchQuery] = useState('');

  const [showFolderModal, setShowFolderModal] = useState(false);
  const [folderInput, setFolderInput] = useState('');
  const [sheetInput, setSheetInput] = useState('');
  const [showLinkSheet, setShowLinkSheet] = useState(false);
  const [showCreateSheet, setShowCreateSheet] = useState(false);
  const [newSheetTitle, setNewSheetTitle] = useState('AE EEE Study Hub — Sync Sheet');
  const [actionToast, setActionToast] = useState({ type: '', text: '' });

  // Note editor state
  const [noteFormOpen, setNoteFormOpen] = useState(false);
  const [editingNoteId, setEditingNoteId] = useState(null);
  const [noteTitle, setNoteTitle] = useState('');
  const [noteSubject, setNoteSubject] = useState('General');
  const [noteContent, setNoteContent] = useState('');
  const [noteTargetId, setNoteTargetId] = useState('');

  // Confirm modal state
  const [confirmState, setConfirmState] = useState({
    open: false,
    title: '',
    description: '',
    details: [],
    confirmLabel: 'Confirm',
    variant: 'primary',
    action: null
  });
  const [confirmBusy, setConfirmBusy] = useState(false);

  const showToast = (text, type = 'success') => {
    setActionToast({ text, type });
    setTimeout(() => {
      setActionToast((prev) => (prev.text === text ? { type: '', text: '' } : prev));
    }, 3800);
  };

  const openConfirm = (cfg) => {
    setConfirmState({ ...cfg, open: true });
  };

  const runConfirmedAction = async () => {
    if (!confirmState.action) return;
    setConfirmBusy(true);
    try {
      await confirmState.action();
      setConfirmState((prev) => ({ ...prev, open: false, action: null }));
    } catch (err) {
      showToast(err?.message || 'Action failed.', 'error');
    } finally {
      setConfirmBusy(false);
    }
  };

  const catalog = store.catalog;
  const files = catalog?.files || [];
  const subjects = catalog?.subjects || [];
  const readingProgress = store.readingProgress || {};
  const bookmarkSet = useMemo(
    () => new Set((store.driveBookmarks || []).map((b) => b.itemId)),
    [store.driveBookmarks]
  );
  const revisionSet = useMemo(() => new Set(store.driveRevision || []), [store.driveRevision]);

  const summaryStats = useMemo(() => {
    let completed = 0;
    let reading = 0;
    for (const f of files) {
      const p = readingProgress[f.id];
      if (p?.status === 'completed') completed += 1;
      else if (p && (p.percent > 0 || p.lastPage > 1)) reading += 1;
    }
    return {
      totalFiles: files.length,
      completed,
      reading,
      notesCount: (store.notes || []).length,
      bookmarksCount: bookmarkSet.size
    };
  }, [files, readingProgress, store.notes, bookmarkSet]);

  const filteredFiles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return files.filter((f) => {
      if (selectedSubject !== 'ALL' && f.subject !== selectedSubject) return false;
      if (activeTab !== 'all' && activeTab !== 'my-notes' && f.category !== activeTab) return false;
      if (q) {
        const hay = `${f.name} ${f.subject} ${f.folderPath}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      const p = readingProgress[f.id];
      if (statusFilter === 'unread' && p && (p.status === 'completed' || p.percent > 0)) return false;
      if (statusFilter === 'reading' && (!p || p.status === 'completed' || p.percent === 0)) return false;
      if (statusFilter === 'completed' && p?.status !== 'completed') return false;
      if (statusFilter === 'bookmarked' && !bookmarkSet.has(f.id)) return false;
      return true;
    });
  }, [files, selectedSubject, activeTab, searchQuery, statusFilter, readingProgress, bookmarkSet]);

  const filteredNotes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return (store.notes || []).filter((n) => {
      if (selectedSubject !== 'ALL' && n.subject !== selectedSubject) return false;
      if (!q) return true;
      return `${n.title} ${n.content} ${n.subject}`.toLowerCase().includes(q);
    });
  }, [store.notes, selectedSubject, searchQuery]);

  if (isCheckingAuth || !isSignedIn) {
    return (
      <GoogleConnectScreen
        checking={isCheckingAuth}
        loading={isLoggingIn}
        notice={authNotice}
        onSignIn={signIn}
      />
    );
  }

  const openNewNote = () => {
    setEditingNoteId(null);
    setNoteTitle('');
    setNoteSubject(selectedSubject === 'ALL' ? (subjects[0]?.name || 'General') : selectedSubject);
    setNoteContent('');
    setNoteTargetId('');
    setNoteFormOpen(true);
  };

  const openEditNote = (note) => {
    setEditingNoteId(note.id);
    setNoteTitle(note.title || '');
    setNoteSubject(note.subject || 'General');
    setNoteContent(note.content || '');
    setNoteTargetId(note.targetId || '');
    setNoteFormOpen(true);
  };

  const handleSaveNote = (e) => {
    e.preventDefault();
    if (!noteContent.trim() && !noteTitle.trim()) return;
    saveNote({
      id: editingNoteId || undefined,
      targetType: noteTargetId ? 'file' : 'standalone',
      targetId: noteTargetId,
      subject: noteSubject,
      title: noteTitle,
      content: noteContent
    });
    setNoteFormOpen(false);
    setEditingNoteId(null);
    showToast(editingNoteId ? 'Note updated & queued for Sheets sync.' : 'Note saved locally & queued for Sheets sync.');
  };

  const handleChangeFolderSubmit = async (e) => {
    e.preventDefault();
    if (!folderInput.trim()) return;
    setShowFolderModal(false);
    await scanFolder(folderInput.trim());
    setSelectedSubject('ALL');
    showToast('Drive folder refreshed.');
  };

  const handleCreateSheetConfirm = () => {
    openConfirm({
      title: 'Create Google Sync Sheet?',
      description:
        'A new spreadsheet will be created in your Google Drive with 6 tabs and populated with your current study data.',
      details: [
        `Sheet title: ${newSheetTitle.trim() || 'AE EEE Study Hub — Sync Sheet'}`,
        'Tabs: Catalog, ReadingProgress, Notes, Attempts, Bookmarks, LocalState',
        `Includes ${files.length} Drive files, ${summaryStats.notesCount} notes, and local syllabus progress`
      ],
      confirmLabel: 'Create & Sync Sheet',
      action: async () => {
        await createSheet(newSheetTitle);
        setShowCreateSheet(false);
        showToast('Google Sheet created and synced successfully.');
      }
    });
  };

  const handleLinkSheetConfirm = () => {
    if (!sheetInput.trim()) return;
    openConfirm({
      title: 'Link Existing Google Sheet?',
      description:
        'The app will connect to this spreadsheet and ensure the required study tabs exist. No existing rows will be deleted until you choose Sync or Restore.',
      details: [
        `Target: ${sheetInput.trim()}`,
        'Ensures tabs: Catalog, ReadingProgress, Notes, Attempts, Bookmarks, LocalState'
      ],
      confirmLabel: 'Link Sheet',
      action: async () => {
        await linkSheet(sheetInput.trim());
        setShowLinkSheet(false);
        setSheetInput('');
        showToast('Google Sheet linked. You can now Sync or Restore.');
      }
    });
  };

  const handlePushAllConfirm = () => {
    openConfirm({
      title: 'Overwrite Google Sheet with Local Data?',
      description:
        'This replaces the contents of all 6 tabs in your linked Google Sheet with your current Drive catalog, reading progress, notes, bookmarks, attempts, and syllabus state.',
      details: [
        `Sheet: ${store.spreadsheetTitle || store.spreadsheetId}`,
        `${files.length} catalog files, ${Object.keys(readingProgress).length} read records, ${summaryStats.notesCount} notes`
      ],
      confirmLabel: 'Sync All to Sheet',
      action: async () => {
        await syncAllToSheet();
        showToast('All local reads, writes, and progress synced to Google Sheets.');
      }
    });
  };

  const handleRestoreConfirm = () => {
    openConfirm({
      title: 'Restore Study Data from Google Sheet?',
      description:
        'This will overwrite your local reading progress, notes, Drive bookmarks, and saved syllabus progress on this device with the snapshot stored in your Google Sheet.',
      details: [
        `Source Sheet: ${store.spreadsheetTitle || store.spreadsheetId}`,
        'Use this when switching devices or recovering saved history.'
      ],
      confirmLabel: 'Restore from Sheet',
      variant: 'danger',
      action: async () => {
        await restoreFromSheet();
        showToast('Study progress and notes restored from Google Sheets.');
      }
    });
  };

  const handleDisconnectConfirm = () => {
    openConfirm({
      title: 'Disconnect Google Sheet?',
      description:
        'Your spreadsheet stays safely in Google Drive, but this app will stop auto-syncing to it until you link or create a sheet again.',
      confirmLabel: 'Disconnect',
      variant: 'danger',
      action: async () => {
        disconnectSheet();
        showToast('Sheet disconnected. Local data kept safely.');
      }
    });
  };

  const syncBadgeLabel =
    syncStatus === 'syncing'
      ? 'Syncing…'
      : syncStatus === 'synced'
        ? 'Sheet Live Backed Up'
        : syncStatus === 'server_saved'
          ? 'Saved (Cloud + Local)'
          : syncStatus === 'needs_refresh'
            ? 'Refresh Sheet Token'
            : syncStatus === 'error'
              ? 'Sync Error'
              : store.spreadsheetId
                ? 'Ready'
                : 'Auto-Setting Up';

  return (
    <div className="library-page">
      {actionToast.text && (
        <div className={`inline-toast ${actionToast.type === 'error' ? 'toast-error' : 'toast-success'}`}>
          <span>{actionToast.text}</span>
          <button
            type="button"
            className="toast-close"
            onClick={() => setActionToast({ type: '', text: '' })}
            aria-label="Dismiss notification"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {/* Header */}
      <section className="library-header-card">
        <div className="library-header-main">
          <div className="library-eyebrow">
            <FolderOpen size={15} />
            <span>GOOGLE DRIVE STUDY LIBRARY</span>
          </div>
          <h1>{catalog?.rootFolder?.name || 'Subject Notes, Q&A & Revision PDFs'}</h1>
          <div className="library-meta-row">
            <span>
              Signed in as <strong>{user?.email || user?.displayName || 'Google User'}</strong>
            </span>
            {catalog?.scannedAt && (
              <span>Last scanned: {formatRelativeTime(catalog.scannedAt)}</span>
            )}
            <a
              href={catalog?.rootFolder?.webViewLink || DEFAULT_DRIVE_FOLDER_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-ext-link"
            >
              Open in Drive <ExternalLink size={13} />
            </a>
          </div>
        </div>

        <div className="library-header-actions">
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => (isAuthenticated ? scanFolder() : refreshSheetAuth())}
            disabled={scanStatus === 'scanning' || isLoggingIn}
          >
            <RefreshCw size={15} className={scanStatus === 'scanning' || isLoggingIn ? 'spin-icon' : ''} />
            <span>
              {scanStatus === 'scanning'
                ? 'Scanning...'
                : isAuthenticated
                  ? 'Refresh Folder'
                  : 'Refresh Drive Access'}
            </span>
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => {
              setFolderInput(store.folderId || '');
              setShowFolderModal((v) => !v);
            }}
          >
            <FolderEdit size={15} />
            <span>Change Folder</span>
          </button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={signOut}>
            <LogOut size={15} />
            <span>Sign Out</span>
          </button>
        </div>
      </section>

      {showFolderModal && (
        <form className="inline-config-card" onSubmit={handleChangeFolderSubmit}>
          <div className="inline-config-row">
            <input
              type="text"
              className="text-input"
              value={folderInput}
              onChange={(e) => setFolderInput(e.target.value)}
              placeholder="Paste Google Drive folder URL or Folder ID"
            />
            <button type="submit" className="btn btn-primary btn-sm" disabled={scanStatus === 'scanning'}>
              Scan Folder
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setShowFolderModal(false)}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {scanStatus === 'scanning' && (
        <div className="scan-banner">
          <RefreshCw size={17} className="spin-icon" />
          <span>{scanProgress || 'Scanning Drive folders and PDFs...'}</span>
        </div>
      )}

      {scanError && (
        <div className="gconnect-alert alert-error mb-16">
          <AlertCircle size={18} />
          <span>{scanError}</span>
        </div>
      )}

      {/* Google Sheets Sync Panel */}
      <section className="sheets-panel">
        <div className="sheets-panel-top">
          <div className="sheets-title-group">
            <span className="sheets-icon-wrap">
              <FileSpreadsheet size={20} />
            </span>
            <div>
              <div className="sheets-title-line">
                <h3>Google Sheets Cloud Sync</h3>
                <span className={`sync-pill sync-${syncStatus}`}>{syncBadgeLabel}</span>
              </div>
              {store.spreadsheetId ? (
                <div className="sheets-sub">
                  <a href={store.spreadsheetUrl} target="_blank" rel="noreferrer" className="inline-ext-link">
                    {store.spreadsheetTitle || 'Study Sync Sheet'} <ExternalLink size={12} />
                  </a>
                  <span> · Sheet synced: {formatRelativeTime(store.lastSyncedAt)}</span>
                  {serverBackedUpAt && (
                    <span> · Auto-saved: {formatRelativeTime(serverBackedUpAt)}</span>
                  )}
                </div>
              ) : (
                <p className="sheets-sub">
                  Each Google account automatically gets its own unique live backup sheet (AE EEE Study Hub Backup — {user?.email || 'account'}).
                </p>
              )}
            </div>
          </div>

          {needsSheetRefresh && (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={refreshSheetAuth}
              disabled={isLoggingIn}
            >
              <RefreshCw size={14} className={isLoggingIn ? 'spin-icon' : ''} />
              <span>{pendingSheetSync ? 'Resume Live Sheet Sync' : 'Refresh Sheet Sync'}</span>
            </button>
          )}

          {store.spreadsheetId && (
            <label className="auto-sync-toggle">
              <input
                type="checkbox"
                checked={store.autoSyncEnabled}
                onChange={toggleAutoSync}
              />
              <span>Auto-sync changes</span>
            </label>
          )}
        </div>

        {syncError && (
          <div className="gconnect-alert alert-error mt-12">
            <AlertCircle size={16} />
            <span>{syncError}</span>
          </div>
        )}

        <div className="sheets-actions-row">
          {!store.spreadsheetId ? (
            <>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => {
                  setShowCreateSheet((v) => !v);
                  setShowLinkSheet(false);
                }}
              >
                <Plus size={15} />
                <span>Create Sync Sheet</span>
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  setShowLinkSheet((v) => !v);
                  setShowCreateSheet(false);
                }}
              >
                <Link2 size={15} />
                <span>Link Existing Sheet</span>
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={handlePushAllConfirm}
                disabled={syncStatus === 'syncing'}
              >
                <UploadCloud size={15} />
                <span>Sync All to Sheet</span>
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleRestoreConfirm}
                disabled={syncStatus === 'syncing'}
              >
                <DownloadCloud size={15} />
                <span>Restore from Sheet</span>
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleDisconnectConfirm}
              >
                <Unlink size={15} />
                <span>Disconnect</span>
              </button>
            </>
          )}
        </div>

        {showCreateSheet && !store.spreadsheetId && (
          <div className="inline-config-row mt-12">
            <input
              type="text"
              className="text-input"
              value={newSheetTitle}
              onChange={(e) => setNewSheetTitle(e.target.value)}
              placeholder="Spreadsheet title"
            />
            <button type="button" className="btn btn-primary btn-sm" onClick={handleCreateSheetConfirm}>
              Create
            </button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowCreateSheet(false)}>
              Cancel
            </button>
          </div>
        )}

        {showLinkSheet && !store.spreadsheetId && (
          <div className="inline-config-row mt-12">
            <input
              type="text"
              className="text-input"
              value={sheetInput}
              onChange={(e) => setSheetInput(e.target.value)}
              placeholder="Paste Google Sheets URL or Spreadsheet ID"
            />
            <button type="button" className="btn btn-primary btn-sm" onClick={handleLinkSheetConfirm}>
              Link
            </button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowLinkSheet(false)}>
              Cancel
            </button>
          </div>
        )}
      </section>

      {/* Summary KPI strip */}
      <section className="library-kpi-strip">
        <div className="lib-kpi">
          <span className="lib-kpi-val">{summaryStats.totalFiles}</span>
          <span className="lib-kpi-label">Drive Files</span>
        </div>
        <div className="lib-kpi">
          <span className="lib-kpi-val">{summaryStats.completed}</span>
          <span className="lib-kpi-label">Completed</span>
        </div>
        <div className="lib-kpi">
          <span className="lib-kpi-val">{summaryStats.reading}</span>
          <span className="lib-kpi-label">In Progress</span>
        </div>
        <div className="lib-kpi">
          <span className="lib-kpi-val">{summaryStats.notesCount}</span>
          <span className="lib-kpi-label">My Notes</span>
        </div>
      </section>

      {/* Subject Folder Cards */}
      {subjects.length > 0 && (
        <section className="library-subjects-section">
          <div className="section-header-row">
            <h2>Subject Folders ({subjects.length})</h2>
            {selectedSubject !== 'ALL' && (
              <button
                type="button"
                className="btn-link"
                onClick={() => setSelectedSubject('ALL')}
              >
                Show All Subjects
              </button>
            )}
          </div>
          <div className="subject-folders-grid">
            <button
              type="button"
              className={`subject-folder-card ${selectedSubject === 'ALL' ? 'active' : ''}`}
              onClick={() => setSelectedSubject('ALL')}
            >
              <div className="sf-top">
                <FolderOpen size={18} className="text-primary" />
                <span className="sf-count">{files.length} files</span>
              </div>
              <div className="sf-name">All Subjects</div>
              <div className="sf-breakdown">
                {summaryStats.completed} done · {summaryStats.reading} reading · {summaryStats.bookmarksCount} saved
              </div>
            </button>

            {subjects.map((subj) => {
              const subjFiles = files.filter((f) => f.subject === subj.name);
              const doneCount = subjFiles.filter((f) => readingProgress[f.id]?.status === 'completed').length;
              const pct = subjFiles.length > 0 ? Math.round((doneCount / subjFiles.length) * 100) : 0;
              return (
                <button
                  key={subj.name}
                  type="button"
                  className={`subject-folder-card ${selectedSubject === subj.name ? 'active' : ''}`}
                  onClick={() => setSelectedSubject(subj.name)}
                >
                  <div className="sf-top">
                    <FolderOpen size={18} className="text-primary" />
                    <span className="sf-count">{subj.fileCount} files</span>
                  </div>
                  <div className="sf-name">{subj.name}</div>
                  <div className="sf-breakdown">
                    {subj.notesCount} Notes · {subj.qaCount} Q&amp;A · {subj.revisionCount} Rev
                  </div>
                  <div className="sf-progress-track">
                    <div className="sf-progress-fill" style={{ width: `${pct}%` }} />
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Tabs + Search / Filters */}
      <section className="library-browser-card">
        <div className="library-tabs-row">
          <div className="revision-tabs">
            {[
              { id: 'all', label: `All Files (${files.length})` },
              { id: 'notes', label: 'Notes' },
              { id: 'qa', label: 'Questions & Answers' },
              { id: 'revision', label: 'Revision' },
              { id: 'my-notes', label: `My Notes (${(store.notes || []).length})` }
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={`rev-tab ${activeTab === tab.id ? 'active' : ''}`}
                onClick={() => setActiveTab(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {activeTab === 'my-notes' && (
            <button type="button" className="btn btn-primary btn-sm" onClick={openNewNote}>
              <Plus size={15} />
              <span>New Note</span>
            </button>
          )}
        </div>

        <div className="library-filter-bar">
          <div className="library-search-wrap">
            <Search size={16} className="muted-icon" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                activeTab === 'my-notes'
                  ? 'Search your written notes...'
                  : 'Search files, subjects, folders...'
              }
            />
          </div>

          {activeTab !== 'my-notes' && (
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter by reading status"
            >
              <option value="all">All Status</option>
              <option value="unread">Unread</option>
              <option value="reading">In Progress</option>
              <option value="completed">Completed</option>
              <option value="bookmarked">Bookmarked</option>
            </select>
          )}
        </div>

        {activeTab === 'my-notes' ? (
          <div className="my-notes-section">
            {noteFormOpen && (
              <form className="note-editor-card" onSubmit={handleSaveNote}>
                <h4>{editingNoteId ? 'Edit Study Note' : 'Write a New Study Note'}</h4>
                <div className="note-editor-row">
                  <input
                    type="text"
                    className="text-input"
                    value={noteTitle}
                    onChange={(e) => setNoteTitle(e.target.value)}
                    placeholder="Note title (e.g., Transformer losses key points)"
                  />
                  <select value={noteSubject} onChange={(e) => setNoteSubject(e.target.value)}>
                    <option value="General">General</option>
                    {subjects.map((s) => (
                      <option key={s.name} value={s.name}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
                <textarea
                  className="note-textarea"
                  rows={5}
                  value={noteContent}
                  onChange={(e) => setNoteContent(e.target.value)}
                  placeholder="Write your notes, formulas, reminders, or Q&A takeaways... Saved locally & synced to Google Sheets."
                  required
                />
                <div className="note-editor-actions">
                  <button type="submit" className="btn btn-primary btn-sm">
                    Save Note
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => {
                      setNoteFormOpen(false);
                      setEditingNoteId(null);
                    }}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            {filteredNotes.length === 0 ? (
              <div className="empty-mini">
                <StickyNote size={22} className="muted-icon" />
                <p>No notes saved yet. Click “New Note” or write notes while reading any PDF.</p>
              </div>
            ) : (
              <div className="notes-cards-grid">
                {filteredNotes.map((note) => (
                  <article key={note.id} className="saved-note-card">
                    <div className="saved-note-top">
                      <div>
                        <div className="saved-note-subject">
                          {note.subject}
                          {note.page != null && ` · Page ${note.page}`}
                        </div>
                        <h4>{note.title || 'Untitled Note'}</h4>
                      </div>
                      <div className="saved-note-actions">
                        <button
                          type="button"
                          className="icon-btn"
                          onClick={() => openEditNote(note)}
                          aria-label="Edit note"
                        >
                          <Edit3 size={15} />
                        </button>
                        <button
                          type="button"
                          className="icon-btn"
                          onClick={() =>
                            openConfirm({
                              title: 'Delete Study Note?',
                              description: `Delete "${note.title || 'Untitled Note'}"? This change will also sync to your linked Google Sheet.`,
                              confirmLabel: 'Delete Note',
                              variant: 'danger',
                              action: async () => {
                                deleteNote(note.id);
                                showToast('Note deleted.');
                              }
                            })
                          }
                          aria-label="Delete note"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                    <p className="saved-note-content">{note.content}</p>
                    <div className="saved-note-footer">
                      <span>Updated {formatRelativeTime(note.updatedAt)}</span>
                      {note.targetType === 'file' && note.targetId && (
                        <Link to={`/reader/${encodeURIComponent(note.targetId)}`} className="btn-link">
                          Open Source File
                        </Link>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        ) : filteredFiles.length === 0 ? (
          <div className="empty-mini">
            {scanStatus === 'scanning'
              ? 'Scanning your Google Drive folder...'
              : files.length === 0
                ? 'No files found yet. Click "Refresh Folder" to scan your Drive study folder.'
                : 'No files match the current subject, tab, or search filter.'}
          </div>
        ) : (
          <div className="drive-files-list">
            {filteredFiles.map((file) => {
              const catMeta = getCategoryMeta(file.category);
              const CatIcon = catMeta.icon;
              const prog = readingProgress[file.id];
              const isBookmarked = bookmarkSet.has(file.id);
              const inRevision = revisionSet.has(file.id);
              const notesForFile = (store.notes || []).filter((n) => n.targetId === file.id).length;

              return (
                <article key={file.id} className="drive-file-row">
                  <div className="drive-file-main">
                    <div className={`file-cat-icon ${catMeta.className}`}>
                      <CatIcon size={18} />
                    </div>
                    <div className="drive-file-info">
                      <Link to={`/reader/${encodeURIComponent(file.id)}`} className="drive-file-name">
                        {file.name}
                      </Link>
                      <div className="drive-file-meta">
                        <span className="file-chip">{file.subject}</span>
                        <span className={`file-chip ${catMeta.className}`}>{catMeta.label}</span>
                        <span className="file-chip">{getFileTypeLabel(file.mimeType, file.name)}</span>
                        {file.size > 0 && <span>{formatFileSize(file.size)}</span>}
                        {notesForFile > 0 && <span>{notesForFile} note{notesForFile > 1 ? 's' : ''}</span>}
                      </div>
                      {prog && (prog.percent > 0 || prog.status === 'completed') && (
                        <div className="drive-file-progress">
                          <div className="mini-progress-track">
                            <div
                              className={`mini-progress-fill ${prog.status === 'completed' ? 'done' : ''}`}
                              style={{ width: `${prog.percent || 0}%` }}
                            />
                          </div>
                          <span className="mini-progress-text">
                            {prog.status === 'completed' ? (
                              <>
                                <CheckCircle2 size={12} /> Read
                              </>
                            ) : (
                              <>
                                <Clock size={12} /> Page {prog.lastPage}
                                {prog.totalPages ? `/${prog.totalPages}` : ''} ({prog.percent}%)
                              </>
                            )}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="drive-file-actions">
                    <button
                      type="button"
                      className={`icon-btn ${isBookmarked ? 'active-bookmark' : ''}`}
                      onClick={() => toggleDriveBookmark(file)}
                      aria-label={isBookmarked ? 'Remove bookmark' : 'Bookmark file'}
                      title={isBookmarked ? 'Bookmarked' : 'Bookmark'}
                    >
                      {isBookmarked ? <BookmarkCheck size={17} /> : <Bookmark size={17} />}
                    </button>
                    <button
                      type="button"
                      className={`icon-btn ${inRevision ? 'active-rev' : ''}`}
                      onClick={() => toggleDriveRevision(file)}
                      aria-label={inRevision ? 'Remove from revision' : 'Add to revision'}
                      title={inRevision ? 'In Revision' : 'Add to Revision'}
                    >
                      <RotateCcw size={16} />
                    </button>
                    <Link
                      to={`/reader/${encodeURIComponent(file.id)}`}
                      className="btn btn-primary btn-sm reader-open-btn"
                    >
                      <BookOpen size={15} />
                      <span>Read</span>
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <ConfirmDialog
        open={confirmState.open}
        title={confirmState.title}
        description={confirmState.description}
        details={confirmState.details}
        confirmLabel={confirmState.confirmLabel}
        variant={confirmState.variant}
        busy={confirmBusy}
        onConfirm={runConfirmedAction}
        onCancel={() => {
          if (!confirmBusy) setConfirmState((prev) => ({ ...prev, open: false, action: null }));
        }}
      />
    </div>
  );
}
