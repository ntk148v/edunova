import { describe, expect, it } from 'vitest'
import { assess } from '../src/learning/assess'
import { openProgress } from '../src/learning/store'
import type { Result } from '../src/runtime/contract'

const KEY = 'edunova.v1'

/** Storage giả trong bộ nhớ, có thể bắt chước lỗi của trình duyệt. */
function fakeStorage(
  options: {
    seed?: Record<string, string>
    failGet?: boolean
    /** Chỉ chặn đọc; removeItem vẫn hoạt động để kiểm tra clear sau lỗi đọc. */
    failGetOnly?: boolean
    failSet?: boolean
    failRemove?: boolean
  } = {},
): Storage {
  const map = new Map<string, string>(Object.entries(options.seed ?? {}))
  const failGet = () => {
    throw new DOMException('denied', 'SecurityError')
  }
  const failSet = () => {
    throw new DOMException('full', 'QuotaExceededError')
  }
  return {
    get length() {
      return map.size
    },
    clear: () => map.clear(),
    getItem: (key) => {
      if (options.failGet || options.failGetOnly) failGet()
      return map.get(key) ?? null
    },
    setItem: (key, value) => {
      if (options.failSet) failSet()
      map.set(key, value)
    },
    removeItem: (key) => {
      if (options.failGet) failGet()
      if (options.failRemove) failRemove()
      map.delete(key)
    },
    key: () => null,
  }
}

const result: Result = { game: 'picnic', task: 'match-1', skill: 'one-to-one', outcome: 'independent' }

const failRemove = () => {
  throw new DOMException('blocked', 'SecurityError')
}

describe('assess', () => {
  it('interrupted is not incomplete', () => {
    expect(assess('guided', 'interrupted', true)).toBeNull()
    expect(assess('guided', 'interrupted', false)).toBeNull()
  })

  it('only guided tasks are scored', () => {
    expect(assess('free', 'done', false)).toBeNull()
    expect(assess('demo', 'done', false)).toBeNull()
    expect(assess('free', 'stop', true)).toBeNull()
    expect(assess('demo', 'interrupted', false)).toBeNull()
  })

  it('stop ends a guided task as incomplete', () => {
    expect(assess('guided', 'stop', false)).toBe('incomplete')
    expect(assess('guided', 'stop', true)).toBe('incomplete')
  })

  it('done maps to independent or helped', () => {
    expect(assess('guided', 'done', false)).toBe('independent')
    expect(assess('guided', 'done', true)).toBe('helped')
  })
})

