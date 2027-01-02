import React, { Suspense, lazy, useEffect, useState } from 'react';
import { useParams, Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Search,
  CheckCircle2,
  Circle,
  Bookmark,
  RotateCcw,
  FileQuestion,
  BookOpen,
  ArrowRight,
  ClipboardCheck,
  Sigma,
  Film,
  PlayCircle,
  Cpu,
  FileText,
  Sparkles,
  Activity,
  GraduationCap,
  Play,
  Square,
  TrendingUp
} from 'lucide-react';
import { api } from '../utils/api';
import { useToast } from '../context/ToastContext';
import YctPracticePanel from '../components/YctPracticePanel';
import YctNotesPanel from '../components/YctNotesPanel';
import ExtraDrivePyqsSection from '../components/ExtraDrivePyqsSection';
import UnitSprintBanner from '../components/UnitSprintBanner';
import { loadExtraDrivePyqs } from '../utils/extraPyqLoader';
import {
  computeUnitSprintStatus,
  getRunningUnitNumber,
  loadStudyMonitor,
  startCountdownSession,
  startUnitSprint,
  stopUnitSprint
} from '../utils/studyMonitor';
import { recordStudyHeartbeat } from '../utils/studyNotifications';

const UnitCheatSheetPanel = lazy(() => import('../components/UnitCheatSheetPanel'));
const PowerSystemLabPanel = lazy(() => import('../components/PowerSystemLabPanel'));
const AnnaUniversityLinksPanel = lazy(() => import('../components/AnnaUniversityLinksPanel'));
const UnitLabPanel = lazy(() => import('../components/UnitLabPanel'));
const UnitAuLinksPanel = lazy(() => import('../components/UnitAuLinksPanel'));

