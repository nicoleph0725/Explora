/**
 * Unsaved journal edits backed up in localStorage, so they survive a refresh,
 * a closed tab or a crash before the debounced backend save goes out.
 *
 * A draft exists only while a journal has edits the backend has not confirmed:
 * it is written on every edit and removed once a save of the latest state succeeds.
 */
const PREFIX = 'explora_draft_'
let warnedQuota = false

const keyFor = (journalId) => `${PREFIX}${journalId}`

/** Stores the latest title + pages. Returns false if storage is full or unavailable. */
export function writeDraft(journalId, { title, pages }) {
  if (!journalId) return false
  try {
    localStorage.setItem(keyFor(journalId), JSON.stringify({ title, pages, editedAt: Date.now() }))
    return true
  } catch (err) {
    // Usually QuotaExceededError: the backend save still runs, only the backup is skipped
    if (!warnedQuota) {
      warnedQuota = true
      console.warn('Could not back up edits locally:', err?.message || err)
    }
    return false
  }
}

/** The unsaved draft for a journal, or null. Ignores corrupt entries. */
export function readDraft(journalId) {
  if (!journalId) return null
  try {
    const draft = JSON.parse(localStorage.getItem(keyFor(journalId)))
    return draft && Array.isArray(draft.pages) && draft.pages.length ? draft : null
  } catch {
    return null
  }
}

/** Ids of journals that have an unsaved draft. */
export function listDraftIds() {
  try {
    return Object.keys(localStorage)
      .filter((key) => key.startsWith(PREFIX))
      .map((key) => key.slice(PREFIX.length))
  } catch {
    return []
  }
}

export function clearDraft(journalId) {
  if (!journalId) return
  try {
    localStorage.removeItem(keyFor(journalId))
  } catch {
    // storage unavailable: nothing to clear
  }
}

/** Removes every draft (on explicit logout, so the next user of this browser can't read them). */
export function clearAllDrafts() {
  try {
    Object.keys(localStorage)
      .filter((key) => key.startsWith(PREFIX))
      .forEach((key) => localStorage.removeItem(key))
  } catch {
    // storage unavailable: nothing to clear
  }
}
