import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowRight,
  BookOpen,
  Calculator,
  CheckCircle2,
  ClipboardCheck,
  Cpu,
  Eye,
  EyeOff,
  FileImage,
  Filter,
  HelpCircle,
  Languages,
  MapPin,
  Sparkles,
  Timer,
  XCircle
} from 'lucide-react';
import {
  TNPSC_PS_PILLARS,
  TNPSC_PS_QUIZ,
  UNIT6_YCT_FILES
} from '../data/powerSystemLabData';
import {
  STABILITY_FACTS_DRILL,
  TN_GRID_FACTS
} from '../data/powerSystemExtrasData';
import { FormulaBlock } from './MathText';
import PowerSystemInteractiveLabs from './PowerSystemInteractiveLabs';
import PowerSystemNumericalChecker from './PowerSystemNumericalChecker';
import PowerSystemGrandMock from './PowerSystemGrandMock';
import {
  classifyQuestionStructure,
  PdfPagePreviewModal,
  QuestionTypeTags,
  resolveSourcePdf,
  StructuredQuestionStem,
  TeacherExplainBox,
  YctPdfCropBlock
} from './YctQuestionEnhancers.jsx';

function scoreTnpscRelevance(q) {
  let score = 0;
  const txt = `${q.question || ''} ${(q.sourceExams || []).join(' ')}`;
  if (/TNPSC|TNEB|TANGEDCO/i.test(txt)) score += 10;
  if (/ESE|IES|GATE/i.test(txt)) score += 6;
  if (/PGCIL|APTRANSCO|GETCO|TRANSCO|GENCO/i.test(txt)) score += 4;
  if (/\bAE\b|PSC/i.test((q.sourceExams || []).join(' '))) score += 4;
  if (/consider the following|which of the following statements|assertion|reason|match|incorrect|not true/i.test(q.question || '')) score += 5;
  if (/\b\d+(\.\d+)?\s*(kV|MW|MVA|Ω|ohm|Hz|km|A|V|%|pu)\b/i.test(q.question || '')) score += 4;
  if ((q.explanation || '').length > 140) score += 2;
  return score;
}

function getYctModelTags(q) {
  const tags = [];
  const exams = (q.sourceExams || []).join(' ');
  if (/TNPSC|TNEB|TANGEDCO/i.test(exams)) tags.push('TNPSC/TNEB');
  if (/ESE|IES|GATE/i.test(exams)) tags.push('ESE/GATE');
  if (/PGCIL|APTRANSCO|GETCO/i.test(exams)) tags.push('Transco/PGCIL');
  if (/\bAE\b|PSC/i.test(exams)) tags.push('AE/PSC');
  if (/consider the following|statements|assertion|match/i.test(q.question || '')) tags.push('Statement/Match');
  if (/\b\d+(\.\d+)?\s*(kV|MW|MVA|Ω|ohm|Hz|km|A|V|%|pu)\b/i.test(q.question || '')) tags.push('Numerical');
  return tags;
}

