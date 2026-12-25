import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { GoogleGenAI } from '@google/genai';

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

const ALLOWED_VOICES = new Set(['Kore', 'Puck', 'Charon', 'Fenrir', 'Zephyr']);
const MAX_TEXT_LENGTH = 3600;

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
    .update(`${language}|${voice}|${style}|${text}`)
    .digest('hex');
}

function getSpeechMeta(language) {
  if (language === 'tamil') {
    return {
      langCode: 'ta-IN',
      style:
        'Warm, clear, engaging Tamil engineering lecturer teaching a continuous classroom masterclass. Connect smoothly from the previous point to the next with gentle natural pauses before formulas, key takeaways, and examples. Pronounce technical English terms crisply inside natural Tamil sentences.'
    };
  }
  if (language === 'thanglish') {
    return {
      langCode: 'en-IN',
      style:
        'Friendly, engaging South Indian Tamil-English engineering lecturer teaching one continuous connected class. Link concepts smoothly from basic to advanced with clear pauses around formulas and worked examples.'
    };
  }
  return {
    langCode: 'en-IN',
    style:
      'Clear, warm, structured Indian English engineering professor giving a continuous connected lecture on electrical machines, pausing naturally between bridge transitions, formulas, and examples.'
  };
}

export function isTtsConfigured() {
  return Boolean(audioAi && hasValidApiKey());
}

export async function synthesizeSpeechWav({ rootDir, text, language = 'tamil', voice = 'Kore' }) {
  if (!audioAi || !hasValidApiKey()) {
    const err = new Error('Server TTS is not configured.');
    err.statusCode = 503;
    throw err;
  }

  const cleanText = String(text || '').replace(/\s+/g, ' ').trim();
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

  const safeLang = language === 'english' ? 'english' : language === 'thanglish' ? 'thanglish' : 'tamil';
  const safeVoice = ALLOWED_VOICES.has(voice) ? voice : 'Kore';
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
