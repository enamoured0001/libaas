import { useEffect, useMemo, useRef, useState } from 'react'
import { getOutfits, getPublicConfig } from './api.js'
import { AUDIENCES, CATEGORY_GROUPS } from './categories.js'
import { calculateBill, calculateRentalDays, createWhatsAppBookingUrl } from './booking.js'
import AdminPage from './AdminPage.jsx'
import ListOutfitPage from './ListOutfitPage.jsx'
import ThemeToggle from './ThemeToggle.jsx'
import { getInitialTheme } from './theme.js'
import './App.css'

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
        <path
          d="M17.5 16.25a3.75 3.75 0 1 1 7.5 0c0 1.8-1.6 2.55-3.1 3.5v3"
          stroke="#2B1033"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <path
          d="m8.5 26.4 12.35-6.15 12.65 6.15-12.5 6.1-12.5-6.1Zm0 0v5.1l12.5 6 12.5-6v-5.1"
          stroke="#2B1033"
          strokeWidth="1.7"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      </svg>
    </span>
  )
}

function SearchIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="10.8" cy="10.8" r="6.8" />
      <path d="m16 16 4.5 4.5" />
    </svg>
  )
}

function ArrowIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M5 12h14m-6-6 6 6-6 6" />
    </svg>
  )
}

function PinIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z" />
      <circle cx="12" cy="10" r="2.2" />
    </svg>
  )
}

function PhotoFrame({ src, alt, category, className = '' }) {
  const [failed, setFailed] = useState(false)

  if (!src || failed) {
    return (
      <div className={`photo-placeholder ${className}`} data-category={category} role="img" aria-label={`${category} photo placeholder`}>
        <span className="placeholder-sun" />
        <span className="placeholder-orbit" />
        <span className="placeholder-hanger" aria-hidden="true">
          <LogoMark />
        </span>
        <span className="placeholder-caption">{category}</span>
      </div>
    )
  }

  return (
    <img
      className={className}
      src={src}
      alt={alt}
      loading="lazy"
      onError={() => setFailed(true)}
    />
  )
}

function OutfitCard({ outfit, onOpen }) {
  const coverPhoto = outfit.photos?.[0]
  return (
    <button
      type="button"
      className="outfit-card"
      onClick={() => onOpen(outfit)}
      aria-label={`View ${outfit.name}, ${money.format(outfit.publicPrice)} per day`}
    >
      <span className="outfit-card-photo-wrap">
        <PhotoFrame
          src={coverPhoto}
          alt={`${outfit.name} for rent`}
          category={outfit.category}
          className="outfit-card-photo"
        />
        <span className="category-tag">{outfit.category}</span>
        {!outfit.available && <span className="booked-tag">Booked</span>}
      </span>
      <span className="outfit-card-copy">
        <span className="outfit-card-title-row">
          <span className="outfit-card-name">{outfit.name}</span>
          <span className="card-arrow" aria-hidden="true"><ArrowIcon /></span>
        </span>
        <span className="outfit-card-area"><PinIcon />{outfit.area}</span>
        <span className="outfit-card-bottom">
          <span className="outfit-price">{money.format(outfit.publicPrice)}<small> / day</small></span>
          <span className="outfit-deposit">+ {money.format(outfit.deposit)} deposit</span>
        </span>
      </span>
    </button>
  )
}

function TrustIcon({ kind }) {
  if (kind === 'tryon') {
    return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v3m0 0a3 3 0 1 0-3-3m3 3v3m-7 9h14l-2-8H7l-2 8Zm3 0v2m6-2v2" /></svg>
  }
  if (kind === 'deposit') {
    return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 19 6v5c0 4.3-2.8 8.1-7 10-4.2-1.9-7-5.7-7-10V6l7-3Z" /><path d="m9 12 2 2 4-4" /></svg>
  }
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7h14l-1 14H6L5 7Zm3 0V5a4 4 0 0 1 8 0v2M9 12c.5 1 1.4 1.5 2.5 1.5S13.5 13 14 12" /></svg>
}

