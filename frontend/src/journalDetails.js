import { createJournal, registerMedia, updateJournal, uploadFile } from './api'

/**
 * Saving the "journal details" dialog: name, destination, description and cover.
 *
 * `values` is { title, destination, description, coverFile, removeCover }:
 *   coverFile    a newly chosen image, uploaded through the signed-URL flow
 *   removeCover  true when the user removed the existing cover
 * Blank text fields are sent as-is; the backend stores them as empty
 * (and a blank name as "Untitled").
 */

/** Uploads a cover image, registers it with the journal, and returns its public URL. */
async function uploadCover(journalId, file) {
  const { storagePath } = await uploadFile({ kind: 'image', file })
  const asset = await registerMedia({ kind: 'image', storage_path: storagePath, journal_id: journalId })
  return asset.file_url
}

const textFields = ({ title, destination, description }) => ({ title, destination, description })

/** Updates an existing journal; returns the updated journal. */
export async function saveJournalDetails(journalId, values) {
  const changes = textFields(values)
  if (values.coverFile) changes.cover_image_url = await uploadCover(journalId, values.coverFile)
  else if (values.removeCover) changes.cover_image_url = null
  return updateJournal(journalId, changes)
}

/**
 * Creates a journal from the dialog. With no values (the "Skip" button) the
 * journal is created untitled and blank. The cover needs the journal's id,
 * so it is uploaded once the journal exists.
 *
 * Returns { journal, coverError }. A failed cover upload doesn't undo the
 * journal (retrying would create a duplicate); the cover can be added later.
 */
export async function createJournalWithDetails(values = {}) {
  const journal = await createJournal(textFields(values))
  if (!values.coverFile) return { journal, coverError: null }
  try {
    const coverUrl = await uploadCover(journal.id, values.coverFile)
    return { journal: await updateJournal(journal.id, { cover_image_url: coverUrl }), coverError: null }
  } catch (err) {
    return { journal, coverError: err }
  }
}
