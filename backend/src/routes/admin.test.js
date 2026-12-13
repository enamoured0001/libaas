import test from 'node:test'
import assert from 'node:assert/strict'
import Outfit from '../models/Outfit.js'
import { app } from '../server.js'

async function startTestServer(t) {
  const server = app.listen(0)
  await new Promise((resolve) => server.once('listening', resolve))
  t.after(() => new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()))
  }))
  return `http://127.0.0.1:${server.address().port}`
}

test('admin login signs expiring tokens and protected routes require valid auth', async (t) => {
  const previousPassword = process.env.ADMIN_PASSWORD
  const previousSecret = process.env.JWT_SECRET
  process.env.ADMIN_PASSWORD = 'temporary-test-admin-password'
  process.env.JWT_SECRET = 'test-secret-that-is-long-enough-for-jwt-signing'
  const url = await startTestServer(t)

  try {
    const missingAuth = await fetch(`${url}/api/admin/outfits`)
    assert.equal(missingAuth.status, 401)

    const invalidPassword = await fetch(`${url}/api/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: 'wrong-password' }),
    })
    assert.equal(invalidPassword.status, 401)

    const login = await fetch(`${url}/api/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: process.env.ADMIN_PASSWORD }),
    })
    const loginResult = await login.json()
    assert.equal(login.status, 200)
    assert.equal(loginResult.expiresIn, 3600)
    assert.equal(typeof loginResult.token, 'string')

    const invalidId = await fetch(`${url}/api/admin/outfits/not-an-id`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${loginResult.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ status: 'approved' }),
    })
    assert.equal(invalidId.status, 400)

    const originalFind = Outfit.find
    let capturedFilter
    Outfit.find = (filter) => {
      capturedFilter = filter
      return {
        sort() { return this },
        lean() { return Promise.resolve([]) },
      }
    }

    try {
      const liveListings = await fetch(`${url}/api/admin/outfits?status=live`, {
        headers: { Authorization: `Bearer ${loginResult.token}` },
      })
      assert.equal(liveListings.status, 200)
      assert.deepEqual(capturedFilter, { status: 'approved' })
    } finally {
      Outfit.find = originalFind
    }
  } finally {
    if (previousPassword === undefined) delete process.env.ADMIN_PASSWORD
    else process.env.ADMIN_PASSWORD = previousPassword
    if (previousSecret === undefined) delete process.env.JWT_SECRET
    else process.env.JWT_SECRET = previousSecret
  }
})
