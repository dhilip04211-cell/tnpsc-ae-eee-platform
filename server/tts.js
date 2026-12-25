import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { GoogleGenAI } from '@google/genai';
import { normalizeTextForSpeech } from '../src/utils/tamilSpeech.js';

function hasValidApiKey() {
  const key = String(process.env.GEMINI_API_KEY || '').trim();
  if (!key || key.length < 20) return false;
  if (/^(MY_|YOUR_|PLACEHOLDER|REPLACE)/i.test(key)) return false;
  return true;
}

// Audio TTS requires v1beta (@google/genai >= 3.0 defaults to v1).
// Initialize once at module scope when a non-placeholder key is present.
const audioAi = hasValidApiKey()
  ? new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build'
        }
      }
    })
  : null;

const ALLOWED_VOICES = new Set(['Fenrir', 'Charon', 'Puck', 'Kore', 'Zephyr']);
const MAX_TEXT_LENGTH = 4400;
const TTS_CACHE_VERSION = 'v2-bold';

function getCacheDir(rootDir) {
  const dir = path.join(rootDir, 'data', 'tts-cache');
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  return dir;
}

function makeCacheKey(text, language, voice, style) {
  return crypto
    .createHash('sha256')
    .update(`${TTS_CACHE_VERSION}|${language}|${voice}|${style}|${text}`)
    .digest('hex');
}

function getSpeechMeta(language) {
  if (language === 'tamil') {
    return {
      langCode: 'ta-IN',
      style:
        'Bold, deep, confident, crystal-clear Tamil university professor speaking into a studio broadcast microphone. Strong vocal projection, rich steady tone, never soft or rushed. Articulate every Tamil syllable and consonant (especially ழ, ள, ல, ற, ர, ண, ன) sharply and accurately, and pronounce embedded English technical words crisply and loudly. Pause briefly and cleanly at every comma, full stop, formula, and example.'
    };
  }
  if (language === 'thanglish') {
    return {
      langCode: 'en-IN',
      style:
        'Bold, loud, energetic South Indian Tamil-English engineering professor speaking with studio clarity and crisp articulation. Steady confident pace with clear pauses around formulas, acronyms, and practical examples.'
    };
  }
  return {
    langCode: 'en-IN',
    style:
      'Bold, deep, authoritative, crystal-clear Indian English engineering professor speaking into a studio microphone with strong projection, sharp diction, and clean pauses around formulas and examples.'
  };
}

export function isTtsConfigured() {
  return Boolean(audioAi && hasValidApiKey());
}

export async function synthesizeSpeechWav({ rootDir, text, language = 'tamil', voice = 'Fenrir' }) {
  if (!audioAi || !hasValidApiKey()) {
    const err = new Error('Server TTS is not configured.');
    err.statusCode = 503;
    throw err;
  }

  const safeLang = language === 'english' ? 'english' : language === 'thanglish' ? 'thanglish' : 'tamil';
  const cleanText = normalizeTextForSpeech(text, safeLang);
  if (!cleanText) {
    const err = new Error('Text is required for TTS.');
    err.statusCode = 400;
    throw err;
  }
  if (cleanText.length > MAX_TEXT_LENGTH) {
    const err = new Error(`Text exceeds maximum length (${MAX_TEXT_LENGTH} chars).`);
    err.statusCode = 400;
    throw err;
  }

  const safeVoice = ALLOWED_VOICES.has(voice) ? voice : 'Fenrir';
  const meta = getSpeechMeta(safeLang);

  const cacheDir = getCacheDir(rootDir);
  const key = makeCacheKey(cleanText, safeLang, safeVoice, meta.style);
  const wavPath = path.join(cacheDir, `${key}.wav`);

  if (fs.existsSync(wavPath)) {
    return {
      wavBuffer: fs.readFileSync(wavPath),
      cached: true,
      mimeType: 'audio/wav',
      cacheKey: key
    };
  }

  // Retry once on transient network / 5xx errors
  let lastErr = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const interaction = await audioAi.interactions.create({
        model: 'gemini-3.8-flash-lite-tts',
        input: [
          {
            type: 'text',
            text: cleanText,
            annotations: [
              {
                type: 'speech_metadata',
                style: meta.style
              }
            ]
          }
        ],
        response_format: { type: 'audio' },
        generation_config: {
          speech_config: [
            {
              language: meta.langCode,
              voice: safeVoice
            }
          ]
        },
        store: false
      });

      const audio = interaction?.output_audio;
      if (!audio?.data) {
        throw new Error('TTS returned no audio data.');
      }

      const wavBuffer = Buffer.from(audio.data, 'base64');
      try {
        fs.writeFileSync(wavPath, wavBuffer);
      } catch {
        // Non-fatal if cache write fails on read-only FS
      }

      return {
        wavBuffer,
        cached: false,
        mimeType: audio.mime_type || 'audio/wav',
        cacheKey: key
      };
    } catch (err) {
      lastErr = err;
      const code = Number(err?.statusCode || err?.status || 0);
      if (code >= 400 && code < 500 && code !== 429) {
        break;
      }
      if (attempt === 0) {
        await new Promise(r => setTimeout(r, 400));
      }
    }
  }

  throw lastErr || new Error('Failed to generate Tamil speech audio.');
}
