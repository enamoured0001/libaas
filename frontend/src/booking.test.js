import test from 'node:test'
import assert from 'node:assert/strict'
import {
  calculateBill,
  calculateRentalDays,
  createLenderContactUrl,
  createWhatsAppBookingUrl,
} from './booking.js'

test('rental duration uses date difference with a one-day minimum', () => {
  assert.equal(calculateRentalDays('2026-12-14', '2026-12-15'), 1)
  assert.equal(calculateRentalDays('2026-12-14', '2026-12-16'), 2)
  assert.equal(calculateRentalDays('2026-12-14', '2026-12-14'), 1)
  assert.equal(calculateRentalDays('2026-12-15', '2026-12-14'), 0)
})

test('bill separates rent, refundable deposit, and total', () => {
  assert.deepEqual(calculateBill(2500, 5000, 2), {
    rent: 5000,
    deposit: 5000,
    total: 10000,
  })
})

test('WhatsApp booking link contains booking details without lender data', () => {
  const outfit = {
    _id: 'listing-123',
    name: 'Wedding lehenga',
    publicPrice: 3000,
  }
  const bill = calculateBill(3000, 5000, 1)
  const url = createWhatsAppBookingUrl(
    '+91 97180 82586',
    outfit,
    '2026-12-14',
    '2026-12-15',
    1,
    bill,
  )

  assert.match(url, /^https:\/\/wa\.me\/919718082586\?text=/)
  const message = new URL(url).searchParams.get('text')
  assert.match(message, /Wedding lehenga/)
  assert.match(message, /listing-123/)
  assert.match(message, /2026-12-14/)
  assert.match(message, /Refundable security deposit: ₹5000/)
  assert.doesNotMatch(message, /ownerRent|lenderName|lenderPhone/)
})

test('lender WhatsApp link includes the outfit name and listing ID', () => {
  const url = createLenderContactUrl({
    _id: 'listing-123',
    name: 'Wedding lehenga',
    lenderName: 'Asha',
    lenderPhone: '+91 97180 82586',
  })

  assert.match(url, /^https:\/\/wa\.me\/919718082586\?text=/)
  const message = new URL(url).searchParams.get('text')
  assert.match(message, /Asha/)
  assert.match(message, /Wedding lehenga/)
  assert.match(message, /Listing ID: listing-123/)
  assert.match(message, /confirm availability/)
})
