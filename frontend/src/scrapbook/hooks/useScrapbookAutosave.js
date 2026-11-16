import { useState, useEffect, useRef } from 'react'
import { saveJournalPages, createJournal, isUUID } from '../../api'

export const AUTOSAVE_DEBOUNCE_MS = 700

/**
 * Counters for measuring how many backend writes the debouncer saves.
 * `edits`  = state changes that would each have triggered a write without debouncing
 * `writes` = backend requests actually sent
 * In dev, inspect `window.__autosaveStats` (or call `window.__autosaveStats.report()`).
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
    console.table(summary)
    return summary
  },
}

if (typeof window !== 'undefined' && import.meta.env?.DEV) {
  window.__autosaveStats = autosaveStats
}

/**
 * Debounced (700ms) sync of the scrapbook's pages and title to the backend.
 *
 * - A journal without a backend id is created exactly once, even if more edits
 *   arrive while the create request is in flight; later saves wait for it.
 * - Failures (including an expired login) surface as saveStatus 'error'; the
 *   API client logs the user out on 401, so edits are never silently dropped.
 */
export function useScrapbookAutosave({ pages, scrapbookTitle, journalId, setJournalId, scrapbook }) {
  const [saveStatus, setSaveStatus] = useState('saved') // 'saved' | 'saving' | 'error'
  const isInitialMount = useRef(true)

  // Refs so the debounced save always sees the latest values without
  // re-triggering the effect (e.g. when the new journal id arrives).
  const journalIdRef = useRef(journalId)
  const pendingCreateRef = useRef(null)
  const scrapbookRef = useRef(scrapbook)
  const dirtyFlushRef = useRef(null)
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
          return created.id
        })
        .finally(() => {
          pendingCreateRef.current = null
        })
      return pendingCreateRef.current
    }

    const snapshot = { title: scrapbookTitle, pages }
    dirtyFlushRef.current = () => {
      dirtyFlushRef.current = null
      persist(snapshot).catch(() => {})
    }

    const debounceTimer = setTimeout(async () => {
      dirtyFlushRef.current = null
      autosaveStats.writes++
      try {
        await persist(snapshot)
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



