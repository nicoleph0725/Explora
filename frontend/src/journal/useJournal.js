import { useEffect, useState } from 'react'
import { getCachedJournal, getErrorMessage, getJournal, isUUID } from '../api'

/**
 * Loads a full journal (with pages) by id.
 * Serves cached journal data immediately when switching between the viewer and
 * editor, while revalidating from the backend in the background.
 *
 * Returns { journal, error }: journal is null only while loading for the first time.
 */
export function useJournal(summary) {
  const journalId = summary?.id
  const isSaved = isUUID(journalId)
  const cached = isSaved ? (summary?.pages ? summary : getCachedJournal(journalId)) : null

  const [loaded, setLoaded] = useState(() => ({
    id: cached ? journalId : null,
    journal: cached,
    error: null,
  }))

  useEffect(() => {
    if (!isSaved) return
    let cancelled = false
    getJournal(journalId)
      .then((journal) => !cancelled && setLoaded({ id: journalId, journal, error: null }))
      .catch((err) => {
        if (cancelled) return
        setLoaded((prev) =>
          prev.id === journalId && prev.journal
            ? prev
            : { id: journalId, journal: null, error: getErrorMessage(err, 'Could not load this journal.') }
        )
      })
    return () => {
      cancelled = true
    }
  }, [journalId, isSaved])

  // Not saved to the backend yet: use the journal we were given as-is
  if (!isSaved) return { journal: summary, error: null }
  if (loaded.id === journalId && loaded.journal) return loaded
  if (cached) return { journal: cached, error: null }
  return loaded.id === journalId ? loaded : { journal: null, error: null }
}

