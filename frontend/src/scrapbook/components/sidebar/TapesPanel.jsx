import { TAPE_TEMPLATES } from '../../scrapbookData'
import { getTapePatternStyle } from '../../utils/tapePatterns'
import { randomTilt } from '../../utils/randomTilt'
import SectionLabel from './SectionLabel'

export default function TapesPanel({ addElementToPage }) {
  const addTape = (tape) =>
    addElementToPage({
      type: 'tape',
      tapeId: tape.id,
      pattern: tape.pattern,
      color: tape.color,
      accent: tape.accent,
      width: 150,
      height: 28,
      rotation: randomTilt(3),
    })

  return (
    <div className="space-y-3">
      <SectionLabel>Washi Tape Strips (10 Colourways)</SectionLabel>
      <div className="space-y-2">
        {TAPE_TEMPLATES.map((tape) => (
          <button
            key={tape.id}
            type="button"
            onClick={() => addTape(tape)}
            className="w-full text-left p-2.5 rounded-lg bg-parchment border border-beige-dark hover:border-gold cursor-pointer transition-all hover:scale-102 flex flex-col gap-1.5 shadow-2xs"
          >
            <div className="w-full flex justify-between items-center text-[10px] font-sans font-medium text-stone-600">
              <span>{tape.name}</span>
              <span className="text-[9px] font-mono text-terracotta">Click to add</span>
            </div>
            <div style={getTapePatternStyle(tape)} className="w-full h-6 washi-tape-serrated" />
          </button>
        ))}
      </div>
    </div>
  )
}
