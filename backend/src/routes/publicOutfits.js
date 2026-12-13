import { Router } from 'express'
import mongoose from 'mongoose'
import multer from 'multer'
import { rateLimit } from 'express-rate-limit'
import Outfit from '../models/Outfit.js'
import {
  CATEGORIES,
  CATEGORIES_BY_AUDIENCE,
  AUDIENCES,
  COMMISSION,
  MAX_DEPOSIT,
  MAX_OWNER_RENT,
  MAX_PHOTO_BYTES,
  MAX_PHOTOS,
  MAX_PUBLIC_PAGE,
  MIN_PHOTOS,
  OCCASIONS,
  SIZES,
} from '../config/business.js'
import { deleteImages, isCloudinaryConfigured, uploadImage } from '../services/cloudinary.js'
import {
  hasAllowedImageSignature,
  validatePhotoCount,
  validatePhotoFile,
  validateSubmission,
} from '../utils/submissionValidation.js'

const router = Router()
const publicFields = 'name category occasions sizes area description publicPrice deposit photos status available createdAt'
const submitLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Too many submissions. Please try again later.' },
})
const submissionUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_PHOTO_BYTES, files: MAX_PHOTOS, fields: 20, fieldSize: 10_000 },
  fileFilter: (_request, file, callback) => {
    if (!validatePhotoFile(file)) {
      callback(new Error('Photos must be JPG, PNG, or WebP files.'))
      return
    }
    callback(null, true)
  },
}).array('photos', MAX_PHOTOS)

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function parseFilter(value, allowedValues) {
  return typeof value === 'string' && allowedValues.includes(value) ? value : null
}

router.get('/config', (_request, response) => {
  const phone = process.env.ADMIN_WHATSAPP_NUMBER || ''
  const digits = phone.replace(/\D/g, '')
  if (!/^\+?[\d\s().-]+$/.test(phone) || digits.length < 10 || digits.length > 15) {
    response.status(503).json({ error: 'Booking contact is not configured.' })
    return
  }
  response.json({
    bookingWhatsAppNumber: digits,
    commission: COMMISSION,
    limits: {
      maxOwnerRent: MAX_OWNER_RENT,
      maxDeposit: MAX_DEPOSIT,
      minPhotos: MIN_PHOTOS,
      maxPhotos: MAX_PHOTOS,
      maxPhotoBytes: MAX_PHOTO_BYTES,
    },
  })
})

router.get('/outfits', async (request, response, next) => {
  try {
    const filter = { status: 'approved', available: true }
    const category = parseFilter(request.query.category, CATEGORIES)
    const audience = parseFilter(request.query.audience, AUDIENCES)
    const occasion = parseFilter(request.query.occasion, OCCASIONS)
    const size = parseFilter(request.query.size, SIZES)

    if (category && (!audience || CATEGORIES_BY_AUDIENCE[audience].includes(category))) {
      filter.category = category
    } else if (category && audience) {
      filter.category = { $in: [] }
    } else if (audience) {
      filter.category = { $in: CATEGORIES_BY_AUDIENCE[audience] }
    }
    if (occasion) filter.occasions = occasion
    if (size) filter.sizes = size

    if (typeof request.query.search === 'string' && request.query.search.trim()) {
      const search = escapeRegex(request.query.search.trim().slice(0, 80))
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { area: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
      ]
    }

    const sort = request.query.sort === 'price-asc'
      ? { publicPrice: 1, createdAt: -1 }
      : request.query.sort === 'price-desc'
        ? { publicPrice: -1, createdAt: -1 }
        : { createdAt: -1 }
    let page = 1
    if (request.query.page !== undefined) {
      if (typeof request.query.page !== 'string' || !/^\d+$/.test(request.query.page)) {
        response.status(400).json({ error: `Page must be a whole number from 1 to ${MAX_PUBLIC_PAGE}.` })
        return
      }
      page = Number(request.query.page)
      if (!Number.isSafeInteger(page) || page < 1 || page > MAX_PUBLIC_PAGE) {
        response.status(400).json({ error: `Page must be a whole number from 1 to ${MAX_PUBLIC_PAGE}.` })
        return
      }
    }
    const limit = Number.isInteger(Number(request.query.limit))
      ? Math.min(48, Math.max(1, Number(request.query.limit)))
      : 24

    const [outfits, total] = await Promise.all([
      Outfit.find(filter)
        .select(publicFields)
        .sort(sort)
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Outfit.countDocuments(filter),
    ])

    response.json({ outfits, page, limit, total })
  } catch (error) {
    next(error)
  }
})

router.get('/outfits/:id', async (request, response, next) => {
  try {
    if (!mongoose.isValidObjectId(request.params.id)) {
      response.status(400).json({ error: 'Invalid outfit ID.' })
      return
    }

    const outfit = await Outfit.findOne({ _id: request.params.id, status: 'approved' })
      .select(publicFields)
      .lean()

    if (!outfit) {
      response.status(404).json({ error: 'Outfit not found.' })
      return
    }

    response.json({ outfit })
  } catch (error) {
    next(error)
  }
})

router.post('/submissions', submitLimiter, submissionUpload, async (request, response, next) => {
  const { errors, outfit } = validateSubmission(request.body)
  if (errors.length) {
    response.status(400).json({ error: 'Please check the submission details.', details: errors })
    return
  }

  if (!validatePhotoCount(request.files)) {
    response.status(400).json({ error: 'Upload between 2 and 5 outfit photos.' })
    return
  }

  const invalidPhoto = request.files.find(
    (file) => !hasAllowedImageSignature(file.buffer, file.mimetype),
  )
  if (invalidPhoto) {
    response.status(400).json({ error: 'One or more photos are not valid image files.' })
    return
  }

  if (!isCloudinaryConfigured()) {
    response.status(503).json({ error: 'Photo uploads are temporarily unavailable. Please try again later.' })
    return
  }

  const uploadResults = await Promise.allSettled(
    request.files.map((file) => uploadImage(file.buffer)),
  )
  const succeeded = uploadResults
    .filter((result) => result.status === 'fulfilled')
    .map((result) => result.value)
  const uploadFailure = uploadResults.find((result) => result.status === 'rejected')
  if (uploadFailure) {
    await cleanupImages(succeeded.map((result) => result.publicId))
    console.error('Cloudinary outfit upload failed:', uploadFailure.reason)
    response.status(502).json({ error: 'We could not upload your photos. Please try again.' })
    return
  }

  try {
    const created = await Outfit.create({
      ...outfit,
      photos: succeeded.map((result) => result.url),
      status: 'pending',
    })
    response.status(201).json({
      message: 'Thank you. Your outfit has been submitted for review.',
      submissionId: created.id,
      status: created.status,
    })
  } catch (error) {
    await cleanupImages(succeeded.map((result) => result.publicId))
    next(error)
  }
})

async function cleanupImages(publicIds) {
  if (!publicIds.length) return
  try {
    await deleteImages(publicIds)
  } catch (error) {
    console.error('Cloudinary cleanup failed:', error)
  }
}

export default router
