const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000'

async function apiFetch(path, { method = 'GET', headers = {}, body } = {}) {
  const url = `${API_BASE_URL}${path}`

  const res = await fetch(url, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })

  if (!res.ok) {
    let detail
    try {
      detail = await res.json()
    } catch {
      detail = null
    }
    const msg = detail?.error || detail?.message || `Request failed (${res.status})`
    throw new Error(msg)
  }

  const text = await res.text()
  return text ? JSON.parse(text) : null
}

export const adminApi = {
  get: (path, token) => apiFetch(path, { method: 'GET', headers: token ? { Authorization: `Bearer ${token}` } : {} }),
  post: (path, body, token) =>
    apiFetch(path, { method: 'POST', body, headers: token ? { Authorization: `Bearer ${token}` } : {} }),
  patch: (path, body, token) =>
    apiFetch(path, { method: 'PATCH', body, headers: token ? { Authorization: `Bearer ${token}` } : {} }),
  del: (path, token) => apiFetch(path, { method: 'DELETE', headers: token ? { Authorization: `Bearer ${token}` } : {} }),
}

