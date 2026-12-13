import test from 'node:test'
import assert from 'node:assert/strict'
import Outfit from '../models/Outfit.js'
import { calculatePublicPrice } from '../config/business.js'
import {
  hasAllowedImageSignature,
  validatePhotoCount,
  validatePhotoFile,
  validateSubmission,
} from './submissionValidation.js'

const validSubmission = {
  lenderName: 'Asha',
  lenderPhone: '+91 98765 43210',
  name: 'Wedding lehenga',
  category: 'Lehenga',
  occasions: ['Wedding', 'Sangeet'],
  sizes: ['M', 'L'],
  area: 'South Delhi',
  description: 'A red embroidered lehenga in excellent condition.',
  ownerRent: '2500',
  deposit: '5000',
}

test('submission accepts valid values and parses rupee amounts', () => {
  const result = validateSubmission(validSubmission)

  assert.deepEqual(result.errors, [])
  assert.equal(result.outfit.ownerRent, 2500)
  assert.equal(result.outfit.deposit, 5000)
  assert.deepEqual(result.outfit.occasions, ['Wedding', 'Sangeet'])
})

test('submission rejects out-of-range amounts, unsupported choices, and duplicate sizes', () => {
  const result = validateSubmission({
    ...validSubmission,
    category: 'Costume',
    occasions: ['Wedding', 'Unknown'],
    sizes: ['M', 'M'],
    ownerRent: '0',
    deposit: '5000001',
  })

  assert.ok(result.errors.some((error) => error.includes('category')))
  assert.ok(result.errors.some((error) => error.includes('occasion')))
  assert.ok(result.errors.some((error) => error.includes('size')))
  assert.ok(result.errors.some((error) => error.includes('ownerRent')))
  assert.ok(result.errors.some((error) => error.includes('deposit')))
})

test('only supported filename and MIME type pairs are accepted', () => {
  assert.equal(validatePhotoFile({ originalname: 'front.JPG', mimetype: 'image/jpeg' }), true)
  assert.equal(validatePhotoFile({ originalname: 'front.png', mimetype: 'image/jpeg' }), false)
  assert.equal(validatePhotoFile({ originalname: 'front.gif', mimetype: 'image/gif' }), false)
})

test('photo signatures are checked against the declared image type', () => {
  assert.equal(
    hasAllowedImageSignature(Buffer.from([0xff, 0xd8, 0xff, 0x00]), 'image/jpeg'),
    true,
  )
  assert.equal(
    hasAllowedImageSignature(Buffer.from('not an image'), 'image/png'),
    false,
  )
  assert.equal(
    hasAllowedImageSignature(Buffer.from('RIFF0000WEBP', 'ascii'), 'image/webp'),
    true,
  )
})

test('submission photo count must be between two and five', () => {
  assert.equal(validatePhotoCount([{}, {}]), true)
  assert.equal(validatePhotoCount([{}]), false)
  assert.equal(validatePhotoCount(Array.from({ length: 6 }, () => ({}))), false)
})

test('approved outfits calculate public price using the configured commission', async () => {
  assert.equal(calculatePublicPrice(2500), 3000)
  assert.equal(calculatePublicPrice(2501), 3010)

  const outfit = new Outfit({
    ...validateSubmission(validSubmission).outfit,
    photos: ['https://images.example/one.jpg', 'https://images.example/two.jpg'],
    status: 'approved',
  })
  await outfit.validate()
  assert.equal(outfit.publicPrice, 3000)
})

test('outfit schema rejects records with too few photos', async () => {
  const outfit = new Outfit({
    ...validateSubmission(validSubmission).outfit,
    photos: ['https://images.example/one.jpg'],
  })

  await assert.rejects(outfit.validate(), /between 2 and 5 photos/)
})
