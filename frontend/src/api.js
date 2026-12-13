const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '')

async function readJson(response, fallbackMessage) {
  let payload
  try {
    payload = await response.json()
  } catch {
    throw new Error(fallbackMessage)
  }
  if (!response.ok) {
    throw new Error(payload.error || fallbackMessage)
  }
  return payload
}

export async function getOutfits(filters, signal) {
  const params = new URLSearchParams()
  if (filters.search.trim()) params.set('search', filters.search.trim())
  if (filters.audience) params.set('audience', filters.audience)
  if (filters.category) params.set('category', filters.category)
  if (filters.occasion) params.set('occasion', filters.occasion)
  if (filters.size) params.set('size', filters.size)
  if (filters.sort && filters.sort !== 'newest') params.set('sort', filters.sort)
  if (filters.page > 1) params.set('page', String(filters.page))

  const query = params.toString()
  const response = await fetch(`${apiBaseUrl}/api/outfits${query ? `?${query}` : ''}`, { signal })
  return readJson(response, 'We could not load outfits right now.')
}

export async function getPublicConfig(signal) {
  const response = await fetch(`${apiBaseUrl}/api/config`, { signal })
  return readJson(response, 'Booking contact is temporarily unavailable.')
}

export function submitOutfit(formData) {
  return fetch(`${apiBaseUrl}/api/submissions`, {
    method: 'POST',
    body: formData,
  })
}
