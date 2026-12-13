const acceptedPhotoTypes = new Map([
  ['.jpg', 'image/jpeg'],
  ['.jpeg', 'image/jpeg'],
  ['.png', 'image/png'],
  ['.webp', 'image/webp'],
])

export function calculateCustomerPrice(ownerRent, commission) {
  const rent = Number(ownerRent)
  if (!Number.isSafeInteger(rent) || rent < 1 || !Number.isFinite(commission) || commission < 0) {
    return null
  }
  return Math.ceil((rent * (1 + commission)) / 10) * 10
}

export function getPhotoIssue(file, maxPhotoBytes) {
  if (file.size > maxPhotoBytes) return 'Each photo must be 5 MB or smaller.'
  const extension = file.name.slice(file.name.lastIndexOf('.')).toLowerCase()
  const expectedType = acceptedPhotoTypes.get(extension)
  if (!expectedType || file.type !== expectedType) return 'Photos must be JPG, PNG, or WebP files.'
  return ''
}
