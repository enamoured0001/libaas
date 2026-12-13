import test from 'node:test'
import assert from 'node:assert/strict'
import { validateAdminPatch } from './adminPatchValidation.js'

test('admin patch accepts valid listing edits', () => {
  const result = validateAdminPatch({
    name: 'Updated lehenga',
    category: 'Lehenga',
    occasions: ['Wedding'],
    sizes: ['M', 'L'],
    ownerRent: 2500,
    deposit: 5000,
    available: false,
  })

  assert.deepEqual(result.errors, [])
  assert.equal(result.patch.ownerRent, 2500)
  assert.equal(result.patch.available, false)
})

test('admin patch rejects invalid amounts, choices, and protected fields', () => {
  const result = validateAdminPatch({
    ownerRent: -1,
    deposit: 5_000_001,
    category: 'Costume',
    sizes: ['M', 'M'],
    publicPrice: 1,
  })

  assert.ok(result.errors.some((error) => error.includes('ownerRent')))
  assert.ok(result.errors.some((error) => error.includes('deposit')))
  assert.ok(result.errors.some((error) => error.includes('category')))
  assert.ok(result.errors.some((error) => error.includes('sizes')))
  assert.ok(result.errors.some((error) => error.includes('publicPrice')))
})