function HeroArtwork() {
  return (
    <div className="hero-art" aria-hidden="true">
      <div className="hero-art-topline"><span>THE LIBAAS EDIT</span><span>01 — DELHI</span></div>
      <svg className="editorial-art" viewBox="0 0 520 520" fill="none">
        <circle cx="271" cy="248" r="192" fill="#F2A900" />
        <path d="M115 442c19-117 69-183 157-199 84-16 149 42 170 199H115Z" fill="#F7F4F8" />
        <path d="M215 249c10-35 22-68 56-94 36 27 50 60 59 94l81 193H137l78-193Z" fill="#7B426F" />
        <path d="M271 155c-23 37-41 67-56 94l-78 193h87l54-180 56 180h77l-81-193c-15-27-33-57-59-94Z" fill="#B56D8C" />
        <path d="M238 181c13 11 23 25 33 46 10-21 20-35 33-46" stroke="#F2A900" strokeWidth="7" strokeLinecap="round" />
        <path d="M271 75c0 19-16 28-33 40-17-12-33-21-33-40a33 33 0 1 1 66 0Z" stroke="#2B1033" strokeWidth="5" strokeLinecap="round" />
        <path d="m110 222 162-92 168 92-169 91-161-91Z" stroke="#2B1033" strokeWidth="5" strokeLinejoin="round" />
        <path d="M110 222v58l161 91 169-91v-58" stroke="#2B1033" strokeWidth="5" strokeLinejoin="round" />
        <path d="M167 346c32 17 70 27 104 29" stroke="#F2A900" strokeWidth="5" strokeLinecap="round" />
        <circle cx="427" cy="112" r="25" fill="#2B1033" />
        <path d="M418 112h18m-9-9v18" stroke="#F2A900" strokeWidth="3" strokeLinecap="round" />
      </svg>
      <div className="hero-art-note"><span className="note-star">✳</span><span>Good clothes<br />deserve more<br />than one night.</span></div>
      <div className="hero-art-stamp">REWEAR<br />WITH LOVE</div>
    </div>
  )
}

function EmptyWardrobe({ filtered, onReset }) {
  return (
    <div className="empty-wardrobe">
      <div className="empty-illustration" aria-hidden="true"><LogoMark /></div>
      <p className="eyebrow">{filtered ? 'A LITTLE TOO SPECIFIC?' : 'THE FIRST LOOKS ARE COMING'}</p>
      <h3>{filtered ? 'No looks match just yet.' : 'We’re curating the rack.'}</h3>
      <p>
        {filtered
          ? 'Try another search or loosen a filter to see what’s available.'
          : 'Beautiful pieces are being reviewed by our team. Check back soon for the first Libaas edit.'}
      </p>
      {filtered && <button className="text-button" type="button" onClick={onReset}>Clear filters <ArrowIcon /></button>}
    </div>
  )
}

