import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import {
  Play,
  Award,
  Layers,
  BookOpen,
  Calendar,
  Shuffle,
  AlertCircle,
  Bookmark,
  Clock,
  CheckCircle2,
  Cpu
} from 'lucide-react';
import { api } from '../utils/api';
import { useToast } from '../context/ToastContext';
import YctPracticePanel from '../components/YctPracticePanel';

export default function PracticePage() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') === 'yct1' || searchParams.get('tab') === 'yct' ? 'yct1' : 'modes';
  const initialYctUnit = searchParams.get('unit') ? Number(searchParams.get('unit')) : null;
  const [yctCount, setYctCount] = useState(null);

  const [units, setUnits] = useState([]);
  const [topics, setTopics] = useState([]);
  const [subtopics, setSubtopics] = useState([]);
  const [attempts, setAttempts] = useState([]);

  const [selectedUnit, setSelectedUnit] = useState('1');
  const [selectedTopic, setSelectedTopic] = useState('');
  const [selectedSubtopic, setSelectedSubtopic] = useState('');
  const [selectedYear, setSelectedYear] = useState('2024');
  const [mixedUnits, setMixedUnits] = useState([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  const [questionCount, setQuestionCount] = useState(25);
  const [sourceMix, setSourceMix] = useState('mixed');
  const [negativeMarking, setNegativeMarking] = useState(0);
  const [launching, setLaunching] = useState(false);

  const switchTab = (tab) => {
    const next = new URLSearchParams(searchParams);
    if (tab === 'yct1') next.set('tab', 'yct1');
    else {
      next.delete('tab');
      next.delete('unit');
    }
    setSearchParams(next, { replace: true });
  };

  const handleYctIndexLoaded = useCallback((data) => {
    if (data?.totalQuestions) setYctCount(data.totalQuestions);
  }, []);

  useEffect(() => {
    api.getUnits().then(d => setUnits(d.units || [])).catch(() => {});
    api.getTopicsIndex().then(d => {
      setTopics(d.topics || []);
      setSubtopics(d.subtopics || []);
      if (d.topics?.[0]) setSelectedTopic(String(d.topics[0].id));
    }).catch(() => {});
    api.getPracticeAttempts().then(d => setAttempts(d.attempts || [])).catch(() => {});
    fetch('/data/yct/index.json')
      .then(r => (r.ok ? r.json() : null))
      .then(d => {
        if (d?.totalQuestions) setYctCount(d.totalQuestions);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const subs = subtopics.filter(s => String(s.topic_id) === String(selectedTopic));
    if (subs[0]) setSelectedSubtopic(String(subs[0].id));
    else setSelectedSubtopic('');
  }, [selectedTopic, subtopics]);

  const startTest = async (config) => {
    setLaunching(true);
    try {
      const res = await api.createPracticeExam({ negativeMarking, ...config });
      navigate(`/exam/${res.attemptId}`);
    } catch (e) {
      showToast(e.message || 'Could not start exam. Please check your selected options.', 'error');
    } finally {
      setLaunching(false);
    }
  };

  const toggleMixedUnit = (num) => {
    setMixedUnits(prev =>
      prev.includes(num) ? prev.filter(n => n !== num) : [...prev, num].sort((a, b) => a - b)
    );
  };

  const topicSubs = subtopics.filter(s => String(s.topic_id) === String(selectedTopic));

  return (
    <div className="practice-page">
      <div className="page-header-row">
        <div>
          <h1>Practice & Mock Examination Engine</h1>
          <p className="muted-text">
            Timed examination interface with question palette, Mark for Review, auto-save, and hidden solutions until submission.
          </p>
        </div>
        {activeTab === 'modes' && (
          <div className="source-mix-control">
            <label>
              <span>Question Source Pool:</span>
              <select value={sourceMix} onChange={e => setSourceMix(e.target.value)}>
                <option value="mixed">Original PYQs + Generated Practice (Labelled)</option>
                <option value="all_with_yct">PYQs + Generated + YCT Vol-I &amp; II (15,662 Qs)</option>
                <option value="yct_only">YCT Vol-I &amp; II Questions Only</option>
                <option value="pyq_only">Original PYQs Only (2024–2026)</option>
                <option value="generated_only">Generated Syllabus Questions Only</option>
              </select>
            </label>
            <label>
              <span>Negative Marking:</span>
              <select value={negativeMarking} onChange={e => setNegativeMarking(Number(e.target.value))}>
                <option value={0}>None (TNPSC Standard: 0)</option>
                <option value={0.25}>−0.25 per wrong (−¼)</option>
                <option value={0.33}>−0.33 per wrong (−⅓)</option>
              </select>
            </label>
          </div>
        )}
      </div>

      {/* Top Practice Section Tabs */}
      <div className="yct-page-tabs" role="tablist" aria-label="Practice question sections">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'modes'}
          className={`yct-page-tab ${activeTab === 'modes' ? 'active' : ''}`}
          onClick={() => switchTab('modes')}
        >
          <Award size={16} /> Practice &amp; Mock Modes
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'yct1'}
          className={`yct-page-tab ${activeTab === 'yct1' ? 'active' : ''}`}
          onClick={() => switchTab('yct1')}
        >
          <Cpu size={16} /> YCT Bank · All Units
          {yctCount ? <span className="yct-tab-count">{yctCount.toLocaleString()} Qs</span> : null}
        </button>
      </div>

      {activeTab === 'yct1' ? (
        <YctPracticePanel
          initialUnitNumber={initialYctUnit}
          onIndexLoaded={handleYctIndexLoaded}
        />
      ) : (
      <>
      {/* Mode Cards Grid (All 8 Modes + YCT Bank) */}
      <div className="practice-modes-grid">
        {/* YCT Full Bank Featured Card */}
        <div className="mode-card mode-card-yct">
          <div className="mode-icon bg-indigo"><Cpu size={22} /></div>
          <div className="mode-body">
            <h3>YCT Question Bank · All 10 Code 400 Units (I–X)</h3>
            <p>
              {yctCount ? `${yctCount.toLocaleString()} extracted MCQs` : 'Complete extracted MCQs'} from
              YCT Vol-I &amp; Vol-II PDFs, placed directly into every respective Unit, syllabus topic, and subtopic with solutions &amp; quick 25-Q quizzes.
            </p>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => switchTab('yct1')}
            >
              <BookOpen size={16} /> Open YCT Question Bank
            </button>
          </div>
        </div>

        {/* 6. Full 200-Q Mock Exam */}
        <div className="mode-card mode-card-featured">
          <div className="mode-icon bg-blue"><Award size={22} /></div>
          <div className="mode-body">
            <h3>6. Full 200-Question AE Mock Examination</h3>
            <p>
              Official Code 400 blueprint: 200 questions across all 10 units weighted identically to TNPSC/TNEB AE
              (25+20+20+15+25+30+15+15+10+25 = 200) • 3 Hours (180 mins).
            </p>
            <button
              type="button"
              className="btn btn-primary"
              disabled={launching}
              onClick={() => startTest({ mode: 'full_mock', sourceMix, negativeMarking })}
            >
              <Play size={16} /> Start 200-Question Mock Exam
            </button>
          </div>
        </div>

        {/* 4. Year-wise PYQ Practice */}
        <div className="mode-card">
          <div className="mode-icon bg-indigo"><Calendar size={20} /></div>
          <div className="mode-body">
            <h3>4. Year-Wise Original PYQ Paper</h3>
            <p>Attempt a complete official 200-question paper under timed CBT exam conditions.</p>
            <div className="mode-controls">
              <select value={selectedYear} onChange={e => setSelectedYear(e.target.value)}>
                <option value="2024">2024 Code 400 Paper</option>
                <option value="2025">2025 Code 400 Paper</option>
                <option value="2026">2026 Code 400 Paper</option>
              </select>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={launching}
                onClick={() => startTest({ mode: 'year_pyq', year: Number(selectedYear) })}
              >
                Start Paper
              </button>
            </div>
          </div>
        </div>

        {/* 3. Unit-wise Practice */}
        <div className="mode-card">
          <div className="mode-icon bg-green"><Layers size={20} /></div>
          <div className="mode-body">
            <h3>3. Unit-Wise Practice</h3>
            <p>Focus on any single Code 400 unit (Unit I through Unit X).</p>
            <div className="mode-controls">
              <select value={selectedUnit} onChange={e => setSelectedUnit(e.target.value)}>
                {units.map(u => (
                  <option key={u.unitNumber} value={u.unitNumber}>
                    Unit {u.romanNumeral}: {u.title} ({u.questionWeightage} Qs)
                  </option>
                ))}
              </select>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={launching}
                onClick={() => startTest({ mode: 'unit', unitNumber: Number(selectedUnit), count: questionCount, sourceMix })}
              >
                Start ({questionCount} Qs)
              </button>
            </div>
          </div>
        </div>

        {/* 1. Topic-wise Practice */}
        <div className="mode-card">
          <div className="mode-icon bg-blue"><BookOpen size={20} /></div>
          <div className="mode-body">
            <h3>1. Topic-Wise Practice</h3>
            <p>Targeted exam drill on any specific syllabus topic.</p>
            <div className="mode-controls">
              <select value={selectedTopic} onChange={e => setSelectedTopic(e.target.value)}>
                {topics.map(t => (
                  <option key={t.id} value={t.id}>
                    U{t.roman_numeral}: {t.title}
                  </option>
                ))}
              </select>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={launching || !selectedTopic}
                onClick={() => startTest({ mode: 'topic', topicId: Number(selectedTopic), count: 15, sourceMix })}
              >
                Start Topic Test
              </button>
            </div>
          </div>
        </div>

        {/* 2. Subtopic-wise Practice */}
        <div className="mode-card">
          <div className="mode-icon bg-indigo"><BookOpen size={20} /></div>
          <div className="mode-body">
            <h3>2. Subtopic-Wise Practice</h3>
            <p>Granular practice focused on a single syllabus subtopic.</p>
            <div className="mode-controls">
              <select value={selectedSubtopic} onChange={e => setSelectedSubtopic(e.target.value)}>
                {topicSubs.map(st => (
                  <option key={st.id} value={st.id}>{st.title}</option>
                ))}
              </select>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={launching || !selectedSubtopic}
                onClick={() => startTest({ mode: 'subtopic', subtopicId: Number(selectedSubtopic), count: 10, sourceMix })}
              >
                Start Subtopic
              </button>
            </div>
          </div>
        </div>

        {/* 5. Mixed-unit Practice */}
        <div className="mode-card">
          <div className="mode-icon bg-amber"><Shuffle size={20} /></div>
          <div className="mode-body">
            <h3>5. Mixed-Unit Custom Practice</h3>
            <p>Pick any combination of units and question count:</p>
            <div className="unit-chips-select">
              {units.map(u => (
                <button
                  key={u.unitNumber}
                  type="button"
                  className={`chip-toggle ${mixedUnits.includes(u.unitNumber) ? 'active' : ''}`}
                  onClick={() => toggleMixedUnit(u.unitNumber)}
                >
                  U{u.romanNumeral}
                </button>
              ))}
            </div>
            <div className="mode-controls mt-8">
              <select value={questionCount} onChange={e => setQuestionCount(Number(e.target.value))}>
                <option value={15}>15 Questions</option>
                <option value={25}>25 Questions</option>
                <option value={50}>50 Questions</option>
                <option value={100}>100 Questions</option>
              </select>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={launching || mixedUnits.length === 0}
                onClick={() => startTest({ mode: 'mixed', unitNumbers: mixedUnits, count: questionCount, sourceMix })}
              >
                Start Mixed
              </button>
            </div>
          </div>
        </div>

        {/* 7. Incorrect Questions Practice */}
        <div className="mode-card">
          <div className="mode-icon bg-red"><AlertCircle size={20} /></div>
          <div className="mode-body">
            <h3>7. Incorrect Questions Practice</h3>
            <p>Re-attempt only the questions you previously answered incorrectly.</p>
            <button
              type="button"
              className="btn btn-secondary"
              disabled={launching}
              onClick={() => startTest({ mode: 'incorrect', count: 30 })}
            >
              Practice Incorrect Qs
            </button>
          </div>
        </div>

        {/* 8. Bookmarked Questions Practice */}
        <div className="mode-card">
          <div className="mode-icon bg-amber"><Bookmark size={20} /></div>
          <div className="mode-body">
            <h3>8. Bookmarked Questions Practice</h3>
            <p>Timed test built exclusively from your bookmarked PYQs and practice items.</p>
            <button
              type="button"
              className="btn btn-secondary"
              disabled={launching}
              onClick={() => startTest({ mode: 'bookmarked', count: 30 })}
            >
              Practice Bookmarked Qs
            </button>
          </div>
        </div>
      </div>

      {/* History */}
      <section className="panel-card mt-24">
        <div className="panel-header">
          <h3><Clock size={18} /> Mock Examination & Practice History</h3>
        </div>
        {attempts.length === 0 ? (
          <div className="empty-mini">No tests started yet. Launch any practice mode above!</div>
        ) : (
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Test</th>
                  <th>Total Qs</th>
                  <th>Status</th>
                  <th>Score</th>
                  <th>Accuracy</th>
                  <th>Time Taken</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {attempts.map(a => (
                  <tr key={a.id}>
                    <td><strong>{a.title}</strong></td>
                    <td>{a.total_questions}</td>
                    <td>
                      {a.status === 'submitted' ? (
                        <span className="badge badge-green"><CheckCircle2 size={13} /> Submitted</span>
                      ) : (
                        <span className="badge badge-amber">In Progress</span>
                      )}
                    </td>
                    <td>{a.status === 'submitted' ? `${a.score} / ${a.total_questions}` : '—'}</td>
                    <td>{a.status === 'submitted' ? `${a.accuracy_pct}%` : '—'}</td>
                    <td>{Math.floor((a.time_taken_seconds || 0) / 60)}m {(a.time_taken_seconds || 0) % 60}s</td>
                    <td>
                      <Link to={`/exam/${a.id}`} className="btn btn-sm btn-secondary">
                        {a.status === 'submitted' ? 'Review Solutions' : 'Resume Test'}
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      </>
      )}
    </div>
  );
}
