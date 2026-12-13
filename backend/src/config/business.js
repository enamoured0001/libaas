export const COMMISSION = 0.2

export const CATEGORIES = ['Lehenga', 'Saree', 'Gown', 'Sherwani', 'Suit']
export const OCCASIONS = ['Wedding', 'Sangeet', 'Party', 'Festival', 'Photoshoot']
export const SIZES = ['XS', 'S', 'M', 'L', 'XL']

export const MIN_PHOTOS = 2
export const MAX_PHOTO_BYTES = 5 * 1024 * 1024
export const MAX_PHOTOS = 5
export const MAX_OWNER_RENT = 1_000_000
export const MAX_DEPOSIT = 5_000_000
export const MAX_PUBLIC_PAGE = 1_000

export function calculatePublicPrice(ownerRent) {
  return Math.ceil((ownerRent * (1 + COMMISSION)) / 10) * 10
}
