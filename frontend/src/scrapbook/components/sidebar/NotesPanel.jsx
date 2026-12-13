import ElementContent from '../../elements/ElementContent'
import { EPHEMERA_TEMPLATES } from '../../scrapbookData'
import { randomTilt } from '../../utils/randomTilt'
import SectionLabel from './SectionLabel'
import { templateToElement } from './templateToElement'

const isSeal = (eph) => eph.type === 'wax-seal'

export default function NotesPanel({ addElementToPage }) {
  const addNote = (eph) =>
    addElementToPage({
      ...templateToElement(eph),
      width: eph.width || (isSeal(eph) ? 64 : 220),
      rotation: randomTilt(3),
    })

  return (
    <div className="space-y-3">
      <SectionLabel>Paper Ephemera, Tags & Notes</SectionLabel>
      <div className="space-y-2.5">
        {EPHEMERA_TEMPLATES.map((eph) => (
          <button
            key={eph.id}
            type="button"
            onClick={() => addNote(eph)}
            className="w-full text-left p-2.5 rounded-lg bg-parchment border border-beige-dark hover:border-maroon shadow-2xs cursor-pointer transition-all hover:scale-102 hover:shadow-md flex flex-col gap-1.5"
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono font-bold text-stone-600 uppercase">{eph.name}</span>
              <span className="text-[9px] font-mono text-terracotta">Add</span>
            </div>
            <div
              style={{
                height: eph.type === 'luggage-tag' ? 120 : isSeal(eph) ? 56 : 76,
                width: isSeal(eph) ? 56 : '100%',
              }}
              className="pointer-events-none mx-auto overflow-hidden flex items-center justify-center"
            >
              <ElementContent
                el={{ ...eph, width: isSeal(eph) ? 56 : 220, height: isSeal(eph) ? 56 : 76 }}
                editable={false}
              />
            </div>
          </button>
        ))}
      </div>
    </div>
  )
}
