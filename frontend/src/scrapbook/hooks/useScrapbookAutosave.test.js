/**
 * Autosave debouncer benchmark.
 *
 * Replays a scripted editing session through useScrapbookAutosave and counts
 * how many backend writes are sent, versus how many would be sent with no
 * debouncing (one write per state change).
 *
 * The event rates mirror the real editor:
 *  - drag / resize / rotate call setPages once per animation frame (~16ms,
 *    see useElementTransform.js)
 *  - typing / colour-picker updates fire on every input event
 *  - discrete actions (add page, add sticker, delete) are single updates
 *
 * Run:  npm run bench:autosave
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'

const NEW_JOURNAL_ID = '22222222-2222-4222-8222-222222222222'

vi.mock('../../api', () => ({
  saveJournalPages: vi.fn(() => Promise.resolve({})),
  createJournal: vi.fn(() => Promise.resolve({ id: NEW_JOURNAL_ID })),
  isUUID: (id) => typeof id === 'string' && /^[0-9a-f-]{36}$/.test(id),
  setCachedJournal: vi.fn(),
  writeDraft: vi.fn(),
  clearDraft: vi.fn(),
}))

import { saveJournalPages, createJournal, setCachedJournal, writeDraft, clearDraft } from '../../api'
import { useScrapbookAutosave, autosaveStats, AUTOSAVE_DEBOUNCE_MS } from './useScrapbookAutosave'

const JOURNAL_ID = '11111111-1111-1111-1111-111111111111'
const FRAME_MS = 16 // one requestAnimationFrame at 60fps

// ---- Session script -------------------------------------------------------
// Each step is either a burst of N updates spaced `every` ms apart, or a pause.
const burst = (name, count, every) => ({ name, count, every })
const pause = (ms) => ({ pause: ms })

const SESSION = [
  burst('drag photo (1.5s)', 94, FRAME_MS), pause(2000),
  burst('resize photo (1s)', 63, FRAME_MS), pause(1500),
  burst('rotate sticker (0.8s)', 50, FRAME_MS), pause(2500),
  burst('type 45-char caption', 45, 130), pause(3000),
  burst('drag colour picker', 30, 33), pause(1200),
  burst('add page', 1, 0), pause(2000),
  burst('add sticker', 1, 0), pause(1500),
  burst('drag sticker (1s)', 63, FRAME_MS), pause(2000),
  burst('type 20-char title', 20, 150), pause(1000),
  burst('delete element', 1, 0), pause(2000),
]

// ---- Harness --------------------------------------------------------------
function setup({ journalId = JOURNAL_ID, initialDirty = false } = {}) {
  let version = 0
  const makePages = () => [{ id: 'page-1', elements: [{ id: 'el', x: version }] }]
  const props = { pages: makePages(), scrapbookTitle: 'Trip', journalId, setJournalId: () => {}, scrapbook: {}, initialDirty }
  const hook = renderHook((p) => useScrapbookAutosave(p), { initialProps: props })

  const edit = () => {
    version++
    props.pages = makePages()
    hook.rerender({ ...props })
  }
  const advance = async (ms) => {
    await act(async () => { await vi.advanceTimersByTimeAsync(ms) })
  }
  return { hook, edit, advance, latestVersion: () => version }
}

async function play(steps, { edit, advance }) {
  const rows = []
  for (const step of steps) {
    if (step.pause) { await advance(step.pause); continue }
    const before = { edits: autosaveStats.edits, writes: saveJournalPages.mock.calls.length }
    for (let i = 0; i < step.count; i++) {
      act(() => edit())
      if (i < step.count - 1) await advance(step.every)
    }
    await advance(AUTOSAVE_DEBOUNCE_MS + 1) // let this burst's save flush
    rows.push({
      action: step.name,
      'writes (no debounce)': autosaveStats.edits - before.edits,
      'writes (debounced)': saveJournalPages.mock.calls.length - before.writes,
    })
  }
  return rows
}

// ---- Tests ----------------------------------------------------------------
describe('useScrapbookAutosave debouncer', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    localStorage.clear()
    localStorage.setItem('token', 'test-token')
    saveJournalPages.mockClear()
    createJournal.mockClear()
    setCachedJournal.mockClear()
    writeDraft.mockClear()
    clearDraft.mockClear()
    autosaveStats.reset()
  })
  afterEach(() => vi.useRealTimers())

  it('collapses a burst of rapid edits into one write carrying the final state', async () => {
    const h = setup()
    for (let i = 0; i < 50; i++) {
      act(() => h.edit())
      await h.advance(FRAME_MS)
    }
    expect(saveJournalPages).not.toHaveBeenCalled() // still inside the debounce window
    await h.advance(AUTOSAVE_DEBOUNCE_MS)
    expect(saveJournalPages).toHaveBeenCalledTimes(1)
    const [, payload] = saveJournalPages.mock.calls[0]
    expect(payload.pages[0].elements[0].x).toBe(h.latestVersion()) // no lost edits
  })

  it('does not merge edits separated by more than the debounce window', async () => {
    const h = setup()
    for (let i = 0; i < 5; i++) {
      act(() => h.edit())
      await h.advance(AUTOSAVE_DEBOUNCE_MS + 100)
    }
    expect(saveJournalPages).toHaveBeenCalledTimes(5)
  })

  it('reduces backend writes over a realistic editing session', async () => {
    const h = setup()
    const rows = await play(SESSION, h)

    const naive = autosaveStats.edits
    const actual = saveJournalPages.mock.calls.length
    const reduction = (1 - actual / naive) * 100

    console.log('\nAutosave debouncer benchmark')
    console.table(rows)
    console.log(`Total writes without debounce: ${naive}`)
    console.log(`Total writes with ${AUTOSAVE_DEBOUNCE_MS}ms debounce: ${actual}`)
    console.log(`Reduction: ${reduction.toFixed(1)}%\n`)

    expect(actual).toBeLessThan(naive)
    expect(reduction).toBeGreaterThanOrEqual(85)
  })

  it('creates a new journal only once while the create request is in flight', async () => {
    let resolveCreate
    createJournal.mockImplementationOnce(() => new Promise((resolve) => { resolveCreate = resolve }))
    const h = setup({ journalId: null })

    act(() => h.edit())
    await h.advance(AUTOSAVE_DEBOUNCE_MS + 1) // first save starts the create
    act(() => h.edit())
    await h.advance(AUTOSAVE_DEBOUNCE_MS + 1) // second save must wait, not create again

    expect(createJournal).toHaveBeenCalledTimes(1)
    await act(async () => resolveCreate({ id: NEW_JOURNAL_ID }))

    expect(saveJournalPages).toHaveBeenCalledTimes(1)
    expect(saveJournalPages.mock.calls[0][0]).toBe(NEW_JOURNAL_ID)
  })

  it('caches every edit immediately, before the debounced backend write', async () => {
    const h = setup()
    act(() => h.edit())

    expect(saveJournalPages).not.toHaveBeenCalled()
    expect(setCachedJournal).toHaveBeenCalledTimes(1)
    const [id, cached] = setCachedJournal.mock.calls[0]
    expect(id).toBe(JOURNAL_ID)
    expect(cached.pages[0].elements[0].x).toBe(h.latestVersion())
  })

  it('does not roll the cache back when an older save resolves after newer edits', async () => {
    let resolveSave
    saveJournalPages.mockImplementationOnce(() => new Promise((resolve) => { resolveSave = resolve }))
    const h = setup()

    act(() => h.edit()) // v1
    await h.advance(AUTOSAVE_DEBOUNCE_MS + 1) // save of v1 now in flight
    act(() => h.edit()) // v2, cached immediately
    const callsBefore = setCachedJournal.mock.calls.length
    await act(async () => resolveSave({}))

    // The hook re-caches after the save resolves, and with v2, not the saved v1
    expect(setCachedJournal.mock.calls.length).toBe(callsBefore + 1)
    const [, cached] = setCachedJournal.mock.calls.at(-1)
    expect(cached.pages[0].elements[0].x).toBe(2)
  })

  it('backs up every edit to a localStorage draft immediately', () => {
    const h = setup()
    act(() => h.edit())

    expect(saveJournalPages).not.toHaveBeenCalled()
    expect(writeDraft).toHaveBeenCalledTimes(1)
    const [id, draft] = writeDraft.mock.calls[0]
    expect(id).toBe(JOURNAL_ID)
    expect(draft.pages[0].elements[0].x).toBe(h.latestVersion())
  })

  it('clears the draft once the backend has saved the latest state', async () => {
    const h = setup()
    act(() => h.edit())
    await h.advance(AUTOSAVE_DEBOUNCE_MS + 1)

    expect(clearDraft).toHaveBeenCalledWith(JOURNAL_ID)
  })

  it('keeps the draft if newer edits arrived while the save was in flight', async () => {
    let resolveSave
    saveJournalPages.mockImplementationOnce(() => new Promise((resolve) => { resolveSave = resolve }))
    const h = setup()

    act(() => h.edit())
    await h.advance(AUTOSAVE_DEBOUNCE_MS + 1) // save of v1 in flight
    act(() => h.edit()) // v2 is not saved yet
    await act(async () => resolveSave({}))

    expect(clearDraft).not.toHaveBeenCalled()
  })

  it('keeps the draft when the save fails', async () => {
    saveJournalPages.mockRejectedValueOnce(new Error('Network Error'))
    const h = setup()
    act(() => h.edit())
    await h.advance(AUTOSAVE_DEBOUNCE_MS + 1)

    expect(clearDraft).not.toHaveBeenCalled()
    expect(h.hook.result.current.saveStatus).toBe('error')
  })

  it('saves a restored draft to the backend without waiting for an edit', async () => {
    const h = setup({ initialDirty: true })
    await h.advance(AUTOSAVE_DEBOUNCE_MS + 1)

    expect(saveJournalPages).toHaveBeenCalledTimes(1)
    expect(clearDraft).toHaveBeenCalledWith(JOURNAL_ID)
  })

  it('caches edits under the new id once a journal is created', async () => {
    const h = setup({ journalId: null })
    act(() => h.edit())
    expect(setCachedJournal).not.toHaveBeenCalled() // no backend id yet

    await h.advance(AUTOSAVE_DEBOUNCE_MS + 1)
    expect(setCachedJournal).toHaveBeenCalledWith(NEW_JOURNAL_ID, expect.objectContaining({ title: 'Trip' }))
  })

  it('reports an error instead of "saved" when a save fails', async () => {
    saveJournalPages.mockRejectedValueOnce(Object.assign(new Error('Unauthorized'), { response: { status: 401 } }))
    const h = setup()

    act(() => h.edit())
    await h.advance(AUTOSAVE_DEBOUNCE_MS + 1)

    expect(h.hook.result.current.saveStatus).toBe('error')
  })
})
