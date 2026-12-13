import {
  AlignCenterIcon,
  AlignLeftIcon,
  AlignRightIcon,
  DeleteIcon,
  LayerDownIcon,
  LayerUpIcon,
  PaletteIcon,
  PlusIcon,
  RedoIcon,
  UndoIcon,
  ZoomIcon,
} from '../../ui/icons'
import MediaActions from './MediaActions'

const FONTS = [
  { value: 'Playfair Display', label: 'Playfair Display (Serif)' },
  { value: 'Caveat', label: 'Caveat (Handwriting)' },
  { value: 'Courier Prime', label: 'Courier Prime (Typewriter)' },
  { value: 'Inter', label: 'Inter (Sans Clean)' },
]
const DEFAULT_FONT_SIZE = 22
const MIN_FONT_SIZE = 12
const MAX_FONT_SIZE = 72

const ALIGNMENTS = [
  { align: 'left', Icon: AlignLeftIcon },
  { align: 'center', Icon: AlignCenterIcon },
  { align: 'right', Icon: AlignRightIcon },
]

const TEXT_COLORS = [
  { name: 'Maroon', val: '#722F37' },
  { name: 'Terracotta', val: '#D96B43' },
  { name: 'Sage', val: '#587B66' },
  { name: 'Stamp Blue', val: '#2C4A5E' },
  { name: 'Gold', val: '#A68B63' },
  { name: 'Charcoal', val: '#292524' },
]

const PAPER_COLORS = [
  { name: 'Warm Cream', val: '#FAF6F0' },
  { name: 'Parchment', val: '#FDFBF7' },
  { name: 'Sage Tint', val: '#E8EFEA' },
  { name: 'Kraft Vintage', val: '#F2EAE1' },
  { name: 'Rose Tint', val: '#F9ECEB' },
]

const PATTERNS = [
  { value: 'plain', label: 'Texture: Plain' },
  { value: 'dots', label: 'Texture: Dot Grid' },
  { value: 'lines', label: 'Texture: Lined Paper' },
  { value: 'grid', label: 'Texture: Vintage Grid' },
]

const ZOOM_LEVELS = [75, 90, 100, 115]

const NEW_TEXT_BOX = {
  type: 'text',
  text: 'Write your memory here...',
  fontFamily: 'Caveat',
  fontSize: 24,
  color: '#4A1B21',
  textAlign: 'left',
  width: 280,
}

const ROTATION_STEP = 15

/** Rotate by `delta` degrees, keeping the result in the range [-180, 180) */
const rotateBy = (rotation = 0, delta) => ((((rotation + delta) % 360) + 540) % 360) - 180

const GROUP = 'flex items-center gap-1.5 shrink-0 pr-3 border-r border-beige-dark'
const GROUP_LABEL = 'text-[10px] font-mono text-stone-500 uppercase tracking-wider'
const SMALL_ICON_BUTTON =
  'w-6 h-6 flex items-center justify-center text-stone-600 hover:text-maroon hover:bg-beige-medium rounded cursor-pointer'
const LAYER_BUTTON =
  'h-8 w-8 rounded-md bg-parchment hover:bg-beige-medium border border-beige-dark text-stone-700 flex items-center justify-center cursor-pointer shadow-2xs'

function ToggleButton({ active, onClick, title, className, children }) {
  return (
    <button
      onClick={onClick}
      className={`w-8 h-8 rounded-md flex items-center justify-center font-serif text-xs border transition-all cursor-pointer ${className} ${
        active ? 'bg-maroon text-white border-maroon-dark' : 'bg-parchment text-stone-700 border-beige-dark hover:bg-beige-medium'
      }`}
      title={title}
    >
      {children}
    </button>
  )
}