export default function PowerSystemLabPanel({ onOpenYctTopic, onOpenAuLinks }) {
  const [subTab, setSubTab] = useState('labs'); // labs | notes | quiz | yctpick
  const [showTamil, setShowTamil] = useState(true);

  // TNPSC Model Quiz & Blind-Spot Drill state
  const [quizDeck, setQuizDeck] = useState('core'); // core | drill
  const [quizPillar, setQuizPillar] = useState('all');
  const [quizAnswers, setQuizAnswers] = useState({});

  // Smart YCT Selector state
  const [selectedYctFile, setSelectedYctFile] = useState('u6-symmetrical-unsymmetrical-faults');
  const [yctFilterMode, setYctFilterMode] = useState('tnpsc'); // tnpsc | numerical | statement | all
  const [yctQuestions, setYctQuestions] = useState([]);
  const [yctLoading, setYctLoading] = useState(false);
  const [yctAnswers, setYctAnswers] = useState({});
  const [revealedYct, setRevealedYct] = useState({});
  const [showAllCrops, setShowAllCrops] = useState(false);
  const [pdfModal, setPdfModal] = useState(null);
  const [yctLimit, setYctLimit] = useState(15);

  const openPdfForQuestion = (q) => {
    const src = resolveSourcePdf(q.volume);
    setPdfModal({
      title: src.title,
      volumeKey: src.volumeKey,
      totalPages: src.totalPages,
      previewUrl: src.previewUrl,
      viewUrl: src.viewUrl,
      page: q.page,
      yctNumber: q.yctNumber
    });
  };

  useEffect(() => {
    if (subTab !== 'yctpick') return;
    let cancelled = false;
    setYctLoading(true);
    setYctAnswers({});
    setRevealedYct({});
    setYctLimit(15);
    fetch(`/data/yct/${selectedYctFile}.json`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (cancelled) return;
        const list = Array.isArray(d?.questions) ? d.questions : [];
        setYctQuestions(list);
      })
      .catch(() => {
        if (!cancelled) setYctQuestions([]);
      })
      .finally(() => {
        if (!cancelled) setYctLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [subTab, selectedYctFile]);

  const activeQuizSource = quizDeck === 'drill' ? STABILITY_FACTS_DRILL : TNPSC_PS_QUIZ;

  const filteredQuiz = useMemo(() => {
    if (quizPillar === 'all') return activeQuizSource;
    return activeQuizSource.filter((q) => q.pillar === quizPillar);
  }, [activeQuizSource, quizPillar]);

  const quizStats = useMemo(() => {
    const allPool = [...TNPSC_PS_QUIZ, ...STABILITY_FACTS_DRILL];
    let answered = 0, correct = 0;
    allPool.forEach((q) => {
      const a = quizAnswers[q.id];
      if (a) {
        answered++;
        if (a === q.correctKey) correct++;
      }
    });
    return { answered, correct, total: allPool.length };
  }, [quizAnswers]);

  const rankedYct = useMemo(() => {
    const scored = yctQuestions.map((q) => ({
      ...q,
      _score: scoreTnpscRelevance(q),
      _tags: getYctModelTags(q)
    }));
    const filtered = scored.filter((q) => {
      if (yctFilterMode === 'numerical') return q._tags.includes('Numerical');
      if (yctFilterMode === 'statement') return q._tags.includes('Statement/Match');
      if (yctFilterMode === 'tnpsc') return q._score >= 4;
      return true;
    });
    const finalList = filtered.length > 0 ? filtered : scored;
    return finalList.sort((a, b) => b._score - a._score);
  }, [yctQuestions, yctFilterMode]);

  return (
    <div className="plab-hub">
      {/* Top Hero */}
      <div className="plab-hero">
        <div>
          <div className="cs-eyebrow">
            <Sparkles size={13} />
            <span>UNIT VI · TARGET 30 / 30 SCORE BLUEPRINT (CODE 400)</span>
          </div>
          <h2>Power Systems Interactive Lab &amp; TNPSC PYQ Master Guide</h2>
          <p className="cs-hero-desc">
            Hands-on simulations with clickable <strong>“Why does this happen?”</strong> explanations, deep notes covering every Code 400 topic, TNPSC-style Statement/Match/Numerical questions, and a smart YCT question picker.
          </p>
        </div>
        <div className="cs-hero-actions">
          <button
            type="button"
            className={`cs-action-btn ${showTamil ? 'active' : ''}`}
            onClick={() => setShowTamil((v) => !v)}
          >
            <Languages size={15} />
            <span>{showTamil ? 'Tamil + EN' : 'English Only'}</span>
          </button>
          {onOpenAuLinks && (
            <button type="button" className="btn btn-secondary btn-sm" onClick={onOpenAuLinks}>
              <BookOpen size={15} />
              <span>AU Notes &amp; Links</span>
            </button>
          )}
        </div>
      </div>

      {/* Sub-navigation */}
      <div className="plab-subtabs" role="tablist" aria-label="Power Lab sections">
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'labs'}
          className={`plab-subtab ${subTab === 'labs' ? 'active' : ''}`}
          onClick={() => setSubTab('labs')}
        >
          <Activity size={15} />
          <span>Live Labs (11)</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'notes'}
          className={`plab-subtab ${subTab === 'notes' ? 'active' : ''}`}
          onClick={() => setSubTab('notes')}
        >
          <BookOpen size={15} />
          <span>30/30 Notes</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'quiz'}
          className={`plab-subtab ${subTab === 'quiz' ? 'active' : ''}`}
          onClick={() => setSubTab('quiz')}
        >
          <ClipboardCheck size={15} />
          <span>Quiz &amp; Drill ({quizStats.correct}/{quizStats.total})</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'mock'}
          className={`plab-subtab ${subTab === 'mock' ? 'active' : ''}`}
          onClick={() => setSubTab('mock')}
        >
          <Timer size={15} />
          <span>30-Q Mock</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'checker'}
          className={`plab-subtab ${subTab === 'checker' ? 'active' : ''}`}
          onClick={() => setSubTab('checker')}
        >
          <Calculator size={15} />
          <span>Numerical Checker</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'yctpick'}
          className={`plab-subtab ${subTab === 'yctpick' ? 'active' : ''}`}
          onClick={() => setSubTab('yctpick')}
        >
          <Cpu size={15} />
          <span>YCT Picker</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'tngrid'}
          className={`plab-subtab ${subTab === 'tngrid' ? 'active' : ''}`}
          onClick={() => setSubTab('tngrid')}
        >
          <MapPin size={15} />
          <span>TN Grid Facts</span>
        </button>
      </div>

      {/* VIEW 1: LIVE PRACTICAL LABS */}
      {subTab === 'labs' && <PowerSystemInteractiveLabs />}

      {/* VIEW: 30-Q GRAND MOCK */}
      {subTab === 'mock' && (
        <PowerSystemGrandMock
          showTamil={showTamil}
          onJumpToNotes={() => setSubTab('notes')}
        />
      )}

      {/* VIEW: STEP-BY-STEP NUMERICAL CHECKER */}
      {subTab === 'checker' && <PowerSystemNumericalChecker />}

      {/* VIEW: TAMIL NADU / TANGEDCO GRID QUICK-FACTS */}
      {subTab === 'tngrid' && (
        <div className="plab-notes-stack">
          <div className="plab-card">
            <h3>Tamil Nadu Grid Voltage Hierarchy (TANTRANSCO / TANGEDCO)</h3>
            <div className="table-scroll">
              <table className="cs-table">
                <thead>
                  <tr><th>Voltage Level</th><th>Grid Role</th><th>Key Exam Detail</th></tr>
                </thead>
                <tbody>
                  {TN_GRID_FACTS.voltages.map((v, i) => (
                    <tr key={i}>
                      <td className="cs-td-key">{v.level}</td>
                      <td>{v.role}</td>
                      <td>{v.note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <div className="plab-card">
            <h3>Major Power Stations in Tamil Nadu</h3>
            <div className="table-scroll">
              <table className="cs-table">
                <thead>
                  <tr><th>Station / Hub</th><th>Type</th><th>TNPSC / Interview Note</th></tr>
                </thead>
                <tbody>
                  {TN_GRID_FACTS.plants.map((p, i) => (
                    <tr key={i}>
                      <td className="cs-td-key">{p.name}</td>
                      <td>{p.type}</td>
                      <td>{p.note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <ul className="plab-notes-list">
              {TN_GRID_FACTS.quickNotes.map((n, i) => (
                <li key={i}>{n}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* VIEW 2: DEEP 30/30 TNPSC NOTES */}
      {subTab === 'notes' && (
        <div className="plab-notes-stack">
          {TNPSC_PS_PILLARS.map((p) => (
            <article key={p.id} className="cs-section-card plab-pillar-card">
              <header className="cs-section-head">
                <div>
                  <h3>{p.title}</h3>
                  <p className="cs-section-sub">
                    <strong>PYQ Pattern:</strong> {p.tnpscPattern}
                  </p>
                  <p className="cs-section-sub">
                    <strong>AU Reference:</strong> {p.auMapping}
                  </p>
                </div>
                <span className="weight-pill-sm">{p.weightage}</span>
              </header>

              <ul className="plab-notes-list">
                {p.deepNotesEn.map((line, i) => (
                  <li key={i}>{line}</li>
                ))}
              </ul>

              {showTamil && p.deepNotesTa && (
                <div className="plab-ta-box">
                  <div className="plab-ta-title"><Languages size={14} /> தமிழ் சுருக்கம் (Quick Recall)</div>
                  <ul>
                    {p.deepNotesTa.map((t, i) => (
                      <li key={i}>{t}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="cs-formulas-grid">
                {p.formulas.map((f, fi) => (
                  <div key={fi} className="cs-formula-card">
                    <div className="cs-formula-top">
                      <span className="cs-formula-label">{f.label}</span>
                      <span className="cs-unit-tag">Unit: {f.unit}</span>
                    </div>
                    <div className="cs-formula-math">
                      <FormulaBlock latex={f.latex} />
                    </div>
                  </div>
                ))}
              </div>

              {p.workedPyq && (
                <div className="plab-worked-box">
                  <div className="plab-worked-head">
                    <HelpCircle size={15} />
                    <span>Worked TNPSC-Model PYQ</span>
                  </div>
                  <p className="plab-worked-stem">{p.workedPyq.stem}</p>
                  <ol className="plab-worked-steps">
                    {p.workedPyq.steps.map((s, si) => (
                      <li key={si}>{s}</li>
                    ))}
                  </ol>
                  <div className="plab-worked-ans">Answer: <strong>{p.workedPyq.answer}</strong></div>
                </div>
              )}
            </article>
          ))}
        </div>
      )}

      {/* VIEW 3: TNPSC-MODEL PRACTICE QUIZ + BLIND-SPOT DRILL */}
      {subTab === 'quiz' && (
        <div className="plab-quiz-wrap">
          <div className="plab-selector-row">
            <button
              type="button"
              className={`plab-tab-btn ${quizDeck === 'core' ? 'active' : ''}`}
              onClick={() => { setQuizDeck('core'); setQuizPillar('all'); }}
            >
              Core TNPSC-Model Quiz ({TNPSC_PS_QUIZ.length})
            </button>
            <button
              type="button"
              className={`plab-tab-btn ${quizDeck === 'drill' ? 'active' : ''}`}
              onClick={() => { setQuizDeck('drill'); setQuizPillar('all'); }}
            >
              Blind-Spot Drill: Stability &amp; FACTS ({STABILITY_FACTS_DRILL.length})
            </button>
          </div>
          <div className="cs-toolbar">
            <div className="cs-filter-group">
              {(quizDeck === 'drill'
                ? [
                    { id: 'all', label: 'All (24)' },
                    { id: 'stability', label: 'Stability (12)' },
                    { id: 'transmission', label: 'FACTS & Comp. (12)' }
                  ]
                : [
                    { id: 'all', label: 'All Pillars (18)' },
                    { id: 'generation', label: 'Generation' },
                    { id: 'transmission', label: 'Transmission' },
                    { id: 'loadflow', label: 'PU & Load Flow' },
                    { id: 'faults', label: 'Faults' },
                    { id: 'stability', label: 'Stability' },
                    { id: 'protection', label: 'Protection' }
                  ]
              ).map((fp) => (
                <button
                  key={fp.id}
                  type="button"
                  className={`cs-filter-btn ${quizPillar === fp.id ? 'active' : ''}`}
                  onClick={() => setQuizPillar(fp.id)}
                >
                  {fp.label}
                </button>
              ))}
            </div>
            <div className="plab-score-pill">
              Total Score: <strong>{quizStats.correct}</strong> / {quizStats.answered} answered
            </div>
          </div>

          <div className="plab-notes-stack">
            {filteredQuiz.map((q, idx) => {
              const picked = quizAnswers[q.id];
              const isRight = picked === q.correctKey;
              return (
                <article key={q.id} className="plab-q-card">
                  <div className="plab-q-meta">
                    <span className="plab-q-num">Q{idx + 1}</span>
                    <span className="cs-unit-tag">{q.type}</span>
                    <span className="plab-q-pillar">{q.pillar.toUpperCase()}</span>
                  </div>
                  <p className="plab-q-stem">{q.question}</p>
                  <div className="plab-opts-grid">
                    {Object.entries(q.options).map(([optKey, optVal]) => {
                      let cls = 'plab-opt-btn';
                      if (picked) {
                        if (optKey === q.correctKey) cls += ' correct';
                        else if (optKey === picked) cls += ' wrong';
                      }
                      return (
                        <button
                          key={optKey}
                          type="button"
                          className={cls}
                          onClick={() => setQuizAnswers((prev) => ({ ...prev, [q.id]: optKey }))}
                        >
                          <span className="plab-opt-key">{optKey}</span>
                          <span>{optVal}</span>
                        </button>
                      );
                    })}
                  </div>
                  {picked && (
                    <div className={`plab-exp-box ${isRight ? 'right' : 'wrong'}`}>
                      <div className="plab-exp-title">
                        {isRight ? <CheckCircle2 size={16} /> : <XCircle size={16} />}
                        <strong>{isRight ? 'Correct!' : `Incorrect — Answer is ${q.correctKey}`}</strong>
                      </div>
                      <p><strong>Why {q.correctKey} is right:</strong> {q.whyCorrect}</p>
                      <p><strong>Common trap / others:</strong> {q.whyOthersWrong}</p>
                      {showTamil && q.tamil && <p className="plab-why-ta"><strong>தமிழ்:</strong> {q.tamil}</p>}
                      <TeacherExplainBox
                        q={{
                          id: `pslab-${q.id}`,
                          question: q.question,
                          options: q.options || {},
                          correctKey: q.correctKey || '',
                          explanation: q.whyCorrect || ''
                        }}
                        unitTitle="Power Systems"
                        topicTitle={q.pillar || ''}
                      />
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* VIEW 4: SMART TNPSC-MODEL YCT SELECTOR */}
      {subTab === 'yctpick' && (
        <div className="plab-yct-wrap">
          <div className="plab-card">
            <div className="cs-visual-controls">
              <label className="cs-slider-ctrl">
                <span><Filter size={13} /> Unit 6 YCT Topic Bank</span>
                <select
                  className="plab-select"
                  value={selectedYctFile}
                  onChange={(e) => setSelectedYctFile(e.target.value)}
                >
                  {UNIT6_YCT_FILES.map((f) => (
                    <option key={f.slug} value={f.slug}>{f.label}</option>
                  ))}
                </select>
              </label>
              <div className="cs-filter-group">
                {[
                  { id: 'tnpsc', label: 'TNPSC/AE Priority' },
                  { id: 'numerical', label: 'Numericals' },
                  { id: 'statement', label: 'Statement/Match' },
                  { id: 'all', label: 'All Questions' }
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    className={`cs-filter-btn ${yctFilterMode === m.id ? 'active' : ''}`}
                    onClick={() => setYctFilterMode(m.id)}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="plab-yct-meta-row">
              <span>
                Showing <strong>{Math.min(yctLimit, rankedYct.length)}</strong> of{' '}
                <strong>{rankedYct.length}</strong> ranked questions (from {yctQuestions.length} real YCT questions).
              </span>
              <div className="plab-yct-actions">
                <button
                  type="button"
                  className={`cs-filter-btn ${showAllCrops ? 'active' : ''}`}
                  onClick={() => setShowAllCrops((v) => !v)}
                  title="Automatically open original PDF crop for every question and answer"
                >
                  {showAllCrops ? <EyeOff size={13} /> : <Eye size={13} />}{' '}
                  {showAllCrops ? 'Auto-Crop Only' : 'Show All Original Crops'}
                </button>
                {onOpenYctTopic && (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => onOpenYctTopic(selectedYctFile)}
                  >
                    Open Full Topic in YCT <ArrowRight size={14} />
                  </button>
                )}
              </div>
            </div>
          </div>

          {yctLoading ? (
            <div className="loading-state">Selecting TNPSC-model questions from Unit 6 YCT bank...</div>
          ) : rankedYct.length === 0 ? (
            <div className="empty-state">No questions found for this selection.</div>
          ) : (
            <div className="plab-notes-stack">
              {rankedYct.slice(0, yctLimit).map((q, idx) => {
                const picked = yctAnswers[q.id];
                const isRight = picked === q.correctKey;
                const isRevealed = Boolean(picked || revealedYct[q.id]);
                const qMeta = classifyQuestionStructure(q);
                return (
                  <article key={q.id} className="plab-q-card">
                    <div className="plab-yct-card-head">
                      <div className="plab-q-meta">
                        <span className="plab-q-num">#{idx + 1} · p.{q.page} Q{q.yctNumber}</span>
                        <QuestionTypeTags meta={qMeta} />
                        {q._tags.map((t) => (
                          <span key={t} className="cs-unit-tag">{t}</span>
                        ))}
                        {(q.sourceExams || []).slice(0, 2).map((se, i) => (
                          <span key={i} className="plab-q-pillar">{se}</span>
                        ))}
                      </div>
                      {q.page && (
                        <button
                          type="button"
                          className={`yct-pdf-chip ${qMeta.isDiagram ? 'urgent' : ''}`}
                          onClick={() => openPdfForQuestion(q)}
                          title={`Open exact ${q.volume || 'PDF'} Page ${q.page}`}
                        >
                          <FileImage size={13} /> Exact PDF ({q.volume || 'Vol'} · p.{q.page})
                        </button>
                      )}
                    </div>
                    <StructuredQuestionStem question={q.question} meta={qMeta} />
                    <YctPdfCropBlock
                      q={q}
                      part="question"
                      autoOpen={showAllCrops || qMeta.shouldAutoCropQ}
                      onOpenFullPage={openPdfForQuestion}
                    />
                    <div className="plab-opts-grid">
                      {Object.entries(q.options || {}).map(([optKey, optVal]) => {
                        let cls = 'plab-opt-btn';
                        if (picked) {
                          if (optKey === q.correctKey) cls += ' correct';
                          else if (optKey === picked) cls += ' wrong';
                        } else if (isRevealed && optKey === q.correctKey) {
                          cls += ' correct';
                        }
                        return (
                          <button
                            key={optKey}
                            type="button"
                            className={cls}
                            onClick={() => setYctAnswers((prev) => ({ ...prev, [q.id]: optKey }))}
                          >
                            <span className="plab-opt-key">{optKey}</span>
                            <span>{optVal}</span>
                          </button>
                        );
                      })}
                    </div>
                    <div className="plab-yct-card-foot">
                      {!picked && (
                        <button
                          type="button"
                          className="yct-reveal-btn"
                          onClick={() =>
                            setRevealedYct((prev) => ({ ...prev, [q.id]: !prev[q.id] }))
                          }
                        >
                          {isRevealed ? <EyeOff size={13} /> : <Eye size={13} />}{' '}
                          {isRevealed ? 'Hide Answer & Crop' : 'Show Answer & Original Crop'}
                        </button>
                      )}
                    </div>
                    {isRevealed && (
                      <div className={`plab-exp-box ${picked ? (isRight ? 'right' : 'wrong') : 'right'}`}>
                        <div className="plab-exp-title">
                          {picked ? (
                            isRight ? <CheckCircle2 size={16} /> : <XCircle size={16} />
                          ) : (
                            <CheckCircle2 size={16} />
                          )}
                          <strong>
                            {picked
                              ? isRight
                                ? 'Correct!'
                                : `Answer: ${q.correctKey}`
                              : `Answer: ${q.correctKey}`}
                          </strong>
                        </div>
                        <p>{q.explanation || 'Refer to the original PDF crop or topic notes for detailed derivation.'}</p>
                        <YctPdfCropBlock
                          q={q}
                          part="answer"
                          autoOpen={true}
                          onOpenFullPage={openPdfForQuestion}
                        />
                        <TeacherExplainBox q={q} unitTitle="Power Systems" meta={qMeta} />
                      </div>
                    )}
                  </article>
                );
              })}
              {rankedYct.length > yctLimit && (
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setYctLimit((n) => n + 15)}
                >
                  Load 15 More TNPSC-Ranked YCT Questions
                </button>
              )}
            </div>
          )}
        </div>
      )}

      <PdfPagePreviewModal modal={pdfModal} onClose={() => setPdfModal(null)} />
    </div>
  );
}
