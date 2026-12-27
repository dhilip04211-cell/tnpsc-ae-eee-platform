import { localBackend } from './localBackend';
import { emitSyllabusStateChanged } from './studyStore';
import { getFirebaseIdToken } from './googleAuth';
import {
  getApiBase,
  isApiAvailable,
  isStaticHost,
  markApiUnavailable,
  resetApiAvailability
} from './runtimeEnv';

let useLocal = !isApiAvailable();

if (typeof window !== 'undefined') {
  window.addEventListener('online', () => {
    if (!isStaticHost()) {
      resetApiAvailability();
      useLocal = false;
    }
  });
}

async function callWithFallback(path, options, localFn) {
  if (useLocal || !isApiAvailable()) {
    return localFn();
  }

  let authHeader = {};
  try {
    const idToken = await getFirebaseIdToken();
    if (idToken) authHeader = { Authorization: `Bearer ${idToken}` };
  } catch {
    // ignore token lookup error
  }

  let res;
  try {
    res = await fetch(`${getApiBase()}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...authHeader,
        ...(options?.headers || {})
      }
    });
  } catch {
    // Network unreachable or offline — seamlessly use local bundle + localStorage
    useLocal = true;
    return localFn();
  }

  const contentType = res.headers.get('content-type') || '';
  const isJson = contentType.includes('application/json');

  // Static hosts like Vercel return HTML or plain 404/405 for missing /api/* routes
  if (!isJson && (!res.ok || res.status === 200)) {
    useLocal = true;
    markApiUnavailable();
    return localFn();
  }

  const data = isJson ? await res.json().catch(() => ({})) : {};

  if (!res.ok) {
    const isMissingRoute =
      res.status === 404 &&
      (!data.error ||
        data.error === 'NOT_FOUND' ||
        data.code === 'NOT_FOUND' ||
        (typeof data.error === 'object' && data.error.code === 'NOT_FOUND'));
    if (isMissingRoute) {
      useLocal = true;
      markApiUnavailable();
      return localFn();
    }
    if (res.status === 405 || res.status === 502 || res.status === 503 || res.status === 504) {
      useLocal = true;
      markApiUnavailable();
      return localFn();
    }
    throw new Error(data.error || `Request failed (${res.status})`);
  }

  const method = String(options?.method || 'GET').toUpperCase();
  if (method !== 'GET' && method !== 'HEAD') {
    emitSyllabusStateChanged(`api_${path.split('/')[1] || 'update'}`);
  }

  return data;
}

export const api = {
  getDashboard: () => callWithFallback('/dashboard', {}, () => localBackend.getDashboard()),
  getUnits: () => callWithFallback('/units', {}, () => localBackend.getUnits()),
  getUnit: (unitNumber, q = '') =>
    callWithFallback(
      `/units/${unitNumber}${q ? `?q=${encodeURIComponent(q)}` : ''}`,
      {},
      () => localBackend.getUnit(unitNumber, q)
    ),
  getTopic: (slug, year = '') =>
    callWithFallback(
      `/topics/${encodeURIComponent(slug)}${year ? `?year=${year}` : ''}`,
      {},
      () => localBackend.getTopic(slug, year)
    ),
  updateTopicProgress: (slug, payload) =>
    callWithFallback(
      `/topics/${encodeURIComponent(slug)}/progress`,
      { method: 'POST', body: JSON.stringify(payload) },
      () => localBackend.updateTopicProgress(slug, payload)
    ),
  generateTopicPractice: (slug, limit = 15) =>
    callWithFallback(
      `/topics/${encodeURIComponent(slug)}/practice-set`,
      { method: 'POST', body: JSON.stringify({ limit }) },
      () => localBackend.generateTopicPractice(slug, limit)
    ),
  getTopicsIndex: () => callWithFallback('/topics-index', {}, () => localBackend.getTopicsIndex()),
  getPyqs: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '' && v !== 'all') qs.set(k, String(v));
    });
    return callWithFallback(`/pyqs?${qs.toString()}`, {}, () => localBackend.getPyqs(params));
  },
  submitAttempt: (payload) =>
    callWithFallback(
      '/attempts',
      { method: 'POST', body: JSON.stringify(payload) },
      () => localBackend.submitAttempt(payload)
    ),
  toggleBookmark: (itemType, itemId, note = '') =>
    callWithFallback(
      '/bookmarks/toggle',
      { method: 'POST', body: JSON.stringify({ itemType, itemId, note }) },
      () => localBackend.toggleBookmark(itemType, itemId, note)
    ),
  toggleRevision: (itemType, itemId, extra = {}) =>
    callWithFallback(
      '/revision/toggle',
      { method: 'POST', body: JSON.stringify({ itemType, itemId, ...extra }) },
      () => localBackend.toggleRevision(itemType, itemId, extra)
    ),
  getRevision: (topicIds = []) =>
    callWithFallback(
      `/revision${topicIds.length ? `?topicIds=${topicIds.join(',')}` : ''}`,
      {},
      () => localBackend.getRevision(topicIds)
    ),
  getMistakes: () =>
    callWithFallback('/mistakes', {}, async () => {
      const rev = await localBackend.getRevision([]);
      return { mistakes: rev?.incorrectPyqs || [] };
    }),
  createPracticeExam: (config) =>
    callWithFallback(
      '/practice/create',
      { method: 'POST', body: JSON.stringify(config) },
      () => localBackend.createPracticeExam(config)
    ),
  getPracticeAttempts: () =>
    callWithFallback('/practice/attempts', {}, () => localBackend.getPracticeAttempts()),
  getPracticeAttempt: (id) =>
    callWithFallback(`/practice/attempts/${id}`, {}, () => localBackend.getPracticeAttempt(id)),
  savePracticeProgress: (id, payload) =>
    callWithFallback(
      `/practice/attempts/${id}`,
      { method: 'PATCH', body: JSON.stringify(payload) },
      () => localBackend.savePracticeProgress(id, payload)
    ),
  submitPracticeExam: (id, payload) =>
    callWithFallback(
      `/practice/attempts/${id}/submit`,
      { method: 'POST', body: JSON.stringify(payload) },
      () => localBackend.submitPracticeExam(id, payload)
    )
};
