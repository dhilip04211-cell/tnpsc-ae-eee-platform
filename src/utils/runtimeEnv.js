const STATIC_HOST_SUFFIXES = ['.vercel.app', '.netlify.app', '.github.io', '.pages.dev'];

const RAW_ENV_API_BASE =
  typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_BASE
    ? String(import.meta.env.VITE_API_BASE).trim().replace(/\/+$/, '')
    : '';

// Never route requests to legacy/stopped GitHub Codespaces or Gitpod URLs
const ENV_API_BASE = /(^|\/\/|\.)((app\.)?github\.dev|gitpod\.io)(\/|$)/i.test(RAW_ENV_API_BASE)
  ? ''
  : RAW_ENV_API_BASE;

const FORCE_STATIC =
  typeof import.meta !== 'undefined' &&
  String(import.meta.env?.VITE_STATIC_MODE || '').toLowerCase() === 'true';

let runtimeApiMissing = false;

export function getApiBase() {
  return ENV_API_BASE || '/api';
}

export function getExplainApiBase() {
  return '/api';
}

export function isStaticHost() {
  if (FORCE_STATIC) return true;
  if (ENV_API_BASE) return false;
  if (typeof window === 'undefined') return false;
  const host = String(window.location?.hostname || '').toLowerCase();
  return STATIC_HOST_SUFFIXES.some((suffix) => host.endsWith(suffix));
}

export function isApiAvailable() {
  return !isStaticHost() && !runtimeApiMissing;
}

export function markApiUnavailable() {
  runtimeApiMissing = true;
}

export function resetApiAvailability() {
  if (!isStaticHost()) {
    runtimeApiMissing = false;
  }
}
