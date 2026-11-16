import EditableText from './EditableText'

export default function AirmailCardElement({ el, editable, onUpdate }) {
  const header = el.header ?? 'PAR AVION • BY AIR MAIL'
  const text = el.text ?? 'Postcard from abroad —\nThe evening breeze along the river was unforgettable.'

  return (
    <div className="airmail-border p-2 rounded-sm shadow-md w-full h-full select-none flex">
      <div className="bg-parchment w-full h-full p-3 flex flex-col justify-between border border-beige-dark relative">
        <div className="flex items-start justify-between gap-2 border-b border-dashed border-beige-deep pb-1.5">
          <div>
            <EditableText
              value={header}
              editable={editable}
              onChange={(val) => onUpdate?.({ header: val })}
              className="font-mono text-[9px] font-bold tracking-widest uppercase text-stamp-blue"
            />
            <div className="font-serif text-[10px] italic text-maroon">Carte Postale • Souvenir</div>
          </div>
          <div className="w-8 h-9 border border-dashed border-gold-dark flex items-center justify-center text-[7px] font-mono text-stone-400 text-center leading-none shrink-0">
            AFFIX
            <br />
            STAMP
          </div>
        </div>

        <EditableText
          value={text}
          editable={editable}
          onChange={(val) => onUpdate?.({ text: val })}
          className="font-handwriting text-lg text-maroon-dark leading-snug pt-1.5 flex-1"
        />
      </div>
    </div>
  )
}
