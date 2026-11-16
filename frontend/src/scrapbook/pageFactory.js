/** Factories for new pages (ids are client-side only; the backend assigns real ones). */

const uid = (prefix) => `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`

/** A blank page with a chapter title, used by "add page" */
export function createPage(pageNumber) {
  return {
    id: uid('page'),
    pageNumber,
    title: `Page ${pageNumber}`,
    bgColor: '#FAF6F0',
    bgPattern: 'plain',
    elements: [
      {
        id: uid('el'),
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

/** First page of a journal that has none yet */
export function createWelcomePage(title = 'My Travel Journal') {
  return {
    id: uid('page'),
    pageNumber: 1,
    title: 'My First Page',
    bgColor: '#FAF6F0',
    bgPattern: 'dots',
    elements: [
      {
        id: 'el-welcome-title',
        type: 'text',
        x: 200,
        y: 80,
        width: 360,
        text: title,
        fontFamily: 'Playfair Display',
        fontSize: 32,
        fontWeight: 'bold',
        color: '#722F37',
        textAlign: 'center',
        rotation: 0,
        zIndex: 1,
      },
      {
        id: 'el-welcome-note',
        type: 'text',
        x: 180,
        y: 160,
        width: 400,
        text: 'Click items from the left sidebar to add photos, stickers, and notes! Drag them anywhere on the page.',
        fontFamily: 'Caveat',
        fontSize: 22,
        color: '#555',
        textAlign: 'center',
        rotation: 0,
        zIndex: 2,
      },
    ],
  }
}
