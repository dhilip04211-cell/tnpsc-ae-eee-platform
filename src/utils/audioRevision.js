/**
 * Hands-free Audio Revision helper.
 * Uses the app's high-clarity server TTS (/api/tts) first and smoothly falls back
 * to the browser's built-in SpeechSynthesis when offline or on static hosts.
 */

import { fetchTtsAudioUrl } from './ttsClient';

let activeAudio = null;
let activeAbort = null;
let stopped = false;

export function stopAudioRevision() {
  stopped = true;
  if (activeAbort) {
    try { activeAbort.abort(); } catch {}
    activeAbort = null;
  }
  if (activeAudio) {
    try {
      activeAudio.pause();
      activeAudio.src = '';
    } catch {}
    activeAudio = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try { window.speechSynthesis.cancel(); } catch {}
  }
}

function speakWithBrowser(text, lang = 'en-IN') {
  return new Promise((resolve) => {
    if (stopped || typeof window === 'undefined' || !('speechSynthesis' in window)) return resolve();
    try {
      const utter = new SpeechSynthesisUtterance(String(text || ''));
      utter.lang = lang;
      utter.rate = 0.96;
      utter.onend = () => resolve();
      utter.onerror = () => resolve();
      window.speechSynthesis.speak(utter);
    } catch {
      resolve();
    }
  });
}

export async function speakLinesHandsFree(lines = [], { language = 'english', onLine, onDone } = {}) {
  stopAudioRevision();
  stopped = false;
  const cleanLines = (lines || []).map((l) => String(l || '').trim()).filter(Boolean).slice(0, 25);

  for (let i = 0; i < cleanLines.length; i += 1) {
    if (stopped) break;
    onLine?.(i, cleanLines[i]);
    try {
      const ctrl = new AbortController();
      activeAbort = ctrl;
      const { url } = await fetchTtsAudioUrl({ text: cleanLines[i], language, signal: ctrl.signal });
      if (stopped) break;
      await new Promise((resolve) => {
        const audio = new Audio(url);
        activeAudio = audio;
        audio.onended = () => resolve();
        audio.onerror = () => resolve();
        audio.play().catch(() => resolve());
      });
    } catch {
      if (stopped) break;
      await speakWithBrowser(cleanLines[i], language === 'tamil' ? 'ta-IN' : 'en-IN');
    }
  }
  onDone?.();
}
