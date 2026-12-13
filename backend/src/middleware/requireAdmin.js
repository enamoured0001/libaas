import jwt from 'jsonwebtoken'

export default function requireAdmin(request, response, next) {
  const secret = process.env.JWT_SECRET
  if (!secret || secret.length < 32) {
    response.status(503).json({ error: 'Admin authentication is not configured.' })
    return
  }

  const authorization = request.get('authorization') || ''
  const tokenMatch = authorization.match(/^Bearer ([^\s]+)$/i)
  if (!tokenMatch) {
    response.status(401).json({ error: 'Admin sign-in is required.' })
    return
  }

  try {
    const payload = jwt.verify(tokenMatch[1], secret, {
      issuer: 'libaas-api',
      audience: 'libaas-admin',
    })
    if (payload.sub !== 'admin' || payload.role !== 'admin') {
      response.status(401).json({ error: 'Admin sign-in is required.' })
      return
    }
    next()
  } catch {
    response.status(401).json({ error: 'Your admin session is invalid or has expired. Please sign in again.' })
  }
}
