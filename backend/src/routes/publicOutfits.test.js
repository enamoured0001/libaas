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

test('public outfit listing selects only customer-safe fields', async (t) => {
  const url = await startTestServer(t)
  const originalFind = Outfit.find
  const originalCountDocuments = Outfit.countDocuments
  let selectedFields = ''
  let findFilter

  Outfit.find = (filter) => {
    findFilter = filter
    const query = {
      select(fields) {
        selectedFields = fields
        return this
      },
      sort() { return this },
      skip() { return this },
      limit() { return this },
      lean() {
        return Promise.resolve([{
          _id: 'listing-id',
          name: 'Wedding lehenga',
          category: 'Lehenga',
          publicPrice: 3000,
          deposit: 5000,
        }])
      },
    }
    return query
  }
  Outfit.countDocuments = async () => 1

  try {
    const response = await fetch(`${url}/api/outfits`)
    const result = await response.json()

    assert.equal(response.status, 200)
    assert.equal(findFilter.status, 'approved')
    assert.equal(selectedFields.includes('ownerRent'), false)
    assert.equal(selectedFields.includes('lenderName'), false)
    assert.equal(selectedFields.includes('lenderPhone'), false)
    assert.equal('ownerRent' in result.outfits[0], false)
    assert.equal('lenderName' in result.outfits[0], false)
    assert.equal('lenderPhone' in result.outfits[0], false)
  } finally {
    Outfit.find = originalFind
    Outfit.countDocuments = originalCountDocuments
  }
})

test('public outfit listing rejects unsafe page offsets', async (t) => {
  const url = await startTestServer(t)

  for (const page of ['1001', '9007199254740991', '2.5', 'not-a-number']) {
    const response = await fetch(`${url}/api/outfits?page=${encodeURIComponent(page)}`)
    const result = await response.json()

    assert.equal(response.status, 400)
    assert.match(result.error, /Page must be a whole number/)
  }
})

test('public submission endpoint rejects invalid fields before requiring service credentials', async (t) => {
  const url = await startTestServer(t)
  const body = new FormData()
  body.set('lenderName', ' ')
  body.set('ownerRent', '-1')

  const response = await fetch(`${url}/api/submissions`, {
    method: 'POST',
    body,
  })
  const result = await response.json()

  assert.equal(response.status, 400)
  assert.ok(Array.isArray(result.details))
  assert.ok(result.details.length > 0)
})

test('public booking config exposes only the WhatsApp contact', async (t) => {
  const url = await startTestServer(t)
  const response = await fetch(`${url}/api/config`)
  const result = await response.json()

  assert.equal(response.status, 200)
  assert.equal(result.bookingWhatsAppNumber, '919718082586')
  assert.equal(result.commission, 0.2)
  assert.deepEqual(result.limits, {
    maxOwnerRent: 1_000_000,
    maxDeposit: 5_000_000,
    minPhotos: 2,
    maxPhotos: 5,
    maxPhotoBytes: 5 * 1024 * 1024,
  })
  assert.deepEqual(Object.keys(result).sort(), ['bookingWhatsAppNumber', 'commission', 'limits'])
})
