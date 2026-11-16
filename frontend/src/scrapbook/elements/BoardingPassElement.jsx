import EditableText from './EditableText'

const BARCODE_BARS = [2, 1, 3, 1, 2, 1, 1, 3, 2, 1, 2, 3, 1, 1, 2, 1, 3, 1, 2]

export default function BoardingPassElement({ el, editable, onUpdate }) {
  const headerColor = el.headerColor || el.color || '#722F37'
  const bg = el.bgColor || '#FAF6F0'
  const route = el.route ?? 'PVG → NRT'
  const flight = el.flight ?? 'FLIGHT EX-204'
  const details = el.details ?? el.text ?? '24 JUL • GATE 14 • SEAT 4A'

  return (
    <div
      style={{ backgroundColor: bg }}
      className="boarding-pass-notches rounded-md shadow-md border border-beige-dark overflow-hidden flex flex-col select-none w-full h-full"
    >
      {/* Top Header Band */}
      <div
        style={{ backgroundColor: headerColor }}
        className="px-3.5 py-1 text-parchment flex items-center justify-between font-mono text-[9px] tracking-widest uppercase font-bold"
      >
        <span>BOARDING PASS • PAR AVION</span>
        <EditableText
          value={flight}
          editable={editable}
          onChange={(val) => onUpdate?.({ flight: val })}
          className="text-gold font-bold"
        />
      </div>

      {/* Main Pass + Perforated Stub */}
      <div className="flex-1 flex items-stretch px-3.5 py-2 gap-2.5">
        <div className="flex-1 flex flex-col justify-between min-w-0">
          <div>
            <div className="font-mono text-[8px] uppercase tracking-wider text-stone-500">ROUTE / CARRIER</div>
            <EditableText
              value={route}
              editable={editable}
              onChange={(val) => onUpdate?.({ route: val })}
              style={{ color: headerColor }}
              className="font-serif text-lg font-bold tracking-tight leading-tight truncate"
            />
          </div>

          <EditableText
            value={details}
            editable={editable}
            onChange={(val) => onUpdate?.({ details: val, text: val })}
            className="font-mono text-[10px] font-bold text-stone-700 tracking-wide truncate"
          />
        </div>

        {/* Dashed Stub Divider + SVG Barcode */}
        <div className="pl-2.5 border-l-2 border-dashed border-beige-deep flex flex-col items-center justify-between shrink-0">
          <span className="font-mono text-[7px] tracking-widest uppercase text-stone-500">STUB</span>
          <svg viewBox="0 0 46 36" className="w-10 h-8 pointer-events-none" aria-hidden="true">
            {BARCODE_BARS.reduce(
              (acc, w, idx) => {
                const bar = (
                  <rect
                    key={idx}
                    x={acc.x}
                    y="2"
                    width={w}
                    height="32"
                    fill="#292524"
                  />
                )
                acc.nodes.push(bar)
                acc.x += w + 1.2
                return acc
              },
              { x: 1, nodes: [] }
            ).nodes}
          </svg>
          <span className="font-mono text-[7px] text-stone-500">8924-A</span>
        </div>
      </div>
    </div>
  )
}
