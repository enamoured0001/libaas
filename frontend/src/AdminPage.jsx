import { useEffect, useRef, useState } from 'react'
import { deleteAdminOutfit, getAdminOutfits, loginAdmin, updateAdminOutfit } from './adminApi.js'
import { createLenderContactUrl } from './booking.js'
import ThemeToggle from './ThemeToggle.jsx'
import { getInitialTheme } from './theme.js'
import { CATEGORY_GROUPS } from './categories.js'
import './AdminPage.css'

const occasions = ['Wedding', 'Sangeet', 'Party', 'Festival', 'Photoshoot']
const sizes = ['XS', 'S', 'M', 'L', 'XL']
const tabs = [
  { id: 'pending', label: 'Pending' },
  { id: 'live', label: 'Live' },
  { id: 'rejected', label: 'Rejected' },
]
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

function formatCreatedAt(value) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Date unavailable'
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date)
}

function ListingCard({ outfit, busy, onEdit, onApprove, onReject, onDelete, onToggleAvailability }) {
  const lenderContactUrl = outfit.status === 'approved' ? createLenderContactUrl(outfit) : ''

  return (
    <article className="admin-listing-card">
      <div className="admin-listing-heading">
        <div>
          <div className="admin-listing-kicker">
            <span className={`admin-status status-${outfit.status}`}>
              {outfit.status === 'approved' ? 'Live' : outfit.status}
            </span>
            <span>Added {formatCreatedAt(outfit.createdAt)}</span>
          </div>
          <h2>{outfit.name}</h2>
          <p className="admin-listing-category">{outfit.category} <span aria-hidden="true">·</span> {outfit.area}</p>
          {outfit.status === 'approved' && (
            <p className="admin-listing-id">Listing ID <code>{outfit._id}</code></p>
          )}
        </div>
        <button
          type="button"
          className={`availability-toggle ${outfit.available ? 'is-available' : 'is-booked'}`}
          onClick={() => onToggleAvailability(outfit)}
          disabled={busy}
          aria-label={outfit.available ? 'Mark outfit as booked' : 'Mark outfit as available'}
          aria-pressed={outfit.available}
        >
          <span className="availability-dot" />
          {outfit.available ? 'Available' : 'Booked'}
        </button>
      </div>

      <div className="admin-photo-row" aria-label={`${outfit.photos.length} outfit photos`}>
        {outfit.photos.map((photo, index) => (
          <img
            src={photo}
            alt={`${outfit.name}, photo ${index + 1}`}
            key={photo}
            loading="lazy"
          />
        ))}
      </div>

      <div className="admin-detail-grid">
        <div className="admin-detail">
          <span>Owner rent</span>
          <strong>{money.format(outfit.ownerRent)} <small>/ day</small></strong>
        </div>
        <div className="admin-detail">
          <span>Customer price</span>
          <strong>{outfit.publicPrice ? `${money.format(outfit.publicPrice)} / day` : 'Set on approval'}</strong>
        </div>
        <div className="admin-detail">
          <span>Security deposit</span>
          <strong>{money.format(outfit.deposit)}</strong>
        </div>
        <div className="admin-detail">
          <span>Sizes</span>
          <strong>{outfit.sizes.join(', ')}</strong>
        </div>
        <div className="admin-detail admin-detail-wide">
          <span>Occasions</span>
          <strong>{outfit.occasions.join(', ')}</strong>
        </div>
        <div className="admin-detail admin-detail-wide">
          <span>Description</span>
          <strong className="admin-description">{outfit.description}</strong>
        </div>
      </div>

      <div className="lender-private-details">
        <div className="private-label"><span aria-hidden="true">♡</span> PRIVATE — Libaas team only</div>
        <div><span>Lender</span><strong>{outfit.lenderName}</strong></div>
        <div><span>WhatsApp</span><a href={`tel:${outfit.lenderPhone.replace(/[^\d+]/g, '')}`}>{outfit.lenderPhone}</a></div>
      </div>

      <div className="admin-card-actions">
        <button type="button" className="admin-action admin-action-edit" onClick={() => onEdit(outfit)} disabled={busy}>Edit details</button>
        {lenderContactUrl && (
          <a
            className="admin-action admin-action-whatsapp"
            href={lenderContactUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            Message lender on WhatsApp
          </a>
        )}
        {outfit.status !== 'approved' && (
          <button type="button" className="admin-action admin-action-approve" onClick={() => onApprove(outfit)} disabled={busy}>
            Approve
          </button>
        )}
        {outfit.status !== 'rejected' && (
          <button type="button" className="admin-action admin-action-reject" onClick={() => onReject(outfit)} disabled={busy}>
            Reject
          </button>
        )}
        <button type="button" className="admin-action admin-action-delete" onClick={() => onDelete(outfit)} disabled={busy}>
          Delete
        </button>
      </div>
    </article>
  )
}

function EditListingDialog({ outfit, saving, error, onClose, onSave }) {
  const dialogRef = useRef(null)
  const previousFocus = useRef(null)
  const [fields, setFields] = useState({
    name: outfit.name,
    lenderName: outfit.lenderName,
    lenderPhone: outfit.lenderPhone,
    category: outfit.category,
    area: outfit.area,
    description: outfit.description,
    ownerRent: String(outfit.ownerRent),
    deposit: String(outfit.deposit),
  })
  const [selectedOccasions, setSelectedOccasions] = useState([...outfit.occasions])
  const [selectedSizes, setSelectedSizes] = useState([...outfit.sizes])

  useEffect(() => {
    previousFocus.current = document.activeElement
    document.body.classList.add('dialog-open')
    dialogRef.current?.focus()

    function onKeyDown(event) {
      if (event.key === 'Escape' && !saving) onClose()
      if (event.key === 'Tab' && dialogRef.current) {
        const focusable = [...dialogRef.current.querySelectorAll(
          'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled])',
        )]
        if (!focusable.length) return
        if (event.shiftKey && document.activeElement === focusable[0]) {
          event.preventDefault()
          focusable[focusable.length - 1].focus()
        } else if (!event.shiftKey && document.activeElement === focusable[focusable.length - 1]) {
          event.preventDefault()
          focusable[0].focus()
        }
      }
    }

    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.classList.remove('dialog-open')
      document.removeEventListener('keydown', onKeyDown)
      previousFocus.current?.focus()
    }
  }, [onClose, saving])

  function toggle(current, setter, value) {
    setter(current.includes(value)
      ? current.filter((item) => item !== value)
      : [...current, value])
  }

  function submit(event) {
    event.preventDefault()
    onSave({
      ...fields,
      ownerRent: Number(fields.ownerRent),
      deposit: Number(fields.deposit),
      occasions: selectedOccasions,
      sizes: selectedSizes,
    })
  }

  return (
    <div
      className="admin-dialog-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) onClose()
      }}
    >
      <section
        className="admin-edit-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-listing-title"
        tabIndex="-1"
        ref={dialogRef}
      >
        <div className="admin-dialog-heading">
          <div><p className="eyebrow">LISTING DETAILS</p><h2 id="edit-listing-title">Edit outfit</h2></div>
          <button className="icon-button" type="button" onClick={onClose} disabled={saving} aria-label="Close edit form">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg>
          </button>
        </div>
        <form className="admin-edit-form" onSubmit={submit}>
          <div className="admin-edit-grid">
            <label className="admin-field admin-field-wide">
              <span>Outfit name</span>
              <input value={fields.name} maxLength="100" required onChange={(event) => setFields({ ...fields, name: event.target.value })} />
            </label>
            <label className="admin-field">
              <span>Category</span>
              <select value={fields.category} required onChange={(event) => setFields({ ...fields, category: event.target.value })}>
                {Object.entries(CATEGORY_GROUPS).map(([audience, items]) => (
                  <optgroup label={audience} key={audience}>
                    {items.map((category) => <option key={category}>{category}</option>)}
                  </optgroup>
                ))}
              </select>
            </label>
            <label className="admin-field">
              <span>Area in Delhi</span>
              <input value={fields.area} maxLength="80" required onChange={(event) => setFields({ ...fields, area: event.target.value })} />
            </label>
            <label className="admin-field">
              <span>Lender name</span>
              <input value={fields.lenderName} maxLength="100" required onChange={(event) => setFields({ ...fields, lenderName: event.target.value })} />
            </label>
            <label className="admin-field">
              <span>Lender WhatsApp</span>
              <input value={fields.lenderPhone} type="tel" maxLength="20" required onChange={(event) => setFields({ ...fields, lenderPhone: event.target.value })} />
            </label>
            <label className="admin-field">
              <span>Owner rent per day</span>
              <input value={fields.ownerRent} type="number" min="1" max="1000000" step="1" required onChange={(event) => setFields({ ...fields, ownerRent: event.target.value })} />
            </label>
            <label className="admin-field">
              <span>Refundable deposit</span>
              <input value={fields.deposit} type="number" min="0" max="5000000" step="1" required onChange={(event) => setFields({ ...fields, deposit: event.target.value })} />
            </label>
            <fieldset className="admin-field admin-field-wide">
              <legend>Occasions</legend>
              <div className="admin-choice-row">
                {occasions.map((item) => (
                  <label key={item}><input type="checkbox" checked={selectedOccasions.includes(item)} onChange={() => toggle(selectedOccasions, setSelectedOccasions, item)} /><span>{item}</span></label>
                ))}
              </div>
            </fieldset>
            <fieldset className="admin-field admin-field-wide">
              <legend>Sizes</legend>
              <div className="admin-choice-row">
                {sizes.map((item) => (
                  <label key={item}><input type="checkbox" checked={selectedSizes.includes(item)} onChange={() => toggle(selectedSizes, setSelectedSizes, item)} /><span>{item}</span></label>
                ))}
              </div>
            </fieldset>
            <label className="admin-field admin-field-wide">
              <span>Description</span>
              <textarea value={fields.description} rows="4" maxLength="500" required onChange={(event) => setFields({ ...fields, description: event.target.value })} />
            </label>
          </div>
          {error && <p className="admin-inline-error" role="alert">{error}</p>}
          <div className="admin-dialog-actions">
            <button type="button" className="admin-action" onClick={onClose} disabled={saving}>Cancel</button>
            <button type="submit" className="admin-action admin-action-approve" disabled={saving}>
              {saving ? 'Saving…' : 'Save changes'}
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}

