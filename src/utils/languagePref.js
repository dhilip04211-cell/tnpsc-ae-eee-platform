const PREF_KEY = 'ae-eee-study-lang';
const VALID_LANGS = new Set(['en', 'ta-en', 'ta']);

export function getPreferredLanguage() {
  try {
    const raw = localStorage.getItem(PREF_KEY);
    if (raw && VALID_LANGS.has(raw)) return raw;
  } catch {
    // ignore storage errors
  }
  return 'en';
}

export function setPreferredLanguage(lang) {
  const safe = VALID_LANGS.has(lang) ? lang : 'en';
  try {
    localStorage.setItem(PREF_KEY, safe);
  } catch {
    // ignore storage errors
  }
  try {
    window.dispatchEvent(new CustomEvent('ae-eee-lang-changed', { detail: { lang: safe } }));
  } catch {
    // ignore event errors
  }
  return safe;
}

export function subscribePreferredLanguage(cb) {
  if (typeof cb !== 'function') return () => {};
  const handler = (e) => {
    const next = e?.detail?.lang;
    cb(VALID_LANGS.has(next) ? next : getPreferredLanguage());
  };
  window.addEventListener('ae-eee-lang-changed', handler);
  return () => window.removeEventListener('ae-eee-lang-changed', handler);
}
