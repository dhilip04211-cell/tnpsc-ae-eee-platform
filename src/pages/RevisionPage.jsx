import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { RotateCcw, Bookmark, Sigma, AlertCircle, BookOpen, CheckCircle2, Filter, FileText } from 'lucide-react';
import { api } from '../utils/api';
import MathText, { FormulaBlock } from '../components/MathText';
import PyqCard from '../components/PyqCard';
import YctNotesPanel from '../components/YctNotesPanel';

export default function RevisionPage() {
  const [data, setData] = useState(null);
  const [selectedTopicIds, setSelectedTopicIds] = useState([]);
  const [activeTab, setActiveTab] = useState('topics');
  const [showTopicPicker, setShowTopicPicker] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadRevision = (topicIds = selectedTopicIds) => {
    setLoading(true);
    api.getRevision(topicIds)
      .then(setData)
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadRevision([]);
  }, []);

  const toggleTopicSelection = (id) => {
    const next = selectedTopicIds.includes(id)
      ? selectedTopicIds.filter(t => t !== id)
      : [...selectedTopicIds, id];
    setSelectedTopicIds(next);
    loadRevision(next);
  };

  const markTopicReviewed = async (topicId) => {
    await api.toggleRevision('topic', topicId, { markReviewed: true });
    loadRevision(selectedTopicIds);
  };

  if (loading && !data) return <div className="loading-state">Loading revision workspace...</div>;
  if (!data) return null;

  const {
    allTopics,
    revisionTopics,
    bookmarkedFormulas,
    highYieldFormulas,
    importantNotes,
    incorrectPyqs,
    attemptedPyqs
  } = data;

  return (
    <div className="revision-page">
      <div className="page-header-row">
        <div>
          <h1>Revision System</h1>
          <p className="muted-text">
            Revise bookmarked formulas, high-priority concepts, incorrect questions, and topics marked for revision.
          </p>
        </div>
        <button
          type="button"
          className={`btn ${showTopicPicker ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => setShowTopicPicker(s => !s)}
        >
          <Filter size={16} />
          {selectedTopicIds.length > 0
            ? `Filtered: ${selectedTopicIds.length} Selected Topic(s)`
            : 'Select Specific Topics to Revise'}
        </button>
      </div>

      {showTopicPicker && (
        <div className="topic-picker-panel">
          <div className="topic-picker-header">
            <strong>Select Only the Topics You Want to Revise:</strong>
            <div className="picker-btns">
              <button
                type="button"
                className="btn-link"
                onClick={() => { setSelectedTopicIds([]); loadRevision([]); }}
              >
                Clear Filter (Show All)
              </button>
            </div>
          </div>
          <div className="topic-picker-chips">
            {allTopics.map(t => (
              <button
                key={t.id}
                type="button"
                className={`chip-toggle ${selectedTopicIds.includes(t.id) ? 'active' : ''}`}
                onClick={() => toggleTopicSelection(t.id)}
              >
                U{t.roman_numeral}: {t.title}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Revision Tabs */}
      <div className="revision-tabs">
        <button type="button" className={`rev-tab ${activeTab === 'topics' ? 'active' : ''}`} onClick={() => setActiveTab('topics')}>
          <RotateCcw size={15} /> Topics for Revision ({revisionTopics.length})
        </button>
        <button type="button" className={`rev-tab ${activeTab === 'formulas' ? 'active' : ''}`} onClick={() => setActiveTab('formulas')}>
          <Sigma size={15} /> Formula Revision ({bookmarkedFormulas.length} saved • {highYieldFormulas.length} high-yield)
        </button>
        <button type="button" className={`rev-tab ${activeTab === 'notes' ? 'active' : ''}`} onClick={() => setActiveTab('notes')}>
          <BookOpen size={15} /> Quick Notes & Concepts ({importantNotes.length})
        </button>
        <button type="button" className={`rev-tab ${activeTab === 'incorrect' ? 'active' : ''}`} onClick={() => setActiveTab('incorrect')}>
          <AlertCircle size={15} /> Incorrect PYQs ({incorrectPyqs.length})
        </button>
        <button type="button" className={`rev-tab ${activeTab === 'attempted' ? 'active' : ''}`} onClick={() => setActiveTab('attempted')}>
          <CheckCircle2 size={15} /> Previously Attempted ({attemptedPyqs.length})
        </button>
        <button type="button" className={`rev-tab ${activeTab === 'yct-notes' ? 'active' : ''}`} onClick={() => setActiveTab('yct-notes')}>
          <FileText size={15} /> YCT Capsule Notes (174 pp.)
        </button>
      </div>

      {/* Tab Content */}
      {activeTab === 'topics' && (
        <div className="revision-list">
          {revisionTopics.length === 0 ? (
            <div className="empty-state">
              No topics are currently marked for revision. Open any topic page and click <strong>Add to Revision</strong>!
            </div>
          ) : (
            revisionTopics.map(t => (
              <div key={t.id} className="rev-topic-card">
                <div className="rev-topic-top">
                  <div>
                    <span className="badge badge-blue">Unit {t.roman_numeral}: {t.unit_title}</span>
                    <h3><Link to={`/topic/${t.slug}`}>{t.title}</Link></h3>
                  </div>
                  <div className="rev-topic-actions">
                    <span className="muted-text small">Reviewed {t.review_count}x</span>
                    <button type="button" className="btn btn-sm btn-primary" onClick={() => markTopicReviewed(t.id)}>
                      Mark Reviewed Today
                    </button>
                  </div>
                </div>
                {t.quick_revision_notes && (
                  <div className="quick-rev-box mt-12">
                    <MathText text={t.quick_revision_notes} />
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === 'formulas' && (
        <div className="revision-formulas-wrap">
          {bookmarkedFormulas.length > 0 && (
            <>
              <h3><Bookmark size={17} /> Your Bookmarked / Revision Formulas</h3>
              <div className="formulas-grid mt-12">
                {bookmarkedFormulas.map(f => (
                  <div key={f.id} className="formula-card formula-high-yield">
                    <div className="formula-card-top">
                      <div>
                        <Link to={`/topic/${f.topicSlug}`} className="badge badge-blue">
                          Unit {f.romanNumeral}: {f.topicTitle}
                        </Link>
                        <h4 className="mt-8">{f.title}</h4>
                      </div>
                    </div>
                    <div className="formula-display-box"><FormulaBlock latex={f.formulaLatex} /></div>
                    {f.shortcutTip && <div className="formula-shortcut"><MathText text={f.shortcutTip} /></div>}
                  </div>
                ))}
              </div>
            </>
          )}

          <h3 className="mt-24"><Sigma size={17} /> High-Yield Exam Formula Sheet</h3>
          <div className="formulas-grid mt-12">
            {highYieldFormulas.map(f => (
              <div key={f.id} className="formula-card">
                <div className="formula-card-top">
                  <div>
                    <Link to={`/topic/${f.topicSlug}`} className="badge badge-gray">
                      Unit {f.romanNumeral}: {f.topicTitle}
                    </Link>
                    <h4 className="mt-8">{f.title}</h4>
                  </div>
                </div>
                <div className="formula-display-box"><FormulaBlock latex={f.formulaLatex} /></div>
                {f.unitsNote && <div className="formula-note">{f.unitsNote}</div>}
                {f.shortcutTip && <div className="formula-shortcut"><MathText text={f.shortcutTip} /></div>}
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'notes' && (
        <div className="revision-list">
          {importantNotes.length === 0 ? (
            <div className="empty-state">
              Bookmark or select topics above to view consolidated quick revision notes and important exam points.
            </div>
          ) : (
            importantNotes.map(n => (
              <div key={n.topic_id} className="rev-topic-card">
                <Link to={`/topic/${n.slug}`} className="badge badge-blue">Unit {n.roman_numeral}</Link>
                <h3 className="mt-8"><Link to={`/topic/${n.slug}`}>{n.title}</Link></h3>
                {n.quick_revision_notes && <MathText text={n.quick_revision_notes} />}
                {n.examPoints?.length > 0 && (
                  <ul className="points-list mt-12">
                    {n.examPoints.map((pt, i) => <li key={i}><MathText text={pt} /></li>)}
                  </ul>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === 'incorrect' && (
        <div className="pyq-list">
          {incorrectPyqs.length === 0 ? (
            <div className="empty-state">No incorrect PYQs recorded yet.</div>
          ) : (
            incorrectPyqs.map((q, i) => (
              <PyqCard key={q.id} pyq={q} indexLabel={`Retry #${i + 1}`} onStatusChange={() => loadRevision(selectedTopicIds)} />
            ))
          )}
        </div>
      )}

      {activeTab === 'attempted' && (
        <div className="pyq-list">
          {attemptedPyqs.length === 0 ? (
            <div className="empty-state">No attempted PYQs yet.</div>
          ) : (
            attemptedPyqs.map((q, i) => (
              <PyqCard key={q.id} pyq={q} indexLabel={`Attempted #${i + 1}`} onStatusChange={() => loadRevision(selectedTopicIds)} />
            ))
          )}
        </div>
      )}
      {activeTab === 'yct-notes' && (
        <YctNotesPanel />
      )}
    </div>
  );
}
