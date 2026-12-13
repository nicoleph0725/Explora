/** The faint dotted "workbench" background behind the editor canvas and the journal viewer */
export default function WorkbenchTexture() {
  return (
    <div
      aria-hidden="true"
      className="absolute inset-0 opacity-15 pointer-events-none"
      style={{
        backgroundImage: 'radial-gradient(#C5A880 1px, transparent 1px)',
        backgroundSize: '28px 28px',
      }}
    />
  )
}