export default function UnitPage() {
  const { unitNumber } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get('tab');
  const isPowerSystems = Number(unitNumber) === 6;
  const activeTab =
    tabParam === 'drive'
      ? 'drive'
      : tabParam === 'yct'
      ? 'yct'
      : tabParam === 'notes'
      ? 'notes'
      : tabParam === 'cheatsheet'
      ? 'cheatsheet'
      : tabParam === 'powerlab' && isPowerSystems
      ? 'powerlab'
      : tabParam === 'unitlab' && !isPowerSystems
      ? 'unitlab'
      : tabParam === 'aulinks'
      ? 'aulinks'
      : 'syllabus';
  const initialTopicSlug = searchParams.get('topic') || '';
  const initialNotePage = searchParams.get('page') ? Number(searchParams.get('page')) : null;

  const [data, setData] = useState(null);
  const [yctUnit, setYctUnit] = useState(null);
  const [yctNotesUnit, setYctNotesUnit] = useState(null);
  const [driveUnitCount, setDriveUnitCount] = useState(0);
  const [allUnits, setAllUnits] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [sprintTick, setSprintTick] = useState(0);

  useEffect(() => {
    const bump = () => setSprintTick((t) => t + 1);
    window.addEventListener('ae-eee-monitor-updated', bump);
    window.addEventListener('ae-eee-account-switched', bump);
    return () => {
      window.removeEventListener('ae-eee-monitor-updated', bump);
      window.removeEventListener('ae-eee-account-switched', bump);
    };
  }, []);

  const switchTab = (tab, topicSlug = '') => {
    const next = new URLSearchParams(searchParams);
    if (tab === 'yct') {
      next.set('tab', 'yct');
      if (topicSlug) next.set('topic', topicSlug);
      else next.delete('topic');
    } else if (
      tab === 'drive' ||
      tab === 'notes' ||
      tab === 'cheatsheet' ||
      tab === 'powerlab' ||
      tab === 'unitlab' ||
      tab === 'aulinks'
    ) {
      next.set('tab', tab);
      next.delete('topic');
    } else {
      next.delete('tab');
      next.delete('topic');
    }
    setSearchParams(next, { replace: true });
  };

  useEffect(() => {
    let cancelled = false;
    fetch('/data/yct/index.json')
      .then(r => (r.ok ? r.json() : null))
      .then(idx => {
        if (cancelled || !idx?.units) return;
        const found = idx.units.find(u => u.unitNumber === Number(unitNumber)) || null;
        setYctUnit(found);
      })
      .catch(() => {});
    fetch('/data/yct-notes/index.json')
      .then(r => (r.ok ? r.json() : null))
      .then(idx => {
        if (cancelled || !idx?.units) return;
        const found = idx.units.find(u => u.unitNumber === Number(unitNumber)) || null;
        setYctNotesUnit(found);
      })
      .catch(() => {});
    loadExtraDrivePyqs()
      .then(bank => {
        if (cancelled || !Array.isArray(bank?.questions)) return;
        const uNum = Number(unitNumber);
        const cnt = bank.questions.filter(q => q && q.inSyllabus !== false && Number(q.unitNumber) === uNum).length;
        setDriveUnitCount(cnt);
      })
      .catch(() => {});
    api.getUnits()
      .then(d => {
        if (!cancelled && Array.isArray(d?.units)) setAllUnits(d.units);
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [unitNumber]);

  useEffect(() => {
    setLoading(true);
    setError('');
    api.getUnit(unitNumber, search)
      .then(setData)
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, [unitNumber, search]);

  const startUnitPractice = async () => {
    try {
      const res = await api.createPracticeExam({
        mode: 'unit',
        unitNumber: Number(unitNumber),
        count: data?.unit?.questionWeightage || 25,
        sourceMix: 'all_with_extra_pyq'
      });
      navigate(`/exam/${res.attemptId}`);
    } catch (e) {
      showToast(e.message || 'Could not start unit practice test.', 'error');
    }
  };

  if (loading && !data) return <div className="loading-state">Loading Unit {unitNumber} syllabus...</div>;
  if (error) return <div className="error-state">{error}</div>;
  if (!data) return null;

  const { unit, topics } = data;
  const isElectricMachines = Number(unit.unitNumber) === 5;
  const hasAnimatedVideos = Number(unit.unitNumber) >= 1 && Number(unit.unitNumber) <= 10;
  const yctTopicCountMap = Object.fromEntries(
    (yctUnit?.topics || []).map(t => [t.slug, t.total])
  );
  const yctTotal = yctUnit?.totalQuestions || 0;

  const monNow = loadStudyMonitor();
  const unitSprintRaw = monNow.unitSprints?.[Number(unit.unitNumber)];
  const unitSprint = unitSprintRaw ? computeUnitSprintStatus(unitSprintRaw, Date.now(), unit) : null;
  const runningUnitNum = getRunningUnitNumber(monNow);
  const blockedByOther = runningUnitNum !== null && runningUnitNum !== Number(unit.unitNumber);
  void sprintTick;

  return (
    <div className="unit-page">
      <div className="unit-header-card">
        <div className="unit-header-top">
          <div>
            <div className="unit-eyebrow">OFFICIAL TNPSC CODE 400 SYLLABUS</div>
            <h1>Unit {unit.romanNumeral} – {unit.title}</h1>
          </div>
          <div className="unit-header-actions">
            <span className="weight-pill-lg">{unit.questionWeightage} Questions Weightage</span>
            {unitSprint ? (
              <>
                <button
                  type="button"
                  className={`btn btn-sm ${unitSprint.needsStudyFast ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => document.getElementById('unit-sprint-anchor')?.scrollIntoView({ behavior: 'smooth', block: 'center' })}
                  title={unitSprint.studyFastMessage}
                >
                  <TrendingUp size={15} />
                  Progress: {unitSprint.studyPct}% · {unitSprint.remainingPct}% left ({unitSprint.remainingDaysLabel})
                </button>
                {!unitSprint.isCompleted && (
                  unitSprint.isPaused ? (
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      disabled={blockedByOther}
                      onClick={() => {
                        recordStudyHeartbeat();
                        startUnitSprint(unit.unitNumber, 4);
                      }}
                      title={blockedByOther ? `Stop Unit ${runningUnitNum} first to resume this unit` : 'Resume from frozen day'}
                    >
                      <Play size={13} /> {blockedByOther ? `Stop Unit ${runningUnitNum} First` : `Resume Day ${unitSprint.currentDayNum}`}
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => {
                        recordStudyHeartbeat();
                        stopUnitSprint(unit.unitNumber);
                      }}
                      style={{ color: '#b91c1c', borderColor: '#fca5a5' }}
                    >
                      <Square size={12} fill="currentColor" /> Stop Unit
                    </button>
                  )
                )}
              </>
            ) : (
              <button
                type="button"
                className="btn btn-secondary"
                disabled={blockedByOther}
                onClick={() => {
                  recordStudyHeartbeat();
                  startUnitSprint(unit.unitNumber, 4);
                }}
                title={blockedByOther ? `Stop Unit ${runningUnitNum} first to start another unit` : 'Manually start 4-day sprint'}
              >
                <Play size={15} /> {blockedByOther ? `Stop Unit ${runningUnitNum} First` : 'Start 4-Day Unit'}
              </button>
            )}
            {hasAnimatedVideos && (
              <Link to={`/unit/${unit.unitNumber}/animated-videos`} className="btn btn-video-cta">
                <Film size={17} /> Animated Videos
              </Link>
            )}
            {driveUnitCount > 0 && (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => switchTab('drive')}
              >
                <FileQuestion size={16} /> 7 Drive PYQs ({driveUnitCount})
              </button>
            )}
            {yctTotal > 0 && (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => switchTab('yct')}
              >
                <Cpu size={16} /> YCT Questions ({yctTotal.toLocaleString()})
              </button>
            )}
            <button type="button" className="btn btn-primary" onClick={startUnitPractice}>
              <ClipboardCheck size={17} /> Practice Unit {unit.romanNumeral}
            </button>
          </div>
        </div>

        <div className="official-syllabus-box">
          <div className="official-syllabus-label">Complete Official Syllabus Text (Verbatim):</div>
          <p>{unit.officialSyllabusText}</p>
        </div>

        <div className="unit-progress-summary">
          <div className="progress-meta-line">
            <span><strong>{unit.completedTopics}</strong> of <strong>{unit.totalTopics}</strong> Topics Completed</span>
            <strong>{unit.completionPct}%</strong>
          </div>
          <div className="progress-bar-lg">
            <div className="progress-bar-fill" style={{ width: `${unit.completionPct}%` }} />
          </div>
        </div>
      </div>

      {/* Persistent 4-Day Unit Sprint (Shows live Progress, Study Fast alerts & Extend option) */}
      <div id="unit-sprint-anchor">
        <UnitSprintBanner
          unitNumber={unit.unitNumber}
          unitRoman={unit.romanNumeral}
          unitTitle={unit.title}
          unitMeta={unit}
          onSwitchTab={(tab) => switchTab(tab)}
        />
      </div>

      {/* Unit Subnav Switcher (Syllabus Topics | YCT Questions | Animated Videos on Unit V) */}
      <div className="unit-subnav-bar" role="tablist" aria-label={`Unit ${unit.romanNumeral} menus`}>
        <button
          type="button"
          className={`unit-subnav-tab ${activeTab === 'syllabus' ? 'active' : ''}`}
          role="tab"
          aria-selected={activeTab === 'syllabus'}
          onClick={() => switchTab('syllabus')}
        >
          <BookOpen size={16} />
          <span>Syllabus Topics</span>
          <span className="unit-subnav-count">{unit.totalTopics}</span>
        </button>
        <button
          type="button"
          className={`unit-subnav-tab ${activeTab === 'drive' ? 'active' : ''}`}
          role="tab"
          aria-selected={activeTab === 'drive'}
          onClick={() => switchTab('drive')}
        >
          <FileQuestion size={16} />
          <span>7 Drive PYQs</span>
          <span className="unit-subnav-count">{driveUnitCount}</span>
        </button>
        <button
          type="button"
          className={`unit-subnav-tab ${activeTab === 'yct' ? 'active' : ''}`}
          role="tab"
          aria-selected={activeTab === 'yct'}
          onClick={() => switchTab('yct')}
        >
          <Cpu size={16} />
          <span>YCT Questions</span>
          <span className="unit-subnav-count">{yctTotal > 0 ? yctTotal.toLocaleString() : 'Vol-I'}</span>
        </button>
        <button
          type="button"
          className={`unit-subnav-tab ${activeTab === 'notes' ? 'active' : ''}`}
          role="tab"
          aria-selected={activeTab === 'notes'}
          onClick={() => switchTab('notes')}
        >
          <FileText size={16} />
          <span>YCT Notes</span>
          <span className="unit-subnav-count">{yctNotesUnit ? `${yctNotesUnit.totalPages}p` : 'PDF'}</span>
        </button>
        <button
          type="button"
          className={`unit-subnav-tab ${activeTab === 'cheatsheet' ? 'active' : ''}`}
          role="tab"
          aria-selected={activeTab === 'cheatsheet'}
          onClick={() => switchTab('cheatsheet')}
        >
          <Sparkles size={16} />
          <span>Cheat Sheet</span>
          <span className="unit-subnav-count">1-Page</span>
        </button>
        {isPowerSystems ? (
          <button
            type="button"
            className={`unit-subnav-tab ${activeTab === 'powerlab' ? 'active' : ''}`}
            role="tab"
            aria-selected={activeTab === 'powerlab'}
            onClick={() => switchTab('powerlab')}
          >
            <Activity size={16} />
            <span>Power Lab</span>
            <span className="unit-subnav-count">30/30</span>
          </button>
        ) : (
          <button
            type="button"
            className={`unit-subnav-tab ${activeTab === 'unitlab' ? 'active' : ''}`}
            role="tab"
            aria-selected={activeTab === 'unitlab'}
            onClick={() => switchTab('unitlab')}
          >
            <Activity size={16} />
            <span>Unit Lab</span>
            <span className="unit-subnav-count">Drill</span>
          </button>
        )}
        <button
          type="button"
          className={`unit-subnav-tab ${activeTab === 'aulinks' ? 'active' : ''}`}
          role="tab"
          aria-selected={activeTab === 'aulinks'}
          onClick={() => switchTab('aulinks')}
        >
          <GraduationCap size={16} />
          <span>AU Notes &amp; Links</span>
          <span className="unit-subnav-count">TN AU</span>
        </button>
        {hasAnimatedVideos && (
          <Link to={`/unit/${unit.unitNumber}/animated-videos`} className="unit-subnav-tab" role="tab" aria-selected="false">
            <Film size={16} />
            <span>Animated Videos</span>
            <span className="unit-subnav-tag">Tamil · Thanglish + English</span>
          </Link>
        )}
      </div>

      {activeTab === 'drive' ? (
        <ExtraDrivePyqsSection
          units={allUnits.length ? allUnits : [unit]}
          fixedUnitNumber={Number(unitNumber)}
          hideLibraryHeader={true}
        />
      ) : activeTab === 'yct' ? (
        <YctPracticePanel
          fixedUnitNumber={Number(unitNumber)}
          initialTopicSlug={initialTopicSlug}
        />
      ) : activeTab === 'notes' ? (
        <YctNotesPanel
          fixedUnitNumber={Number(unitNumber)}
          initialPage={initialNotePage}
          onOpenCheatSheet={() => switchTab('cheatsheet')}
        />
      ) : activeTab === 'cheatsheet' ? (
        <Suspense fallback={<div className="loading-state">Loading 1-Page Cheat Sheet...</div>}>
          <UnitCheatSheetPanel
            unitNumber={Number(unitNumber)}
            onOpenNotes={() => switchTab('notes')}
          />
        </Suspense>
      ) : activeTab === 'powerlab' && isPowerSystems ? (
        <Suspense fallback={<div className="loading-state">Loading Power Systems Lab...</div>}>
          <PowerSystemLabPanel
            onOpenYctTopic={(slug) => switchTab('yct', slug)}
            onOpenAuLinks={() => switchTab('aulinks')}
          />
        </Suspense>
      ) : activeTab === 'unitlab' && !isPowerSystems ? (
        <Suspense fallback={<div className="loading-state">Loading Unit {unit.romanNumeral} Lab...</div>}>
          <UnitLabPanel
            unitNumber={Number(unit.unitNumber)}
            unitRoman={unit.romanNumeral}
            unitTitle={unit.title}
            onOpenYct={() => switchTab('yct')}
            onOpenAuLinks={() => switchTab('aulinks')}
          />
        </Suspense>
      ) : activeTab === 'aulinks' ? (
        <Suspense fallback={<div className="loading-state">Loading Anna University Links...</div>}>
          {isPowerSystems ? (
            <AnnaUniversityLinksPanel onOpenPowerLab={() => switchTab('powerlab')} />
          ) : (
            <UnitAuLinksPanel
              unitNumber={Number(unit.unitNumber)}
              unitRoman={unit.romanNumeral}
              unitTitle={unit.title}
              onOpenLab={() => switchTab('unitlab')}
            />
          )}
        </Suspense>
      ) : (
      <>
      {/* Search within unit */}
      <div className="unit-toolbar">
        <div className="search-input-wrap">
          <Search size={17} />
          <input
            type="text"
            placeholder={`Search topics and subtopics inside Unit ${unit.romanNumeral}...`}
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <Link to={`/pyq-bank?tab=all&unit=${unit.unitNumber}`} className="btn btn-secondary">
          <FileQuestion size={16} /> All Unit {unit.romanNumeral} PYQs (Core + {driveUnitCount} Drive)
        </Link>
      </div>

      {/* Topic Cards List */}
      <div className="topics-list">
        {topics.length === 0 ? (
          <div className="empty-state">No topics matched "{search}" inside Unit {unit.romanNumeral}.</div>
        ) : (
          topics.map((t, idx) => (
            <div key={t.id} className={`topic-row-card ${t.completed ? 'topic-completed' : ''}`}>
              <div className="topic-row-main">
                <div className="topic-status-icon">
                  {t.completed ? (
                    <CheckCircle2 size={22} className="text-success" />
                  ) : (
                    <Circle size={22} className="muted-icon" />
                  )}
                </div>

                <div className="topic-row-body">
                  <div className="topic-title-line">
                    <span className="topic-num">Topic {unit.romanNumeral}.{idx + 1}</span>
                    <Link to={`/topic/${t.slug}`} className="topic-title-link">
                      {t.title}
                    </Link>
                    {t.bookmarked && <Bookmark size={15} className="text-amber" fill="currentColor" />}
                    {t.needsRevision && <RotateCcw size={15} className="text-primary" />}
                  </div>

                  <div className="topic-official-phrase">
                    Syllabus Ref: <em>{t.officialPhrase}</em>
                  </div>

                  <div className="subtopic-pills">
                    {t.subtopics.map(st => (
                      <span key={st.id} className="subtopic-pill">{st.title}</span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="topic-row-metrics">
                <div className="metric-chip">
                  <FileQuestion size={14} />
                  <span>{t.pyqCount} PYQs</span>
                </div>
                <div className="metric-chip">
                  <BookOpen size={14} />
                  <span>{t.practiceCount} Practice</span>
                </div>
                <div className="metric-chip">
                  <Sigma size={14} />
                  <span>{t.formulaCount} Formulas</span>
                </div>
                {yctTopicCountMap[t.slug] > 0 && (
                  <button
                    type="button"
                    className="metric-chip yct-topic-metric-btn"
                    onClick={() => switchTab('yct', t.slug)}
                    title={`Open ${yctTopicCountMap[t.slug]} YCT MCQs for this topic`}
                  >
                    <Cpu size={14} />
                    <span>{yctTopicCountMap[t.slug]} YCT Qs</span>
                  </button>
                )}
                <div className="metric-chip">
                  <span>
                    Perf: {t.accuracyPct !== null ? `${t.accuracyPct}% (${t.correctCount}/${t.attemptedCount})` : '—'}
                  </span>
                </div>
                {isElectricMachines && (
                  <Link
                    to={`/unit/5/animated-videos/${t.slug}`}
                    className="btn btn-video-chip btn-sm"
                    title="Watch Animated Video (Tamil + English)"
                  >
                    <PlayCircle size={14} /> Watch Video
                  </Link>
                )}
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => {
                    recordStudyHeartbeat();
                    startCountdownSession({
                      id: `topic_${t.slug}`,
                      title: `Topic ${unit.romanNumeral}.${idx + 1}: ${t.title}`,
                      subtitle: `Unit ${unit.romanNumeral} focused topic study`,
                      targetMinutes: 25,
                      route: `/topic/${t.slug}`,
                      unitNumber: unit.unitNumber,
                      topicSlug: t.slug
                    });
                    navigate(`/topic/${t.slug}`);
                  }}
                >
                  <Play size={13} /> Start 25m
                </button>
                <Link to={`/topic/${t.slug}`} className="btn btn-secondary btn-sm">
                  Study <ArrowRight size={14} />
                </Link>
              </div>
            </div>
          ))
        )}
      </div>
      </>
      )}
    </div>
  );
}
