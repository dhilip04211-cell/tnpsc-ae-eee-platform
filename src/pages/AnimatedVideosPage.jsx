import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { useParams, useNavigate, Link, Navigate } from 'react-router-dom';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  RotateCcw,
  RotateCw,
  Volume2,
  VolumeX,
  Maximize2,
  Minimize2,
  Subtitles,
  CheckCircle2,
  Circle,
  BookOpen,
  FileQuestion,
  Film,
  Sparkles,
  Languages,
  ArrowRight,
  HelpCircle,
  Lightbulb,
  Loader2,
  Headphones,
  Link2,
  GraduationCap,
  Award,
  FastForward,
  Eye,
  EyeOff,
  Wrench,
  Brain,
  AlertTriangle
} from 'lucide-react';
import {
  UNIT5_VIDEO_LESSONS,
  UNIT5_VIDEO_CATEGORIES,
  UNIT5_TOTAL_SCENES,
  UNIT5_TOTAL_MINUTES
} from '../data/unit5AnimatedVideos';
import {
  LECTURE_MASTER_INTRO,
  LECTURE_MASTER_FINALE,
  LESSON_BRIDGES,
  getSceneBridge,
  getGlobalSceneIndex
} from '../data/unit5LectureFlow';
import { getPracticalExample } from '../data/unit5PracticalExamples';
import MachineStage from '../components/MachineAnimations';
import MathText from '../components/MathText';
import { emitSyllabusStateChanged } from '../utils/studyStore';
import { checkServerTtsAvailable, fetchTtsAudioUrl } from '../utils/ttsClient';
import { normalizeTextForSpeech } from '../utils/tamilSpeech';

const VIDEO_PROGRESS_KEY = 'ae_eee_unit5_videos_v1';
const TRANSITION_MS = 3600;

const HD_VOICES = [
  { id: 'Fenrir', label: 'Fenrir · Bold Clear Professor' },
  { id: 'Charon', label: 'Charon · Deep Commanding' },
  { id: 'Puck', label: 'Puck · Energetic Clear' },
  { id: 'Kore', label: 'Kore · Smooth Balanced' },
  { id: 'Zephyr', label: 'Zephyr · Warm Bright' }
];

const SYLLABUS_PILLARS = [
  { label: 'DC Machines', lessons: [1, 2, 3], color: '#38bdf8' },
  { label: 'Transformers', lessons: [4, 5, 6], color: '#a78bfa' },
  { label: 'Induction Motors', lessons: [7, 8, 9], color: '#34d399' },
  { label: 'Synchronous & Special', lessons: [10, 11], color: '#fbbf24' }
];

