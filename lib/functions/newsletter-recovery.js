import 'dotenv/config'
import { newsletterStore, processSubmission } from '../newsletter.js'

export const config = { schedule: '*/10 * * * *' }

export default async function handler() {
  try {
    const store = newsletterStore()
    const { blobs } = await store.list()
    const pause = await store.get('paused-until', { type: 'json' })
    const records = await Promise.all(blobs.map(async ({ key }) => ({ key, record: await store.get(key, { type: 'json' }) })))
    const pending = records.filter(({ record }) => record?.status === 'pending' && record.retryAfter <= Date.now() &&
      (record.action === 'unsubscribe' || !(pause > Date.now())))
      .sort((a, b) => a.record.retryAfter - b.record.retryAfter)
    const deadline = Date.now() + 12000
    for (const { key } of pending) {
      if (Date.now() >= deadline) break
      await processSubmission(store, key)
    }
    return new Response(null, { status: 200 })
  } catch (error) {
    console.error('Newsletter recovery failed:', error.message)
    return new Response(null, { status: 500 })
  }
}
