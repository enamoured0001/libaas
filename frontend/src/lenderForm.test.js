import test from 'node:test'
import assert from 'node:assert/strict'
import { calculateCustomerPrice, getPhotoIssue } from './lenderForm.js'

test('live customer price applies commission and rounds up to the next ten', () => {
  assert.equal(calculateCustomerPrice('2500', 0.2), 3000)
  assert.equal(calculateCustomerPrice('2501', 0.2), 3010)
  assert.equal(calculateCustomerPrice('', 0.2), null)
  assert.equal(calculateCustomerPrice('0', 0.2), null)
})

test('photo validation accepts only matching JPG, PNG, and WebP files within size limit', () => {
  const limit = 5 * 1024 * 1024
  assert.equal(getPhotoIssue({ name: 'front.JPG', type: 'image/jpeg', size: 100 }, limit), '')
  assert.match(getPhotoIssue({ name: 'front.gif', type: 'image/gif', size: 100 }, limit), /JPG, PNG, or WebP/)
  assert.match(getPhotoIssue({ name: 'front.png', type: 'image/jpeg', size: 100 }, limit), /JPG, PNG, or WebP/)
  assert.match(getPhotoIssue({ name: 'front.webp', type: 'image/webp', size: limit + 1 }, limit), /5 MB/)
})
