import React, { useState } from 'react';
import {
  Bookmark,
  CheckCircle2,
  Crop,
  FileText,
  RotateCcw,
  XCircle
} from 'lucide-react';
import {
  PYQ_NEW_PAPERS,
  getPyqDrivePreviewUrl,
  getPyqDriveViewUrl
} from '../data/pyqDrivePapers';
import { PyqPdfCropBlock } from './PyqPdfEnhancers';
import { TeacherExplainBox } from './TeacherExplanationView.jsx';
import {
  recordExtraPyqAttempt,
  toggleExtraPyqBookmark,
  toggleExtraPyqRevision
} from '../utils/extraPyqProgress';
import { recordMistake } from '../utils/mistakeNotebook';
import { markQuestionAttended } from '../utils/resumeTracker';
import MathText from './MathText';

const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];

export default function DrivePyqCard({
  item,
  indexLabel = '',
  unitRoman = '',
  topicTitle = '',
  progress = {},
  onProgressChange = null,
  onOpenPdfModal = null,
  defaultShowCrop = false,
  lockAfterAttempt = false,
  extraBadges = null,
  repeatInfo = null
}) {
  const [revealed, setRevealed] = useState(false);

  const att = progress?.attempts?.[item.id] || null;
  const chosen = att?.selectedOption || null;
  const bookmarked = Boolean(progress?.bookmarks?.[item.id]);
  const inRevision = Boolean(progress?.revision?.[item.id]);
  const answerKey = item.verifiedAnswer || item.pdfTick || null;
  const isRevealed = revealed || (lockAfterAttempt && Boolean(chosen));
  const resolvedRoman = unitRoman || ROMAN[Number(item.unitNumber)] || item.unitNumber;

  const paperObj = PYQ_NEW_PAPERS.find((p) => p.slug === item.paperSlug) || {
    slug: item.paperSlug,
    title: item.paperTitle,
    shortLabel: item.paperLabel,
    defaultPages: 64,
    driveFileId: item.driveFileId
  };

  const handleOpenPaper = () => {
    if (typeof onOpenPdfModal !== 'function') return;
    onOpenPdfModal({
      paperSlug: paperObj.slug,
      title: paperObj.title,
      shortLabel: paperObj.shortLabel,
      page: item.pdfPage || 1,
      totalPages: paperObj.defaultPages || 64,
      questionNumber: item.questionNumber || '',
      driveFileId: paperObj.driveFileId,
      viewUrl: getPyqDriveViewUrl(paperObj.driveFileId),
      previewUrl: getPyqDrivePreviewUrl(paperObj.driveFileId)
    });
  };

  const resumeId = `drive-pyq-${item.id}`;

  const handleSelectOption = (optKey) => {
    if (lockAfterAttempt && chosen) return;
    markQuestionAttended({
      anchorId: resumeId,
      snippet: item.questionText || '',
      label: `${item.paperLabel || 'Drive PYQ'} · Q.${item.questionNumber || ''}`
    });
    const isCorrect = answerKey ? optKey === answerKey : false;
    const nextProgress = recordExtraPyqAttempt(item.id, optKey, isCorrect);
    setRevealed(true);
    if (typeof onProgressChange === 'function') onProgressChange(nextProgress);

    if (answerKey && !isCorrect) {
      recordMistake({
        id: item.id,
        source: 'extra_pyq',
        unitNumber: item.unitNumber || null,
        topicTitle: topicTitle || item.paperLabel || '7 Drive PYQ',
        questionText: item.questionText || '',
        options: item.options || {},
        correctOption: answerKey,
        selectedOption: optKey,
        explanation: item.explanation || '',
        paperSlug: item.paperSlug || '',
        driveFileId: item.driveFileId || '',
        sourcePdf: item.sourcePdf || '',
        pdfPage: item.pdfPage ?? null,
        questionNumber: item.questionNumber ?? null,
        y0: item.y0 ?? null,
        y1: item.y1 ?? null
      });
    }
  };

  const handleBookmark = () => {
    const res = toggleExtraPyqBookmark(item.id);
    if (typeof onProgressChange === 'function') onProgressChange(res.progress);
  };

  const handleRevision = () => {
    const res = toggleExtraPyqRevision(item.id);
    if (typeof onProgressChange === 'function') onProgressChange(res.progress);
  };

  return (
    <article className="pyq-card" data-resume-id={resumeId} id={resumeId}>
      <div className="pyq-card-header">
        <div className="pyq-meta-left">
          {indexLabel && <span className="q-index-pill">{indexLabel}</span>}
          <span className="badge badge-blue">
            <FileText size={12} /> {item.examYear || item.paperLabel} • Code {item.paperCode || 'PYQ'} • Q.{item.questionNumber} (p.{item.pdfPage})
          </span>
          <span className="badge badge-green">
            <CheckCircle2 size={13} /> Verified Key
          </span>
          {item.inSyllabus === false ? (
            <span className="badge badge-amber">
              Unmatched{item.unmatchedCategory ? ` · ${item.unmatchedCategory}` : ''}
            </span>
          ) : (
            <span className="badge badge-purple">Unit {resolvedRoman}</span>
          )}
          {extraBadges}
          {repeatInfo && repeatInfo.count > 1 && (
            <span
              className="badge badge-purple"
              title={`Similar concept seen in: ${(repeatInfo.peers || []).map((p) => p.label).join(', ')}`}
            >
              Repeated {repeatInfo.count}×
            </span>
          )}
        </div>

        <div className="pyq-actions">
          {onOpenPdfModal && (
            <button
              type="button"
              className="btn btn-secondary btn-sm pyq-crop-trigger"
              onClick={handleOpenPaper}
              title="Open original official PDF page viewer"
            >
              <Crop size={13} /> Original PDF
            </button>
          )}
          <button
            type="button"
            className={`icon-btn ${bookmarked ? 'active-amber' : ''}`}
            onClick={handleBookmark}
            title={bookmarked ? 'Remove Bookmark' : 'Bookmark Question'}
          >
            <Bookmark size={16} fill={bookmarked ? 'currentColor' : 'none'} />
          </button>
          <button
            type="button"
            className={`icon-btn ${inRevision ? 'active-blue' : ''}`}
            onClick={handleRevision}
            title={inRevision ? 'Remove from Revision' : 'Add to Revision'}
          >
            <RotateCcw size={16} />
          </button>
        </div>
      </div>

      <div className="pyq-question-body">
        <MathText text={item.questionText || ''} />
        <PyqPdfCropBlock
          source={{
            paperSlug: item.paperSlug,
            driveFileId: item.driveFileId,
            source_pdf: item.sourcePdf,
            pdf_page: item.pdfPage,
            question_number: item.questionNumber,
            y0: item.y0,
            y1: item.y1
          }}
          autoOpen={defaultShowCrop || Boolean(item.hasDiagram)}
          label="Original Scanned Question Crop"
          onOpenFullPage={(payload) => onOpenPdfModal?.(payload)}
        />
      </div>

      <div className="pyq-options-grid">
        {['A', 'B', 'C', 'D'].map((k) => {
          const txt = item.options?.[k];
          if (txt === undefined || txt === null || txt === '') return null;
          const isSel = chosen === k;
          const isRight = isRevealed && answerKey === k;
          const isWrong = isRevealed && isSel && answerKey && answerKey !== k;
          let cls = 'option-btn';
          if (isRight) cls += ' option-correct';
          else if (isWrong) cls += ' option-wrong';
          else if (isSel) cls += ' option-selected';
          return (
            <button
              key={k}
              type="button"
              className={cls}
              disabled={lockAfterAttempt && Boolean(chosen)}
              onClick={() => handleSelectOption(k)}
            >
              <span className="option-key">{k}</span>
              <span className="option-text">
                <MathText text={String(txt)} />
              </span>
              {isRight && <CheckCircle2 size={16} className="opt-icon-right" />}
              {isWrong && <XCircle size={16} className="opt-icon-wrong" />}
            </button>
          );
        })}
      </div>

      <div className="pyq-card-footer">
        <div className="pyq-tags">
          <span className="muted-text" style={{ fontSize: '0.8rem' }}>
            {item.inSyllabus === false
              ? `${item.paperLabel} · Outside Code 400 syllabus (${item.unmatchedCategory || 'Extra'})`
              : `${item.paperLabel} · 7 Drive PYQ · Matched to Unit ${resolvedRoman}`}
          </span>
        </div>

        <button
          type="button"
          className="btn-link"
          onClick={() => {
            markQuestionAttended({
              anchorId: resumeId,
              snippet: item.questionText || '',
              label: `${item.paperLabel || 'Drive PYQ'} · Q.${item.questionNumber || ''}`
            });
            setRevealed((prev) => !prev);
          }}
        >
          {isRevealed ? 'Hide Answer & Explanation' : 'View Answer & Explanation'}
        </button>
      </div>

      {isRevealed && (
        <div className="pyq-solution-box">
          <div className="solution-header">
            <div>
              <strong>Verified Answer: </strong>
              {answerKey ? (
                <span className="answer-pill">Option ({answerKey})</span>
              ) : (
                <span className="badge badge-gray">Check Original Crop</span>
              )}
            </div>
            {chosen && answerKey && (
              <span className={chosen === answerKey ? 'status-pass' : 'status-fail'}>
                {chosen === answerKey ? 'Your Answer: Correct' : 'Your Answer: Incorrect'}
              </span>
            )}
          </div>
          {item.explanation && (
            <div className="solution-explanation">
              <strong>Technical Explanation:</strong>
              <MathText text={item.explanation} />
            </div>
          )}
          <PyqPdfCropBlock
            source={{
              paperSlug: item.paperSlug,
              driveFileId: item.driveFileId,
              source_pdf: item.sourcePdf,
              pdf_page: item.pdfPage,
              question_number: item.questionNumber,
              y0: item.y0,
              y1: item.y1
            }}
            autoOpen={true}
            variant="answer"
            label="Original Scanned Question Crop"
            onOpenFullPage={(payload) => onOpenPdfModal?.(payload)}
          />
          <TeacherExplainBox
            q={{
              id: `extra-${item.id}`,
              question: item.questionText || item.question || '',
              options: item.options || {},
              correctKey: answerKey || '',
              explanation: item.explanation || '',
              sourceLabel: item.paperLabel || ''
            }}
            unitTitle={
              item.inSyllabus === false
                ? item.unmatchedCategory || 'Extra Drive PYQ'
                : `Unit ${resolvedRoman}`
            }
            topicTitle={topicTitle || item.paperLabel || ''}
          />
        </div>
      )}
    </article>
  );
}
