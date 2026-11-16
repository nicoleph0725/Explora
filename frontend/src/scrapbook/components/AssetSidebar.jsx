import { memo } from 'react'
import {
  CollapseSidebarIcon,
  ExpandSidebarIcon,
  NoteIcon,
  PhotosTabIcon,
  StickerIcon,
  TapeIcon,
} from '../../ui/icons'
import NotesPanel from './sidebar/NotesPanel'
import PhotosPanel from './sidebar/PhotosPanel'
import StickersPanel from './sidebar/StickersPanel'
import TapesPanel from './sidebar/TapesPanel'

const TABS = [
  { id: 'photos', label: 'Media', Icon: PhotosTabIcon, Panel: PhotosPanel },
  { id: 'stickers', label: 'Stickers', Icon: StickerIcon, Panel: StickersPanel },
  { id: 'tapes', label: 'Tapes', Icon: TapeIcon, Panel: TapesPanel },
  { id: 'ephemera', label: 'Notes', Icon: NoteIcon, Panel: NotesPanel },
]

/**
 * Left sidebar of scrapbook elements. Each tab is its own panel component;
 * every panel receives all `panelProps` (addElementToPage, upload state, ...).
 */
function AssetSidebar({ isSidebarOpen, setIsSidebarOpen, activeSidebarTab, setActiveSidebarTab, ...panelProps }) {
  const activeTab = TABS.find((t) => t.id === activeSidebarTab) || TABS[0]
  const { Panel } = activeTab

  return (
    <aside
      className={`transition-all duration-300 ease-in-out bg-beige-light border-r border-beige-dark flex flex-col z-20 shrink-0 ${
        isSidebarOpen ? 'w-80' : 'w-12'
      }`}
    >
      {/* Sidebar Toggle Header */}
      <div className="p-2 border-b border-beige-dark flex items-center justify-between bg-parchment">
        {isSidebarOpen && (
          <span className="font-serif font-bold text-xs uppercase tracking-wider text-maroon-dark pl-2">Scrapbook Elements</span>
        )}
        <button
          onClick={() => setIsSidebarOpen(!isSidebarOpen)}
          className="w-8 h-8 rounded-md bg-beige-medium hover:bg-beige-dark text-maroon flex items-center justify-center transition-colors cursor-pointer ml-auto"
          title={isSidebarOpen ? 'Collapse Sidebar' : 'Expand Sidebar'}
        >
          {isSidebarOpen ? <CollapseSidebarIcon size={16} /> : <ExpandSidebarIcon size={16} />}
        </button>
      </div>

      {isSidebarOpen ? (
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Category Tabs */}
          <div className="grid grid-cols-4 p-2 gap-1 bg-beige-medium/50 border-b border-beige-dark text-center">
            {TABS.map(({ id, label, Icon }) => (
              <button
                key={id}
                onClick={() => setActiveSidebarTab(id)}
                className={`py-1.5 px-1 rounded-md text-xs font-semibold flex flex-col items-center gap-0.5 transition-all cursor-pointer ${
                  activeTab.id === id
                    ? 'bg-parchment text-maroon shadow-xs border border-beige-dark font-bold'
                    : 'text-stone-600 hover:text-maroon hover:bg-beige-light'
                }`}
              >
                <Icon size={16} weight="duotone" />
                <span className="text-[10px]">{label}</span>
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-4">
            <Panel {...panelProps} />
          </div>
        </div>
      ) : (
        // Collapsed Icons Bar
        <div className="flex-1 flex flex-col items-center py-4 gap-4">
          {TABS.map(({ id, label, Icon }) => (
            <button
              key={id}
              onClick={() => {
                setIsSidebarOpen(true)
                setActiveSidebarTab(id)
              }}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-stone-600 hover:text-maroon hover:bg-beige-medium transition-colors cursor-pointer"
              title={`Open ${label}`}
            >
              <Icon size={17} weight="duotone" />
            </button>
          ))}
        </div>
      )}
    </aside>
  )
}

export default memo(AssetSidebar)

