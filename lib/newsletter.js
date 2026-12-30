import { createHash } from 'node:crypto'
import { connectLambda, getStore } from '@netlify/blobs'

const API = 'https://api.buttondown.email/v1/subscribers'
const headers = {
  Authorization: `Token ${process.env.BUTTONDOWN_API_KEY}`,
  'Content-Type': 'application/json',
  'X-API-Version': '2025-06-01',
}

export function newsletterStore(event) {
  connectLambda(event)
  return getStore({ name: process.env.NEWSLETTER_STORE_NAME || 'newsletter', consistency: 'strong' })
}

export function isBlocked(email) {
  return (process.env.NEWSLETTER_BLOCKED_EMAILS || '').toLowerCase().split(/[\s,]+/).includes(email.trim().toLowerCase())
}

export async function saveSubmission(store, payload) {
  const email = payload.data.email.trim().toLowerCase()
  const key = createHash('sha256').update(email).digest('hex')
  const action = payload.form_name === 'newsletter' ? 'subscribe' : 'unsubscribe'
  const submittedAt = Date.parse(payload.created_at) || Date.now()

  for (let attempt = 0; attempt < 3; attempt++) {
    const existing = await store.getWithMetadata(key, { type: 'json' })
    const previous = existing?.data
    if (previous && (submittedAt < previous.submittedAt || (payload.id && payload.id === previous.id))) return key
    if (action === 'subscribe' && previous?.action === 'subscribe') return key

    const result = await store.setJSON(key, {
      email, action, submittedAt, id: payload.id, status: 'pending',
      // Let an in-flight signup finish before sending its cancellation.
      retryAfter: previous?.status === 'pending' ? previous.retryAfter : 0,
    }, existing ? { onlyIfMatch: existing.etag } : { onlyIfNew: true })
    if (result.modified) return key
  }
  throw new Error('Could not save newsletter submission')
}

export async function processSubmission(store, key) {
  const existing = await store.getWithMetadata(key, { type: 'json' })
  const record = existing?.data
  if (!record || record.status !== 'pending' || record.retryAfter > Date.now()) return
  const pause = await store.get('paused-until', { type: 'json' })
  if (record.action === 'subscribe' && pause > Date.now()) return

  // One conditional write reserves this attempt. If the function stops, the
  // record remains pending and becomes eligible again after ten minutes.
  const claim = await store.setJSON(key, { ...record, retryAfter: Date.now() + 600000 }, { onlyIfMatch: existing.etag })
  if (!claim.modified) return

  let status = 'pending'
  let error = null
  try {
    if (!process.env.BUTTONDOWN_API_KEY) throw new Error('Missing BUTTONDOWN_API_KEY')
    const request = (url, options = {}) => fetch(url, { ...options, headers, signal: AbortSignal.timeout(5000) })
    const url = `${API}/${encodeURIComponent(record.email)}`
    let response
    if (record.action === 'unsubscribe') {
      response = await request(url, { method: 'PATCH', body: JSON.stringify({ type: 'unsubscribed' }) })
      if (response.status === 404) status = 'complete'
    } else if (isBlocked(record.email)) {
      status = 'complete'
    } else {
      // Also handles a previous POST succeeding but its response being lost.
      response = await request(url)
      if (response.status === 404) {
        response = await request(API, { method: 'POST', body: JSON.stringify({ email_address: record.email }) })
      }
      // Existing subscribers are left untouched, including unsubscribed addresses.
    }

    if (response?.ok) status = 'complete'
    else if (response && status !== 'complete') {
      error = response.status
      if (response.status === 429 && record.action === 'subscribe') {
        const value = response.headers.get('retry-after')
        const seconds = value ? Number(value) : NaN
        const reset = new Date()
        reset.setUTCHours(24, 5, 0, 0)
        const until = Number.isFinite(seconds) ? Date.now() + seconds * 1000 : Date.parse(value)
        await store.setJSON('paused-until', Math.max(Date.now() + 600000, until || reset.getTime()))
      } else if (response.status < 500 && response.status !== 408) status = 'failed'
    }
  } catch (failure) {
    error = failure.message
  }
  if (record.action === 'unsubscribe' && status !== 'complete') status = 'failed'
  if (error) console.error('Newsletter request failed:', key, error)

  // A newer unsubscribe must not be overwritten by this signup's result.
  await store.setJSON(key, { ...record, status, error, retryAfter: Date.now() + 600000 }, { onlyIfMatch: claim.etag })
}
