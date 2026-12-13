const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '')

async function request(path, { token, method = 'GET', body, signal } = {}) {
  const headers = {}
  if (token) headers.Authorization = `Bearer ${token}`
  if (body !== undefined) headers['Content-Type'] = 'application/json'

  const response = await fetch(`${apiBaseUrl}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    signal,
  })

  let result
  try {
    result = await response.json()
  } catch {
    throw new Error('The server returned an unreadable response.')
  }
  if (!response.ok) {
    const error = new Error(result.error || 'The request could not be completed.')
    error.status = response.status
    error.details = result.details
    throw error
  }
  return result
}

export function loginAdmin(password) {
  return request('/api/admin/login', { method: 'POST', body: { password } })
}

export function getAdminOutfits(token, status, signal) {
  return request(`/api/admin/outfits?status=${encodeURIComponent(status)}`, { token, signal })
}

export function updateAdminOutfit(token, id, updates) {
  return request(`/api/admin/outfits/${encodeURIComponent(id)}`, {
    token,
    method: 'PATCH',
    body: updates,
  })
}

export function deleteAdminOutfit(token, id) {
  return request(`/api/admin/outfits/${encodeURIComponent(id)}`, {
    token,
    method: 'DELETE',
  })
}
