import { TAPE_TEMPLATES } from '../../scrapbookData'
import { getTapePatternStyle } from '../../utils/tapePatterns'

export default function TapesPanel({ addElementToPage }) {
  return (
    <div className="space-y-3">
      <div className="text-[11px] font-mono text-stone-500 uppercase tracking-wider">
        Washi Tape Strips (10 Colourways)
      </div>
      <div className="space-y-2">
        {TAPE_TEMPLATES.map((tape) => (
          <div
            key={tape.id}
            onClick={() =>
              addElementToPage({
                type: 'tape',
                tapeId: tape.id,
                pattern: tape.pattern,
                color: tape.color,
                accent: tape.accent,
                width: 150,
                height: 28,
                rotation: Math.floor(Math.random() * 6) - 3,
              })
            }
            className="p-2.5 rounded-lg bg-parchment border border-beige-dark hover:border-gold cursor-pointer transition-all hover:scale-102 flex flex-col gap-1.5 shadow-2xs"
          >
            <div className="flex justify-between items-center text-[10px] font-sans font-medium text-stone-600">
              <span>{tape.name}</span>
              <span className="text-[9px] font-mono text-terracotta">Click to add</span>
            </div>
            <div
              style={getTapePatternStyle(tape)}
              className="w-full h-6 washi-tape-serrated"
            />
          </div>
        ))}
      </div>
    </div>
  )
}
