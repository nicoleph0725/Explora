import { BackIcon, EditIcon, ExportIcon, RedoIcon, UndoIcon, ViewJournalIcon } from '../../ui/icons'

const SAVE_STATUS_LABEL = { saving: 'Saving…', error: 'Not saved, retrying on next edit', saved: 'All changes saved' }
const SAVE_STATUS_DOT = { saving: 'bg-amber-500 animate-ping', error: 'bg-red-500', saved: 'bg-emerald-600' }

function HistoryButton({ onClick, enabled, title, label, Icon }) {
  return (
    <button
      onClick={onClick}
      disabled={!enabled}
      className={`h-7 px-2.5 rounded-md text-xs font-semibold flex items-center gap-1 transition-all ${
        enabled
          ? 'hover:bg-parchment hover:text-maroon text-stone-700 cursor-pointer shadow-2xs active:scale-95'
          : 'opacity-40 text-stone-400 cursor-not-allowed'
      }`}
      title={title}
    >
      <Icon size={14} weight="bold" />
      <span className="hidden sm:inline">{label}</span>
    </button>
  )
}

function EditableTitle({ title, setTitle, isEditing, setIsEditing }) {
  if (isEditing) {
    return (
      <input
        type="text"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        onBlur={() => setIsEditing(false)}
        onKeyDown={(e) => e.key === 'Enter' && setIsEditing(false)}
        autoFocus
        className="font-serif font-bold text-sm text-maroon bg-white border border-gold px-2 py-0.5 rounded outline-none"
      />
    )
  }
  return (
    <button
      onClick={() => setIsEditing(true)}
      className="group flex items-center gap-1.5 font-serif font-bold text-sm text-maroon hover:text-maroon-dark cursor-pointer px-1 py-0.5 rounded hover:bg-beige-medium/60"
      title="Click to rename"
    >
      <span>{title}</span>
      <EditIcon size={13} className="text-stone-400 group-hover:text-stone-700" />
    </button>
  )
}

/** Top row of the editor: back, title, undo/redo, save status, view and export */
export default function EditorHeader({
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
}) {
  return (
    <div className="px-4 py-2 flex items-center justify-between border-b border-beige-dark/60 bg-parchment">
      <div className="flex items-center gap-3">
        <button
          onClick={onBack}
          className="px-3 py-1.5 rounded-lg bg-beige-medium hover:bg-beige-dark text-maroon-dark font-semibold text-xs transition-all flex items-center gap-1.5 cursor-pointer shadow-2xs"
        >
          <BackIcon size={14} weight="bold" />
          <span>Back to Journals</span>
        </button>

        <div className="h-4 w-px bg-beige-dark"></div>

        <div className="flex items-center gap-2">
          <span className="font-serif font-bold text-maroon-dark text-base tracking-tight">Explora Scrapbook</span>
          <span className="text-stone-400">/</span>
          <EditableTitle
            title={scrapbookTitle}
            setTitle={setScrapbookTitle}
            isEditing={isEditingTitle}
            setIsEditing={setIsEditingTitle}
          />
        </div>

        <div className="h-4 w-px bg-beige-dark hidden sm:block"></div>

        <div className="flex items-center gap-1 bg-beige-medium/60 p-0.5 rounded-lg border border-beige-dark shadow-2xs">
          <HistoryButton onClick={onUndo} enabled={canUndo} title="Undo (Ctrl+Z)" label="Undo" Icon={UndoIcon} />
          <HistoryButton
            onClick={onRedo}
            enabled={canRedo}
            title="Redo (Ctrl+Y or Ctrl+Shift+Z)"
            label="Redo"
            Icon={RedoIcon}
          />
        </div>
      </div>

      <div className="flex items-center gap-3">
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-beige-medium text-[11px] font-mono text-stone-600 shadow-2xs">
          <span className={`w-2 h-2 rounded-full ${SAVE_STATUS_DOT[saveStatus]}`}></span>
          <span>{coverNotice || SAVE_STATUS_LABEL[saveStatus]}</span>
        </div>

        {onViewJournal && (
          <button
            type="button"
            onClick={onViewJournal}
            aria-label="View journal"
            className="px-3 py-1.5 rounded-md bg-beige-medium hover:bg-beige-dark text-maroon-dark border border-beige-dark text-xs font-bold transition-all shadow-2xs cursor-pointer flex items-center gap-1.5"
          >
            <ViewJournalIcon size={15} weight="duotone" />
            <span className="hidden sm:inline">View Journal</span>
          </button>
        )}

        <button
          onClick={() => alert('Exporting your travel scrapbook to high-res album PDF!')}
          className="px-3 py-1.5 rounded-md bg-maroon hover:bg-maroon-dark text-white text-xs font-bold transition-all shadow-xs cursor-pointer flex items-center gap-1.5"
        >
          <ExportIcon size={15} weight="bold" />
          <span className="hidden sm:inline">Export Album</span>
        </button>
      </div>
    </div>
  )
}
