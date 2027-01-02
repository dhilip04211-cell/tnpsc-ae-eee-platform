import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, CheckCircle2, XCircle, AlertTriangle, HelpCircle, RotateCcw, BookOpen, FileText, Crop } from 'lucide-react';
import MathText from './MathText';
import { api } from '../utils/api';
import { recordMistake } from '../utils/mistakeNotebook';
import { markQuestionAttended } from '../utils/resumeTracker';
import { PyqPdfCropBlock, PyqPdfPageModal } from './PyqPdfEnhancers';
import { TeacherExplainBox } from './TeacherExplanationView.jsx';
import { getPyqDrivePreviewUrl, getPyqDriveViewUrl, resolvePyqPaper } from '../data/pyqDrivePapers';

export default function PyqCard({
  pyq,
  indexLabel,
  onStatusChange,
  interactive = true,
  hideAnswerInitially = true,
  defaultShowCrop = false,
  repeatInfo = null
}) {
  const [selected, setSelected] = useState(pyq.latestAttempt?.selected_option || null);
  const [result, setResult] = useState(
    pyq.latestAttempt
      ? {
          isCorrect: Boolean(pyq.latestAttempt.is_correct),
          correctOption: pyq.verifiedAnswer,
          explanation: pyq.explanation,
          verificationStatus: pyq.verificationStatus
        }
      : null
  );
  const [showSolution, setShowSolution] = useState(!hideAnswerInitially || Boolean(pyq.latestAttempt));
  const [bookmarked, setBookmarked] = useState(Boolean(pyq.bookmarked));
  const [inRevision, setInRevision] = useState(Boolean(pyq.inRevision));
  const [submitting, setSubmitting] = useState(false);
  const [pdfModal, setPdfModal] = useState(null);

  const effectiveShowSolution = showSolution;

  const openFullPageViewer = (srcOrPayload) => {
    if (srcOrPayload?.paperSlug && srcOrPayload?.viewUrl) {
      setPdfModal(srcOrPayload);
      return;
    }
    const paper = resolvePyqPaper(srcOrPayload);
    setPdfModal({
      paperSlug: paper.slug,
      title: paper.title,
      shortLabel: paper.shortLabel,
      page: Math.max(1, Number(srcOrPayload?.pdf_page || srcOrPayload?.pdfPage || 1)),
      totalPages: paper.defaultPages || 64,
      questionNumber: srcOrPayload?.question_number ?? srcOrPayload?.questionNumber ?? '',
      driveFileId: paper.driveFileId,
      viewUrl: getPyqDriveViewUrl(paper.driveFileId),
      previewUrl: getPyqDrivePreviewUrl(paper.driveFileId)
    });
  };

  const resumeId = `core-pyq-${pyq.kind === 'practice' ? 'p' : 'q'}-${pyq.id}`;

  const handleSelect = async (optKey) => {
    if (!interactive || submitting) return;
    setSelected(optKey);
    markQuestionAttended({
      anchorId: resumeId,
      snippet: pyq.questionText || '',
      label: indexLabel ? `${pyq.topicTitle || 'PYQ'} · ${indexLabel}` : (pyq.topicTitle || 'PYQ')
    });
    setSubmitting(true);
    try {
      const kind = pyq.kind === 'practice' ? 'practice' : 'pyq';
      const res = await api.submitAttempt({
        questionKind: kind,
        questionId: pyq.id,
        selectedOption: optKey,
        practiceMode: 'inline'
      });
      setResult(res);
      setShowSolution(true);
      if (res && res.isCorrect === false) {
        recordMistake({
          id: pyq.id,
          source: kind,
          unitNumber: pyq.unitNumber || pyq.topics?.[0]?.unit_number || null,
          topicTitle: pyq.topicTitle || pyq.topics?.[0]?.title || '',
          questionText: pyq.questionText || '',
          options: pyq.options || {},
          correctOption: res.correctOption || pyq.verifiedAnswer || '',
          selectedOption: optKey,
          explanation: res.explanation || pyq.explanation || '',
          sources: pyq.sources || null
        });
      }
      onStatusChange?.({
        type: 'attempt',
        id: pyq.id,
        selectedOption: optKey,
        isCorrect: Boolean(res?.isCorrect)
      });
    } catch (e) {
      console.error(e);
    } finally {
      setSubmitting(false);
    }
  };

  const handleBookmark = async () => {
    try {
      const res = await api.toggleBookmark(pyq.kind === 'practice' ? 'practice' : 'pyq', pyq.id);
      setBookmarked(res.active);
      onStatusChange?.({
        type: 'bookmark',
        id: pyq.id,
        active: Boolean(res.active)
      });
    } catch (e) {
      console.error(e);
    }
  };

  const handleRevision = async () => {
    if (pyq.kind === 'practice') return;
    try {
      const res = await api.toggleRevision('pyq', pyq.id);
      setInRevision(res.active);
      onStatusChange?.({
        type: 'revision',
        id: pyq.id,
        active: Boolean(res.active)
      });
    } catch (e) {
      console.error(e);
    }
  };

  const verificationBadge = () => {
    if (pyq.verificationStatus === 'generated') {
      return <span className="badge badge-purple">Generated Syllabus Practice (New)</span>;
    }
    if (pyq.verificationStatus === 'verified') {
      return (
        <span className="badge badge-green" title="Independently verified against standard Electrical Engineering theory">
          <CheckCircle2 size={13} /> Verified Key
        </span>
      );
    }
    if (pyq.verificationStatus === 'disputed') {
      return (
        <span className="badge badge-amber" title={pyq.verificationNote || 'Potential key discrepancy or print issue'}>
          <AlertTriangle size={13} /> Disputed / Errata
        </span>
      );
    }
    return (
      <span className="badge badge-gray" title="Could not be independently verified without ambiguity">
        <HelpCircle size={13} /> Unverified
      </span>
    );
  };

  const optionKeys = ['A', 'B', 'C', 'D', ...(pyq.options?.E ? ['E'] : [])];

  return (
    <article className="pyq-card" data-resume-id={resumeId} id={resumeId}>
      <div className="pyq-card-header">
        <div className="pyq-meta-left">
          {indexLabel && <span className="q-index-pill">{indexLabel}</span>}
          {pyq.sources?.length > 0 ? (
            pyq.sources.map((s, idx) => (
              <span key={idx} className="badge badge-blue">
                <FileText size={12} /> {s.exam_year} • Code {s.paper_code} • Q.{s.question_number} (p.{s.pdf_page})
              </span>
            ))
          ) : (
            <span className="badge badge-purple">Generated Practice Question</span>
          )}
          {verificationBadge()}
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
          {pyq.sources?.length > 0 && (
            <button
              type="button"
              className="btn btn-secondary btn-sm pyq-crop-trigger"
              onClick={() => openFullPageViewer(pyq.sources[0])}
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
          {pyq.kind !== 'practice' && (
            <button
              type="button"
              className={`icon-btn ${inRevision ? 'active-blue' : ''}`}
              onClick={handleRevision}
              title={inRevision ? 'Remove from Revision' : 'Add to Revision'}
            >
              <RotateCcw size={16} />
            </button>
          )}
        </div>
      </div>

      <div className="pyq-question-body">
        <MathText text={pyq.questionText} />
        {pyq.hasDiagram && pyq.diagramImagePath && (
          <div className="pyq-diagram-box">
            <img src={pyq.diagramImagePath} alt={pyq.diagramDescription || 'Question Diagram'} loading="lazy" />
          </div>
        )}
        {pyq.hasDiagram && !pyq.diagramImagePath && pyq.diagramDescription && (
          <div className="pyq-diagram-note">
            <strong>Diagram / Figure Note:</strong> <MathText text={pyq.diagramDescription} />
          </div>
        )}
        {pyq.sources?.length > 0 && (
          <PyqPdfCropBlock
            source={pyq.sources[0]}
            autoOpen={Boolean(defaultShowCrop || pyq.hasDiagram)}
            label="Original Scanned Question Crop"
            onOpenFullPage={openFullPageViewer}
          />
        )}
      </div>

      <div className="pyq-options-grid">
        {optionKeys.map((key) => {
          const text = pyq.options?.[key];
          if (!text) return null;
          const isSelected = selected === key;
          const isVerified = effectiveShowSolution && pyq.verifiedAnswer === key;
          const isWrongSelected = effectiveShowSolution && isSelected && pyq.verifiedAnswer && pyq.verifiedAnswer !== key;

          let cls = 'option-btn';
          if (isVerified) cls += ' option-correct';
          else if (isWrongSelected) cls += ' option-wrong';
          else if (isSelected) cls += ' option-selected';

          return (
            <button
              key={key}
              type="button"
              className={cls}
              onClick={() => handleSelect(key)}
              disabled={!interactive || submitting}
            >
              <span className="option-key">{key}</span>
              <span className="option-text">
                <MathText text={text} />
              </span>
              {isVerified && <CheckCircle2 size={16} className="opt-icon-right" />}
              {isWrongSelected && <XCircle size={16} className="opt-icon-wrong" />}
            </button>
          );
        })}
      </div>

      <div className="pyq-card-footer">
        <div className="pyq-tags">
          {pyq.mappings?.map((m, idx) => (
            <Link key={idx} to={m.topic_slug ? `/topic/${m.topic_slug}` : `/unit/${m.unit_number}`} className="topic-tag-link">
              <BookOpen size={12} /> Unit {m.roman_numeral}: {m.topic_title}
              {m.subtopic_title ? ` › ${m.subtopic_title}` : ''}
            </Link>
          ))}
        </div>

        <button
          type="button"
          className="btn-link"
          onClick={() => {
            markQuestionAttended({
              anchorId: resumeId,
              snippet: pyq.questionText || '',
              label: indexLabel ? `${pyq.topicTitle || 'PYQ'} · ${indexLabel}` : (pyq.topicTitle || 'PYQ')
            });
            setShowSolution(s => !s);
          }}
        >
          {effectiveShowSolution ? 'Hide Answer & Explanation' : 'View Answer & Explanation'}
        </button>
      </div>

      {effectiveShowSolution && (
        <div className="pyq-solution-box">
          <div className="solution-header">
            <div>
              <strong>Verified Answer: </strong>
              {pyq.verifiedAnswer ? (
                <span className="answer-pill">Option ({pyq.verifiedAnswer})</span>
              ) : (
                <span className="badge badge-gray">Unverified (Not Guessed)</span>
              )}
            </div>
            {result && (
              <span className={result.isCorrect ? 'status-pass' : 'status-fail'}>
                {result.isCorrect ? 'Your Answer: Correct' : 'Your Answer: Incorrect'}
              </span>
            )}
          </div>

          {pyq.verificationNote && (
            <div className="verification-alert">
              <AlertTriangle size={15} />
              <span>{pyq.verificationNote}</span>
            </div>
          )}

          {pyq.explanation && (
            <div className="solution-explanation">
              <strong>Technical Explanation:</strong>
              <MathText text={pyq.explanation} />
            </div>
          )}
          {pyq.sources?.length > 0 && (
            <PyqPdfCropBlock
              source={pyq.sources[0]}
              autoOpen={true}
              variant="answer"
              label="Original Scanned Question Crop"
              onOpenFullPage={openFullPageViewer}
            />
          )}
          <TeacherExplainBox
            q={{
              id: `${pyq.kind === 'practice' ? 'practice' : 'pyq'}-${pyq.id}`,
              question: pyq.questionText,
              options: pyq.options || {},
              correctKey: pyq.verifiedAnswer || '',
              explanation: pyq.explanation || '',
              sourceLabel: pyq.sources?.[0]
                ? `${pyq.sources[0].exam_year} Code ${pyq.sources[0].paper_code} Q.${pyq.sources[0].question_number}`
                : 'TNPSC AE Practice'
            }}
            unitTitle={pyq.mappings?.[0]?.roman_numeral ? `Unit ${pyq.mappings[0].roman_numeral}` : ''}
            topicTitle={pyq.mappings?.[0]?.topic_title || pyq.topicTitle || ''}
          />
        </div>
      )}
      {pdfModal && (
        <PyqPdfPageModal modal={pdfModal} onClose={() => setPdfModal(null)} />
      )}
    </article>
  );
}