function AdminPage() {
  const [theme, setTheme] = useState(getInitialTheme)
  const [password, setPassword] = useState('')
  const [token, setToken] = useState('')
  const [loginLoading, setLoginLoading] = useState(false)
  const [loginError, setLoginError] = useState('')
  const [status, setStatus] = useState('pending')
  const [listingIdQuery, setListingIdQuery] = useState('')
  const [outfits, setOutfits] = useState([])
  const [loading, setLoading] = useState(false)
  const [listError, setListError] = useState('')
  const [actionError, setActionError] = useState('')
  const [notice, setNotice] = useState('')
  const [busyId, setBusyId] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [editing, setEditing] = useState(null)
  const [editingError, setEditingError] = useState('')
  const [savingEdit, setSavingEdit] = useState(false)

  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])

  useEffect(() => {
    if (!token) return undefined

    const controller = new AbortController()
    getAdminOutfits(token, status, controller.signal).then((result) => {
      setOutfits(result.outfits)
      setListError('')
    }).catch((error) => {
      if (error.name === 'AbortError') return
      if (error.status === 401) {
        setToken('')
        setLoginError('Your admin session expired. Please sign in again.')
        return
      }
      setListError(error.message)
      setOutfits([])
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false)
    })
    return () => controller.abort()
  }, [token, status, reloadKey])

  async function handleLogin(event) {
    event.preventDefault()
    setLoginError('')
    setLoginLoading(true)
    try {
      const result = await loginAdmin(password)
      setToken(result.token)
      setPassword('')
      setLoading(true)
      setNotice('')
    } catch (error) {
      setLoginError(error.message)
    } finally {
      setLoginLoading(false)
    }
  }

  function changeTab(nextStatus) {
    if (nextStatus === status) return
    setStatus(nextStatus)
    setLoading(true)
    setListError('')
    setActionError('')
    setNotice('')
  }

  async function updateListing(outfit, updates, message) {
    setBusyId(outfit._id)
    setActionError('')
    setNotice('')
    try {
      await updateAdminOutfit(token, outfit._id, updates)
      setNotice(message)
      setLoading(true)
      setReloadKey((value) => value + 1)
    } catch (error) {
      setActionError(error.message)
    } finally {
      setBusyId('')
    }
  }

  async function removeListing(outfit) {
    const confirmed = window.confirm(
      `Delete “${outfit.name}” and its photos? This cannot be undone.`,
    )
    if (!confirmed) return

    setBusyId(outfit._id)
    setActionError('')
    setNotice('')
    try {
      await deleteAdminOutfit(token, outfit._id)
      setNotice('The listing and its photos were deleted.')
      setLoading(true)
      setReloadKey((value) => value + 1)
    } catch (error) {
      setActionError(error.message)
    } finally {
      setBusyId('')
    }
  }

  async function saveEdit(updates) {
    setSavingEdit(true)
    setEditingError('')
    try {
      await updateAdminOutfit(token, editing._id, updates)
      setEditing(null)
      setNotice('Listing details saved.')
      setLoading(true)
      setReloadKey((value) => value + 1)
    } catch (error) {
      setEditingError(error.message)
    } finally {
      setSavingEdit(false)
    }
  }

  function signOut() {
    setToken('')
    setOutfits([])
    setPassword('')
    setListError('')
    setActionError('')
    setNotice('')
  }

  if (!token) {
    return (
      <div className="admin-page">
        <header className="site-header">
          <div className="header-inner admin-header-inner">
            <a className="brand" href="/" aria-label="Libaas home"><LogoMark /><span className="brand-word">Libaas</span><span className="brand-city">ADMIN</span></a>
            <ThemeToggle theme={theme} onToggle={() => setTheme(theme === 'light' ? 'dark' : 'light')} />
          </div>
        </header>
        <main className="admin-login-main">
          <section className="admin-login-card">
            <div className="admin-login-mark"><LogoMark /></div>
            <p className="eyebrow">PRIVATE ADMIN ACCESS</p>
            <h1>Welcome back.</h1>
            <p className="admin-login-description">Sign in to review and manage Libaas outfit listings.</p>
            <form onSubmit={handleLogin}>
              <label className="admin-field">
                <span>Admin password</span>
                <input
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                  autoFocus
                />
              </label>
              {loginError && <p className="admin-inline-error" role="alert">{loginError}</p>}
              <button className="admin-login-button" type="submit" disabled={loginLoading}>
                {loginLoading ? 'Signing in…' : 'Sign in'}
              </button>
            </form>
            <a className="admin-back-home" href="/">← Back to Libaas</a>
          </section>
          <p className="admin-login-footnote">Private area · Only authorised Libaas admins can access listings.</p>
        </main>
      </div>
    )
  }

  const currentLabel = tabs.find((item) => item.id === status)?.label || 'Pending'
  const normalizedListingIdQuery = listingIdQuery.trim().toLowerCase()
  const visibleOutfits = status === 'live' && normalizedListingIdQuery
    ? outfits.filter((outfit) => outfit._id.toLowerCase().includes(normalizedListingIdQuery))
    : outfits

  return (
    <div className="admin-page">
      <header className="site-header">
        <div className="header-inner admin-header-inner">
          <a className="brand" href="/" aria-label="Libaas home"><LogoMark /><span className="brand-word">Libaas</span><span className="brand-city">ADMIN</span></a>
          <div className="admin-header-actions">
            <span className="admin-session-tag"><span />Admin session</span>
            <ThemeToggle theme={theme} onToggle={() => setTheme(theme === 'light' ? 'dark' : 'light')} />
            <button type="button" className="admin-signout" onClick={signOut}>Sign out</button>
          </div>
        </div>
      </header>

      <main className="admin-main">
        <div className="admin-main-heading">
          <div>
            <p className="eyebrow">LIBAAS / CONTROL ROOM</p>
            <h1>Listing review</h1>
            <p>Every outfit is checked by you before it appears in the collection.</p>
          </div>
          <a className="admin-view-store" href="/">View storefront <span aria-hidden="true">↗</span></a>
        </div>

        <div className="admin-tabs" role="tablist" aria-label="Listing status">
          {tabs.map((tab) => (
            <button
              type="button"
              role="tab"
              aria-selected={status === tab.id}
              className={`admin-tab ${status === tab.id ? 'is-active' : ''}`}
              key={tab.id}
              onClick={() => changeTab(tab.id)}
            >{tab.label}</button>
          ))}
        </div>

        <div className="admin-list-toolbar">
          <div className="admin-list-toolbar-title">
            <h2>{currentLabel} outfits</h2>
            <span>{loading ? 'Loading…' : `${visibleOutfits.length} ${visibleOutfits.length === 1 ? 'listing' : 'listings'}`}</span>
          </div>
          <div className="admin-list-toolbar-tools">
            {status === 'live' && (
              <label className="admin-id-search">
                <span>Search by listing ID</span>
                <input
                  type="search"
                  value={listingIdQuery}
                  onChange={(event) => setListingIdQuery(event.target.value)}
                  placeholder="Paste or type an ID"
                  autoComplete="off"
                />
              </label>
            )}
            <button
              type="button"
              className="admin-refresh"
              onClick={() => { setLoading(true); setListError(''); setReloadKey((value) => value + 1) }}
              disabled={loading}
            >Refresh</button>
          </div>
        </div>

        {notice && <p className="admin-notice" role="status">{notice}</p>}
        {actionError && <p className="admin-inline-error admin-action-error" role="alert">{actionError}</p>}

        {listError ? (
          <div className="admin-empty-state admin-load-error" role="alert">
            <p className="eyebrow">COULD NOT LOAD LISTINGS</p>
            <h2>Let’s try that again.</h2>
            <p>{listError}</p>
            <button className="admin-action admin-action-edit" type="button" onClick={() => { setLoading(true); setListError(''); setReloadKey((value) => value + 1) }}>Retry</button>
          </div>
        ) : loading ? (
          <div className="admin-loading-state" role="status">Loading {currentLabel.toLowerCase()} listings…</div>
        ) : visibleOutfits.length ? (
          <div className="admin-listing-grid">
            {visibleOutfits.map((outfit) => (
              <ListingCard
                key={outfit._id}
                outfit={outfit}
                busy={busyId === outfit._id}
                onEdit={(listing) => { setEditing(listing); setEditingError('') }}
                onApprove={(listing) => updateListing(listing, { status: 'approved' }, 'Approved. Customer price has been calculated.')}
                onReject={(listing) => updateListing(listing, { status: 'rejected' }, 'Listing rejected.')}
                onDelete={removeListing}
                onToggleAvailability={(listing) => updateListing(
                  listing,
                  { available: !listing.available },
                  listing.available ? 'Listing marked as booked.' : 'Listing marked as available.',
                )}
              />
            ))}
          </div>
        ) : (
          <div className="admin-empty-state">
            <span className="admin-empty-mark"><LogoMark /></span>
            <p className="eyebrow">
              {normalizedListingIdQuery && status === 'live'
                ? 'NO MATCHING LISTING'
                : status === 'pending' ? 'ALL CAUGHT UP' : 'NOTHING HERE YET'}
            </p>
            <h2>
              {normalizedListingIdQuery && status === 'live'
                ? 'No live listing matches that ID.'
                : status === 'pending' ? 'No outfits waiting for review.' : `No ${currentLabel.toLowerCase()} outfits yet.`}
            </h2>
            <p>{normalizedListingIdQuery && status === 'live'
              ? 'Check the ID from the customer’s WhatsApp message and try again.'
              : status === 'pending'
                ? 'New submissions will appear here as soon as someone shares an outfit.'
                : 'Listings will show here when they move into this status.'}</p>
            {normalizedListingIdQuery && status === 'live' && (
              <button
                type="button"
                className="admin-action admin-action-edit"
                onClick={() => setListingIdQuery('')}
              >Clear ID search</button>
            )}
          </div>
        )}
      </main>

      {editing && (
        <EditListingDialog
          key={editing._id}
          outfit={editing}
          saving={savingEdit}
          error={editingError}
          onClose={() => { if (!savingEdit) setEditing(null) }}
          onSave={saveEdit}
        />
      )}
    </div>
  )
}

export default AdminPage
