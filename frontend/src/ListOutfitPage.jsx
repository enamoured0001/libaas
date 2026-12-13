import { useEffect, useRef, useState } from 'react'
import { getPublicConfig, submitOutfit } from './api.js'
import { CATEGORY_GROUPS } from './categories.js'
import { calculateCustomerPrice, getPhotoIssue } from './lenderForm.js'
import ThemeToggle from './ThemeToggle.jsx'
import { getInitialTheme } from './theme.js'
import './ListOutfitPage.css'

const occasions = ['Wedding', 'Sangeet', 'Party', 'Festival', 'Photoshoot']
const sizes = ['XS', 'S', 'M', 'L', 'XL']
const money = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
})

function LogoMark() {
  return (
    <span className="brand-mark" aria-hidden="true">
      <svg viewBox="0 0 42 42" fill="none">
        <circle cx="21" cy="21" r="21" fill="currentColor" />
        <path d="M17.5 16.25a3.75 3.75 0 1 1 7.5 0c0 1.8-1.6 2.55-3.1 3.5v3" stroke="#2B1033" strokeWidth="1.8" strokeLinecap="round" />
        <path d="m8.5 26.4 12.35-6.15 12.65 6.15-12.5 6.1-12.5-6.1Zm0 0v5.1l12.5 6 12.5-6v-5.1" stroke="#2B1033" strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round" />
      </svg>
    </span>
  )
}

function PhotoGlyph() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <circle cx="8.5" cy="9" r="1.5" />
      <path d="m4 17 5-5 3 3 3-4 5 6" />
    </svg>
  )
}

function CheckIcon() {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4 4L19 6" /></svg>
}

