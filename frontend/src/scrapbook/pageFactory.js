/** Factories for new pages (ids are client-side only; the backend assigns real ones). */

export const newId = (prefix) => `${prefix}-${crypto.randomUUID()}`

/** A blank page with a chapter title, used by "add page" */
export function createPage(pageNumber) {
  return {
    id: newId('page'),
    pageNumber,
    title: `Page ${pageNumber}`,
    bgColor: '#FAF6F0',
    bgPattern: 'plain',
    elements: [
      {
        id: newId('el'),
        type: 'text',
        x: 200,
        y: 40,
        width: 360,
        text: `Page ${pageNumber}: New Chapter`,
        fontFamily: 'Playfair Display',
        fontSize: 26,
        fontWeight: 'bold',
        color: '#722F37',
        textAlign: 'center',
        rotation: 0,
        zIndex: 1,
      },
    ],
  }
}

/** Page numbers follow array order, so renumber after inserting or removing a page */
export const renumberPages = (pages) => pages.map((p, idx) => ({ ...p, pageNumber: idx + 1 }))
