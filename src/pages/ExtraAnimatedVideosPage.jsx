import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  RotateCcw,
  RotateCw,
  CheckCircle2,
  Languages,
  ArrowLeft,
  Lightbulb,
  Wrench,
  Film,
  Loader2,
  Volume2,
  VolumeX
} from 'lucide-react';
import { EXTRA_UNITS_LECTURES } from '../data/extraUnitsAnimatedLectures';
import ExtraUnitStage from '../components/ExtraUnitAnimations';
import { FormulaBlock } from '../components/MathText';
import { EXTRA_VIDEO_PROGRESS_KEY } from '../utils/accountStorage';
import { emitSyllabusStateChanged } from '../utils/studyStore';
import { checkServerTtsAvailable, fetchTtsAudioUrl } from '../utils/ttsClient';
import { normalizeTextForSpeech } from '../utils/tamilSpeech';

function loadExtraProgress() {
  try {
    const raw = localStorage.getItem(EXTRA_VIDEO_PROGRESS_KEY);
    return raw
      ? { watchedScenes: {}, completedLessons: {}, ...JSON.parse(raw) }
      : { watchedScenes: {}, completedLessons: {} };
  } catch {
    return { watchedScenes: {}, completedLessons: {} };
  }
}

function saveExtraProgress(next) {
  try {
    localStorage.setItem(EXTRA_VIDEO_PROGRESS_KEY, JSON.stringify(next));
  } catch {
    // ignore quota error
  }
  emitSyllabusStateChanged('video_progress');
}

