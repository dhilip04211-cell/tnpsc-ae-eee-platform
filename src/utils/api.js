const API_BASE = '/api';

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export const api = {
  getDashboard: () => request('/dashboard'),
  getUnits: () => request('/units'),
  getUnit: (unitNumber, q = '') => request(`/units/${unitNumber}${q ? `?q=${encodeURIComponent(q)}` : ''}`),
  getTopic: (slug, year = '') => request(`/topics/${encodeURIComponent(slug)}${year ? `?year=${year}` : ''}`),
  updateTopicProgress: (slug, payload) =>
    request(`/topics/${encodeURIComponent(slug)}/progress`, {
      method: 'POST',
      body: JSON.stringify(payload)
    }),
  generateTopicPractice: (slug, limit = 15) =>
    request(`/topics/${encodeURIComponent(slug)}/practice-set`, {
      method: 'POST',
      body: JSON.stringify({ limit })
    }),
  getTopicsIndex: () => request('/topics-index'),
  getPyqs: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '' && v !== 'all') qs.set(k, String(v));
    });
    return request(`/pyqs?${qs.toString()}`);
  },
  submitAttempt: (payload) =>
    request('/attempts', { method: 'POST', body: JSON.stringify(payload) }),
  toggleBookmark: (itemType, itemId, note = '') =>
    request('/bookmarks/toggle', {
      method: 'POST',
      body: JSON.stringify({ itemType, itemId, note })
    }),
  toggleRevision: (itemType, itemId, extra = {}) =>
    request('/revision/toggle', {
      method: 'POST',
      body: JSON.stringify({ itemType, itemId, ...extra })
    }),
  getRevision: (topicIds = []) =>
    request(`/revision${topicIds.length ? `?topicIds=${topicIds.join(',')}` : ''}`),
  createPracticeExam: (config) =>
    request('/practice/create', { method: 'POST', body: JSON.stringify(config) }),
  getPracticeAttempts: () => request('/practice/attempts'),
  getPracticeAttempt: (id) => request(`/practice/attempts/${id}`),
  savePracticeProgress: (id, payload) =>
    request(`/practice/attempts/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  submitPracticeExam: (id, payload) =>
    request(`/practice/attempts/${id}/submit`, { method: 'POST', body: JSON.stringify(payload) })
};
