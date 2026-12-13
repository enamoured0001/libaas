import mongoose from 'mongoose'
import {
  CATEGORIES,
  MAX_DEPOSIT,
  MAX_OWNER_RENT,
  MIN_PHOTOS,
  OCCASIONS,
  SIZES,
  calculatePublicPrice,
} from '../config/business.js'

const outfitSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    category: { type: String, required: true, enum: CATEGORIES },
    occasions: {
      type: [{ type: String, enum: OCCASIONS }],
      required: true,
      validate: {
        validator: (values) => values.length > 0 && new Set(values).size === values.length,
        message: 'Select at least one unique occasion.',
      },
    },
    sizes: {
      type: [{ type: String, enum: SIZES }],
      required: true,
      validate: {
        validator: (values) => values.length > 0 && new Set(values).size === values.length,
        message: 'Select at least one unique size.',
      },
    },
    area: { type: String, required: true, trim: true, maxlength: 80 },
    description: { type: String, required: true, trim: true, maxlength: 500 },
    ownerRent: { type: Number, required: true, min: 1, max: MAX_OWNER_RENT },
    publicPrice: { type: Number, default: null, min: 1, max: calculatePublicPrice(MAX_OWNER_RENT) },
    deposit: { type: Number, required: true, min: 0, max: MAX_DEPOSIT },
    photos: {
      type: [{ type: String, required: true }],
      required: true,
      validate: {
        validator: (values) => values.length >= MIN_PHOTOS && values.length <= 5,
        message: 'An outfit must have between 2 and 5 photos.',
      },
    },
    lenderName: { type: String, required: true, trim: true, maxlength: 100 },
    lenderPhone: {
      type: String,
      required: true,
      trim: true,
      maxlength: 20,
      match: /^\+?[\d\s().-]+$/,
      validate: {
        validator: (value) => {
          const digitCount = value.replace(/\D/g, '').length
          return digitCount >= 10 && digitCount <= 15
        },
        message: 'Enter a phone number with 10 to 15 digits.',
      },
    },
    status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
    available: { type: Boolean, default: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
)

outfitSchema.pre('validate', function setApprovedPrice() {
  if (this.status === 'approved' && Number.isFinite(this.ownerRent)) {
    this.publicPrice = calculatePublicPrice(this.ownerRent)
  }
})

export default mongoose.model('Outfit', outfitSchema)