describe('openProgress', () => {
  it('falls back to memory when storage is blocked', () => {
    const progress = openProgress(() => {
      throw new DOMException('denied', 'SecurityError')
    })
    expect(progress.persistent).toBe(false)
    progress.put(result)
    expect(progress.latest('picnic', 'match-1')).toEqual(result)
    expect(progress.all()).toEqual([result])
  })

  it('treats a throwing getter as empty and not persistent', () => {
    const progress = openProgress(() => fakeStorage({ failGet: true }))
    expect(progress.persistent).toBe(false)
    expect(progress.latest('picnic', 'match-1')).toBeNull()
    progress.put(result)
    expect(progress.latest('picnic', 'match-1')).toEqual(result)
  })

  it('ignores corrupt json', () => {
    const progress = openProgress(() => fakeStorage({ seed: { [KEY]: '{not json' } }))
    expect(progress.all()).toEqual([])
    expect(progress.settings).toEqual({ volume: 1, family: false })
  })

  it('ignores a snapshot from another version', () => {
    const progress = openProgress(() =>
      fakeStorage({ seed: { [KEY]: JSON.stringify({ version: 2, results: [result] }) } }),
    )
    expect(progress.all()).toEqual([])
  })

  it('keeps only declared result properties when reading', () => {
    const dirty = { ...result, extra: 'x', outcome: 'helped' }
    const progress = openProgress(() =>
      fakeStorage({ seed: { [KEY]: JSON.stringify({ version: 1, results: [dirty] }) } }),
    )
    expect(progress.all()).toEqual([{ game: 'picnic', task: 'match-1', skill: 'one-to-one', outcome: 'helped' }])
    expect(Object.keys(progress.all()[0] as Result).sort()).toEqual(['game', 'outcome', 'skill', 'task'])
  })

  it('drops invalid entries and clamps stored settings', () => {
    const snapshot = {
      version: 1,
      results: [result, { game: 1, task: 'x', skill: 'y', outcome: 'independent' }, 'junk'],
      settings: { volume: 7, family: 'yes' },
    }
    const progress = openProgress(() => fakeStorage({ seed: { [KEY]: JSON.stringify(snapshot) } }))
    expect(progress.all()).toEqual([result])
    expect(progress.settings).toEqual({ volume: 1, family: false })
  })

  it('replaces the result of the same game and task', () => {
    const progress = openProgress(fakeStorage)
    const helped: Result = { ...result, outcome: 'helped' }
    progress.put(result)
    progress.put(helped)
    expect(progress.latest('picnic', 'match-1')).toEqual(helped)
    expect(progress.all()).toEqual([helped])

    const other: Result = { ...result, task: 'share-1' }
    progress.put(other)
    expect(progress.latest('picnic', 'match-1')).toEqual(helped)
    expect(progress.all()).toEqual([other, helped])
  })

  it('keeps session results when writing hits the quota', () => {
    const progress = openProgress(() => fakeStorage({ failSet: true }))
    expect(() => progress.put(result)).not.toThrow()
    expect(progress.latest('picnic', 'match-1')).toEqual(result)
    expect(progress.persistent).toBe(false)
  })

  it('persists results and settings across reopen', () => {
    const storage = fakeStorage()
    const first = openProgress(() => storage)
    first.put(result)
    first.configure({ volume: 0.5, family: true })
    expect(first.persistent).toBe(true)

    const second = openProgress(() => storage)
    expect(second.latest('picnic', 'match-1')).toEqual(result)
    expect(second.settings).toEqual({ volume: 0.5, family: true })
  })

  it('respects a reset in another tab even before a storage event arrives', () => {
    const storage = fakeStorage()
    const first = openProgress(() => storage)
    first.put(result)
    first.configure({ volume: 0.6, family: true })
    const second = openProgress(() => storage)
    first.clear()
    second.configure({ volume: 0 })
    const reopened = openProgress(() => storage)
    expect(reopened.all()).toEqual([])
    expect(reopened.settings).toEqual({ volume: 0, family: false })
  })

  it('adds only the new result to the latest shared snapshot', () => {
    const storage = fakeStorage()
    const first = openProgress(() => storage)
    first.put(result)
    const second = openProgress(() => storage)
    first.clear()
    const pair = { ...result, task: 'pair' }
    const share = { ...result, task: 'share' }
    first.put(pair)
    first.configure({ volume: 0.5, family: true })
    second.put(share)
    const reopened = openProgress(() => storage)
    expect(reopened.all()).toEqual([share, pair])
    expect(reopened.settings).toEqual({ volume: 0.5, family: true })
  })

  it('keeps unsaved results and settings across edits after hitting the quota', () => {
    const options = { failSet: false }
    const storage = fakeStorage(options)
    const progress = openProgress(() => storage)
    progress.put(result)
    options.failSet = true
    const pair = { ...result, task: 'pair' }
    progress.put(pair)
    progress.configure({ volume: 0.5, family: true })
    expect(progress.all()).toEqual([pair, result])
    expect(progress.persistent).toBe(false)
    options.failSet = false
    progress.put({ ...result, outcome: 'helped' })
    expect(openProgress(() => storage).latest('picnic', 'pair')).toEqual(pair)
    expect(openProgress(() => storage).settings).toEqual({ volume: 0.5, family: true })
  })

  it('clears only app keys after confirmation', () => {
    const storage = fakeStorage({ seed: { 'other.key': 'keep' } })
    const progress = openProgress(() => storage)
    progress.put(result)
    progress.clear()
    expect(progress.all()).toEqual([])
    expect(storage.getItem(KEY)).toBeNull()
    expect(storage.getItem('other.key')).toBe('keep')
  })

  it('removes the saved snapshot even when a write failed before clearing', () => {
    const storage = fakeStorage({
      seed: { [KEY]: JSON.stringify({ version: 1, results: [result], settings: { volume: 1, family: false } }) },
      failSet: true,
    })
    const progress = openProgress(() => storage)
    progress.put(result)
    expect(progress.clear()).toBe(true)
    expect(storage.getItem(KEY)).toBeNull()
    expect(openProgress(() => storage).all()).toEqual([])
  })

  it('reports failure when the saved snapshot cannot be deleted', () => {
    const storage = fakeStorage({ seed: { [KEY]: JSON.stringify({ version: 1, results: [result] }) }, failRemove: true })
    const progress = openProgress(() => storage)
    expect(progress.clear()).toBe(false)
    expect(storage.getItem(KEY)).not.toBeNull()
  })

  it('reports failure when storage denies access to the saved snapshot', () => {
    const storage = fakeStorage({
      seed: { [KEY]: JSON.stringify({ version: 1, results: [result], settings: { volume: 1, family: false } }) },
      failGet: true,
    })
    const progress = openProgress(() => storage)
    expect(progress.clear()).toBe(false)
    expect(storage.length).toBe(1)
  })

  it('reports failure when storage is unavailable at open', () => {
    const progress = openProgress(() => {
      throw new DOMException('denied', 'SecurityError')
    })
    expect(progress.clear()).toBe(false)
  })

  it('still deletes the saved snapshot when only the getter is denied', () => {
    const storage = fakeStorage({
      seed: { [KEY]: JSON.stringify({ version: 1, results: [result], settings: { volume: 1, family: false } }) },
      failGetOnly: true,
    })
    const progress = openProgress(() => storage)
    expect(progress.clear()).toBe(true)
    expect(storage.length).toBe(0)
  })
})
