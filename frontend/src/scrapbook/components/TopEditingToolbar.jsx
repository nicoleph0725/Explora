import { memo } from 'react'
import EditorHeader from './EditorHeader'
import FormattingToolbar from './FormattingToolbar'

/** The editor's two-row header: navigation/save status, then the formatting tools */
function TopEditingToolbar({
  scrapbookTitle,
  setScrapbookTitle,
  isEditingTitle,
  setIsEditingTitle,
  onBack,
  onViewJournal,
  saveStatus,
  coverNotice,
  onUndo,
  onRedo,
  canUndo,
  canRedo,
  ...formattingProps
}) {
  return (
    <header className="bg-beige-light border-b border-beige-dark shadow-xs z-30 shrink-0">
      <EditorHeader
        scrapbookTitle={scrapbookTitle}
        setScrapbookTitle={setScrapbookTitle}
        isEditingTitle={isEditingTitle}
        setIsEditingTitle={setIsEditingTitle}
        onBack={onBack}
        onViewJournal={onViewJournal}
        saveStatus={saveStatus}
        coverNotice={coverNotice}
        onUndo={onUndo}
        onRedo={onRedo}
        canUndo={canUndo}
        canRedo={canRedo}
      />
      <FormattingToolbar {...formattingProps} />
    </header>
  )
}

export default memo(TopEditingToolbar)
