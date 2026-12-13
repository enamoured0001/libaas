import path from 'node:path'
import {
  CATEGORIES,
  MAX_DEPOSIT,
  MAX_OWNER_RENT,
  MAX_PHOTOS,
  MIN_PHOTOS,
  OCCASIONS,
  SIZES,
} from '../config/business.js'

const textLimits = {
  lenderName: 100,
  lenderPhone: 20,
  name: 100,
  area: 80,
  description: 500,
}

const allowedMimeByExtension = new Map([
  ['.jpg', 'image/jpeg'],
  ['.jpeg', 'image/jpeg'],
  ['.png', 'image/png'],
  ['.webp', 'image/webp'],
])

function asArray(value) {
  if (value === undefined) return []
  return Array.isArray(value) ? value : [value]
}

function cleanText(value, field, errors) {
  if (typeof value !== 'string') {
    errors.push(`${field} is required.`)
    return ''
  }

  const cleaned = value.trim()
  if (!cleaned || cleaned.length > textLimits[field]) {
    errors.push(`${field} must be between 1 and ${textLimits[field]} characters.`)
  }
  if (/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/.test(cleaned)) {
    errors.push(`${field} contains unsupported characters.`)
  }
  return cleaned
}

function parseAmount(value, field, minimum, maximum, errors) {
  if (typeof value !== 'string' || value.trim() === '') {
    errors.push(`${field} is required.`)
    return NaN
  }
  const amount = Number(value)
  if (!Number.isSafeInteger(amount) || amount < minimum || amount > maximum) {
    errors.push(`${field} must be a whole rupee amount from ₹${minimum} to ₹${maximum}.`)
  }
  return amount
}

function parseEnumList(value, field, allowedValues, errors) {
  const values = asArray(value).map((item) => (typeof item === 'string' ? item.trim() : ''))
  if (values.length === 0) errors.push(`Select at least one ${field}.`)
  if (values.some((item) => !allowedValues.includes(item))) {
    errors.push(`${field} contains an unsupported value.`)
  }
  if (new Set(values).size !== values.length) {
    errors.push(`${field} must not contain duplicates.`)
  }
  return values
}

export function validateSubmission(body) {
  const errors = []
  const lenderName = cleanText(body.lenderName, 'lenderName', errors)
  const lenderPhone = cleanText(body.lenderPhone, 'lenderPhone', errors)
  const name = cleanText(body.name, 'name', errors)
  const area = cleanText(body.area, 'area', errors)
  const description = cleanText(body.description, 'description', errors)

  const phoneDigits = lenderPhone.replace(/\D/g, '')
  if (!/^\+?[\d\s().-]+$/.test(lenderPhone) || phoneDigits.length < 10 || phoneDigits.length > 15) {
    errors.push('lenderPhone must be a valid phone number with 10 to 15 digits.')
  }

  const category = typeof body.category === 'string' ? body.category.trim() : ''
  if (!CATEGORIES.includes(category)) errors.push('Select a valid category.')

  const occasions = parseEnumList(body.occasions, 'occasion', OCCASIONS, errors)
  const sizes = parseEnumList(body.sizes, 'size', SIZES, errors)
  const ownerRent = parseAmount(body.ownerRent, 'ownerRent', 1, MAX_OWNER_RENT, errors)
  const deposit = parseAmount(body.deposit, 'deposit', 0, MAX_DEPOSIT, errors)

  return {
    errors,
    outfit: {
      lenderName,
      lenderPhone,
      name,
      category,
      occasions,
      sizes,
      area,
      description,
      ownerRent,
      deposit,
    },
  }
}

export function validatePhotoFile(file) {
  const extension = path.extname(file.originalname).toLowerCase()
  const expectedMime = allowedMimeByExtension.get(extension)
  return Boolean(expectedMime && file.mimetype === expectedMime)
}

export function hasAllowedImageSignature(buffer, mimeType) {
  if (mimeType === 'image/jpeg') {
    return buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff
  }
  if (mimeType === 'image/png') {
    return (
      buffer.length >= 8 &&
      buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
    )
  }
  if (mimeType === 'image/webp') {
    return (
      buffer.length >= 12 &&
      buffer.toString('ascii', 0, 4) === 'RIFF' &&
      buffer.toString('ascii', 8, 12) === 'WEBP'
    )
  }
  return false
}

export function validatePhotoCount(files) {
  return Array.isArray(files) && files.length >= MIN_PHOTOS && files.length <= MAX_PHOTOS
}
