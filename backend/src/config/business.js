export const COMMISSION = 0.2

export const CATEGORIES_BY_AUDIENCE = {
  Women: ['Lehenga', 'Saree', 'Gown', 'Anarkali Suit', 'Salwar Suit', 'Indo-Western', 'Co-ord Set'],
  Men: ['Sherwani', 'Kurta Set', 'Bandhgala', 'Suit', 'Tuxedo', 'Indo-Western Set', 'Nehru Jacket'],
}
export const AUDIENCES = Object.keys(CATEGORIES_BY_AUDIENCE)
export const CATEGORIES = Object.values(CATEGORIES_BY_AUDIENCE).flat()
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