function ListOutfitPage() {
  const [theme, setTheme] = useState(getInitialTheme)
  const [config, setConfig] = useState(null)
  const [configLoading, setConfigLoading] = useState(true)
  const [configError, setConfigError] = useState('')
  const [fields, setFields] = useState({
    lenderName: '',
    lenderPhone: '',
    name: '',
    category: '',
    area: '',
    ownerRent: '',
    deposit: '',
    description: '',
  })
  const [selectedOccasions, setSelectedOccasions] = useState([])
  const [selectedSizes, setSelectedSizes] = useState([])
  const [photos, setPhotos] = useState([])
  const [photoError, setPhotoError] = useState('')
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [submission, setSubmission] = useState(null)
  const [dragging, setDragging] = useState(false)
  const fileInputRef = useRef(null)
  const nextPhotoId = useRef(0)
  const objectUrls = useRef(new Set())

  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])

  useEffect(() => {
    const controller = new AbortController()
    getPublicConfig(controller.signal).then((publicConfig) => {
      setConfig(publicConfig)
      setConfigError('')
    }).catch((error) => {
      if (error.name !== 'AbortError') setConfigError(error.message)
    }).finally(() => {
      if (!controller.signal.aborted) setConfigLoading(false)
    })
    return () => controller.abort()
  }, [])

  useEffect(() => () => {
    objectUrls.current.forEach((url) => URL.revokeObjectURL(url))
    objectUrls.current.clear()
  }, [])

  function updateField(event) {
    const { name, value } = event.target
    setFields((current) => ({ ...current, [name]: value }))
  }

  function toggleSelection(current, setter, value) {
    setter(current.includes(value)
      ? current.filter((item) => item !== value)
      : [...current, value])
  }

  function addFiles(fileList) {
    if (!config) {
      setPhotoError('Photo upload settings are still loading.')
      return
    }

    const incoming = Array.from(fileList)
    const accepted = []
    const issues = []
    const limit = config.limits.maxPhotos

    for (const file of incoming) {
      const issue = getPhotoIssue(file, config.limits.maxPhotoBytes)
      if (issue) {
        issues.push(`${file.name}: ${issue}`)
        continue
      }

      const alreadyAdded = photos.some(
        (photo) => photo.file.name === file.name &&
          photo.file.size === file.size &&
          photo.file.lastModified === file.lastModified,
      )
      if (alreadyAdded) continue

      if (photos.length + accepted.length >= limit) {
        issues.push(`You can upload up to ${limit} photos.`)
        break
      }

      const previewUrl = URL.createObjectURL(file)
      objectUrls.current.add(previewUrl)
      accepted.push({ id: nextPhotoId.current, file, previewUrl })
      nextPhotoId.current += 1
    }

    if (accepted.length) setPhotos((current) => [...current, ...accepted])
    setPhotoError(issues.join(' '))
  }

  function removePhoto(photoId) {
    const photo = photos.find((item) => item.id === photoId)
    if (photo) {
      URL.revokeObjectURL(photo.previewUrl)
      objectUrls.current.delete(photo.previewUrl)
      setPhotos((current) => current.filter((item) => item.id !== photoId))
    }
    setPhotoError('')
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setFormError('')

    const errors = []
    if (selectedOccasions.length === 0) errors.push('Select at least one occasion.')
    if (selectedSizes.length === 0) errors.push('Select at least one size.')
    if (photos.length < config.limits.minPhotos) {
      errors.push(`Add at least ${config.limits.minPhotos} outfit photos.`)
    }
    if (errors.length) {
      setFormError(errors.join(' '))
      return
    }

    const formData = new FormData()
    Object.entries(fields).forEach(([key, value]) => formData.append(key, value))
    selectedOccasions.forEach((value) => formData.append('occasions', value))
    selectedSizes.forEach((value) => formData.append('sizes', value))
    photos.forEach(({ file }) => formData.append('photos', file))

    setSubmitting(true)
    try {
      const response = await submitOutfit(formData)
      let result
      try {
        result = await response.json()
      } catch {
        throw new Error('We could not read the server response. Please try again.')
      }
      if (!response.ok) {
        const detail = Array.isArray(result.details) ? ` ${result.details.join(' ')}` : ''
        throw new Error(`${result.error || 'Your outfit could not be submitted.'}${detail}`)
      }
      setSubmission(result)
    } catch (error) {
      setFormError(error.message || 'Your outfit could not be submitted. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  const customerPrice = config
    ? calculateCustomerPrice(fields.ownerRent, config.commission)
    : null
  const commissionPercent = config ? Math.round(config.commission * 100) : null

  return (
    <div className="list-page">
      <a className="skip-link" href="#listing-form">Skip to listing form</a>
      <header className="site-header">
        <div className="header-inner">
          <a className="brand" href="/" aria-label="Back to Libaas home">
            <LogoMark />
            <span className="brand-word">Libaas</span>
            <span className="brand-city">DELHI</span>
          </a>
          <div className="list-header-actions">
            <ThemeToggle theme={theme} onToggle={() => setTheme(theme === 'light' ? 'dark' : 'light')} />
            <a className="list-back-link" href="/">Back to discover <span aria-hidden="true">↗</span></a>
          </div>
        </div>
      </header>

      <main className="list-main" id="listing-form">
        <div className="list-intro">
          <p className="eyebrow"><span className="eyebrow-dot" /> SHARE A LOOK, MAKE SOMEONE’S DAY</p>
          <h1>Your wardrobe.<br /><em>Someone’s next favourite.</em></h1>
          <p>List a special-occasion outfit with Libaas. We’ll review it before it appears in the collection.</p>
        </div>

        {submission ? (
          <section className="submission-success" aria-live="polite">
            <span className="success-icon"><CheckIcon /></span>
            <p className="eyebrow">SUBMISSION RECEIVED</p>
            <h2>Thank you for sharing your look.</h2>
            <p>Your outfit is now pending review. It won’t appear in the collection unless it’s approved.</p>
            {submission.submissionId && <p className="submission-reference">Reference: {submission.submissionId}</p>}
            <a className="primary-button" href="/">Back to Libaas <span aria-hidden="true">↗</span></a>
          </section>
        ) : (
          <div className="listing-layout">
            <form className="listing-form" onSubmit={handleSubmit}>
              <section className="form-card">
                <div className="form-section-heading">
                  <span className="form-step">01</span>
                  <div><h2>About you</h2><p>Your details stay private and are only visible to Libaas.</p></div>
                </div>
                <div className="form-grid">
                  <label className="form-field">
                    <span>Your name</span>
                    <input
                      name="lenderName"
                      value={fields.lenderName}
                      onChange={updateField}
                      maxLength="100"
                      autoComplete="name"
                      required
                    />
                  </label>
                  <label className="form-field">
                    <span>WhatsApp number</span>
                    <input
                      name="lenderPhone"
                      type="tel"
                      value={fields.lenderPhone}
                      onChange={updateField}
                      maxLength="20"
                      autoComplete="tel"
                      inputMode="tel"
                      placeholder="+91"
                      pattern="[+0-9 ()-]{10,20}"
                      required
                    />
                    <small>Include your country code so we can reach you.</small>
                  </label>
                </div>
              </section>

              <section className="form-card">
                <div className="form-section-heading">
                  <span className="form-step">02</span>
                  <div><h2>About the outfit</h2><p>Tell us what makes this piece worth sharing.</p></div>
                </div>
                <div className="form-grid">
                  <label className="form-field form-field-wide">
                    <span>Outfit name</span>
                    <input
                      name="name"
                      value={fields.name}
                      onChange={updateField}
                      maxLength="100"
                      placeholder="Give your outfit a name"
                      required
                    />
                  </label>
                  <label className="form-field">
                    <span>Category</span>
                    <select name="category" value={fields.category} onChange={updateField} required>
                      <option value="" disabled>Choose a category</option>
                      {Object.entries(CATEGORY_GROUPS).map(([audience, items]) => (
                        <optgroup label={audience} key={audience}>
                          {items.map((item) => <option value={item} key={item}>{item}</option>)}
                        </optgroup>
                      ))}
                    </select>
                  </label>
                  <label className="form-field">
                    <span>Area in Delhi</span>
                    <input
                      name="area"
                      value={fields.area}
                      onChange={updateField}
                      maxLength="80"
                      placeholder="Your neighbourhood"
                      required
                    />
                  </label>
                  <fieldset className="choice-fieldset form-field-wide">
                    <legend>Occasions <span>Choose all that fit</span></legend>
                    <div className="choice-grid">
                      {occasions.map((item) => (
                        <label className="choice-option" key={item}>
                          <input
                            type="checkbox"
                            checked={selectedOccasions.includes(item)}
                            onChange={() => toggleSelection(selectedOccasions, setSelectedOccasions, item)}
                          />
                          <span>{item}</span>
                        </label>
                      ))}
                    </div>
                  </fieldset>
                  <fieldset className="choice-fieldset form-field-wide">
                    <legend>Sizes <span>Choose all that fit</span></legend>
                    <div className="size-options">
                      {sizes.map((item) => (
                        <label className="size-option" key={item}>
                          <input
                            type="checkbox"
                            checked={selectedSizes.includes(item)}
                            onChange={() => toggleSelection(selectedSizes, setSelectedSizes, item)}
                          />
                          <span>{item}</span>
                        </label>
                      ))}
                    </div>
                  </fieldset>
                  <label className="form-field form-field-wide">
                    <span>Short description</span>
                    <textarea
                      name="description"
                      value={fields.description}
                      onChange={updateField}
                      rows="4"
                      maxLength="500"
                      placeholder="Share the details someone would want to know before renting."
                      required
                    />
                    <small>{fields.description.length}/500 characters</small>
                  </label>
                </div>
              </section>

              <section className="form-card">
                <div className="form-section-heading">
                  <span className="form-step">03</span>
                  <div><h2>Set your prices</h2><p>Choose your rent and refundable security deposit.</p></div>
                </div>
                {configError ? (
                  <div className="inline-config-error" role="alert">
                    <p>{configError}</p>
                    <button type="button" className="text-button" onClick={() => window.location.reload()}>Reload settings</button>
                  </div>
                ) : configLoading ? (
                  <p className="config-loading" role="status">Loading price and upload settings…</p>
                ) : (
                  <>
                    <div className="form-grid">
                      <label className="form-field">
                        <span>Your rent per day</span>
                        <span className="rupee-input"><span aria-hidden="true">₹</span><input
                          name="ownerRent"
                          type="number"
                          inputMode="numeric"
                          min="1"
                          max={config.limits.maxOwnerRent}
                          step="1"
                          value={fields.ownerRent}
                          onChange={updateField}
                          required
                        /></span>
                        <small>Your payout before Libaas’s fee. Max {money.format(config.limits.maxOwnerRent)}.</small>
                      </label>
                      <label className="form-field">
                        <span>Refundable security deposit</span>
                        <span className="rupee-input"><span aria-hidden="true">₹</span><input
                          name="deposit"
                          type="number"
                          inputMode="numeric"
                          min="0"
                          max={config.limits.maxDeposit}
                          step="1"
                          value={fields.deposit}
                          onChange={updateField}
                          required
                        /></span>
                        <small>Returned after the outfit is brought back.</small>
                      </label>
                    </div>
                    <div className="price-preview" aria-live="polite">
                      <span className="preview-sparkle" aria-hidden="true">✳</span>
                      <div>
                        {customerPrice !== null ? (
                          <p>You receive <strong>{money.format(Number(fields.ownerRent))} per day</strong>. Customers see <strong>{money.format(customerPrice)} per day</strong>, which includes Libaas’s {commissionPercent}% fee.</p>
                        ) : (
                          <p>Enter your rent per day to see your payout and the customer price, including Libaas’s {commissionPercent}% fee.</p>
                        )}
                        <small>The customer price is rounded up to the nearest ₹10.</small>
                      </div>
                    </div>
                  </>
                )}
              </section>

              <section className="form-card">
                <div className="form-section-heading">
                  <span className="form-step">04</span>
                  <div><h2>Add outfit photos</h2><p>Clear photos help renters picture the piece.</p></div>
                </div>
                {config && (
                  <>
                    <label
                      className={`upload-dropzone ${dragging ? 'is-dragging' : ''}`}
                      htmlFor="outfit-photos"
                      onDragOver={(event) => { event.preventDefault(); setDragging(true) }}
                      onDragLeave={() => setDragging(false)}
                      onDrop={(event) => {
                        event.preventDefault()
                        setDragging(false)
                        addFiles(event.dataTransfer.files)
                      }}
                    >
                      <span className="upload-icon"><PhotoGlyph /></span>
                      <strong>Choose photos or drop them here</strong>
                      <span>JPG, PNG or WebP · up to {config.limits.maxPhotos} photos · max 5 MB each</span>
                      <input
                        ref={fileInputRef}
                        id="outfit-photos"
                        type="file"
                        accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                        multiple
                        onChange={(event) => {
                          addFiles(event.target.files)
                          event.target.value = ''
                        }}
                      />
                    </label>
                    <div className="photo-count" aria-live="polite">
                      {photos.length} of {config.limits.maxPhotos} photos added · at least {config.limits.minPhotos} required
                    </div>
                    {photoError && <p className="photo-error" role="alert">{photoError}</p>}
                    {photos.length > 0 && (
                      <div className="photo-preview-grid" aria-label="Selected outfit photos">
                        {photos.map((photo, index) => (
                          <div className="photo-preview" key={photo.id}>
                            <img src={photo.previewUrl} alt={`Outfit photo preview ${index + 1}`} />
                            <button
                              type="button"
                              className="remove-photo"
                              onClick={() => removePhoto(photo.id)}
                              aria-label={`Remove photo ${index + 1}`}
                            >×</button>
                            <span>Photo {index + 1}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </section>

              <div className="privacy-confirmation">
                <span className="privacy-lock" aria-hidden="true">♡</span>
                <p><strong>Your name and number stay private.</strong> They’re only shown to the Libaas team. Please avoid photos that show your face.</p>
              </div>

              {formError && <div className="form-error" role="alert">{formError}</div>}
              <button
                className="primary-button submit-listing"
                type="submit"
                disabled={submitting || configLoading || Boolean(configError)}
              >
                {submitting ? 'Sending your outfit…' : 'Submit for review'}
                {!submitting && <span aria-hidden="true">↗</span>}
              </button>
              <p className="submit-note">Your outfit stays private until our team approves it.</p>
            </form>

            <aside className="listing-aside">
              <div className="aside-note">
                <span className="aside-sparkle" aria-hidden="true">✳</span>
                <p className="eyebrow">A QUICK NOTE</p>
                <h2>Your contact stays between us.</h2>
                <p>Renters won’t see your name, number, or original rent. We handle the booking conversation.</p>
              </div>
              <div className="aside-checklist">
                <p className="eyebrow">BEFORE YOU SEND</p>
                <ul>
                  <li><CheckIcon /><span>Choose at least {config?.limits.minPhotos ?? 2} clear photos</span></li>
                  <li><CheckIcon /><span>Show the outfit, not your face</span></li>
                  <li><CheckIcon /><span>We review every listing before it goes live</span></li>
                </ul>
              </div>
              <div className="aside-rent-note">
                <span>LIBAAS PROMISE</span>
                <p>A good outfit gets another story.</p>
              </div>
            </aside>
          </div>
        )}
      </main>
      <footer className="site-footer">
        <a className="brand footer-brand" href="/" aria-label="Libaas home"><LogoMark /><span className="brand-word">Libaas</span></a>
        <p>Good clothes deserve more than one night.</p>
        <span className="footer-city">MADE FOR DELHI, WITH LOVE</span>
      </footer>
    </div>
  )
}

export default ListOutfitPage