export default function ExtraAnimatedVideosPage() {
  const { unitNumber, lessonSlug } = useParams();
  const navigate = useNavigate();
  const unitData = EXTRA_UNITS_LECTURES[Number(unitNumber)];

  const [progress, setProgress] = useState(() => loadExtraProgress());
  const [sceneIdx, setSceneIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [audioLang, setAudioLang] = useState('tamil');
  const [muted, setMuted] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [loadingAudio, setLoadingAudio] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [ttsReady, setTtsReady] = useState(false);

  const audioRef = useRef(null);
  const timerRef = useRef(null);
  const isSwitchingRef = useRef(false);

  useEffect(() => {
    checkServerTtsAvailable().then(setTtsReady).catch(() => {});
  }, []);

  useEffect(() => {
    const onSwitch = () => {
      isSwitchingRef.current = true;
      setProgress(loadExtraProgress());
      setTimeout(() => {
        isSwitchingRef.current = false;
      }, 0);
    };
    window.addEventListener('ae-eee-account-switched', onSwitch);
    return () => window.removeEventListener('ae-eee-account-switched', onSwitch);
  }, []);

  const lessons = unitData?.lessons || [];
  const lesson = useMemo(() => {
    if (lessonSlug) return lessons.find((l) => l.slug === lessonSlug) || lessons[0];
    return lessons[0];
  }, [lessons, lessonSlug]);

  const safeSceneIdx = Math.min(sceneIdx, Math.max(0, (lesson?.scenes?.length || 1) - 1));
  const scene = lesson?.scenes?.[safeSceneIdx];

  const stopAudio = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    if (timerRef.current) clearInterval(timerRef.current);
  };

  useEffect(() => {
    stopAudio();
    setIsPlaying(false);
    setElapsed(0);
    return () => stopAudio();
  }, [lesson?.slug, safeSceneIdx, audioLang]);

  const markSceneWatched = () => {
    if (!scene || !lesson || isSwitchingRef.current) return;
    setProgress((prev) => {
      const next = {
        ...prev,
        watchedScenes: { ...prev.watchedScenes, [scene.id]: true }
      };
      const allDone = lesson.scenes.every((s) => next.watchedScenes[s.id]);
      if (allDone) {
        next.completedLessons = { ...next.completedLessons, [lesson.slug]: true };
      }
      saveExtraProgress(next);
      return next;
    });
  };

  const advanceNext = () => {
    markSceneWatched();
    if (safeSceneIdx < lesson.scenes.length - 1) {
      setSceneIdx(safeSceneIdx + 1);
    } else {
      const curIdx = lessons.findIndex((l) => l.slug === lesson.slug);
      if (curIdx >= 0 && curIdx < lessons.length - 1) {
        setSceneIdx(0);
        navigate(`/unit/${unitData.unitNumber}/animated-videos/${lessons[curIdx + 1].slug}`);
      } else {
        setIsPlaying(false);
      }
    }
  };

  const buildNarration = () => {
    if (!scene) return '';
    if (audioLang === 'tamil') {
      return normalizeTextForSpeech(
        `${scene.tamilCaption} நடைமுறை உதாரணம்: ${scene.practicalExampleTa} தேர்வுக் குறிப்பு: ${scene.examTip}`
      );
    }
    return `${scene.englishSummary} Practical example: ${scene.practicalExampleEn} Exam tip: ${scene.examTip}`;
  };

  const playNarration = async () => {
    if (!scene) return;
    stopAudio();
    setIsPlaying(true);
    markSceneWatched();

    if (muted) {
      timerRef.current = setInterval(() => {
        setElapsed((prev) => {
          if (prev + 1 >= (scene.durationSec || 45)) {
            clearInterval(timerRef.current);
            advanceNext();
            return 0;
          }
          return prev + 1;
        });
      }, 1000 / playbackRate);
      return;
    }

    const text = buildNarration();
    if (ttsReady) {
      setLoadingAudio(true);
      try {
        const url = await fetchTtsAudioUrl({
          text,
          language: audioLang === 'tamil' ? 'tamil' : 'english',
          voice: 'Fenrir'
        });
        const audio = new Audio(url);
        audio.playbackRate = playbackRate;
        audioRef.current = audio;
        audio.onended = () => advanceNext();
        audio.ontimeupdate = () => setElapsed(audio.currentTime || 0);
        await audio.play();
        setLoadingAudio(false);
        return;
      } catch {
        setLoadingAudio(false);
      }
    }

    // Fallback: browser Web Speech API
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = audioLang === 'tamil' ? 'ta-IN' : 'en-IN';
      utter.rate = playbackRate;
      utter.onend = () => advanceNext();
      window.speechSynthesis.speak(utter);
    }
    timerRef.current = setInterval(() => setElapsed((p) => p + 1), 1000);
  };

  const togglePlay = () => {
    if (isPlaying) {
      stopAudio();
      setIsPlaying(false);
    } else {
      playNarration();
    }
  };

  const seekBy = (deltaSec) => {
    if (audioRef.current && audioRef.current.duration) {
      audioRef.current.currentTime = Math.max(
        0,
        Math.min(audioRef.current.duration - 0.5, audioRef.current.currentTime + deltaSec)
      );
      setElapsed(audioRef.current.currentTime);
    } else {
      setElapsed((p) => Math.max(0, p + deltaSec));
    }
  };

  if (!unitData) return <Navigate to="/unit/5/animated-videos" replace />;

  return (
    <div className="eu-page">
      <div className="eu-topbar">
        <Link to={`/unit/${unitData.unitNumber}`} className="btn btn-sm btn-secondary">
          <ArrowLeft size={15} /> Back to Unit {unitData.romanNumeral}
        </Link>
        <div className="eu-title-group">
          <span className="badge badge-blue">
            <Film size={13} /> Unit {unitData.romanNumeral} · Animated Lectures
          </span>
          <h1>{unitData.title} — Clear Tamil Voice &amp; Diagrams</h1>
          <p className="muted-text">{unitData.subtitle}</p>
        </div>
      </div>

      <div className="eu-layout">
        <div className="eu-main">
          {scene && (
            <>
              <div className="eu-player-card">
                <ExtraUnitStage animationType={scene.animationType} playing={isPlaying} />

                <div className="eu-controls">
                  <div className="eu-ctrl-left">
                    <button type="button" className="btn btn-sm btn-secondary" onClick={() => setSceneIdx(Math.max(0, safeSceneIdx - 1))} disabled={safeSceneIdx === 0} title="Previous scene">
                      <SkipBack size={16} />
                    </button>
                    <button type="button" className="btn btn-sm btn-secondary" onClick={() => seekBy(-10)} title="Rewind 10s">
                      <RotateCcw size={16} />
                    </button>
                    <button type="button" className="btn btn-primary eu-play-btn" onClick={togglePlay}>
                      {loadingAudio ? <Loader2 size={18} className="spin-icon" /> : isPlaying ? <Pause size={18} /> : <Play size={18} />}
                      <span>{loadingAudio ? 'Preparing Voice...' : isPlaying ? 'Pause' : 'Play Lecture'}</span>
                    </button>
                    <button type="button" className="btn btn-sm btn-secondary" onClick={() => seekBy(10)} title="Forward 10s">
                      <RotateCw size={16} />
                    </button>
                    <button type="button" className="btn btn-sm btn-secondary" onClick={advanceNext} title="Next scene">
                      <SkipForward size={16} />
                    </button>
                  </div>

                  <div className="eu-ctrl-right">
                    <button
                      type="button"
                      className={`btn btn-sm ${audioLang === 'tamil' ? 'btn-primary' : 'btn-secondary'}`}
                      onClick={() => setAudioLang((l) => (l === 'tamil' ? 'en' : 'tamil'))}
                    >
                      <Languages size={15} /> {audioLang === 'tamil' ? 'Tamil Audio' : 'English Audio'}
                    </button>
                    <select
                      className="eu-speed-select"
                      value={playbackRate}
                      onChange={(e) => {
                        const r = Number(e.target.value);
                        setPlaybackRate(r);
                        if (audioRef.current) audioRef.current.playbackRate = r;
                      }}
                      aria-label="Playback speed"
                    >
                      <option value={0.85}>0.85x</option>
                      <option value={1}>1.0x</option>
                      <option value={1.15}>1.15x</option>
                      <option value={1.3}>1.3x</option>
                    </select>
                    <button
                      type="button"
                      className="btn btn-sm btn-secondary"
                      onClick={() => setMuted((m) => !m)}
                      aria-label={muted ? 'Unmute audio' : 'Mute audio'}
                    >
                      {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
                    </button>
                  </div>
                </div>

                <div className="eu-caption-box">
                  <div className="eu-scene-head">
                    <h2>{lesson.lessonNumber}.{safeSceneIdx + 1} {scene.title}</h2>
                    <span className="badge badge-gray">{Math.floor(elapsed)}s played</span>
                  </div>
                  {scene.formula && (
                    <div className="formula-display-box mt-8">
                      <FormulaBlock latex={scene.formula} />
                    </div>
                  )}
                  <p className="eu-narration-text">
                    {audioLang === 'tamil' ? scene.tamilCaption : scene.englishSummary}
                  </p>
                </div>
              </div>

              <div className="eu-info-grid">
                <div className="panel-card eu-example-card">
                  <h3><Wrench size={16} className="text-primary" /> Practical Real-World Example</h3>
                  <p>{audioLang === 'tamil' ? scene.practicalExampleTa : scene.practicalExampleEn}</p>
                  {audioLang === 'tamil' && <p className="muted-text small">{scene.practicalExampleEn}</p>}
                </div>
                <div className="panel-card eu-tip-card">
                  <h3><Lightbulb size={16} className="text-amber" /> TNPSC / TNEB Exam Tip</h3>
                  <p>{scene.examTip}</p>
                </div>
              </div>
            </>
          )}
        </div>

        <aside className="eu-playlist panel-card">
          <h3>Lessons · Unit {unitData.romanNumeral}</h3>
          <div className="eu-lesson-list">
            {lessons.map((l) => {
              const isCur = l.slug === lesson?.slug;
              const done = Boolean(progress.completedLessons?.[l.slug]);
              return (
                <div key={l.slug} className={`eu-lesson-item ${isCur ? 'active' : ''}`}>
                  <Link
                    to={`/unit/${unitData.unitNumber}/animated-videos/${l.slug}`}
                    onClick={() => setSceneIdx(0)}
                    className="eu-lesson-link"
                  >
                    <div className="eu-lesson-top">
                      <span className="badge badge-gray">Lesson {l.lessonNumber}</span>
                      {done && <CheckCircle2 size={15} className="text-success" />}
                    </div>
                    <strong>{l.title}</strong>
                    <span className="muted-text small">{l.category} · {l.scenes.length} scene(s)</span>
                  </Link>
                  {isCur && (
                    <div className="eu-scene-pills">
                      {l.scenes.map((sc, idx) => (
                        <button
                          key={sc.id}
                          type="button"
                          className={`eu-scene-pill ${idx === safeSceneIdx ? 'active' : ''} ${progress.watchedScenes?.[sc.id] ? 'watched' : ''}`}
                          onClick={() => setSceneIdx(idx)}
                        >
                          {idx + 1}. {sc.title}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="eu-switch-units">
            <div className="muted-text small">Jump to other animated units:</div>
            <div className="eu-unit-links">
              {[
                [1, 'I'], [2, 'II'], [3, 'III'], [4, 'IV'], [5, 'V'],
                [6, 'VI'], [7, 'VII'], [8, 'VIII'], [9, 'IX'], [10, 'X']
              ].map(([num, rom]) => (
                <Link
                  key={num}
                  to={`/unit/${num}/animated-videos`}
                  className={`btn btn-sm ${Number(unitNumber) === num ? 'btn-primary' : 'btn-secondary'}`}
                >
                  U{rom}
                </Link>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
