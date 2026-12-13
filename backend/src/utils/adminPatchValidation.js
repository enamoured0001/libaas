import { CATEGORIES, MAX_DEPOSIT, MAX_OWNER_RENT, OCCASIONS, SIZES } from '../config/business.js'

const textLimits = {
  name: 100,
  lenderName: 100,
  lenderPhone: 20,
  area: 80,
  description: 500,
}

const allowedFields = new Set([
  ...Object.keys(textLimits),
  'category',
  'occasions',
  'sizes',
  'ownerRent',
  'deposit',
  'status',
  'available',
])

function isValidPhone(value) {
  const digitCount = value.replace(/\D/g, '').length
  return /^\+?[\d\s().-]+$/.test(value) && digitCount >= 10 && digitCount <= 15
}

function validateEnumList(value, field, choices, errors) {
  if (!Array.isArray(value) || value.length === 0 || value.length > choices.length) {
    errors.push(`${field} must contain at least one valid selection.`)
    return
  }
  if (value.some((item) => typeof item !== 'string' || !choices.includes(item))) {
    errors.push(`${field} contains an unsupported value.`)
  }
  if (new Set(value).size !== value.length) {
    errors.push(`${field} must not contain duplicates.`)
  }
}

export function validateAdminPatch(body) {
  const errors = []
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { errors: ['Provide an object with the fields to update.'], patch: {} }
  }

  const fields = Object.keys(body)
  if (fields.length === 0) errors.push('Provide at least one field to update.')
  for (const field of fields) {
    if (!allowedFields.has(field)) errors.push(`The ${field} field cannot be edited here.`)
  }

  const patch = {}
  for (const [field, value] of Object.entries(body)) {
    if (!allowedFields.has(field)) continue
    if (Object.hasOwn(textLimits, field)) {
      if (typeof value !== 'string') {
        errors.push(`${field} must be text.`)
        continue
      }
      const trimmed = value.trim()
      if (!trimmed || trimmed.length > textLimits[field] || /[\u0000-\u001F\u007F]/.test(trimmed)) {
        errors.push(`${field} must be non-empty text of at most ${textLimits[field]} characters.`)
      } else if (field === 'lenderPhone' && !isValidPhone(trimmed)) {
        errors.push('lenderPhone must contain 10 to 15 digits.')
      } else {
        patch[field] = trimmed
      }
      continue
    }

    if (field === 'category') {
      if (typeof value !== 'string' || !CATEGORIES.includes(value)) {
        errors.push('Select a valid category.')
      } else {
        patch.category = value
      }
    } else if (field === 'occasions') {
      validateEnumList(value, 'occasions', OCCASIONS, errors)
      if (Array.isArray(value)) patch.occasions = value
    } else if (field === 'sizes') {
      validateEnumList(value, 'sizes', SIZES, errors)
      if (Array.isArray(value)) patch.sizes = value
    } else if (field === 'ownerRent' || field === 'deposit') {
      const minimum = field === 'ownerRent' ? 1 : 0
      const maximum = field === 'ownerRent' ? MAX_OWNER_RENT : MAX_DEPOSIT
      if (!Number.isSafeInteger(value) || value < minimum || value > maximum) {
        errors.push(`${field} must be a whole rupee amount from ₹${minimum} to ₹${maximum}.`)
      } else {
        patch[field] = value
      }
    } else if (field === 'status') {
      if (!['pending', 'approved', 'rejected'].includes(value)) {
        errors.push('Status must be pending, approved, or rejected.')
      } else {
        patch.status = value
      }
    } else if (field === 'available') {
      if (typeof value !== 'boolean') errors.push('available must be true or false.')
      else patch.available = value
    }
  }

  return { errors, patch }
}
