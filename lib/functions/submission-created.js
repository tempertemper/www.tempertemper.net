import 'dotenv/config'
import { isBlocked, newsletterStore, processSubmission, saveSubmission } from '../newsletter.js'

export async function handler(event) {
  let payload
  try {
    payload = JSON.parse(event.body)?.payload
  } catch {
    return { statusCode: 400, body: JSON.stringify({ error: 'Invalid submission format' }) }
  }

  const action = payload?.form_name === 'newsletter' ? 'subscribe'
    : payload?.form_name === 'unsubscribe' ? 'unsubscribe' : null
  if (!action) return { statusCode: 200, body: JSON.stringify({ success: true, ignored: true }) }

  const email = payload?.data?.email
  if (typeof email !== 'string' || !email.trim()) {
    return { statusCode: 400, body: JSON.stringify({ error: 'Missing email address' }) }
  }
  if (action === 'subscribe' && isBlocked(email)) {
    console.log('Ignored a blocked newsletter signup')
    return { statusCode: 200, body: JSON.stringify({ success: true, ignored: true }) }
  }

  try {
    const store = newsletterStore(event)
    const key = await saveSubmission(store, payload)
    await processSubmission(store, key)
    return { statusCode: 200, body: JSON.stringify({ success: true }) }
  } catch {
    // Do not call Buttondown without durable state. Netlify Forms remains the
    // recovery source if storage itself is unavailable; this must be investigated.
    console.error('Newsletter processing/storage failed; check Netlify Forms submission:', payload.id || 'unknown')
    return { statusCode: 500, body: JSON.stringify({ error: 'Newsletter processing failed' }) }
  }
}
