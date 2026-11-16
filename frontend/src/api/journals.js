import client from './client'
import { recordSaveLatency } from './latency'

/**
 * In-memory cache of full journals (keyed by UUID) so switching between the
 * journal view and the editor is instant while revalidating in the background.
 */
const journalCache = new Map()

export function getCachedJournal(journalId) {
  return journalId ? journalCache.get(journalId) ?? null : null
}

export function setCachedJournal(journalId, patch) {
  if (!isUUID(journalId) || !patch) return null
  const prev = journalCache.get(journalId) || { id: journalId }
  const next = {
    ...prev,
    ...patch,
    id: journalId,
    // Pages are immutable editor state (edits always create new objects) and the
    // editor clones them on open, so storing the reference is safe and cheap.
    ...(patch.pages ? { page_count: patch.pages.length } : {}),
  }
  journalCache.set(journalId, next)
  return next
}

export function clearJournalCache(journalId) {
  if (journalId) journalCache.delete(journalId)
  else journalCache.clear()
}

/** GET /journals/ — summaries (no page bodies) */
export async function getJournals() {
  const { data } = await client.get('/journals/')
  return data
}

/** GET /journals/{id} — journal with all pages */
export async function getJournal(journalId) {
  const { data } = await client.get(`/journals/${journalId}`)
  if (data?.id) setCachedJournal(data.id, data)
  return data
}

/** POST /journals/ */
export async function createJournal(journalData) {
  const { data } = await client.post('/journals/', journalData)
  if (data?.id) setCachedJournal(data.id, data)
  return data
}

/** PUT /journals/{id} — title, destination, description, cover */
export async function updateJournal(journalId, updateData) {
  const { data } = await client.put(`/journals/${journalId}`, updateData)
  if (data?.id) setCachedJournal(data.id, data)
  return data
}

/** PUT /journals/{id}/pages — autosave all pages + canvas elements */
export async function saveJournalPages(journalId, { title, pages }) {
  const start = performance.now()
  const { data } = await client.put(`/journals/${journalId}/pages`, { title, pages })
  recordSaveLatency(performance.now() - start)
  setCachedJournal(journalId, {
    ...(title ? { title } : {}),
    pages,
    updated_at: data?.updated_at ?? new Date().toISOString(),
  })
  return data
}

/** DELETE /journals/{id} */
export async function deleteJournal(journalId) {
  await client.delete(`/journals/${journalId}`)
  clearJournalCache(journalId)
}

/** True for backend (UUID) ids, false for temporary client ids */
export function isUUID(id) {
  return typeof id === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)
}