function OutfitDialog({ outfit, bookingNumber, bookingError, onClose }) {
  const dialogRef = useRef(null)
  const previousFocus = useRef(null)
  const [photoIndex, setPhotoIndex] = useState(0)
  const [pickupDate, setPickupDate] = useState('')
  const [returnDate, setReturnDate] = useState('')
  const [minDate] = useState(() => {
    const now = new Date()
    return new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 10)
  })
  const days = calculateRentalDays(pickupDate, returnDate)
  const bill = calculateBill(outfit.publicPrice, outfit.deposit, days)
  const bookingUrl = createWhatsAppBookingUrl(
    bookingNumber || '',
    outfit,
    pickupDate,
    returnDate,
    days,
    bill,
  )
  const dateError = pickupDate && returnDate && !days
    ? 'Return date must be the same as or after pickup.'
    : ''
  useEffect(() => {
    previousFocus.current = document.activeElement
    document.body.classList.add('dialog-open')
    dialogRef.current?.focus()

    function onKeyDown(event) {
      if (event.key === 'Escape') {
        onClose()
      } else if (event.key === 'Tab' && dialogRef.current) {
        const focusable = [...dialogRef.current.querySelectorAll(
          'a[href], button:not([disabled]), input:not([disabled])',
        )]
        if (focusable.length === 0) return
        const first = focusable[0]
        const last = focusable[focusable.length - 1]
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault()
          last.focus()
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault()
          first.focus()
        }
      }
    }

    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.classList.remove('dialog-open')
      document.removeEventListener('keydown', onKeyDown)
      previousFocus.current?.focus()
    }
  }, [onClose])

  function changePickup(value) {
    setPickupDate(value)
    if (returnDate && value && returnDate < value) setReturnDate('')
  }

  return (
    <div
      className="dialog-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <section
        className="outfit-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="outfit-dialog-title"
        tabIndex="-1"
        ref={dialogRef}
      >
        <button type="button" className="dialog-close icon-button" onClick={onClose} aria-label="Close outfit details">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg>
        </button>
        <div className="dialog-gallery">
          <PhotoFrame
            src={outfit.photos?.[photoIndex]}
            alt={`${outfit.name}, photo ${photoIndex + 1}`}
            category={outfit.category}
            className="dialog-main-photo"
          />
          {outfit.photos?.length > 1 && (
            <div className="dialog-thumbnails" aria-label="Outfit photos">
              {outfit.photos.map((photo, index) => (
                <button
                  type="button"
                  className={`thumbnail-button ${photoIndex === index ? 'is-active' : ''}`}
                  key={photo}
                  onClick={() => setPhotoIndex(index)}
                  aria-label={`Show outfit photo ${index + 1}`}
                  aria-pressed={photoIndex === index}
                >
                  <PhotoFrame src={photo} alt="" category={outfit.category} className="thumbnail-photo" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="dialog-details">
          <div className="dialog-heading">
            <div>
              <p className="eyebrow">{outfit.category} <span aria-hidden="true">·</span> DELHI</p>
              <h2 id="outfit-dialog-title">{outfit.name}</h2>
            </div>
            {!outfit.available && <span className="booked-tag dialog-booked">Booked</span>}
          </div>
          <p className="dialog-area"><PinIcon />{outfit.area}</p>
          <p className="dialog-description">{outfit.description}</p>

          <div className="detail-pills" aria-label="Outfit details">
            <div><span>Sizes</span><strong>{outfit.sizes.join(', ')}</strong></div>
            <div><span>Occasions</span><strong>{outfit.occasions.join(', ')}</strong></div>
          </div>

          <div className="date-section">
            <div className="date-section-heading">
              <div><p className="eyebrow">MAKE IT YOURS</p><h3>Choose your dates</h3></div>
              <span className="per-day">{money.format(outfit.publicPrice)} / day</span>
            </div>
            <div className="date-fields">
              <label>
                <span>Pickup date</span>
                <input
                  type="date"
                  value={pickupDate}
                  min={minDate}
                  onChange={(event) => changePickup(event.target.value)}
                />
              </label>
              <label>
                <span>Return date</span>
                <input
                  type="date"
                  value={returnDate}
                  min={pickupDate || minDate}
                  aria-invalid={Boolean(dateError)}
                  aria-describedby={dateError ? 'return-date-error' : undefined}
                  onChange={(event) => setReturnDate(event.target.value)}
                />
              </label>
            </div>
            {dateError && <p className="field-error" id="return-date-error" role="alert">{dateError}</p>}

            <div className="bill-card" aria-live="polite">
              {days > 0 ? (
                <>
                  <div className="bill-line"><span>Rent · {days} {days === 1 ? 'day' : 'days'}</span><strong>{money.format(bill.rent)}</strong></div>
                  <div className="bill-line"><span>Refundable security deposit</span><strong>{money.format(bill.deposit)}</strong></div>
                  <div className="bill-total"><span>Total to arrange</span><strong>{money.format(bill.total)}</strong></div>
                  <p className="deposit-note">The security deposit is refundable after the outfit is returned.</p>
                </>
              ) : (
                <p className="bill-prompt">Select your pickup and return dates to see the bill.</p>
              )}
            </div>

            {bookingError && <p className="booking-error" role="status">{bookingError}</p>}
            {bookingUrl ? (
              <a className="whatsapp-button" href={bookingUrl} target="_blank" rel="noopener noreferrer">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 11.7a8.6 8.6 0 0 1-12.7 7.5L3 20.5l1.4-4.6a8.6 8.6 0 1 1 16.1-4.2Z" /><path d="M8.2 8.1c.2-.5.4-.5.7-.5h.5c.2 0 .4 0 .5.4l.7 1.7c.1.3.1.5-.1.7l-.5.6c-.2.2-.3.4-.1.7.2.4.8 1.3 1.7 2 .7.6 1.4.8 1.7.9.3.1.5 0 .7-.2l.8-.9c.2-.3.4-.3.7-.2l1.7.8c.3.2.5.2.5.4 0 .3-.2 1.1-.7 1.5-.5.5-1.2.7-1.9.6-.7-.1-1.7-.4-2.8-.9-1.3-.6-2.5-1.7-3.2-2.5-.8-.9-1.4-2-1.5-2.8-.1-.8 0-1.5.4-2.3Z" /></svg>
                Book on WhatsApp <ArrowIcon />
              </a>
            ) : (
              <button className="whatsapp-button" type="button" disabled>
                {!outfit.available
                  ? 'This outfit is currently booked'
                  : days < 1
                    ? 'Choose dates to continue'
                    : 'WhatsApp booking unavailable'}
              </button>
            )}
            <p className="booking-footnote">No payment is taken here. Libaas will confirm your booking on WhatsApp.</p>
          </div>
        </div>
      </section>
    </div>
  )
}

function Storefront() {
  const [theme, setTheme] = useState(getInitialTheme)
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [audience, setAudience] = useState('')
  const [category, setCategory] = useState('')
  const [occasion, setOccasion] = useState('')
  const [size, setSize] = useState('')
  const [sort, setSort] = useState('newest')
  const [outfits, setOutfits] = useState([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState('')
  const [loadMoreError, setLoadMoreError] = useState('')
  const [retry, setRetry] = useState(0)
  const [selectedOutfit, setSelectedOutfit] = useState(null)
  const [bookingNumber, setBookingNumber] = useState('')
  const [bookingError, setBookingError] = useState('')

  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(search), 250)
    return () => window.clearTimeout(timer)
  }, [search])

  useEffect(() => {
    const controller = new AbortController()
    const requestedPage = page
    getOutfits(
      { search: debouncedSearch, audience, category, occasion, size, sort, page: requestedPage },
      controller.signal,
    ).then((result) => {
      setOutfits((current) => {
        if (requestedPage === 1) return result.outfits
        const existingIds = new Set(current.map((outfit) => outfit._id))
        return [...current, ...result.outfits.filter((outfit) => !existingIds.has(outfit._id))]
      })
      setTotal(result.total)
      setError('')
    }).catch((fetchError) => {
      if (fetchError.name !== 'AbortError') {
        if (requestedPage === 1) {
          setOutfits([])
          setTotal(0)
          setError(fetchError.message)
        } else {
          setLoadMoreError(fetchError.message)
        }
      }
    }).finally(() => {
      if (!controller.signal.aborted) {
        setLoading(false)
        setLoadingMore(false)
      }
    })
    return () => controller.abort()
  }, [debouncedSearch, audience, category, occasion, size, sort, page, retry])

  useEffect(() => {
    const controller = new AbortController()
    getPublicConfig(controller.signal).then((config) => {
      setBookingNumber(config.bookingWhatsAppNumber)
      setBookingError('')
    }).catch((configError) => {
      if (configError.name !== 'AbortError') setBookingError(configError.message)
    })
    return () => controller.abort()
  }, [])

  const hasFilters = Boolean(debouncedSearch || audience || category || occasion || size || sort !== 'newest')
  const closeDetails = useMemo(() => () => setSelectedOutfit(null), [])

  function reloadFromFirstPage() {
    setPage(1)
    setLoading(true)
    setLoadingMore(false)
    setError('')
    setLoadMoreError('')
  }

  function resetFilters() {
    reloadFromFirstPage()
    setSearch('')
    setDebouncedSearch('')
    setAudience('')
    setCategory('')
    setOccasion('')
    setSize('')
    setSort('newest')
  }

  return (
    <div className="site-shell">
      <a className="skip-link" href="#main-content">Skip to content</a>
      <header className="site-header">
        <div className="header-inner">
          <a className="brand" href="#" aria-label="Libaas home">
            <LogoMark />
            <span className="brand-word">Libaas</span>
            <span className="brand-city">DELHI</span>
          </a>
          <nav className="site-nav" aria-label="Main navigation">
            <a className="nav-active" href="#collection">Discover</a>
            <a href="#how-it-works">How it works</a>
          </nav>
          <div className="header-actions">
            <a className="header-list-link" href="/list">List your outfit <span aria-hidden="true">↗</span></a>
            <a className="header-location" href="#collection"><PinIcon /> New Delhi</a>
            <ThemeToggle theme={theme} onToggle={() => setTheme(theme === 'light' ? 'dark' : 'light')} />
          </div>
        </div>
      </header>

      <main id="main-content">
        <section className="hero-section">
          <div className="hero-inner">
            <div className="hero-copy">
              <p className="eyebrow hero-eyebrow"><span className="eyebrow-dot" /> OCCASIONWEAR, ON YOUR TERMS</p>
              <h1>Make an entrance.<br /><em>Not an investment.</em></h1>
              <p className="hero-description">
                The lehenga you’ll remember. The price you’ll love.
                Discover special-occasion looks to rent from people in Delhi.
              </p>
              <a className="primary-button hero-button" href="#collection">Find your look <ArrowIcon /></a>
              <div className="hero-assurance">
                <span className="assurance-stars" aria-hidden="true">✳ ✳ ✳</span>
                <span>Thoughtful fashion, shared locally</span>
              </div>
            </div>
            <HeroArtwork />
          </div>
          <div className="hero-bottomline"><span>LIBAAS / LOOK GOOD, PASS IT ON</span><span>01 — 03</span></div>
        </section>

        <section className="trust-strip" aria-label="Libaas rental benefits">
          <div className="trust-item"><TrustIcon kind="tryon" /><span><strong>Try-on slots</strong><small>See how it feels first</small></span></div>
          <span className="trust-divider" aria-hidden="true" />
          <div className="trust-item"><TrustIcon kind="deposit" /><span><strong>Refundable deposit</strong><small>Back after your return</small></span></div>
          <span className="trust-divider" aria-hidden="true" />
          <div className="trust-item"><TrustIcon kind="clean" /><span><strong>Dry cleaning included</strong><small>Ready for your moment</small></span></div>
        </section>

        <section className="collection-section" id="collection">
          <div className="section-heading">
            <div>
              <p className="eyebrow">AVAILABLE TO RENT IN DELHI</p>
              <h2>Find your <em>next look</em></h2>
            </div>
            <p className="section-aside">Browse by style or occasion.</p>
          </div>

          <div className="audience-row" aria-label="Shop by collection">
            <button type="button" className={`audience-tab ${audience === '' ? 'is-selected' : ''}`} aria-pressed={audience === ''} onClick={() => { reloadFromFirstPage(); setAudience(''); setCategory('') }}>All</button>
            {AUDIENCES.map((item) => (
              <button type="button" className={`audience-tab ${audience === item ? 'is-selected' : ''}`} aria-pressed={audience === item} key={item} onClick={() => { reloadFromFirstPage(); setAudience(audience === item ? '' : item); setCategory('') }}>{item}</button>
            ))}
          </div>

          {audience && <div className="category-row" aria-label={`Filter ${audience.toLowerCase()} outfits by category`}>
            <button type="button" className={`category-chip ${category === '' ? 'is-selected' : ''}`} aria-pressed={category === ''} onClick={() => { reloadFromFirstPage(); setCategory('') }}>All styles</button>
            {CATEGORY_GROUPS[audience].map((item) => (
              <button type="button" className={`category-chip ${category === item ? 'is-selected' : ''}`} aria-pressed={category === item} key={item} onClick={() => { reloadFromFirstPage(); setCategory(category === item ? '' : item) }}>{item}</button>
            ))}
          </div>}

          <div className="filter-bar">
            <label className="search-field">
              <span className="sr-only">Search outfits</span>
              <SearchIcon />
              <input
                type="search"
                value={search}
                onChange={(event) => {
                  reloadFromFirstPage()
                  setSearch(event.target.value)
                }}
                placeholder="Search outfits or areas"
                autoComplete="off"
              />
            </label>
            <label className="filter-select">
              <span className="sr-only">Filter by occasion</span>
              <select value={occasion} onChange={(event) => { reloadFromFirstPage(); setOccasion(event.target.value) }}>
                <option value="">Any occasion</option>
                {occasions.map((item) => <option value={item} key={item}>{item}</option>)}
              </select>
            </label>
            <label className="filter-select">
              <span className="sr-only">Filter by size</span>
              <select value={size} onChange={(event) => { reloadFromFirstPage(); setSize(event.target.value) }}>
                <option value="">Any size</option>
                {sizes.map((item) => <option value={item} key={item}>{item}</option>)}
              </select>
            </label>
            <label className="filter-select sort-select">
              <span className="sr-only">Sort outfits</span>
              <select value={sort} onChange={(event) => { reloadFromFirstPage(); setSort(event.target.value) }}>
                <option value="newest">Sort: newest</option>
                <option value="price-asc">Price: low to high</option>
                <option value="price-desc">Price: high to low</option>
              </select>
            </label>
          </div>

          <div className="results-meta" aria-live="polite">
            <span>{loading ? 'Finding your looks…' : `${total} ${total === 1 ? 'look' : 'looks'} to explore`}</span>
            {hasFilters && <button className="clear-filters" type="button" onClick={resetFilters}>Clear filters</button>}
          </div>

          {error ? (
            <div className="load-error" role="alert">
              <div><p className="eyebrow">A SMALL PAUSE</p><h3>We couldn’t load the rack.</h3><p>{error}</p></div>
              <button className="secondary-button" type="button" onClick={() => { setLoading(true); setError(''); setRetry((value) => value + 1) }}>Try again</button>
            </div>
          ) : loading ? (
            <div className="outfit-grid" aria-label="Loading outfits">
              {Array.from({ length: 4 }, (_, index) => <div className="outfit-skeleton" key={index} />)}
            </div>
          ) : outfits.length ? (
            <div className="outfit-grid">
              {outfits.map((outfit) => (
                <OutfitCard key={outfit._id} outfit={outfit} onOpen={setSelectedOutfit} />
              ))}
            </div>
          ) : (
            <EmptyWardrobe filtered={hasFilters} onReset={resetFilters} />
          )}
          {!error && !loading && outfits.length > 0 && outfits.length < total && (
            <div className="load-more">
              {loadMoreError && (
                <p className="load-more-error" role="alert">
                  {loadMoreError}
                </p>
              )}
              <button
                className="secondary-button"
                type="button"
                disabled={loadingMore}
                onClick={() => {
                  if (loadMoreError) {
                    setLoadMoreError('')
                    setLoadingMore(true)
                    setRetry((value) => value + 1)
                  } else {
                    setLoadingMore(true)
                    setPage((current) => current + 1)
                  }
                }}
              >
                {loadingMore ? 'Loading more looks…' : loadMoreError ? 'Try loading more again' : 'Load more looks'}
              </button>
              <span>{outfits.length} of {total} looks shown</span>
            </div>
          )}
        </section>

        <section className="how-section" id="how-it-works">
          <div className="how-heading">
            <div><p className="eyebrow">A BETTER WAY TO GET DRESSED</p><h2>Big plans.<br /><em>Easy getting-ready.</em></h2></div>
            <p>Find a look, choose your dates, and talk to a real person. That’s the whole thing.</p>
          </div>
          <div className="how-steps">
            <article className="how-step"><span className="step-number">01</span><span className="step-icon"><SearchIcon /></span><h3>Find your look</h3><p>Browse one-of-a-kind occasionwear shared by people around Delhi.</p></article>
            <article className="how-step"><span className="step-number">02</span><span className="step-icon"><TrustIcon kind="tryon" /></span><h3>Pick your dates</h3><p>See your rental total and refundable deposit before you enquire.</p></article>
            <article className="how-step"><span className="step-number">03</span><span className="step-icon whatsapp-step-icon">↗</span><h3>Book on WhatsApp</h3><p>We’ll help with availability, try-on slots, and the details.</p></article>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <a className="brand footer-brand" href="#" aria-label="Libaas home"><LogoMark /><span className="brand-word">Libaas</span></a>
        <p>Good clothes deserve more than one night.</p>
        <span className="footer-city">MADE FOR DELHI, WITH LOVE</span>
      </footer>

      {selectedOutfit && (
        <OutfitDialog
          key={selectedOutfit._id}
          outfit={selectedOutfit}
          bookingNumber={bookingNumber}
          bookingError={bookingError}
          onClose={closeDetails}
        />
      )}
    </div>
  )
}

function App() {
  const path = window.location.pathname
  if (path === '/admin') return <AdminPage />
  if (path === '/list') return <ListOutfitPage />
  return <Storefront />
}

export default App
