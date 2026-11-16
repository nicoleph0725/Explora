import { useJournal } from '../journal/useJournal'
import LoadingScreen from '../ui/LoadingScreen'
import EditorWorkspace from './EditorWorkspace'

/** Loads the full journal, then opens the editor on it. */
export default function ScrapbookEditor({ scrapbook, onBack, onView }) {
  const { journal, error } = useJournal(scrapbook)
  if (!journal) return <LoadingScreen error={error} onBack={onBack} />
  return <EditorWorkspace key={journal.id} journal={journal} onBack={onBack} onView={onView} />
}

