import { v2 as cloudinary } from 'cloudinary'
import { Readable } from 'node:stream'

export function isCloudinaryConfigured() {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET,
  )
}

function configureCloudinary() {
  if (!isCloudinaryConfigured()) {
    throw new Error('Cloudinary credentials are not configured.')
  }
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  })
}

export function getCloudinaryPublicId(photoUrl) {
  if (typeof photoUrl !== 'string') return null

  try {
    const url = new URL(photoUrl)
    if (url.protocol !== 'https:' || url.hostname !== 'res.cloudinary.com') return null

    const segments = url.pathname.split('/').filter(Boolean)
    const uploadIndex = segments.indexOf('upload')
    if (segments[1] !== 'image' || uploadIndex < 0) return null

    const versionIndex = segments.findIndex(
      (segment, index) => index > uploadIndex && /^v\d+$/.test(segment),
    )
    if (versionIndex < 0) return null

    const publicIdSegments = segments.slice(versionIndex + 1)
    if (publicIdSegments.length < 3 || publicIdSegments[0] !== 'libaas' || publicIdSegments[1] !== 'outfits') {
      return null
    }

    const lastSegment = publicIdSegments[publicIdSegments.length - 1]
    publicIdSegments[publicIdSegments.length - 1] = lastSegment.replace(/\.[^.]+$/, '')
    return decodeURIComponent(publicIdSegments.join('/'))
  } catch {
    return null
  }
}

export function uploadImage(buffer) {
  configureCloudinary()

  return new Promise((resolve, reject) => {
    const upload = cloudinary.uploader.upload_stream(
      { folder: 'libaas/outfits', resource_type: 'image' },
      (error, result) => {
        if (error) {
          reject(error)
          return
        }
        if (!result?.secure_url) {
          reject(new Error('Cloudinary returned no image URL.'))
          return
        }
        resolve({ url: result.secure_url, publicId: result.public_id })
      },
    )

    Readable.from(buffer).pipe(upload)
  })
}

export async function deleteImages(publicIds) {
  configureCloudinary()
  const results = await Promise.all(
    publicIds.map((publicId) => cloudinary.uploader.destroy(publicId, { resource_type: 'image' })),
  )
  if (results.some((result) => result.result === 'error')) {
    throw new Error('Cloudinary could not delete one or more outfit photos.')
  }
}
