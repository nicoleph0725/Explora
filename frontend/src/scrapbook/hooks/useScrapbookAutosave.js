import { useState, useEffect, useRef } from 'react'
import { saveJournalPages, createJournal, isUUID, setCachedJournal, writeDraft, clearDraft } from '../../api'

export const AUTOSAVE_DEBOUNCE_MS = 700

/**
 * Counters for measuring how many backend writes the debouncer saves.
 * `edits`  = state changes that would each have triggered a write without debouncing
 * `writes` = backend requests actually sent
 * In dev, run `autosaveStats()` in the browser console for a summary
 * (`autosaveStats.reset()` zeroes the counters).
 */
export const autosaveStats = {
  edits: 0,
  writes: 0,
  reset() {
    this.edits = 0
    this.writes = 0
  },
  report() {
    const reduction = this.edits ? (1 - this.writes / this.edits) * 100 : 0
    const summary = { edits: this.edits, writes: this.writes, reduction: `${reduction.toFixed(1)}%` }
    console.table([summary]) // array so DevTools draws a grid, not a collapsed Object
    return summary
  },
}

if (typeof window !== 'undefined' && import.meta.env?.DEV) {
  window.autosaveStats = Object.assign(() => autosaveStats.report(), { reset: () => autosaveStats.reset() })
}

/**
 * Persistence for the scrapbook's pages and title:
 *
 * 1. Local (immediate, every edit):
 *    - the in-memory journal cache, so reopening the journal in the viewer or
 *      editor shows the latest state without waiting for the network;
 *    - a localStorage draft, so unsaved edits survive a refresh, a closed tab
 *      or an expired login (EditorWorkspace restores it on open).
 * 2. Backend (debounced, 700ms): bursts of edits collapse into one write.
 *    Once the backend confirms the latest state, the draft is removed.
 *
 * After each backend write the cache is re-pointed at the *latest* edits, so a
 * slow save resolving with an older snapshot never rolls the cache back.
 *
 * Pass `initialDirty` when the editor opened on a restored draft, so it is
 * synced to the backend straight away.
 *
 * - A journal without a backend id is created exactly once, even if more edits
 *   arrive while the create request is in flight; later saves wait for it.
 * - Failures (including an expired login) surface as saveStatus 'error'; the
 *   API client logs the user out on 401, so edits are never silently dropped.
 */
export function useScrapbookAutosave({ pages, scrapbookTitle, journalId, setJournalId, scrapbook, initialDirty = false }) {
  const [saveStatus, setSaveStatus] = useState('saved') // 'saved' | 'saving' | 'error'
  const isInitialMount = useRef(!initialDirty)

  // Refs so the debounced save always sees the latest values without
  // re-triggering the effect (e.g. when the new journal id arrives).
  const journalIdRef = useRef(journalId)
  const pendingCreateRef = useRef(null)
  const scrapbookRef = useRef(scrapbook)
  const dirtyFlushRef = useRef(null)
  const latestRef = useRef({ title: scrapbookTitle, pages })

  // Write the newest edits to the in-memory cache and the localStorage draft
  // (no-op until the journal has a backend id)
  const cacheLatestRef = useRef((id = journalIdRef.current) => {
    if (!isUUID(id)) return
    setCachedJournal(id, latestRef.current)
    writeDraft(id, latestRef.current)
  })

  // After a successful save: refresh the cache, and drop the draft only if no
  // newer edits arrived while the request was in flight
  const afterSaveRef = useRef((snapshot) => {
    const id = journalIdRef.current
    if (!isUUID(id)) return
    setCachedJournal(id, latestRef.current)
    if (latestRef.current === snapshot) clearDraft(id)
  })

  useEffect(() => {
    journalIdRef.current = journalId
    scrapbookRef.current = scrapbook
  })

  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false
      return
    }

    autosaveStats.edits++
    setSaveStatus('saving')

    // Tier 1: cache + local draft straight away
    const snapshot = { title: scrapbookTitle, pages }
    latestRef.current = snapshot
    const cacheLatest = cacheLatestRef.current
    const afterSave = afterSaveRef.current
    cacheLatest()

    const persist = async (snapshot) => {
      if (isUUID(journalIdRef.current)) {
        return saveJournalPages(journalIdRef.current, snapshot)
      }
      if (pendingCreateRef.current) {
        // A create is already in flight: wait for its id, then save on top of it
        const id = await pendingCreateRef.current
        return saveJournalPages(id, snapshot)
      }
      const meta = scrapbookRef.current
      pendingCreateRef.current = createJournal({
        ...snapshot,
        destination: meta?.destination || 'My Destination',
        description: meta?.description || 'Travel scrapbook journal',
        cover_image_url: meta?.cover_image_url || null,
      })
        .then((created) => {
          journalIdRef.current = created.id
          setJournalId(created.id)
          cacheLatest(created.id)
          return created.id
        })
        .finally(() => {
          pendingCreateRef.current = null
        })
      return pendingCreateRef.current
    }

    dirtyFlushRef.current = () => {
      dirtyFlushRef.current = null
      // On failure the draft stays in localStorage and is restored next time
      persist(snapshot).then(() => afterSave(snapshot), () => {})
    }

    const debounceTimer = setTimeout(async () => {
      dirtyFlushRef.current = null
      autosaveStats.writes++
      try {
        await persist(snapshot)
        afterSave(snapshot)
        setSaveStatus('saved')
      } catch (err) {
        console.warn('Autosave failed:', err?.message || err)
        setSaveStatus('error')
      }
    }, AUTOSAVE_DEBOUNCE_MS)

    return () => clearTimeout(debounceTimer)
  }, [pages, scrapbookTitle, setJournalId])

  useEffect(() => {
    return () => {
      dirtyFlushRef.current?.()
    }
  }, [])

  return { saveStatus, setSaveStatus }
}



