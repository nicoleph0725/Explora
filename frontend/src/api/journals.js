import client from './client'
import { recordSaveLatency } from './latency'
import { clearDraft, listDraftIds, readDraft } from './drafts'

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

/**
 * Pushes drafts left in localStorage by an earlier session (refresh, closed tab,
 * expired login) to the backend. Never throws: a draft that can't be saved now
 * stays put and is restored when its journal is next opened in the editor.
 */
export async function syncPendingDrafts() {
  const ids = listDraftIds().filter(isUUID)
  await Promise.all(
    ids.map(async (id) => {
      const draft = readDraft(id)
      if (!draft) return clearDraft(id)
      try {
        await saveJournalPages(id, draft)
        // Only clear if nothing newer was written while the request was in flight
        if (readDraft(id)?.editedAt === draft.editedAt) clearDraft(id)
      } catch (err) {
        // The journal no longer exists (or isn't this user's): the draft can never be saved
        if (err?.response?.status === 404) clearDraft(id)
      }
    })
  )
}

/** DELETE /journals/{id} */
export async function deleteJournal(journalId) {
  await client.delete(`/journals/${journalId}`)
  clearJournalCache(journalId)
  clearDraft(journalId)
}

/** True for backend (UUID) ids, false for temporary client ids */
export function isUUID(id) {
  return typeof id === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)
}

