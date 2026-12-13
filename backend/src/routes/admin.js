import { Router } from 'express'
import { rateLimit } from 'express-rate-limit'
import jwt from 'jsonwebtoken'
import { createHash, timingSafeEqual } from 'node:crypto'
import mongoose from 'mongoose'
import Outfit from '../models/Outfit.js'
import requireAdmin from '../middleware/requireAdmin.js'
import { deleteImages, getCloudinaryPublicId, isCloudinaryConfigured } from '../services/cloudinary.js'
import { validateAdminPatch } from '../utils/adminPatchValidation.js'

const router = Router()
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Too many sign-in attempts. Please try again later.' },
})

function passwordMatches(input, expected) {
  const inputHash = createHash('sha256').update(input).digest()
  const expectedHash = createHash('sha256').update(expected).digest()
  return timingSafeEqual(inputHash, expectedHash)
}

router.post('/login', loginLimiter, (request, response) => {
  const expectedPassword = process.env.ADMIN_PASSWORD
  const secret = process.env.JWT_SECRET
  if (!expectedPassword || expectedPassword.length < 12 || !secret || secret.length < 32) {
    response.status(503).json({
      error: 'Admin sign-in is not configured. Set a strong ADMIN_PASSWORD and JWT_SECRET in the server environment.',
    })
    return
  }

  const password = request.body?.password
  if (typeof password !== 'string' || !passwordMatches(password, expectedPassword)) {
    response.status(401).json({ error: 'The password is incorrect.' })
    return
  }

  const token = jwt.sign(
    { role: 'admin' },
    secret,
    {
      subject: 'admin',
      issuer: 'libaas-api',
      audience: 'libaas-admin',
      expiresIn: '1h',
    },
  )

  response.json({ token, expiresIn: 3600 })
})

router.use(requireAdmin)

router.get('/outfits', async (request, response, next) => {
  try {
    const requestedStatus = request.query.status || 'pending'
    const status = requestedStatus === 'live' ? 'approved' : requestedStatus
    if (!['pending', 'approved', 'rejected'].includes(status)) {
      response.status(400).json({ error: 'Status must be pending, live, approved, or rejected.' })
      return
    }

    const outfits = await Outfit.find({ status })
      .sort({ createdAt: -1 })
      .lean()
    response.json({ outfits })
  } catch (error) {
    next(error)
  }
})

router.patch('/outfits/:id', async (request, response, next) => {
  try {
    if (!mongoose.isValidObjectId(request.params.id)) {
      response.status(400).json({ error: 'Invalid outfit ID.' })
      return
    }

    const { errors, patch } = validateAdminPatch(request.body)
    if (errors.length) {
      response.status(400).json({ error: 'Please check the listing changes.', details: errors })
      return
    }

    const outfit = await Outfit.findById(request.params.id)
    if (!outfit) {
      response.status(404).json({ error: 'Outfit not found.' })
      return
    }

    Object.assign(outfit, patch)
    await outfit.save()
    response.json({ outfit: outfit.toObject() })
  } catch (error) {
    next(error)
  }
})

router.delete('/outfits/:id', async (request, response, next) => {
  try {
    if (!mongoose.isValidObjectId(request.params.id)) {
      response.status(400).json({ error: 'Invalid outfit ID.' })
      return
    }

    const outfit = await Outfit.findById(request.params.id)
    if (!outfit) {
      response.status(404).json({ error: 'Outfit not found.' })
      return
    }

    const publicIds = outfit.photos.map(getCloudinaryPublicId).filter(Boolean)
    if (publicIds.length > 0 && !isCloudinaryConfigured()) {
      response.status(503).json({ error: 'Cloudinary is not configured; listing and photos were not deleted.' })
      return
    }
    if (publicIds.length > 0) {
      try {
        await deleteImages(publicIds)
      } catch (error) {
        console.error('Cloudinary outfit deletion failed:', error)
        response.status(502).json({ error: 'Could not delete the outfit photos; the listing was not deleted.' })
        return
      }
    }
    await outfit.deleteOne()

    response.json({ message: 'Outfit and its photos were deleted.' })
  } catch (error) {
    next(error)
  }
})

export default router