function formatTime(sec) {
  const s = Math.max(0, Math.floor(Number(sec) || 0));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${String(rem).padStart(2, '0')}`;
}

function loadVideoProgress() {
  try {
    const raw = localStorage.getItem(VIDEO_PROGRESS_KEY);
    return raw
      ? { watchedScenes: {}, completedLessons: {}, lastLessonSlug: '', lastSceneIdx: 0, ...JSON.parse(raw) }
      : { watchedScenes: {}, completedLessons: {}, lastLessonSlug: '', lastSceneIdx: 0 };
  } catch {
    return { watchedScenes: {}, completedLessons: {}, lastLessonSlug: '', lastSceneIdx: 0 };
  }
}

function saveVideoProgress(next) {
  try {
    localStorage.setItem(VIDEO_PROGRESS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota issues
  }
  emitSyllabusStateChanged('video_progress');
}

function buildSceneNarration({ scene, lessonNumber, sceneIdx, audioLang, lectureMode, lectureDepth }) {
  const isCourseStart = lessonNumber === 1 && sceneIdx === 0;
  const bridge = lectureMode ? getSceneBridge(scene.id, lessonNumber, sceneIdx) : null;
  const example = lectureDepth === 'deep' ? getPracticalExample(scene.id) : null;

  if (audioLang === 'tamil') {
    const parts = [];
    if (lectureMode && isCourseStart) {
      parts.push(LECTURE_MASTER_INTRO.tamilIntro);
    } else if (bridge?.tamil) {
      parts.push(bridge.tamil);
    }
    if (scene.tamilCaption) parts.push(scene.tamilCaption.trim());
    if (example?.deepTamil) parts.push(example.deepTamil.trim());
    if (example?.realWorldTa) parts.push(`நடைமுறை உதாரணம்: ${example.realWorldTa.trim()}`);
    if (scene.examTip && parts.join(' ').length < 2400) {
      parts.push(`தேர்வுக் குறிப்பு: ${scene.examTip}`);
    }
    return parts.join(' ').replace(/\s+/g, ' ').trim();
  }

  if (audioLang === 'english') {
    const parts = [];
    if (lectureMode && isCourseStart) {
      parts.push(LECTURE_MASTER_INTRO.englishIntro);
    } else if (bridge?.english) {
      parts.push(bridge.english);
    }
    if (scene.englishCaption) parts.push(scene.englishCaption.trim());
    if (example?.deepEnglish) parts.push(example.deepEnglish.trim());
    if (example?.realWorldEn) parts.push(`Practical example: ${example.realWorldEn.trim()}`);
    return parts.join(' ').replace(/\s+/g, ' ').trim();
  }

  // Thanglish
  const parts = [];
  if (lectureMode && isCourseStart) {
    parts.push(LECTURE_MASTER_INTRO.thanglishIntro);
  } else if (bridge?.thanglish) {
    parts.push(bridge.thanglish);
  }
  if (scene.thanglishAudio) parts.push(scene.thanglishAudio.trim());
  if (example?.realWorldEn) parts.push(`Real-world example: ${example.realWorldEn.trim()}`);
  return parts.join(' ').replace(/\s+/g, ' ').trim();
}

function splitSpeechChunks(text, maxLen = 170) {
  const cleaned = String(text || '').replace(/\s+/g, ' ').trim();
  if (!cleaned) return [];
  const rawParts = cleaned.match(/[^.!?;।—]+[.!?;।—]?/g) || [cleaned];
  const chunks = [];
  let buf = '';
  for (const part of rawParts) {
    const piece = part.trim();
    if (!piece) continue;
    if ((buf + ' ' + piece).trim().length <= maxLen) {
      buf = (buf + ' ' + piece).trim();
    } else {
      if (buf) chunks.push(buf);
      if (piece.length <= maxLen) {
        buf = piece;
      } else {
        const words = piece.split(' ');
        let wBuf = '';
        for (const w of words) {
          if ((wBuf + ' ' + w).trim().length <= maxLen) {
            wBuf = (wBuf + ' ' + w).trim();
          } else {
            if (wBuf) chunks.push(wBuf);
            wBuf = w;
          }
        }
        buf = wBuf;
      }
    }
  }
  if (buf) chunks.push(buf);
  return chunks;
}

function pickBestBrowserVoice(voices, audioLang) {
  if (!voices || voices.length === 0) return null;
  if (audioLang === 'tamil') {
    return (
      voices.find(v => v.lang.toLowerCase() === 'ta-in') ||
      voices.find(v => v.lang.toLowerCase().startsWith('ta')) ||
      null
    );
  }
  return (
    voices.find(v => v.lang.toLowerCase() === 'en-in') ||
    voices.find(v => v.lang.toLowerCase() === 'en-gb') ||
    voices.find(v => v.lang.toLowerCase() === 'en-us') ||
    voices.find(v => v.lang.toLowerCase().startsWith('en')) ||
    voices[0]
  );
}

export default function AnimatedVideosPage() {
  const { unitNumber, lessonSlug } = useParams();
  const navigate = useNavigate();

  const [progress, setProgress] = useState(loadVideoProgress);

  useEffect(() => {
    const onSwitch = () => setProgress(loadVideoProgress());
    window.addEventListener('ae-eee-account-switched', onSwitch);
    return () => window.removeEventListener('ae-eee-account-switched', onSwitch);
  }, []);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [sceneIdx, setSceneIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  // Continuous Real-Lecturer Flow ON by default!
  const [lectureMode, setLectureMode] = useState(true);
  // Deep detailed lecture + real-world practical example ON by default!
  const [lectureDepth, setLectureDepth] = useState('deep'); // 'deep' | 'quick'
  // Clear unobstructed diagram view toggle
  const [clearView, setClearView] = useState(false);
  // Default to crystal-clear native Tamil narration
  const [audioLang, setAudioLang] = useState('tamil'); // 'tamil' | 'thanglish' | 'english'
  const [speed, setSpeed] = useState(1);
  const [muted, setMuted] = useState(false);
  const [showCaptions, setShowCaptions] = useState(true);
  const [autoAdvance, setAutoAdvance] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [activeTab, setActiveTab] = useState('script'); // 'script' | 'points' | 'quiz'
  const [scenePct, setScenePct] = useState(0);
  const [currentTimeSec, setCurrentTimeSec] = useState(0);
  const [durationSec, setDurationSec] = useState(0);
  const [seekToast, setSeekToast] = useState('');
  const [serverTtsOk, setServerTtsOk] = useState(null); // null | true | false
  const [hdVoice, setHdVoice] = useState('Fenrir');
  const [boldVoiceBoost, setBoldVoiceBoost] = useState(true);
  const [audioLoading, setAudioLoading] = useState(false);
  const [activeEngine, setActiveEngine] = useState(''); // 'hd' | 'device' | 'muted'
  const [ttsError, setTtsError] = useState('');
  const [voices, setVoices] = useState([]);
  const [manualVoiceUri, setManualVoiceUri] = useState('');
  const [quizAnswers, setQuizAnswers] = useState({});
  // Chapter-to-chapter visual lecturer bridge overlay
  const [chapterTransition, setChapterTransition] = useState(null); // { nextLesson, bridge, pct }
  // Complete syllabus finale recap overlay
  const [showFinale, setShowFinale] = useState(false);
  const [finaleSpeaking, setFinaleSpeaking] = useState(false);

  const theaterRef = useRef(null);
  const audioElRef = useRef(null);
  const audioFxRef = useRef(null);
  const abortRef = useRef(null);
  const timerRef = useRef(null);
  const toastTimerRef = useRef(null);
  const transitionTimerRef = useRef(null);
  const pendingSceneIdxRef = useRef(null);
  const chunkIndexRef = useRef(0);
  const totalChunksRef = useRef(1);
  const loadedClipKeyRef = useRef('');
  const resumeRef = useRef({ clipKey: '', audioTime: 0, chunkIdx: 0, mutedElapsedMs: 0 });
  const isPlayingRef = useRef(false);
  const playSessionRef = useRef(0);
  const mutedStartedAtRef = useRef(0);

  const flashSeekToast = useCallback(label => {
    setSeekToast(label);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setSeekToast(''), 700);
  }, []);

  // Lightweight studio EQ + Compressor chain for bold, crisp Tamil vocal clarity
  const ensureBoldAudioChain = useCallback(
    audio => {
      if (!audio || typeof window === 'undefined') return;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      try {
        if (!audioFxRef.current) {
          const ctx = new AudioCtx();
          const source = ctx.createMediaElementSource(audio);
          const bodyFilter = ctx.createBiquadFilter();
          bodyFilter.type = 'lowshelf';
          bodyFilter.frequency.value = 180;
          bodyFilter.gain.value = boldVoiceBoost ? 3 : 0;

          const clarityFilter = ctx.createBiquadFilter();
          clarityFilter.type = 'peaking';
          clarityFilter.frequency.value = 3200;
          clarityFilter.Q.value = 1.1;
          clarityFilter.gain.value = boldVoiceBoost ? 3.5 : 0;

          const compressor = ctx.createDynamicsCompressor();
          compressor.threshold.value = -20;
          compressor.knee.value = 16;
          compressor.ratio.value = 3.2;
          compressor.attack.value = 0.008;
          compressor.release.value = 0.14;

          const makeupGain = ctx.createGain();
          makeupGain.gain.value = boldVoiceBoost ? 1.24 : 1.0;

          source.connect(bodyFilter);
          bodyFilter.connect(clarityFilter);
          clarityFilter.connect(compressor);
          compressor.connect(makeupGain);
          makeupGain.connect(ctx.destination);

          audioFxRef.current = { ctx, bodyFilter, clarityFilter, makeupGain };
        }
        const fx = audioFxRef.current;
        fx.bodyFilter.gain.value = boldVoiceBoost ? 3 : 0;
        fx.clarityFilter.gain.value = boldVoiceBoost ? 3.5 : 0;
        fx.makeupGain.gain.value = boldVoiceBoost ? 1.24 : 1.0;
        if (fx.ctx.state === 'suspended') {
          fx.ctx.resume().catch(() => {});
        }
      } catch {
        // Fallback safely to unmodified <audio> playback if browser restricts AudioContext
      }
    },
    [boldVoiceBoost]
  );

  // Sync Bold Voice Boost changes live while audio is playing
  useEffect(() => {
    const fx = audioFxRef.current;
    if (!fx) return;
    fx.bodyFilter.gain.value = boldVoiceBoost ? 3 : 0;
    fx.clarityFilter.gain.value = boldVoiceBoost ? 3.5 : 0;
    fx.makeupGain.gain.value = boldVoiceBoost ? 1.24 : 1.0;
  }, [boldVoiceBoost]);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  // All hooks called unconditionally before any early return
  const lesson = useMemo(() => {
    if (lessonSlug) {
      return UNIT5_VIDEO_LESSONS.find(l => l.slug === lessonSlug) || UNIT5_VIDEO_LESSONS[0];
    }
    return UNIT5_VIDEO_LESSONS[0];
  }, [lessonSlug]);

  const lessonIdx = UNIT5_VIDEO_LESSONS.findIndex(l => l.slug === lesson.slug);
  const safeSceneIdx = Math.min(sceneIdx, lesson.scenes.length - 1);
  const scene = lesson.scenes[safeSceneIdx];
  const globalSceneIdx = getGlobalSceneIndex(UNIT5_VIDEO_LESSONS, lessonIdx, safeSceneIdx);

  const activeBridge = useMemo(
    () => (lectureMode ? getSceneBridge(scene.id, lesson.lessonNumber, safeSceneIdx) : null),
    [lectureMode, scene.id, lesson.lessonNumber, safeSceneIdx]
  );

  const activeExample = useMemo(() => getPracticalExample(scene.id), [scene.id]);

  const nextStepInfo = useMemo(() => {
    if (safeSceneIdx < lesson.scenes.length - 1) {
      const sc = lesson.scenes[safeSceneIdx + 1];
      return {
        isCrossLesson: false,
        label: sc.title,
        lessonSlug: lesson.slug,
        sceneIdx: safeSceneIdx + 1
      };
    }
    if (lessonIdx < UNIT5_VIDEO_LESSONS.length - 1) {
      const nextL = UNIT5_VIDEO_LESSONS[lessonIdx + 1];
      return {
        isCrossLesson: true,
        label: `L${nextL.lessonNumber}: ${nextL.title}`,
        lessonSlug: nextL.slug,
        sceneIdx: 0,
        bridge: LESSON_BRIDGES[nextL.lessonNumber] || null
      };
    }
    return null;
  }, [lesson, lessonIdx, safeSceneIdx]);

  const filteredLessons = useMemo(() => {
    if (selectedCategory === 'All') return UNIT5_VIDEO_LESSONS;
    return UNIT5_VIDEO_LESSONS.filter(l => l.category === selectedCategory);
  }, [selectedCategory]);

  const speechSupported =
    typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;

  const hasTamilVoice = useMemo(
    () => voices.some(v => v.lang.toLowerCase().startsWith('ta')),
    [voices]
  );

  // Check if HD server Tamil TTS is available
  useEffect(() => {
    let alive = true;
    checkServerTtsAvailable().then(ok => {
      if (alive) setServerTtsOk(ok);
    });
    return () => {
      alive = false;
    };
  }, []);

  // Load device voices for fallback mode
  useEffect(() => {
    if (!speechSupported) return undefined;
    const synth = window.speechSynthesis;
    const load = () => {
      const list = synth.getVoices() || [];
      if (list.length > 0) setVoices(list);
    };
    load();
    synth.onvoiceschanged = load;
    return () => {
      if (synth.onvoiceschanged === load) synth.onvoiceschanged = null;
    };
  }, [speechSupported]);

  // Sync playback speed immediately to HTMLAudioElement if playing HD TTS
  useEffect(() => {
    if (audioElRef.current) {
      audioElRef.current.playbackRate = speed;
    }
  }, [speed]);

  const clearTransitionTimer = useCallback(() => {
    if (transitionTimerRef.current) {
      clearInterval(transitionTimerRef.current);
      transitionTimerRef.current = null;
    }
  }, []);

  const currentClipKey = `${scene.id}|${audioLang}|${hdVoice}|${lectureMode}|${lectureDepth}|${muted ? 'm' : 'a'}`;

  const resetPlaybackPosition = useCallback(() => {
    resumeRef.current = { clipKey: '', audioTime: 0, chunkIdx: 0, mutedElapsedMs: 0 };
    chunkIndexRef.current = 0;
    mutedStartedAtRef.current = 0;
    setCurrentTimeSec(0);
    setScenePct(0);
  }, []);

  const stopPlaybackMedia = useCallback(
    (preservePosition = false) => {
      playSessionRef.current += 1;
      setAudioLoading(false);
      setFinaleSpeaking(false);
      if (abortRef.current) {
        try {
          abortRef.current.abort();
        } catch {
          // Ignore abort errors
        }
        abortRef.current = null;
      }
      if (audioElRef.current) {
        try {
          if (preservePosition && audioElRef.current.currentTime > 0 && loadedClipKeyRef.current) {
            resumeRef.current = {
              ...resumeRef.current,
              clipKey: loadedClipKeyRef.current,
              audioTime: audioElRef.current.currentTime
            };
          }
          audioElRef.current.pause();
          audioElRef.current.onended = null;
          audioElRef.current.ontimeupdate = null;
          audioElRef.current.onerror = null;
        } catch {
          // Ignore audio errors
        }
      }
      if (timerRef.current) {
        if (preservePosition && mutedStartedAtRef.current > 0) {
          resumeRef.current = {
            ...resumeRef.current,
            mutedElapsedMs: Math.max(0, Date.now() - mutedStartedAtRef.current)
          };
        }
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      if (preservePosition && chunkIndexRef.current > 0) {
        resumeRef.current = {
          ...resumeRef.current,
          chunkIdx: chunkIndexRef.current
        };
      }
      if (speechSupported) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // Ignore cancel errors
        }
      }
    },
    [speechSupported]
  );

  // Persist last position for "Resume Where Teacher Stopped"
  useEffect(() => {
    setProgress(prev => {
      if (prev.lastLessonSlug === lesson.slug && prev.lastSceneIdx === safeSceneIdx) return prev;
      const next = { ...prev, lastLessonSlug: lesson.slug, lastSceneIdx: safeSceneIdx };
      saveVideoProgress(next);
      return next;
    });
  }, [lesson.slug, safeSceneIdx]);

  const markSceneWatched = useCallback((lSlug, sId, totalScenes) => {
    setProgress(prev => {
      const nextWatched = { ...prev.watchedScenes, [sId]: true };
      const targetLesson = UNIT5_VIDEO_LESSONS.find(l => l.slug === lSlug);
      const watchedCount = targetLesson
        ? targetLesson.scenes.filter(sc => nextWatched[sc.id]).length
        : 0;
      const nextCompleted = {
        ...prev.completedLessons,
        ...(watchedCount >= totalScenes ? { [lSlug]: true } : {})
      };
      const next = {
        ...prev,
        watchedScenes: nextWatched,
        completedLessons: nextCompleted,
        lastLessonSlug: lSlug
      };
      saveVideoProgress(next);
      return next;
    });
  }, []);

  const proceedToNextLessonNow = useCallback(
    targetLesson => {
      clearTransitionTimer();
      setChapterTransition(null);
      pendingSceneIdxRef.current = 0;
      setSceneIdx(0);
      setScenePct(0);
      setIsPlaying(true);
      navigate(`/unit/5/animated-videos/${targetLesson.slug}`);
    },
    [clearTransitionTimer, navigate]
  );

  const handleSceneComplete = useCallback(() => {
    markSceneWatched(lesson.slug, scene.id, lesson.scenes.length);
    setScenePct(100);
    if (!autoAdvance) {
      setIsPlaying(false);
      return;
    }
    if (safeSceneIdx < lesson.scenes.length - 1) {
      setSceneIdx(i => i + 1);
      setScenePct(0);
    } else if (lessonIdx < UNIT5_VIDEO_LESSONS.length - 1) {
      const nextLesson = UNIT5_VIDEO_LESSONS[lessonIdx + 1];
      const bridge = LESSON_BRIDGES[nextLesson.lessonNumber] || null;
      if (lectureMode && bridge) {
        // Show smooth animated chapter connection card before entering next lesson
        clearTransitionTimer();
        setIsPlaying(false);
        setChapterTransition({ nextLesson, bridge, pct: 0 });
        const started = Date.now();
        transitionTimerRef.current = setInterval(() => {
          const pct = Math.min(100, ((Date.now() - started) / TRANSITION_MS) * 100);
          setChapterTransition(prev => (prev ? { ...prev, pct } : null));
          if (pct >= 100) {
            clearTransitionTimer();
            proceedToNextLessonNow(nextLesson);
          }
        }, 80);
      } else {
        proceedToNextLessonNow(nextLesson);
      }
    } else {
      // Completed all 11 lessons / 56 scenes!
      setIsPlaying(false);
      setShowFinale(true);
    }
  }, [
    autoAdvance,
    clearTransitionTimer,
    lectureMode,
    lesson.scenes.length,
    lesson.slug,
    lessonIdx,
    markSceneWatched,
    proceedToNextLessonNow,
    safeSceneIdx,
    scene.id
  ]);

  const getNarrationFor = useCallback(
    (sc, lNum, sIdx) =>
      buildSceneNarration({
        scene: sc,
        lessonNumber: lNum,
        sceneIdx: sIdx,
        audioLang,
        lectureMode,
        lectureDepth
      }),
    [audioLang, lectureMode, lectureDepth]
  );

  // Start / Resume playback with TRUE pause memory (no restart back to 0:00!)
  useEffect(() => {
    stopPlaybackMedia(true);
    setTtsError('');
    if (!isPlaying || chapterTransition || showFinale) return undefined;

    const mySession = playSessionRef.current;
    const narrationText = getNarrationFor(scene, lesson.lessonNumber, safeSceneIdx);
    const sameClip = resumeRef.current.clipKey === currentClipKey;
    if (!sameClip) {
      resumeRef.current = { clipKey: currentClipKey, audioTime: 0, chunkIdx: 0, mutedElapsedMs: 0 };
      chunkIndexRef.current = 0;
      setCurrentTimeSec(0);
      setScenePct(0);
    }

    const startDeviceSpeechFallback = (overrideChunkIdx = null) => {
      if (playSessionRef.current !== mySession || !isPlayingRef.current) return;
      setActiveEngine('device');
      setAudioLoading(false);
      const estDurationSec = Math.max(12, Math.round(narrationText.length / 13.5));
      setDurationSec(estDurationSec);

      if (!speechSupported) {
        const durationMs = Math.max(6000, ((scene.durationSec || estDurationSec) * 1000) / speed);
        const startOffsetMs = sameClip ? Math.min(durationMs - 500, resumeRef.current.mutedElapsedMs || 0) : 0;
        mutedStartedAtRef.current = Date.now() - startOffsetMs;
        timerRef.current = setInterval(() => {
          if (playSessionRef.current !== mySession) return;
          const elapsedMs = Date.now() - mutedStartedAtRef.current;
          const pct = Math.min(100, (elapsedMs / durationMs) * 100);
          setCurrentTimeSec(Math.min(estDurationSec, (pct / 100) * estDurationSec));
          setScenePct(pct);
          if (pct >= 100) {
            clearInterval(timerRef.current);
            timerRef.current = null;
            handleSceneComplete();
          }
        }, 250);
        return;
      }

      const spokenText = normalizeTextForSpeech(narrationText, audioLang);
      const chunks = splitSpeechChunks(spokenText);
      totalChunksRef.current = Math.max(1, chunks.length);
      const initialIdx =
        overrideChunkIdx !== null
          ? overrideChunkIdx
          : sameClip
            ? Math.min(Math.max(0, chunks.length - 1), resumeRef.current.chunkIdx || 0)
            : 0;
      chunkIndexRef.current = initialIdx;

      const selectedVoice =
        (manualVoiceUri && voices.find(v => v.voiceURI === manualVoiceUri)) ||
        pickBestBrowserVoice(voices, audioLang);

      const speakNext = () => {
        if (playSessionRef.current !== mySession || !isPlayingRef.current) return;
        const idx = chunkIndexRef.current;
        if (idx >= chunks.length) {
          handleSceneComplete();
          return;
        }
        resumeRef.current = { ...resumeRef.current, clipKey: currentClipKey, chunkIdx: idx };
        const pct = Math.round(((idx + 0.15) / Math.max(1, chunks.length)) * 100);
        setScenePct(pct);
        setCurrentTimeSec(Math.round((pct / 100) * estDurationSec));
        const utter = new SpeechSynthesisUtterance(chunks[idx]);
        utter.rate = audioLang === 'tamil' && speed === 1 ? 0.94 : speed;
        utter.pitch = boldVoiceBoost ? 0.92 : 1.0;
        utter.volume = 1.0;
        if (selectedVoice) {
          utter.voice = selectedVoice;
          utter.lang = selectedVoice.lang;
        } else {
          utter.lang = audioLang === 'tamil' ? 'ta-IN' : 'en-IN';
        }
        utter.onend = () => {
          if (playSessionRef.current !== mySession) return;
          chunkIndexRef.current += 1;
          speakNext();
        };
        utter.onerror = () => {
          if (playSessionRef.current !== mySession) return;
          chunkIndexRef.current += 1;
          setTimeout(speakNext, 160);
        };
        try {
          window.speechSynthesis.speak(utter);
        } catch {
          handleSceneComplete();
        }
      };
      speakNext();
    };

    // Muted mode: smooth visual timer with true pause/resume
    if (muted) {
      setActiveEngine('muted');
      const estSec = Math.max(12, scene.durationSec || 24);
      setDurationSec(estSec);
      const durationMs = Math.max(6000, (estSec * 1000) / speed);
      const startOffsetMs = sameClip ? Math.min(durationMs - 500, Math.max(0, resumeRef.current.mutedElapsedMs || 0)) : 0;
      mutedStartedAtRef.current = Date.now() - startOffsetMs;
      timerRef.current = setInterval(() => {
        if (playSessionRef.current !== mySession) return;
        const elapsedMs = Date.now() - mutedStartedAtRef.current;
        const pct = Math.min(100, (elapsedMs / durationMs) * 100);
        setCurrentTimeSec(Math.min(estSec, (pct / 100) * estSec));
        setScenePct(pct);
        if (pct >= 100) {
          clearInterval(timerRef.current);
          timerRef.current = null;
          handleSceneComplete();
        }
      }, 250);
      return () => stopPlaybackMedia(true);
    }

    const wireAndPlayHdAudio = (audio, targetStartSec = 0) => {
      audio.volume = 1.0;
      audio.playbackRate = speed;
      ensureBoldAudioChain(audio);
      const applySeekAndPlay = () => {
        if (playSessionRef.current !== mySession || !isPlayingRef.current) return;
        const dur = audio.duration || 0;
        if (dur > 0) setDurationSec(dur);
        if (targetStartSec > 0 && dur > 0) {
          try {
            audio.currentTime = Math.min(Math.max(0, targetStartSec), Math.max(0, dur - 0.3));
          } catch {
            // Ignore seek before readyState
          }
        }
        audio.play().catch(() => {
          if (playSessionRef.current === mySession) startDeviceSpeechFallback();
        });
      };

      audio.ontimeupdate = () => {
        if (playSessionRef.current !== mySession || !audio.duration) return;
        setDurationSec(audio.duration);
        setCurrentTimeSec(audio.currentTime);
        setScenePct(Math.min(99.5, (audio.currentTime / audio.duration) * 100));
        resumeRef.current = { ...resumeRef.current, clipKey: currentClipKey, audioTime: audio.currentTime };
      };
      audio.onended = () => {
        if (playSessionRef.current !== mySession) return;
        resumeRef.current = { clipKey: '', audioTime: 0, chunkIdx: 0, mutedElapsedMs: 0 };
        handleSceneComplete();
      };
      audio.onerror = () => {
        if (playSessionRef.current !== mySession) return;
        startDeviceSpeechFallback();
      };
      if (audio.readyState >= 1) {
        applySeekAndPlay();
      } else {
        audio.onloadedmetadata = () => {
          audio.onloadedmetadata = null;
          applySeekAndPlay();
        };
      }
    };

    // Fast path: if THIS exact clip is already loaded in <audio>, resume instantaneously!
    if (
      serverTtsOk !== false &&
      audioElRef.current &&
      audioElRef.current.src &&
      loadedClipKeyRef.current === currentClipKey
    ) {
      setActiveEngine('hd');
      setAudioLoading(false);
      wireAndPlayHdAudio(audioElRef.current, sameClip ? resumeRef.current.audioTime || 0 : 0);
      return () => stopPlaybackMedia(true);
    }

    // Try crystal-clear HD Server TTS first if available or unknown
    if (serverTtsOk !== false) {
      const controller = new AbortController();
      abortRef.current = controller;
      setAudioLoading(true);
      setActiveEngine('hd');

      fetchTtsAudioUrl({
        text: narrationText,
        language: audioLang,
        voice: hdVoice,
        signal: controller.signal
      })
        .then(({ url }) => {
          if (playSessionRef.current !== mySession || !isPlayingRef.current) return;
          setServerTtsOk(true);
          setAudioLoading(false);

          const audio = audioElRef.current || new Audio();
          audioElRef.current = audio;
          loadedClipKeyRef.current = currentClipKey;
          audio.src = url;
          wireAndPlayHdAudio(audio, sameClip ? resumeRef.current.audioTime || 0 : 0);

          // Silently prefetch NEXT scene — even across lesson boundaries!
          if (safeSceneIdx < lesson.scenes.length - 1) {
            const nextSc = lesson.scenes[safeSceneIdx + 1];
            fetchTtsAudioUrl({
              text: getNarrationFor(nextSc, lesson.lessonNumber, safeSceneIdx + 1),
              language: audioLang,
              voice: hdVoice
            }).catch(() => {});
          } else if (lessonIdx < UNIT5_VIDEO_LESSONS.length - 1) {
            const nextL = UNIT5_VIDEO_LESSONS[lessonIdx + 1];
            if (nextL?.scenes?.[0]) {
              fetchTtsAudioUrl({
                text: getNarrationFor(nextL.scenes[0], nextL.lessonNumber, 0),
                language: audioLang,
                voice: hdVoice
              }).catch(() => {});
            }
          }
        })
        .catch(err => {
          if (controller.signal.aborted || playSessionRef.current !== mySession) return;
          setTtsError('Using device voice fallback');
          if (String(err?.message || '').includes('404') || String(err?.message || '').includes('503')) {
            setServerTtsOk(false);
          }
          startDeviceSpeechFallback();
        });
    } else {
      startDeviceSpeechFallback();
    }

    return () => {
      stopPlaybackMedia(true);
    };
  }, [
    isPlaying,
    chapterTransition,
    showFinale,
    scene,
    safeSceneIdx,
    lesson.lessonNumber,
    lesson.scenes,
    lessonIdx,
    audioLang,
    hdVoice,
    currentClipKey,
    boldVoiceBoost,
    ensureBoldAudioChain,
    speed,
    muted,
    serverTtsOk,
    manualVoiceUri,
    voices,
    speechSupported,
    getNarrationFor,
    handleSceneComplete,
    stopPlaybackMedia
  ]);

  // Cleanup on unmount
  useEffect(() => () => {
    clearTransitionTimer();
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    stopPlaybackMedia(false);
  }, [clearTransitionTimer, stopPlaybackMedia]);

  // Reset scene when lesson changes (respecting pending jump index for Resume)
  useEffect(() => {
    clearTransitionTimer();
    setChapterTransition(null);
    if (pendingSceneIdxRef.current !== null) {
      setSceneIdx(pendingSceneIdxRef.current);
      pendingSceneIdxRef.current = null;
    } else {
      setSceneIdx(0);
    }
    setCurrentTimeSec(0);
    setScenePct(0);
    setQuizAnswers({});
  }, [lesson.slug, clearTransitionTimer]);

  // Fullscreen sync
  useEffect(() => {
    const onFsChange = () => {
      if (!document.fullscreenElement) setIsFullscreen(false);
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleFullscreen = useCallback(() => {
    const next = !isFullscreen;
    setIsFullscreen(next);
    const el = theaterRef.current;
    try {
      if (next && el?.requestFullscreen) {
        el.requestFullscreen().catch(() => {});
      } else if (!next && document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
    } catch {
      // CSS fixed overlay handles fullscreen smoothly
    }
  }, [isFullscreen]);

  // Real video-style Rewind (-10s) / Forward (+10s)
  const handleSeekBySeconds = useCallback(
    deltaSec => {
      const audio = audioElRef.current;
      if (activeEngine === 'hd' && audio && loadedClipKeyRef.current === currentClipKey && audio.duration > 0) {
        const nextTime = Math.min(Math.max(0, audio.currentTime + deltaSec), Math.max(0, audio.duration - 0.25));
        try {
          audio.currentTime = nextTime;
        } catch {
          // Ignore seek errors
        }
        resumeRef.current = { ...resumeRef.current, clipKey: currentClipKey, audioTime: nextTime };
        setCurrentTimeSec(nextTime);
        setScenePct(Math.min(99.5, (nextTime / audio.duration) * 100));
      } else if (activeEngine === 'muted') {
        const estSec = Math.max(12, durationSec || scene.durationSec || 24);
        const durationMs = Math.max(6000, (estSec * 1000) / speed);
        const currMs = isPlaying ? Date.now() - mutedStartedAtRef.current : resumeRef.current.mutedElapsedMs || 0;
        const nextMs = Math.min(Math.max(0, currMs + (deltaSec * 1000) / speed), Math.max(0, durationMs - 250));
        resumeRef.current = { ...resumeRef.current, clipKey: currentClipKey, mutedElapsedMs: nextMs };
        mutedStartedAtRef.current = Date.now() - nextMs;
        const pct = Math.min(99.5, (nextMs / durationMs) * 100);
        setCurrentTimeSec((pct / 100) * estSec);
        setScenePct(pct);
      } else {
        // Device speech fallback: jump ±1 sentence chunk cleanly
        const total = Math.max(1, totalChunksRef.current);
        const deltaChunks = deltaSec > 0 ? 1 : -1;
        const nextIdx = Math.min(Math.max(0, chunkIndexRef.current + deltaChunks), total - 1);
        chunkIndexRef.current = nextIdx;
        resumeRef.current = { ...resumeRef.current, clipKey: currentClipKey, chunkIdx: nextIdx };
        const pct = Math.round(((nextIdx + 0.15) / total) * 100);
        const estSec = Math.max(12, durationSec || scene.durationSec || 24);
        setScenePct(pct);
        setCurrentTimeSec((pct / 100) * estSec);
        if (isPlaying) {
          stopPlaybackMedia(true);
          setIsPlaying(false);
          setTimeout(() => setIsPlaying(true), 40);
        }
      }
      flashSeekToast(deltaSec > 0 ? `+${deltaSec}s` : `${deltaSec}s`);
    },
    [activeEngine, currentClipKey, durationSec, flashSeekToast, isPlaying, scene.durationSec, speed, stopPlaybackMedia]
  );

  // Interactive Scrub Bar seeking (0..100%)
  const handleSeekToPct = useCallback(
    rawPct => {
      const pct = Math.min(100, Math.max(0, Number(rawPct) || 0));
      const audio = audioElRef.current;
      if (activeEngine === 'hd' && audio && loadedClipKeyRef.current === currentClipKey && audio.duration > 0) {
        const nextTime = (pct / 100) * audio.duration;
        try {
          audio.currentTime = Math.min(nextTime, Math.max(0, audio.duration - 0.25));
        } catch {
          // Ignore seek errors
        }
        resumeRef.current = { ...resumeRef.current, clipKey: currentClipKey, audioTime: nextTime };
        setCurrentTimeSec(nextTime);
        setScenePct(pct);
      } else if (activeEngine === 'muted') {
        const estSec = Math.max(12, durationSec || scene.durationSec || 24);
        const durationMs = Math.max(6000, (estSec * 1000) / speed);
        const nextMs = (pct / 100) * durationMs;
        resumeRef.current = { ...resumeRef.current, clipKey: currentClipKey, mutedElapsedMs: nextMs };
        mutedStartedAtRef.current = Date.now() - nextMs;
        setCurrentTimeSec((pct / 100) * estSec);
        setScenePct(pct);
      } else {
        const total = Math.max(1, totalChunksRef.current);
        const nextIdx = Math.min(total - 1, Math.floor((pct / 100) * total));
        chunkIndexRef.current = nextIdx;
        resumeRef.current = { ...resumeRef.current, clipKey: currentClipKey, chunkIdx: nextIdx };
        const estSec = Math.max(12, durationSec || scene.durationSec || 24);
        setScenePct(pct);
        setCurrentTimeSec((pct / 100) * estSec);
        if (isPlaying) {
          stopPlaybackMedia(true);
          setIsPlaying(false);
          setTimeout(() => setIsPlaying(true), 40);
        }
      }
    },
    [activeEngine, currentClipKey, durationSec, isPlaying, scene.durationSec, speed, stopPlaybackMedia]
  );

  // Keyboard shortcuts (YouTube-style: Space/K Pause-Resume, J/L -10s/+10s, Arrows Prev/Next scene)
  useEffect(() => {
    const onKey = e => {
      if (e.target && ['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName)) return;
      if (e.key === ' ' || e.key === 'k' || e.key === 'K') {
        e.preventDefault();
        if (chapterTransition) {
          proceedToNextLessonNow(chapterTransition.nextLesson);
        } else {
          setShowFinale(false);
          setIsPlaying(p => {
            flashSeekToast(p ? 'Paused' : 'Playing');
            return !p;
          });
        }
      } else if (e.key === 'l' || e.key === 'L' || (e.shiftKey && e.key === 'ArrowRight')) {
        e.preventDefault();
        handleSeekBySeconds(10);
      } else if (e.key === 'j' || e.key === 'J' || (e.shiftKey && e.key === 'ArrowLeft')) {
        e.preventDefault();
        handleSeekBySeconds(-10);
      } else if (e.key === 'ArrowRight') {
        if (safeSceneIdx < lesson.scenes.length - 1) {
          resetPlaybackPosition();
          setSceneIdx(i => i + 1);
        } else if (lessonIdx < UNIT5_VIDEO_LESSONS.length - 1) {
          resetPlaybackPosition();
          proceedToNextLessonNow(UNIT5_VIDEO_LESSONS[lessonIdx + 1]);
        }
      } else if (e.key === 'ArrowLeft') {
        if (safeSceneIdx > 0) {
          resetPlaybackPosition();
          setSceneIdx(i => i - 1);
        } else if (lessonIdx > 0) {
          resetPlaybackPosition();
          const prevL = UNIT5_VIDEO_LESSONS[lessonIdx - 1];
          pendingSceneIdxRef.current = prevL.scenes.length - 1;
          navigate(`/unit/5/animated-videos/${prevL.slug}`);
        }
      } else if (e.key === 'Escape' && isFullscreen) {
        setIsFullscreen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [
    chapterTransition,
    flashSeekToast,
    handleSeekBySeconds,
    isFullscreen,
    lesson.scenes.length,
    lessonIdx,
    navigate,
    proceedToNextLessonNow,
    resetPlaybackPosition,
    safeSceneIdx
  ]);

  const handleStartCompleteLecture = () => {
    clearTransitionTimer();
    setChapterTransition(null);
    setShowFinale(false);
    setLectureMode(true);
    setAutoAdvance(true);
    pendingSceneIdxRef.current = 0;
    setSceneIdx(0);
    setScenePct(0);
    setIsPlaying(true);
    navigate(`/unit/5/animated-videos/${UNIT5_VIDEO_LESSONS[0].slug}`);
  };

  const handleResumeLecture = () => {
    clearTransitionTimer();
    setChapterTransition(null);
    setShowFinale(false);
    setLectureMode(true);
    setAutoAdvance(true);
    const targetLesson =
      UNIT5_VIDEO_LESSONS.find(l => l.slug === progress.lastLessonSlug) || UNIT5_VIDEO_LESSONS[0];
    const targetSceneIdx = Math.min(progress.lastSceneIdx || 0, targetLesson.scenes.length - 1);
    pendingSceneIdxRef.current = targetSceneIdx;
    setSceneIdx(targetSceneIdx);
    setScenePct(0);
    setIsPlaying(true);
    navigate(`/unit/5/animated-videos/${targetLesson.slug}`);
  };

  const handlePlayFinaleRecap = () => {
    stopPlaybackMedia();
    setFinaleSpeaking(true);
    const text =
      audioLang === 'tamil'
        ? LECTURE_MASTER_FINALE.tamilFinale
        : audioLang === 'english'
          ? LECTURE_MASTER_FINALE.englishFinale
          : LECTURE_MASTER_FINALE.thanglishFinale;

    if (serverTtsOk !== false) {
      fetchTtsAudioUrl({ text, language: audioLang, voice: hdVoice })
        .then(({ url }) => {
          const audio = audioElRef.current || new Audio();
          audioElRef.current = audio;
          audio.src = url;
          audio.volume = 1.0;
          audio.playbackRate = speed;
          ensureBoldAudioChain(audio);
          audio.onended = () => setFinaleSpeaking(false);
          audio.onerror = () => setFinaleSpeaking(false);
          audio.play().catch(() => setFinaleSpeaking(false));
        })
        .catch(() => setFinaleSpeaking(false));
    } else if (speechSupported) {
      const utter = new SpeechSynthesisUtterance(normalizeTextForSpeech(text, audioLang));
      utter.rate = audioLang === 'tamil' && speed === 1 ? 0.94 : speed;
      utter.pitch = boldVoiceBoost ? 0.92 : 1.0;
      utter.volume = 1.0;
      const v = pickBestBrowserVoice(voices, audioLang);
      if (v) {
        utter.voice = v;
        utter.lang = v.lang;
      }
      utter.onend = () => setFinaleSpeaking(false);
      utter.onerror = () => setFinaleSpeaking(false);
      window.speechSynthesis.speak(utter);
    } else {
      setFinaleSpeaking(false);
    }
  };

  const handleSelectLesson = target => {
    clearTransitionTimer();
    setChapterTransition(null);
    setShowFinale(false);
    pendingSceneIdxRef.current = 0;
    setSceneIdx(0);
    setScenePct(0);
    setIsPlaying(true);
    navigate(`/unit/5/animated-videos/${target.slug}`);
  };

  const handleReplayScene = () => {
    clearTransitionTimer();
    setChapterTransition(null);
    setShowFinale(false);
    resetPlaybackPosition();
    stopPlaybackMedia(false);
    setIsPlaying(false);
    flashSeekToast('Replaying');
    setTimeout(() => setIsPlaying(true), 60);
  };

  const handlePrevScene = () => {
    clearTransitionTimer();
    setChapterTransition(null);
    setShowFinale(false);
    if (safeSceneIdx > 0) {
      setSceneIdx(i => i - 1);
      setScenePct(0);
    } else if (lessonIdx > 0) {
      const prev = UNIT5_VIDEO_LESSONS[lessonIdx - 1];
      pendingSceneIdxRef.current = prev.scenes.length - 1;
      navigate(`/unit/5/animated-videos/${prev.slug}`);
    }
  };

  const handleNextScene = () => {
    clearTransitionTimer();
    setChapterTransition(null);
    setShowFinale(false);
    markSceneWatched(lesson.slug, scene.id, lesson.scenes.length);
    if (safeSceneIdx < lesson.scenes.length - 1) {
      setSceneIdx(i => i + 1);
      setScenePct(0);
    } else if (lessonIdx < UNIT5_VIDEO_LESSONS.length - 1) {
      const next = UNIT5_VIDEO_LESSONS[lessonIdx + 1];
      pendingSceneIdxRef.current = 0;
      navigate(`/unit/5/animated-videos/${next.slug}`);
    } else {
      setIsPlaying(false);
      setShowFinale(true);
    }
  };

  const totalWatchedScenes = UNIT5_VIDEO_LESSONS.reduce(
    (sum, l) => sum + l.scenes.filter(s => progress.watchedScenes[s.id]).length,
    0
  );
  const overallPct = Math.round((totalWatchedScenes / Math.max(1, UNIT5_TOTAL_SCENES)) * 100);
  const completedLessonsCount = UNIT5_VIDEO_LESSONS.filter(
    l => progress.completedLessons[l.slug]
  ).length;

  const activeVoiceList = useMemo(() => {
    const taVoices = voices.filter(v => v.lang.toLowerCase().startsWith('ta'));
    const enVoices = voices.filter(v => v.lang.toLowerCase().startsWith('en'));
    return [...taVoices, ...enVoices].slice(0, 20);
  }, [voices]);

  const resumeLesson =
    UNIT5_VIDEO_LESSONS.find(l => l.slug === progress.lastLessonSlug) || UNIT5_VIDEO_LESSONS[0];
  const hasResumePoint = Boolean(progress.lastLessonSlug && (progress.lastSceneIdx > 0 || resumeLesson.lessonNumber > 1));

  if (Number(unitNumber) !== 5) {
    return <Navigate to={`/unit/${unitNumber || 5}`} replace />;
  }

  return (
    <div className="av-page">
      {/* Hidden audio element for HD Tamil TTS WAV playback */}
      <audio ref={audioElRef} preload="auto" />

      {/* Header Card */}
      <div className="av-header-card">
        <div className="av-header-top">
          <div>
            <div className="unit-eyebrow">UNIT V — ELECTRICAL MACHINES · CONTINUOUS LECTURE MASTERCLASS</div>
            <h1>Animated Videos — Basics to Complete Syllabus Flow</h1>
            <p className="av-header-sub">
              One unbroken Tamil engineering lecture connecting all 11 lessons and {UNIT5_TOTAL_SCENES} scenes smoothly — DC Machines → Static Transformer → Rotating Induction Motor → Synchronous &amp; Modern Drives.
            </p>
            <div className="av-header-ctas">
              <button
                type="button"
                className="av-cta-primary"
                onClick={handleStartCompleteLecture}
              >
                <GraduationCap size={17} />
                <span>Start Full Lecture (Basics → End)</span>
              </button>
              {hasResumePoint && (
                <button
                  type="button"
                  className="av-cta-secondary"
                  onClick={handleResumeLecture}
                >
                  <Play size={15} fill="currentColor" />
                  <span>Resume L{resumeLesson.lessonNumber} · S{(progress.lastSceneIdx || 0) + 1}</span>
                </button>
              )}
            </div>
          </div>
          <div className="av-header-stats">
            <div className="av-stat-chip">
              <Film size={16} />
              <span><strong>{UNIT5_TOTAL_SCENES}</strong> Connected Scenes · ~{UNIT5_TOTAL_MINUTES}m</span>
            </div>
            <div className="av-stat-chip">
              <Headphones size={16} />
              <span><strong>{serverTtsOk ? 'HD Tamil Lecturer' : 'Auto Voice'}</strong> · {completedLessonsCount}/11 Done</span>
            </div>
          </div>
        </div>
        <div className="progress-bar-lg">
          <div className="progress-bar-fill" style={{ width: `${overallPct}%` }} />
        </div>
      </div>

      {/* Unit V Menu Switcher */}
      <div className="unit-subnav-bar" role="tablist" aria-label="Unit V menus">
        <Link to="/unit/5" className="unit-subnav-tab" role="tab" aria-selected="false">
          <BookOpen size={16} />
          <span>Syllabus Topics</span>
          <span className="unit-subnav-count">11</span>
        </Link>
        <span className="unit-subnav-tab active" role="tab" aria-selected="true">
          <Film size={16} />
          <span>Animated Videos</span>
          <span className="unit-subnav-tag">Continuous தமிழ் Lecture</span>
        </span>
      </div>

      {/* Master Syllabus Journey Map (1 -> 56 continuous track) */}
      <div className="av-journey-card" aria-label="Continuous Syllabus Journey">
        <div className="av-journey-head">
          <div className="av-journey-title">
            <Link2 size={15} />
            <span>Complete Syllabus Lecture Flow</span>
          </div>
          <div className="av-journey-pos">
            Scene <strong>{globalSceneIdx + 1}</strong> / {UNIT5_TOTAL_SCENES} · {overallPct}% watched
          </div>
        </div>
        <div className="av-journey-pillars">
          {SYLLABUS_PILLARS.map(pillar => {
            const pillarLessons = UNIT5_VIDEO_LESSONS.filter(l => pillar.lessons.includes(l.lessonNumber));
            return (
              <div key={pillar.label} className="av-pillar-group" style={{ '--pillar-color': pillar.color }}>
                <div className="av-pillar-label">{pillar.label}</div>
                <div className="av-pillar-nodes">
                  {pillarLessons.map((item, idx) => {
                    const isCurr = item.slug === lesson.slug;
                    const isDone = Boolean(progress.completedLessons[item.slug]);
                    return (
                      <React.Fragment key={item.slug}>
                        <button
                          type="button"
                          className={`av-journey-node ${isCurr ? 'current' : ''} ${isDone ? 'done' : ''}`}
                          onClick={() => handleSelectLesson(item)}
                          title={`L${item.lessonNumber}: ${item.title}`}
                        >
                          {isDone ? <CheckCircle2 size={12} /> : `L${item.lessonNumber}`}
                        </button>
                        {idx < pillarLessons.length - 1 && <span className="av-journey-connector" />}
                      </React.Fragment>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Main Theater + Connected Playlist */}
      <div className="av-layout">
        <div className="av-main-col">
          <div ref={theaterRef} className={`av-theater ${isFullscreen ? 'av-theater-fullscreen' : ''}`}>
            {/* Top Bar */}
            <div className="av-theater-top">
              <div className="av-now-playing">
                <span className="av-lesson-pill">
                  L{lesson.lessonNumber} · Scene {safeSceneIdx + 1}/{lesson.scenes.length} (#{globalSceneIdx + 1}/{UNIT5_TOTAL_SCENES})
                </span>
                <span className="av-scene-title">{scene.title}</span>
              </div>
              <div className="av-theater-top-actions">
                {lectureMode && (
                  <span className="av-flow-badge" title="Lecturer bridges connect every scene continuously">
                    FLOW ON
                  </span>
                )}
                {activeEngine === 'hd' && !muted && (
                  <span className="av-hd-badge">HD {audioLang === 'tamil' ? 'தமிழ்' : audioLang === 'thanglish' ? 'Thanglish' : 'EN'}</span>
                )}
                <button
                  type="button"
                  className={`av-icon-btn ${clearView ? 'active' : ''}`}
                  onClick={() => setClearView(v => !v)}
                  title={clearView ? 'Show Caption Overlay' : 'Clear Diagram View (Hide Overlay)'}
                >
                  {clearView ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
                <button
                  type="button"
                  className={`av-icon-btn ${showCaptions && !clearView ? 'active' : ''}`}
                  onClick={() => {
                    setClearView(false);
                    setShowCaptions(c => !c);
                  }}
                  title="Toggle Tamil & English Captions"
                >
                  <Subtitles size={17} />
                </button>
                <button
                  type="button"
                  className="av-icon-btn"
                  onClick={toggleFullscreen}
                  title={isFullscreen ? 'Exit Fullscreen' : 'Full Screen Theater'}
                >
                  {isFullscreen ? <Minimize2 size={17} /> : <Maximize2 size={17} />}
                </button>
              </div>
            </div>

            {/* 16:9 Live Animated SVG Stage */}
            <div className="av-stage-wrap" onClick={() => !chapterTransition && !showFinale && setIsPlaying(p => !p)}>
              <MachineStage
                type={scene.animationType}
                props={scene.animationProps}
                isPlaying={isPlaying && !audioLoading && !chapterTransition && !showFinale}
              />

              {/* Smooth Chapter-to-Chapter Bridge Transition Overlay */}
              {chapterTransition && (
                <div className="av-transition-overlay" onClick={e => e.stopPropagation()}>
                  <div className="av-transition-eyebrow">
                    CONNECTING LESSON {chapterTransition.bridge.fromLesson} → LESSON {chapterTransition.nextLesson.lessonNumber}
                  </div>
                  <div className="av-transition-chain">
                    <div className="av-chain-box">
                      <span className="av-chain-kicker">Just Completed</span>
                      <strong>{chapterTransition.bridge.fromLabel}</strong>
                    </div>
                    <ArrowRight size={22} className="av-chain-arrow" />
                    <div className="av-chain-box av-chain-box-next">
                      <span className="av-chain-kicker">Starting Next</span>
                      <strong>{chapterTransition.bridge.toLabel}</strong>
                    </div>
                  </div>
                  <div className="av-transition-principle">
                    <Link2 size={14} /> {chapterTransition.bridge.linkPrinciple}
                  </div>
                  <p className="av-transition-tamil">
                    {audioLang === 'english'
                      ? chapterTransition.bridge.english
                      : audioLang === 'thanglish'
                        ? chapterTransition.bridge.thanglish
                        : chapterTransition.bridge.tamil}
                  </p>
                  <div className="av-transition-bar">
                    <div className="av-transition-bar-fill" style={{ width: `${chapterTransition.pct}%` }} />
                  </div>
                  <div className="av-transition-actions">
                    <button
                      type="button"
                      className="av-cta-primary"
                      onClick={() => proceedToNextLessonNow(chapterTransition.nextLesson)}
                    >
                      <FastForward size={15} /> Continue Now
                    </button>
                    <button
                      type="button"
                      className="av-cta-secondary"
                      onClick={() => {
                        clearTransitionTimer();
                        setChapterTransition(null);
                      }}
                    >
                      Pause Here
                    </button>
                  </div>
                </div>
              )}

              {/* Complete Syllabus Finale Recap Overlay */}
              {showFinale && (
                <div className="av-transition-overlay av-finale-overlay" onClick={e => e.stopPropagation()}>
                  <Award size={36} className="av-finale-icon" />
                  <div className="av-transition-eyebrow">COMPLETE UNIT V SYLLABUS FINISHED</div>
                  <h2 className="av-finale-title">{LECTURE_MASTER_FINALE.title}</h2>
                  <p className="av-transition-tamil">
                    {audioLang === 'english'
                      ? LECTURE_MASTER_FINALE.englishFinale
                      : audioLang === 'thanglish'
                        ? LECTURE_MASTER_FINALE.thanglishFinale
                        : LECTURE_MASTER_FINALE.tamilFinale}
                  </p>
                  <div className="av-finale-chain">
                    DC Machines → Static Transformer → Rotating IM → Synchronous → PMSM / BLDC / Stepper
                  </div>
                  <div className="av-transition-actions">
                    <button
                      type="button"
                      className="av-cta-primary"
                      onClick={handlePlayFinaleRecap}
                      disabled={finaleSpeaking}
                    >
                      <Volume2 size={15} /> {finaleSpeaking ? 'Speaking Recap…' : 'Play Tamil Recap'}
                    </button>
                    <button type="button" className="av-cta-secondary" onClick={handleStartCompleteLecture}>
                      <RotateCcw size={14} /> Restart Basics
                    </button>
                    <Link to="/pyq-bank?unit=5" className="av-cta-secondary">
                      <FileQuestion size={14} /> Unit V PYQs
                    </Link>
                  </div>
                </div>
              )}

              {audioLoading && !chapterTransition && !showFinale && (
                <div className="av-audio-loading" onClick={e => e.stopPropagation()}>
                  <Loader2 size={22} className="av-spin-icon" />
                  <span>Preparing lecturer {audioLang === 'tamil' ? 'Tamil' : audioLang === 'english' ? 'English' : 'Thanglish'} voice…</span>
                </div>
              )}

              {seekToast && (
                <div className="av-seek-toast" aria-live="polite">
                  {seekToast}
                </div>
              )}

              {!isPlaying && !audioLoading && !chapterTransition && !showFinale && (
                <div className="av-paused-cluster" onClick={e => e.stopPropagation()}>
                  {scenePct > 0.5 && (
                    <button
                      type="button"
                      className="av-stage-skip-btn"
                      onClick={() => handleSeekBySeconds(-10)}
                      title="Rewind 10 seconds (J)"
                    >
                      <RotateCcw size={18} />
                      <span>−10s</span>
                    </button>
                  )}
                  <button
                    type="button"
                    className="av-big-play-overlay"
                    onClick={() => {
                      setIsPlaying(true);
                      flashSeekToast(scenePct > 0.5 ? 'Resumed' : 'Playing');
                    }}
                    aria-label={scenePct > 0.5 ? 'Resume animated video' : 'Play animated video'}
                  >
                    <Play size={30} fill="currentColor" />
                    <span>
                      {scenePct > 0.5
                        ? `Resume (${formatTime(currentTimeSec)})`
                        : `${lectureMode ? 'Play Lecture in ' : 'Play in '}${audioLang === 'tamil' ? 'தமிழ்' : audioLang === 'english' ? 'English' : 'Thanglish'}`}
                    </span>
                  </button>
                  {scenePct > 0.5 && (
                    <button
                      type="button"
                      className="av-stage-skip-btn"
                      onClick={() => handleSeekBySeconds(10)}
                      title="Forward 10 seconds (L)"
                    >
                      <RotateCw size={18} />
                      <span>+10s</span>
                    </button>
                  )}
                </div>
              )}

              {showCaptions && !clearView && !chapterTransition && !showFinale && (
                <div className="av-caption-overlay" onClick={e => e.stopPropagation()}>
                  {activeBridge && (
                    <div className="av-cap-bridge">
                      <Link2 size={11} /> {activeBridge.recallTag}
                    </div>
                  )}
                  <div className="av-cap-tamil">{scene.tamilCaption}</div>
                  {audioLang === 'thanglish' && (
                    <div className="av-cap-thanglish">
                      {scene.thanglishAudio.slice(0, 220)}{scene.thanglishAudio.length > 220 ? '…' : ''}
                    </div>
                  )}
                  <div className="av-cap-english">{scene.englishCaption}</div>
                </div>
              )}
            </div>

            {/* Live Lecturer Connection Strip (Prev Link -> Current -> Up Next) */}
            <div className="av-flow-strip">
              <div className="av-flow-item">
                <span className="av-flow-kicker">Link</span>
                <span className="av-flow-text">{activeBridge?.recallTag || `Lesson ${lesson.lessonNumber} Core`}</span>
              </div>
              {nextStepInfo && (
                <button
                  type="button"
                  className="av-flow-next"
                  onClick={handleNextScene}
                  title={`Jump to next: ${nextStepInfo.label}`}
                >
                  <span>Next: {nextStepInfo.label}</span>
                  <ArrowRight size={13} />
                </button>
              )}
            </div>

            {/* Live Formula Strip */}
            {scene.formulaLatex && (
              <div className="av-formula-strip">
                <span className="av-formula-label">Key Formula</span>
                <div className="av-formula-math">
                  <MathText text={`$$${scene.formulaLatex}$$`} />
                </div>
              </div>
            )}

            {/* Scene Progress Bars */}
            <div className="av-scene-bars">
              {lesson.scenes.map((sc, idx) => {
                const fillPct =
                  idx < safeSceneIdx
                    ? 100
                    : idx === safeSceneIdx
                      ? scenePct
                      : progress.watchedScenes[sc.id]
                        ? 100
                        : 0;
                return (
                  <button
                    key={sc.id}
                    type="button"
                    className={`av-scene-bar-seg ${idx === safeSceneIdx ? 'current' : ''}`}
                    onClick={() => {
                      clearTransitionTimer();
                      setChapterTransition(null);
                      setShowFinale(false);
                      setSceneIdx(idx);
                      setScenePct(0);
                    }}
                    title={`Scene ${idx + 1}: ${sc.title}`}
                  >
                    <span className="av-scene-bar-fill" style={{ width: `${fillPct}%` }} />
                  </button>
                );
              })}
            </div>

            {/* Interactive Video Scrub / Seek Bar with Live Time */}
            <div className="av-scrub-row">
              <span className="av-time-label">{formatTime(currentTimeSec)}</span>
              <input
                type="range"
                min={0}
                max={100}
                step={0.2}
                value={Number.isFinite(scenePct) ? scenePct : 0}
                onChange={e => handleSeekToPct(e.target.value)}
                className="av-scrub-slider"
                aria-label="Seek position inside current scene"
                style={{ '--scrub-pct': `${Math.min(100, Math.max(0, scenePct))}%` }}
              />
              <span className="av-time-label">{formatTime(durationSec || scene.durationSec || 24)}</span>
            </div>

            {/* Transport & Voice Controls */}
            <div className="av-controls-bar">
              <div className="av-ctrl-group">
                <button type="button" className="av-ctrl-btn" onClick={handlePrevScene} title="Previous Scene (←)">
                  <SkipBack size={18} />
                </button>
                <button
                  type="button"
                  className="av-ctrl-btn av-skip10-btn"
                  onClick={() => handleSeekBySeconds(-10)}
                  title="Rewind 10 seconds (J)"
                  aria-label="Rewind 10 seconds"
                >
                  <RotateCcw size={15} />
                  <span>10</span>
                </button>
                <button
                  type="button"
                  className="av-ctrl-btn av-play-btn"
                  onClick={() => {
                    if (chapterTransition) {
                      proceedToNextLessonNow(chapterTransition.nextLesson);
                    } else {
                      setShowFinale(false);
                      setIsPlaying(p => {
                        flashSeekToast(p ? 'Paused' : scenePct > 0.5 ? 'Resumed' : 'Playing');
                        return !p;
                      });
                    }
                  }}
                  title={isPlaying ? 'Pause (Space / K)' : 'Play / Resume (Space / K)'}
                >
                  {audioLoading ? (
                    <Loader2 size={19} className="av-spin-icon" />
                  ) : isPlaying ? (
                    <Pause size={19} fill="currentColor" />
                  ) : (
                    <Play size={19} fill="currentColor" />
                  )}
                </button>
                <button
                  type="button"
                  className="av-ctrl-btn av-skip10-btn"
                  onClick={() => handleSeekBySeconds(10)}
                  title="Forward 10 seconds (L)"
                  aria-label="Forward 10 seconds"
                >
                  <RotateCw size={15} />
                  <span>10</span>
                </button>
                <button type="button" className="av-ctrl-btn" onClick={handleNextScene} title="Next Scene (→)">
                  <SkipForward size={18} />
                </button>
                <button type="button" className="av-ctrl-btn" onClick={handleReplayScene} title="Restart Scene from 0:00">
                  <RotateCcw size={15} />
                </button>
                <button
                  type="button"
                  className={`av-ctrl-btn ${muted ? 'muted' : ''}`}
                  onClick={() => setMuted(m => !m)}
                  title={muted ? 'Unmute Audio' : 'Mute Audio'}
                >
                  {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
                </button>
              </div>

              <div className="av-ctrl-group av-ctrl-selectors">
                <div className="av-lang-switch" role="group" aria-label="Audio Language">
                  <Languages size={14} className="av-lang-icon" />
                  {[
                    { key: 'tamil', label: 'தமிழ் (Clear)' },
                    { key: 'thanglish', label: 'Thanglish' },
                    { key: 'english', label: 'English' }
                  ].map(opt => (
                    <button
                      key={opt.key}
                      type="button"
                      className={`av-lang-btn ${audioLang === opt.key ? 'active' : ''}`}
                      onClick={() => setAudioLang(opt.key)}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <select
                  className="av-select"
                  value={speed}
                  onChange={e => setSpeed(Number(e.target.value))}
                  aria-label="Playback speed"
                >
                  <option value={0.75}>0.75x</option>
                  <option value={0.9}>0.9x</option>
                  <option value={1}>1.0x</option>
                  <option value={1.25}>1.25x</option>
                  <option value={1.5}>1.5x</option>
                </select>

                <label className="av-auto-toggle" title="Studio vocal clarity, deeper bold tone, and balanced loudness">
                  <input
                    type="checkbox"
                    checked={boldVoiceBoost}
                    onChange={e => setBoldVoiceBoost(e.target.checked)}
                  />
                  <span>Bold Voice</span>
                </label>

                {serverTtsOk !== false ? (
                  <select
                    className="av-select av-voice-select"
                    value={hdVoice}
                    onChange={e => setHdVoice(e.target.value)}
                    aria-label="Choose HD Tamil teacher voice"
                  >
                    {HD_VOICES.map(v => (
                      <option key={v.id} value={v.id}>{v.label}</option>
                    ))}
                  </select>
                ) : (
                  activeVoiceList.length > 0 && (
                    <select
                      className="av-select av-voice-select"
                      value={manualVoiceUri}
                      onChange={e => setManualVoiceUri(e.target.value)}
                      aria-label="Choose device voice"
                    >
                      <option value="">Auto Device Voice</option>
                      {activeVoiceList.map(v => (
                        <option key={v.voiceURI} value={v.voiceURI}>
                          {v.name.slice(0, 22)} ({v.lang})
                        </option>
                      ))}
                    </select>
                  )
                )}

                <label className="av-auto-toggle" title="Speak full detailed lecture explanation and real-world practical example">
                  <input
                    type="checkbox"
                    checked={lectureDepth === 'deep'}
                    onChange={e => setLectureDepth(e.target.checked ? 'deep' : 'quick')}
                  />
                  <span>Deep + Example</span>
                </label>

                <label className="av-auto-toggle" title="Speak connecting teacher transitions between every scene and chapter">
                  <input
                    type="checkbox"
                    checked={lectureMode}
                    onChange={e => setLectureMode(e.target.checked)}
                  />
                  <span>Flow Links</span>
                </label>

                <label className="av-auto-toggle">
                  <input
                    type="checkbox"
                    checked={autoAdvance}
                    onChange={e => setAutoAdvance(e.target.checked)}
                  />
                  <span>Auto-Next</span>
                </label>
              </div>
            </div>

            {serverTtsOk === false && audioLang === 'tamil' && !hasTamilVoice && (
              <div className="av-voice-notice">
                HD server voice is unavailable in offline/static mode and no Tamil voice pack was found on this device. Tamil script captions stay visible — or switch to <strong>Thanglish</strong> for clear speech!
              </div>
            )}
            {ttsError && activeEngine === 'device' && (
              <div className="av-voice-notice">{ttsError}</div>
            )}

            {/* Quick Scene Jump Strip */}
            <div className="av-timeline-strip">
              {lesson.scenes.map((sc, i) => (
                <button
                  key={sc.id}
                  type="button"
                  className={`av-timeline-pill ${i === safeSceneIdx ? 'active' : ''} ${progress.watchedScenes[sc.id] ? 'watched' : ''}`}
                  onClick={() => {
                    clearTransitionTimer();
                    setChapterTransition(null);
                    setShowFinale(false);
                    setSceneIdx(i);
                    setScenePct(0);
                    setIsPlaying(true);
                  }}
                >
                  {progress.watchedScenes[sc.id] ? <CheckCircle2 size={12} /> : <span>{i + 1}</span>}
                  <span>{sc.title}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Lecturer Bridge Note Card (How this scene connects!) */}
          {activeBridge && (
            <div className="av-bridge-card">
              <div className="av-bridge-head">
                <Link2 size={15} />
                <span>Lecturer Transition · {activeBridge.recallTag}</span>
              </div>
              <p>
                {audioLang === 'english'
                  ? activeBridge.english
                  : audioLang === 'thanglish'
                    ? activeBridge.thanglish
                    : activeBridge.tamil}
              </p>
            </div>
          )}

          {/* Practical Real-World Example, Analogy & Exam Trap Spotlight (Always Visible!) */}
          {activeExample && (
            <div className="av-practical-board">
              <div className="av-practical-head">
                <div className="av-practical-title">
                  <Wrench size={16} />
                  <span>Practical Real-World Example: <strong>{activeExample.realWorldTitle}</strong></span>
                </div>
                <span className="av-depth-tag">
                  {lectureDepth === 'deep' ? 'Deep Lecture Audio ON' : 'Quick Recap Audio'}
                </span>
              </div>
              <div className="av-practical-grid">
                <div className="av-practical-cell av-cell-tamil">
                  <div className="av-cell-label">நடைமுறை உதாரணம் (தமிழ்)</div>
                  <p>{activeExample.realWorldTa}</p>
                </div>
                <div className="av-practical-cell av-cell-en">
                  <div className="av-cell-label">Real-World Engineering Application</div>
                  <p>{activeExample.realWorldEn}</p>
                </div>
              </div>
              <div className="av-insight-row">
                <div className="av-insight-pill av-analogy-box">
                  <Brain size={15} />
                  <div>
                    <strong>Easy Analogy:</strong> {activeExample.analogy}
                  </div>
                </div>
                <div className="av-insight-pill av-trap-box">
                  <AlertTriangle size={15} />
                  <div>
                    <strong>Exam Trap:</strong> {activeExample.examTrap}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Exam Tip Banner */}
          {scene.examTip && (
            <div className="av-exam-tip">
              <Lightbulb size={18} />
              <div>
                <strong>TNPSC / TNEB AE Exam Tip:</strong> {scene.examTip}
              </div>
            </div>
          )}

          {/* Scene Study Deck */}
          <div className="av-deck-card">
            <div className="av-deck-tabs">
              <button
                type="button"
                className={`av-deck-tab ${activeTab === 'script' ? 'active' : ''}`}
                onClick={() => setActiveTab('script')}
              >
                <Languages size={15} /> Full Classroom Lecture Notes (தமிழ் · EN)
              </button>
              <button
                type="button"
                className={`av-deck-tab ${activeTab === 'points' ? 'active' : ''}`}
                onClick={() => setActiveTab('points')}
              >
                <Sparkles size={15} /> Every Key Point ({scene.keyPoints.length})
              </button>
              <button
                type="button"
                className={`av-deck-tab ${activeTab === 'quiz' ? 'active' : ''}`}
                onClick={() => setActiveTab('quiz')}
              >
                <HelpCircle size={15} /> Quick Check Quiz ({lesson.quiz.length})
              </button>
            </div>

            <div className="av-deck-body">
              {activeTab === 'script' && (
                <div className="av-lecture-notes">
                  <div className="av-script-block av-script-tamil">
                    <div className="av-script-label">1. தமிழ் விரிவுரை விளக்கம் (Core + Deep Why &amp; How)</div>
                    <p>{scene.tamilCaption}</p>
                    {activeExample?.deepTamil && (
                      <p className="av-deep-para">{activeExample.deepTamil}</p>
                    )}
                  </div>
                  <div className="av-script-block av-script-english">
                    <div className="av-script-label">2. Clear English Lecture Breakdown</div>
                    <p>{scene.englishCaption}</p>
                    {activeExample?.deepEnglish && (
                      <p className="av-deep-para">{activeExample.deepEnglish}</p>
                    )}
                  </div>
                  <div className="av-script-block av-script-thanglish">
                    <div className="av-script-label">3. Thanglish Classroom Flow</div>
                    <p>{scene.thanglishAudio}</p>
                  </div>
                </div>
              )}

              {activeTab === 'points' && (
                <div className="av-points-panel">
                  <h3>{lesson.title}</h3>
                  <p className="av-points-tamil-title">{lesson.tamilTitle}</p>
                  <ul className="av-points-list">
                    {scene.keyPoints.map((pt, i) => (
                      <li key={i}>{pt}</li>
                    ))}
                  </ul>
                  <div className="av-scene-strip">
                    {lesson.scenes.map((sc, i) => (
                      <button
                        key={sc.id}
                        type="button"
                        className={`av-scene-chip ${i === safeSceneIdx ? 'active' : ''} ${progress.watchedScenes[sc.id] ? 'watched' : ''}`}
                        onClick={() => {
                          clearTransitionTimer();
                          setChapterTransition(null);
                          setShowFinale(false);
                          setSceneIdx(i);
                          setScenePct(0);
                          setIsPlaying(true);
                        }}
                      >
                        {progress.watchedScenes[sc.id] ? <CheckCircle2 size={13} /> : <Circle size={13} />}
                        <span>S{i + 1}: {sc.title}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {activeTab === 'quiz' && (
                <div className="av-quiz-list">
                  {lesson.quiz.map((q, qIdx) => {
                    const picked = quizAnswers[qIdx];
                    const answered = picked !== undefined;
                    return (
                      <div key={qIdx} className="av-quiz-card">
                        <div className="av-quiz-q">
                          <span className="av-quiz-num">Q{qIdx + 1}</span>
                          <span>{q.question}</span>
                        </div>
                        <div className="av-quiz-opts">
                          {q.options.map((opt, oIdx) => {
                            const isCorrect = oIdx === q.correctIndex;
                            const isPicked = picked === oIdx;
                            let cls = 'av-quiz-opt';
                            if (answered) {
                              if (isCorrect) cls += ' correct';
                              else if (isPicked) cls += ' wrong';
                            }
                            return (
                              <button
                                key={oIdx}
                                type="button"
                                className={cls}
                                onClick={() => setQuizAnswers(prev => ({ ...prev, [qIdx]: oIdx }))}
                              >
                                <span className="av-opt-letter">{String.fromCharCode(65 + oIdx)}</span>
                                <span>{opt}</span>
                              </button>
                            );
                          })}
                        </div>
                        {answered && (
                          <div className={`av-quiz-explain ${picked === q.correctIndex ? 'ok' : 'bad'}`}>
                            <strong>{picked === q.correctIndex ? 'Correct! ' : 'Check Answer: '}</strong>
                            {q.explanation}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="av-deck-footer-links">
                <Link to={`/topic/${lesson.slug}`} className="btn btn-secondary btn-sm">
                  <BookOpen size={14} /> Open Full Topic Notes
                </Link>
                <Link to="/pyq-bank?unit=5" className="btn btn-primary btn-sm">
                  <FileQuestion size={14} /> Unit V PYQ Bank <ArrowRight size={14} />
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* Connected Lecture Playlist Sidebar */}
        <aside className="av-playlist-col" aria-label="Unit V Continuous Lecture Roadmap">
          <div className="av-playlist-card">
            <div className="av-playlist-header">
              <h2>Connected Syllabus Flow</h2>
              <span>{completedLessonsCount}/11 done</span>
            </div>

            <div className="av-cat-filters">
              {UNIT5_VIDEO_CATEGORIES.map(cat => (
                <button
                  key={cat}
                  type="button"
                  className={`av-cat-chip ${selectedCategory === cat ? 'active' : ''}`}
                  onClick={() => setSelectedCategory(cat)}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="av-lesson-list av-lesson-list-connected">
              {filteredLessons.map((item, idx) => {
                const isActive = item.slug === lesson.slug;
                const doneCount = item.scenes.filter(s => progress.watchedScenes[s.id]).length;
                const isDone = Boolean(progress.completedLessons[item.slug]);
                const bridge = LESSON_BRIDGES[item.lessonNumber];
                return (
                  <div key={item.slug} className="av-lesson-group">
                    <button
                      type="button"
                      className={`av-lesson-item av-lesson-connected-item ${isActive ? 'active' : ''} ${isDone ? 'done' : ''}`}
                      onClick={() => handleSelectLesson(item)}
                    >
                      <div className="av-timeline-col">
                        <div className="av-lesson-num-badge">
                          {isDone ? <CheckCircle2 size={15} /> : item.lessonNumber}
                        </div>
                        {idx < filteredLessons.length - 1 && <span className="av-timeline-rail" />}
                      </div>
                      <div className="av-lesson-meta">
                        <div className="av-lesson-item-title">{item.title}</div>
                        <div className="av-lesson-item-tamil">{item.tamilTitle}</div>
                        {bridge && (
                          <div className="av-lesson-link-hint">
                            <Link2 size={11} /> {bridge.linkPrinciple}
                          </div>
                        )}
                        <div className="av-lesson-item-sub">
                          <span>{item.category}</span>
                          <span>· {item.scenes.length} scenes</span>
                          <span>· ~{item.durationMin}m</span>
                          {doneCount > 0 && <span className="av-done-mini">{doneCount}/{item.scenes.length}</span>}
                        </div>
                      </div>
                    </button>

                    {isActive && (
                      <div className="av-inline-scenes">
                        {item.scenes.map((sc, sI) => (
                          <button
                            key={sc.id}
                            type="button"
                            className={`av-inline-scene-btn ${sI === safeSceneIdx ? 'active' : ''} ${progress.watchedScenes[sc.id] ? 'watched' : ''}`}
                            onClick={() => {
                              clearTransitionTimer();
                              setChapterTransition(null);
                              setShowFinale(false);
                              setSceneIdx(sI);
                              setScenePct(0);
                              setIsPlaying(true);
                            }}
                          >
                            <span className="av-inline-scene-idx">
                              {progress.watchedScenes[sc.id] ? <CheckCircle2 size={12} /> : `${sI + 1}`}
                            </span>
                            <span className="av-inline-scene-title">{sc.title}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
