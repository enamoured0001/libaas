export function calculateRentalDays(pickupDate, returnDate) {
  if (!pickupDate || !returnDate) return 0
  const pickup = Date.parse(`${pickupDate}T00:00:00Z`)
  const returned = Date.parse(`${returnDate}T00:00:00Z`)
  if (!Number.isFinite(pickup) || !Number.isFinite(returned) || returned < pickup) return 0
  return Math.max(1, Math.round((returned - pickup) / 86_400_000))
}

export function calculateBill(publicPrice, deposit, days) {
  const rent = publicPrice * days
  return { rent, deposit, total: rent + deposit }
}

export function createWhatsAppBookingUrl(phone, outfit, pickupDate, returnDate, days, bill) {
  const number = phone.replace(/\D/g, '')
  if (!number || !outfit?._id || !pickupDate || !returnDate || days < 1) return ''

  const message = [
    'Hi Libaas! I would like to enquire about booking this outfit.',
    `Outfit: ${outfit.name}`,
    `Listing ID: ${outfit._id}`,
    `Pickup date: ${pickupDate}`,
    `Return date: ${returnDate}`,
    `Duration: ${days} ${days === 1 ? 'day' : 'days'}`,
    `Rent: ₹${bill.rent} (₹${outfit.publicPrice} × ${days} days)`,
    `Refundable security deposit: ₹${bill.deposit}`,
    `Total: ₹${bill.total}`,
  ].join('\n')

  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`
}

export function createLenderContactUrl(outfit) {
  const number = outfit?.lenderPhone?.replace(/\D/g, '') || ''
  if (!number || !outfit?._id || !outfit.lenderName || !outfit.name) return ''

  const message = [
    `Namaste ${outfit.lenderName},`,
    `A customer has enquired about renting your outfit "${outfit.name}" (Listing ID: ${outfit._id}).`,
    'Please confirm availability for the requested dates.',
    'Thank you,',
    'Libaas',
  ].join('\n')

  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`
}
