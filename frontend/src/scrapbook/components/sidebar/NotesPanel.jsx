import ElementContent from '../../elements/ElementContent'
import { EPHEMERA_TEMPLATES } from '../../scrapbookData'

function toNewEphemeraElement(eph) {
  const next = { ...eph }
  delete next.id
  delete next.name
  return {
    ...next,
    width: eph.width || (eph.type === 'wax-seal' ? 64 : 220),
    height: eph.height,
  }
}

export default function NotesPanel({ addElementToPage }) {
  return (
    <div className="space-y-3">
      <div className="text-[11px] font-mono text-stone-500 uppercase tracking-wider">
        Paper Ephemera, Tags & Notes
      </div>
      <div className="space-y-2.5">
        {EPHEMERA_TEMPLATES.map((eph) => (
          <button
            key={eph.id}
            type="button"
            onClick={() =>
              addElementToPage({
                ...toNewEphemeraElement(eph),
                rotation: Math.floor(Math.random() * 6) - 3,
              })
            }
            className="w-full text-left p-2.5 rounded-lg bg-parchment border border-beige-dark hover:border-maroon shadow-2xs cursor-pointer transition-all hover:scale-102 hover:shadow-md flex flex-col gap-1.5"
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono font-bold text-stone-600 uppercase">
                {eph.name}
              </span>
              <span className="text-[9px] font-mono text-terracotta">Add</span>
            </div>
            <div
              style={{
                height: eph.type === 'luggage-tag' ? 120 : eph.type === 'wax-seal' ? 56 : 76,
                width: eph.type === 'wax-seal' ? 56 : '100%',
              }}
              className="pointer-events-none mx-auto overflow-hidden flex items-center justify-center"
            >
              <ElementContent
                el={{
                  ...eph,
                  width: eph.type === 'wax-seal' ? 56 : 220,
                  height: eph.type === 'wax-seal' ? 56 : 76,
                }}
                editable={false}
              />
            </div>
          </button>
        ))}
      </div>
    </div>
  )
}
