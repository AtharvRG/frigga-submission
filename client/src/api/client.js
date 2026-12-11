const API_BASE = import.meta.env.VITE_API_URL || '/api';

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    },
    ...options
  });

  const payload = await res.json().catch(() => ({}));

  if (!res.ok) {
    const detailText = Array.isArray(payload?.error?.details)
      ? payload.error.details.map((d) => d.message).join(', ')
      : '';
    const message = detailText || payload?.error?.message || `Request failed (${res.status})`;
    throw new Error(message);
  }

  return payload;
}

function toQueryString(params = {}) {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, val]) => {
    if (val !== undefined && val !== null && val !== '') {
      search.set(key, val);
    }
  });
  const str = search.toString();
  return str ? `?${str}` : '';
}

export const servicesApi = {
  list: (params) => request(`/services${toQueryString(params)}`),
  create: (body) => request('/services', { method: 'POST', body: JSON.stringify(body) }),
  update: (id, body) => request(`/services/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  remove: (id) => request(`/services/${id}`, { method: 'DELETE' })
};

export const incidentsApi = {
  list: (params) => request(`/incidents${toQueryString(params)}`),
  create: (body) => request('/incidents', { method: 'POST', body: JSON.stringify(body) }),
  update: (id, body) => request(`/incidents/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  addTimeline: (id, body) =>
    request(`/incidents/${id}/timeline`, { method: 'POST', body: JSON.stringify(body) }),
  remove: (id) => request(`/incidents/${id}`, { method: 'DELETE' })
};

export const analyticsApi = {
  get: () => request('/analytics')
};
