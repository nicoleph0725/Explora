/**
 * Washi tape pattern recipes for all 10 colourways and legacy saved tapes.
 */
export function getTapePatternStyle(el = {}) {
  const pattern = el.pattern || 'solid'
  const baseColor = el.color || 'rgba(217, 107, 67, 0.75)'
  const accent = el.accent || 'rgba(181, 79, 43, 0.45)'

  switch (pattern) {
    case 'stripe':
    case 'stripes-terracotta':
      return {
        backgroundColor: baseColor,
        backgroundImage: `repeating-linear-gradient(
          -45deg,
          transparent 0 7px,
          ${accent} 7px 13px
        )`,
        mixBlendMode: 'multiply',
      }

    case 'gingham':
      return {
        backgroundColor: baseColor,
        backgroundImage: `
          repeating-linear-gradient(0deg, transparent 0 8px, ${accent} 8px 16px),
          repeating-linear-gradient(90deg, transparent 0 8px, ${accent} 8px 16px)
        `,
        mixBlendMode: 'multiply',
      }

    case 'grid':
    case 'grid-sage':
    case 'archival-grid':
      return {
        backgroundColor: baseColor,
        backgroundImage: `
          linear-gradient(to right, ${accent} 1px, transparent 1px),
          linear-gradient(to bottom, ${accent} 1px, transparent 1px)
        `,
        backgroundSize: '10px 10px',
      }

    case 'polka':
    case 'dots-gold':
    case 'gold-dot':
      return {
        backgroundColor: baseColor,
        backgroundImage: `
          radial-gradient(${accent} 2px, transparent 2.5px),
          radial-gradient(${accent} 2px, transparent 2.5px)
        `,
        backgroundSize: '16px 16px',
        backgroundPosition: '0 0, 8px 8px',
      }

    case 'kraft':
    case 'craft':
      return {
        backgroundColor: baseColor,
        backgroundImage: `
          repeating-linear-gradient(12deg, transparent 0 3px, rgba(166, 139, 99, 0.14) 3px 4px),
          repeating-linear-gradient(-18deg, transparent 0 5px, rgba(114, 47, 55, 0.06) 5px 6px)
        `,
      }

    case 'airmail':
      return {
        backgroundColor: '#FAF6F0',
        backgroundImage: `repeating-linear-gradient(
          -45deg,
          #722F37 0 9px,
          #FAF6F0 9px 15px,
          #2C4A5E 15px 24px,
          #FAF6F0 24px 30px
        )`,
      }

    case 'vellum':
      return {
        backgroundColor: baseColor,
        backgroundImage: `linear-gradient(to right, ${accent} 55%, transparent 45%)`,
        backgroundPosition: 'center',
        backgroundSize: '10px 1.5px',
        backgroundRepeat: 'repeat-x',
      }

    case 'solid':
    case 'plain-maroon':
    default:
      return {
        backgroundColor: baseColor,
        backgroundImage: `repeating-linear-gradient(
          45deg,
          transparent 0 10px,
          rgba(255, 255, 255, 0.08) 10px 20px
        )`,
        mixBlendMode: 'multiply',
      }
  }
}
