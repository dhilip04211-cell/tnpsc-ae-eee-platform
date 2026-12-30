import React, { useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import { Cloud, Crop, Download, ExternalLink, Maximize2, Upload, X } from 'lucide-react';
import { useGoogleWorkspace } from '../context/GoogleWorkspaceContext';
import { configurePdfJs, getPdfDocumentOptions } from '../utils/pdfjsConfig';

configurePdfJs(pdfjsLib);

const DRIVE_API = 'https://www.googleapis.com/drive/v3';

// In-memory cache of loaded PYQ PDFs keyed by exam year / source filename
const loadedPyqPdfs = new Map();
const matchedDriveMetaCache = new Map();

function normalizeName(s) {
  return String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

function pickBestCatalogMatch(files = [], source) {
  const targetName = normalizeName(source?.source_pdf || '');
  const yearStr = String(source?.exam_year || '').trim();
  const codeStr = String(source?.paper_code || '400').trim();
  const pdfs = (files || []).filter((f) => {
    const mime = String(f?.mimeType || '').toLowerCase();
    const nm = String(f?.name || '').toLowerCase();
    return mime === 'application/pdf' || nm.endsWith('.pdf');
  });

  if (targetName) {
    const exact = pdfs.find((f) => normalizeName(f.name) === targetName);
    if (exact) return exact;
    const contains = pdfs.find((f) => normalizeName(f.name).includes(targetName));
    if (contains) return contains;
  }

  if (yearStr) {
    const yearAndCode = pdfs.find((f) => {
      const n = normalizeName(f.name);
      return n.includes(yearStr) && (n.includes(codeStr) || n.includes('sub') || n.includes('eee') || n.includes('pyq'));
    });
    if (yearAndCode) return yearAndCode;
    const yearOnly = pdfs.find((f) => normalizeName(f.name).includes(yearStr));
    if (yearOnly) return yearOnly;
  }
  return null;
}

async function searchDriveForPyqPdf(accessToken, source) {
  const yearStr = String(source?.exam_year || '').trim();
  const qName = String(source?.source_pdf || '').replace(/'/g, "\\'").replace(/\.pdf$/i, '');
  const queries = [];
  if (qName) {
    queries.push(`mimeType='application/pdf' and trashed=false and name contains '${qName}'`);
  }
  if (yearStr) {
    queries.push(`mimeType='application/pdf' and trashed=false and name contains '${yearStr}'`);
  }

  for (const q of queries) {
    const qs = new URLSearchParams({
      q,
      pageSize: '20',
      fields: 'files(id,name,mimeType,size,webViewLink)',
      supportsAllDrives: 'true',
      includeItemsFromAllDrives: 'true'
    });
    const res = await fetch(`${DRIVE_API}/files?${qs.toString()}`, {
      headers: { Authorization: `Bearer ${accessToken}` }
    });
    if (!res.ok) continue;
    const data = await res.json().catch(() => ({}));
    const best = pickBestCatalogMatch(data?.files || [], source);
    if (best) return best;
  }
  return null;
}

export default function PyqOriginalCropModal({ source, onClose }) {
  const workspace = useGoogleWorkspace();
  const yearKey = String(source?.source_pdf || source?.exam_year || 'pyq');
  const pageNum = Math.max(1, Number(source?.pdf_page || 1));
  const qNum = String(source?.question_number || '').trim();

  const [hasPdf, setHasPdf] = useState(() => loadedPyqPdfs.has(yearKey));
  const [driveMeta, setDriveMeta] = useState(() => matchedDriveMetaCache.get(yearKey) || null);
  const [viewMode, setViewMode] = useState('crop'); // 'crop' | 'full'
  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [error, setError] = useState('');
  const [imgUrl, setImgUrl] = useState('');
  const [cropNote, setCropNote] = useState('');
  const canvasRef = useRef(null);

  const renderPage = async (pdfDoc, mode) => {
    setLoading(true);
    setError('');
    setStatusMsg('');
    try {
      const clampedPage = Math.min(pdfDoc.numPages, Math.max(1, pageNum));
      const page = await pdfDoc.getPage(clampedPage);
      const scale = 2.0;
      const viewport = page.getViewport({ scale });

      const fullCanvas = canvasRef.current || document.createElement('canvas');
      fullCanvas.width = Math.floor(viewport.width);
      fullCanvas.height = Math.floor(viewport.height);
      const ctx = fullCanvas.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, fullCanvas.width, fullCanvas.height);
      await page.render({ canvasContext: ctx, viewport }).promise;

      if (mode === 'crop' && qNum) {
        const textContent = await page.getTextContent();
        const escapedQ = qNum.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const qRe = new RegExp(`^\\s*${escapedQ}\\s*[.)]`);
        const nextRe = new RegExp(`^\\s*${Number(qNum) + 1}\\s*[.)]`);

        let startY = null;
        let endY = null;
        let colIsRight = null;
        const midX = viewport.width / 2;

        for (const item of textContent.items || []) {
          const tx = pdfjsLib.Util.transform(viewport.transform, item.transform);
          const x = tx[4];
          const y = tx[5];
          const s = String(item.str || '');
          if (startY === null && qRe.test(s)) {
            startY = Math.max(0, y - 34);
            colIsRight = x > midX;
          } else if (startY !== null && endY === null && nextRe.test(s)) {
            const sameCol = (x > midX) === colIsRight;
            if (sameCol && y > startY + 35) {
              endY = Math.min(fullCanvas.height, y - 10);
              break;
            }
          }
        }

        if (startY !== null) {
          const x0 = colIsRight ? Math.floor(midX - 18) : 12;
          const x1 = colIsRight ? fullCanvas.width - 12 : Math.floor(midX + 18);
          const y0 = Math.floor(startY);
          const y1 = Math.floor(endY || Math.min(fullCanvas.height - 12, startY + fullCanvas.height * 0.36));
          const cw = Math.max(120, x1 - x0);
          const ch = Math.max(100, y1 - y0);

          const out = document.createElement('canvas');
          out.width = cw;
          out.height = ch;
          out.getContext('2d').drawImage(fullCanvas, x0, y0, cw, ch, 0, 0, cw, ch);
          setImgUrl(out.toDataURL('image/png'));
          setCropNote(`Auto-cropped Q.${qNum} from Page ${clampedPage}`);
          return;
        }
        setCropNote(`Showing full Page ${clampedPage} (Q.${qNum} marker not found in text layer)`);
      } else {
        setCropNote(`Full Page ${clampedPage} of ${pdfDoc.numPages}`);
      }
      setImgUrl(fullCanvas.toDataURL('image/png'));
    } catch (err) {
      setError(err?.message || 'Could not render this PDF page.');
    } finally {
      setLoading(false);
    }
  };

  const fetchFromGoogleDrive = async () => {
    if (!workspace.accessToken) return;
    setLoading(true);
    setError('');
    setStatusMsg(`Finding ${source?.source_pdf || `${source?.exam_year} PDF`} in your Google Drive...`);
    try {
      let match = pickBestCatalogMatch(workspace.store?.catalog?.files || [], source);
      if (!match) {
        match = await searchDriveForPyqPdf(workspace.accessToken, source);
      }
      if (!match?.id) {
        setStatusMsg('');
        setError(`Could not find "${source?.source_pdf || `${source?.exam_year} paper`}" in your Google Drive. Make sure it is uploaded in your study folder, or select it from your device.`);
        setLoading(false);
        return;
      }

      matchedDriveMetaCache.set(yearKey, match);
      setDriveMeta(match);
      setStatusMsg(`Loading ${match.name} from Google Drive...`);

      const res = await fetch(`${DRIVE_API}/files/${encodeURIComponent(match.id)}?alt=media&supportsAllDrives=true`, {
        headers: { Authorization: `Bearer ${workspace.accessToken}` }
      });
      if (!res.ok) {
        throw new Error(`Google Drive returned HTTP ${res.status}. Try reconnecting Google Drive.`);
      }
      const buf = await res.arrayBuffer();
      const doc = await pdfjsLib.getDocument(getPdfDocumentOptions({ data: new Uint8Array(buf), verbosity: 0 })).promise;
      loadedPyqPdfs.set(yearKey, doc);
      setHasPdf(true);
      await renderPage(doc, viewMode);
    } catch (err) {
      setStatusMsg('');
      setError(err?.message || 'Failed to load PYQ PDF from Google Drive.');
      setLoading(false);
    }
  };

  useEffect(() => {
    const existing = loadedPyqPdfs.get(yearKey);
    if (existing) {
      renderPage(existing, viewMode);
      return;
    }
    if (workspace.accessToken) {
      fetchFromGoogleDrive();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [yearKey, pageNum, qNum, viewMode, workspace.accessToken]);

  const handleLoadPdf = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setLoading(true);
    setError('');
    setStatusMsg('Opening local PDF...');
    try {
      const buf = await file.arrayBuffer();
      const doc = await pdfjsLib.getDocument(getPdfDocumentOptions({ data: new Uint8Array(buf), verbosity: 0 })).promise;
      loadedPyqPdfs.set(yearKey, doc);
      setHasPdf(true);
      await renderPage(doc, viewMode);
    } catch (err) {
      setStatusMsg('');
      setError(err?.message || 'Could not open PDF file.');
      setLoading(false);
    }
  };

  const driveOpenUrl = driveMeta?.webViewLink || (driveMeta?.id ? `https://drive.google.com/file/d/${driveMeta.id}/view` : '');

  return (
    <div className="pyq-crop-backdrop" onClick={onClose}>
      <div className="pyq-crop-modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <div className="pyq-crop-head">
          <div>
            <strong>
              Original PYQ · {source?.exam_year} Code {source?.paper_code || '400'} · Q.{qNum} (p.{pageNum})
            </strong>
            <small>{driveMeta?.name || source?.source_pdf || 'Official Question Paper PDF'}</small>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close original page viewer">
            <X size={18} />
          </button>
        </div>

        <div className="pyq-crop-toolbar">
          {!workspace.accessToken && (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => (workspace.needsDriveRefresh ? workspace.refreshDriveAuth() : workspace.signIn())}
            >
              <Cloud size={13} /> {workspace.needsDriveRefresh ? 'Reconnect Google Drive' : 'Connect Google Drive'}
            </button>
          )}
          {workspace.accessToken && !hasPdf && (
            <button type="button" className="btn btn-primary btn-sm" onClick={fetchFromGoogleDrive} disabled={loading}>
              <Cloud size={13} /> Load from Drive
            </button>
          )}
          {hasPdf && (
            <>
              <button
                type="button"
                className={`btn btn-sm ${viewMode === 'crop' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setViewMode('crop')}
              >
                <Crop size={13} /> Question Crop
              </button>
              <button
                type="button"
                className={`btn btn-sm ${viewMode === 'full' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setViewMode('full')}
              >
                <Maximize2 size={13} /> Full Page
              </button>
              {imgUrl && (
                <a
                  href={imgUrl}
                  download={`tnpsc-${source?.exam_year}-q${qNum}-p${pageNum}.png`}
                  className="btn btn-secondary btn-sm"
                >
                  <Download size={13} /> Save PNG
                </a>
              )}
            </>
          )}
          {driveOpenUrl && (
            <a href={driveOpenUrl} target="_blank" rel="noopener noreferrer" className="btn btn-secondary btn-sm">
              <ExternalLink size={13} /> Open in Drive
            </a>
          )}
          <label className="btn btn-secondary btn-sm tnpsc-file-btn">
            <Upload size={13} /> Device PDF
            <input type="file" accept=".pdf,application/pdf" onChange={handleLoadPdf} hidden />
          </label>
        </div>

        <canvas ref={canvasRef} style={{ display: 'none' }} />

        <div className="pyq-crop-body">
          {loading ? (
            <div className="loading-state">{statusMsg || `Rendering original page ${pageNum} & cropping Q.${qNum}...`}</div>
          ) : error ? (
            <div className="pyq-crop-empty">
              <div className="error-state">{error}</div>
              <div className="mon-row-actions" style={{ justifyContent: 'center', marginTop: 12 }}>
                {workspace.accessToken ? (
                  <button type="button" className="btn btn-primary btn-sm" onClick={fetchFromGoogleDrive}>
                    <Cloud size={14} /> Retry Google Drive
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => (workspace.needsDriveRefresh ? workspace.refreshDriveAuth() : workspace.signIn())}
                  >
                    <Cloud size={14} /> Connect Google Drive
                  </button>
                )}
              </div>
            </div>
          ) : !hasPdf ? (
            <div className="pyq-crop-empty">
              <p>
                Connect your Google Drive to automatically load <strong>{source?.source_pdf || `${source?.exam_year} PYQ PDF`}</strong> from your study folder and auto-crop <strong>Q.{qNum}</strong>.
              </p>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => (workspace.needsDriveRefresh ? workspace.refreshDriveAuth() : workspace.signIn())}
              >
                <Cloud size={15} /> {workspace.needsDriveRefresh ? 'Reconnect Google Drive' : 'Connect Google Drive'}
              </button>
            </div>
          ) : imgUrl ? (
            <>
              {cropNote && <div className="pyq-crop-note">{cropNote}</div>}
              <img src={imgUrl} alt={`Original Q.${qNum} from ${source?.exam_year} page ${pageNum}`} className="pyq-crop-img" />
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
