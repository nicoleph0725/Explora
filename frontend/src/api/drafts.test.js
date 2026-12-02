import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

vi.mock('./client', () => ({ default: { put: vi.fn(), get: vi.fn(), post: vi.fn(), delete: vi.fn() } }))
vi.mock('./latency', () => ({ recordSaveLatency: () => {} }))

import client from './client'
import { clearAllDrafts, clearDraft, listDraftIds, readDraft, writeDraft } from './drafts'
import { syncPendingDrafts } from './journals'

const ID_A = '11111111-1111-4111-8111-111111111111'
const ID_B = '22222222-2222-4222-8222-222222222222'
const snapshot = (x = 1) => ({ title: 'Trip', pages: [{ id: 'p1', elements: [{ id: 'el', x }] }] })

describe('local drafts', () => {
  beforeEach(() => {
    localStorage.clear()
    localStorage.setItem('token', 'keep-me')
    vi.clearAllMocks()
  })
  afterEach(() => vi.restoreAllMocks())

  it('round-trips a draft and clears it', () => {
    expect(writeDraft(ID_A, snapshot(3))).toBe(true)
    expect(readDraft(ID_A)).toMatchObject(snapshot(3))
    expect(listDraftIds()).toEqual([ID_A])

    clearDraft(ID_A)
    expect(readDraft(ID_A)).toBeNull()
  })

  it('ignores corrupt or empty drafts', () => {
    localStorage.setItem(`explora_draft_${ID_A}`, '{not json')
    localStorage.setItem(`explora_draft_${ID_B}`, JSON.stringify({ title: 'x', pages: [] }))
    expect(readDraft(ID_A)).toBeNull()
    expect(readDraft(ID_B)).toBeNull()
  })

  it('reports failure instead of throwing when storage is full', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError')
    })
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    expect(writeDraft(ID_A, snapshot())).toBe(false)
  })

  it('clearAllDrafts removes drafts but not other keys', () => {
    writeDraft(ID_A, snapshot())
    writeDraft(ID_B, snapshot())
    clearAllDrafts()
    expect(listDraftIds()).toEqual([])
    expect(localStorage.getItem('token')).toBe('keep-me')
  })

  it('syncPendingDrafts saves leftover drafts and clears them', async () => {
    client.put.mockResolvedValue({ data: { updated_at: '2026-12-02T10:00:00' } })
    writeDraft(ID_A, snapshot(7))

    await syncPendingDrafts()

    expect(client.put).toHaveBeenCalledWith(`/journals/${ID_A}/pages`, snapshot(7))
    expect(readDraft(ID_A)).toBeNull()
  })

  it('syncPendingDrafts keeps a draft when the save fails, and drops one for a missing journal', async () => {
    client.put.mockImplementation((url) =>
      Promise.reject(url.includes(ID_A) ? new Error('Network Error') : { response: { status: 404 } })
    )
    writeDraft(ID_A, snapshot())
    writeDraft(ID_B, snapshot())

    await syncPendingDrafts()

    expect(readDraft(ID_A)).not.toBeNull()
    expect(readDraft(ID_B)).toBeNull()
  })
})