function TextControls({ selectedElement, updateSelectedElement }) {
  const fontSize = selectedElement?.fontSize || DEFAULT_FONT_SIZE
  const isBold = selectedElement?.fontWeight === 'bold'
  const isItalic = selectedElement?.fontStyle === 'italic'
  const textAlign = selectedElement?.textAlign || 'left'

  return (
    <>
      <div className={GROUP}>
        <span className={`${GROUP_LABEL} hidden md:inline`}>Font</span>

        <select
          value={selectedElement?.fontFamily || 'Playfair Display'}
          onChange={(e) => updateSelectedElement({ fontFamily: e.target.value })}
          className="h-8 px-2 rounded-md bg-parchment border border-beige-dark text-xs font-medium text-stone-800 focus:outline-none focus:border-maroon cursor-pointer shadow-2xs"
        >
          {FONTS.map((f) => (
            <option key={f.value} value={f.value}>
              {f.label}
            </option>
          ))}
        </select>

        <div className="flex items-center bg-parchment rounded-md border border-beige-dark shadow-2xs h-8 px-1">
          <button
            onClick={() => updateSelectedElement({ fontSize: Math.max(MIN_FONT_SIZE, fontSize - 2) })}
            className={`${SMALL_ICON_BUTTON} text-xs font-bold`}
            title="Decrease font size"
          >
            -
          </button>
          <span className="text-xs font-mono px-1.5 text-stone-700 min-w-[28px] text-center">{fontSize}px</span>
          <button
            onClick={() => updateSelectedElement({ fontSize: Math.min(MAX_FONT_SIZE, fontSize + 2) })}
            className={`${SMALL_ICON_BUTTON} text-xs font-bold`}
            title="Increase font size"
          >
            +
          </button>
        </div>

        <ToggleButton
          active={isBold}
          onClick={() => updateSelectedElement({ fontWeight: isBold ? 'normal' : 'bold' })}
          title="Bold"
          className="font-bold"
        >
          B
        </ToggleButton>
        <ToggleButton
          active={isItalic}
          onClick={() => updateSelectedElement({ fontStyle: isItalic ? 'normal' : 'italic' })}
          title="Italic"
          className="italic"
        >
          I
        </ToggleButton>

        <div className="flex items-center bg-parchment rounded-md border border-beige-dark shadow-2xs h-8 p-0.5">
          {ALIGNMENTS.map(({ align, Icon }) => (
            <button
              key={align}
              onClick={() => updateSelectedElement({ textAlign: align })}
              className={`px-2 h-full rounded flex items-center justify-center cursor-pointer ${
                textAlign === align ? 'bg-maroon text-white font-bold' : 'text-stone-600 hover:bg-beige-medium'
              }`}
              title={`Align ${align}`}
            >
              <Icon size={14} weight="bold" />
            </button>
          ))}
        </div>
      </div>

      <div className={GROUP}>
        <span className={`${GROUP_LABEL} hidden lg:inline`}>Color</span>
        <div className="flex items-center gap-1">
          {TEXT_COLORS.map((c) => (
            <button
              key={c.val}
              onClick={() => updateSelectedElement({ color: c.val })}
              style={{ backgroundColor: c.val }}
              className={`w-6 h-6 rounded-full border cursor-pointer transition-transform hover:scale-110 shadow-2xs ${
                selectedElement?.color === c.val ? 'ring-2 ring-maroon ring-offset-1 scale-110' : 'border-stone-400/40'
              }`}
              title={c.name}
            />
          ))}

          <label
            className="w-6 h-6 rounded-full border border-dashed border-stone-400 flex items-center justify-center cursor-pointer bg-white text-maroon hover:border-maroon"
            title="Custom Color Picker"
          >
            <PaletteIcon size={13} weight="bold" />
            <input
              type="color"
              value={selectedElement?.color || '#722F37'}
              onChange={(e) => updateSelectedElement({ color: e.target.value })}
              className="sr-only"
            />
          </label>
        </div>
      </div>
    </>
  )
}

function PaperControls({ activePage, onUpdatePage }) {
  return (
    <div className={GROUP}>
      <span className={`${GROUP_LABEL} hidden lg:inline`}>Paper</span>

      <div className="flex items-center gap-1">
        {PAPER_COLORS.map((bg) => (
          <button
            key={bg.val}
            onClick={() => onUpdatePage({ bgColor: bg.val })}
            style={{ backgroundColor: bg.val }}
            className={`w-6 h-6 rounded-md border cursor-pointer transition-transform hover:scale-110 shadow-2xs ${
              activePage?.bgColor === bg.val ? 'ring-2 ring-maroon ring-offset-1 scale-105 border-maroon' : 'border-stone-300'
            }`}
            title={`Background: ${bg.name}`}
          />
        ))}
      </div>

      <select
        value={activePage?.bgPattern || 'plain'}
        onChange={(e) => onUpdatePage({ bgPattern: e.target.value })}
        className="h-8 px-2 rounded-md bg-parchment border border-beige-dark text-xs font-mono text-stone-700 cursor-pointer shadow-2xs"
      >
        {PATTERNS.map((p) => (
          <option key={p.value} value={p.value}>
            {p.label}
          </option>
        ))}
      </select>
    </div>
  )
}

