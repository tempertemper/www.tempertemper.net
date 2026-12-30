import 'dotenv/config'
import { isBlocked, newsletterStore, processSubmission, saveSubmission } from '../newsletter.js'

export default async function handler(request) {
  let payload
  try {
    payload = (await request.json())?.payload
  } catch {
    return Response.json({ error: 'Invalid submission format' }, { status: 400 })
  }

  const action = payload?.form_name === 'newsletter' ? 'subscribe'
    : payload?.form_name === 'unsubscribe' ? 'unsubscribe' : null
  if (!action) return Response.json({ success: true, ignored: true })

  const email = payload?.data?.email
  if (typeof email !== 'string' || !email.trim()) {
    return Response.json({ error: 'Missing email address' }, { status: 400 })
  }
  if (action === 'subscribe' && isBlocked(email)) {
    console.log('Ignored a blocked newsletter signup')
    return Response.json({ success: true, ignored: true })
  }

  try {
    const store = newsletterStore()
    const key = await saveSubmission(store, payload)
    await processSubmission(store, key)
    return Response.json({ success: true })
  } catch (error) {
    // Do not call Buttondown without durable state. Netlify Forms remains the
    // recovery source if storage itself is unavailable; this must be investigated.
    console.error('Newsletter processing/storage failed:', error.name, error.message, 'Submission:', payload.id || 'unknown')
    return Response.json({ error: 'Newsletter processing failed' }, { status: 500 })
  }
}