function SelectionControls({
  selectedElement,
  updateSelectedElement,
  deleteSelectedElement,
  changeLayer,
  onSetCover,
  onChooseThumbnail,
}) {
  const rotation = selectedElement.rotation || 0
  return (
    <>
      <div className="flex items-center bg-parchment rounded-md border border-beige-dark shadow-2xs h-8 px-1">
        <span className="text-[10px] font-mono text-stone-500 uppercase px-1 hidden xl:inline">Rot</span>
        <button
          onClick={() => updateSelectedElement({ rotation: rotateBy(rotation, -ROTATION_STEP) })}
          className={SMALL_ICON_BUTTON}
          title={`Rotate -${ROTATION_STEP}°`}
        >
          <UndoIcon size={13} weight="bold" />
        </button>
        <button
          onClick={() => updateSelectedElement({ rotation: 0 })}
          className="text-xs font-mono px-1 text-maroon hover:text-maroon-dark font-bold min-w-[28px] text-center cursor-pointer hover:bg-beige-medium rounded"
          title="Click to reset rotation to 0°"
        >
          {Math.round(rotation)}°
        </button>
        <button
          onClick={() => updateSelectedElement({ rotation: rotateBy(rotation, ROTATION_STEP) })}
          className={SMALL_ICON_BUTTON}
          title={`Rotate +${ROTATION_STEP}°`}
        >
          <RedoIcon size={13} weight="bold" />
        </button>
      </div>

      <MediaActions element={selectedElement} onSetCover={onSetCover} onChooseThumbnail={onChooseThumbnail} />

      <button onClick={() => changeLayer('up')} className={LAYER_BUTTON} title="Bring Forward">
        <LayerUpIcon size={14} weight="bold" />
      </button>
      <button onClick={() => changeLayer('down')} className={LAYER_BUTTON} title="Send Backward">
        <LayerDownIcon size={14} weight="bold" />
      </button>
      <button
        onClick={deleteSelectedElement}
        className="h-8 px-2.5 rounded-md bg-red-50 hover:bg-red-100 border border-red-200 text-xs font-semibold text-red-700 flex items-center gap-1 cursor-pointer shadow-2xs"
        title="Delete element"
      >
        <DeleteIcon size={14} weight="bold" />
        <span className="hidden sm:inline">Delete</span>
      </button>
    </>
  )
}

/** Second row of the editor: text styling, page paper, insert, selection and zoom */
export default function FormattingToolbar({
  selectedElement,
  updateSelectedElement,
  deleteSelectedElement,
  changeLayer,
  activePage,
  onUpdatePage,
  addElementToPage,
  zoomLevel,
  setZoomLevel,
  onSetCover,
  onChooseThumbnail,
}) {
  return (
    <div className="px-4 py-2 flex items-center justify-between gap-3 overflow-x-auto scrollbar-none bg-beige-light">
      <TextControls selectedElement={selectedElement} updateSelectedElement={updateSelectedElement} />
      <PaperControls activePage={activePage} onUpdatePage={onUpdatePage} />

      <div className="flex items-center gap-1.5 shrink-0">
        <button
          onClick={() => addElementToPage(NEW_TEXT_BOX)}
          className="h-8 px-3 rounded-md bg-parchment hover:bg-beige-medium border border-beige-dark text-xs font-semibold text-maroon flex items-center gap-1 cursor-pointer shadow-2xs"
          title="Add text box"
        >
          <PlusIcon size={12} weight="bold" />
          <span>Text</span>
        </button>

        {selectedElement && (
          <SelectionControls
            selectedElement={selectedElement}
            updateSelectedElement={updateSelectedElement}
            deleteSelectedElement={deleteSelectedElement}
            changeLayer={changeLayer}
            onSetCover={onSetCover}
            onChooseThumbnail={onChooseThumbnail}
          />
        )}

        <div className="flex items-center bg-parchment rounded-md border border-beige-dark px-2 h-8 shadow-2xs">
          <ZoomIcon size={14} weight="bold" className="text-stone-600 mr-1" />
          <select
            value={zoomLevel}
            onChange={(e) => setZoomLevel(Number(e.target.value))}
            className="text-xs font-mono bg-transparent text-stone-700 outline-none cursor-pointer"
          >
            {ZOOM_LEVELS.map((z) => (
              <option key={z} value={z}>
                {z}%
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  )
}
