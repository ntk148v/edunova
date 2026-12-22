/// <reference types="node" />
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi as vitest } from 'vitest'
import { defaultLanguages, resolveCue } from '../src/content/catalog'
import type { Languages } from '../src/content/catalog'
import { cues } from '../src/content/vi'
import { playCue, setVolume, stopCue } from '../src/app/audio'
import type { Cue } from '../src/content/catalog'

const vi = defaultLanguages

/** Văn bản gốc trong cues.json — phải giữ nguyên từng chữ. */
const expectedTexts: Record<string, string> = {
  'common.intro': 'Mình là Nô Va. Con chọn bạn Bông để cùng chơi nhé!',
  'common.hand': 'Con đưa một tay lên, rồi giữ yên một chút nhé!',
  'common.pause': 'Con đưa một tay vào giữa màn hình nhé!',
  'picnic.demo': 'Con mang cà rốt đến đĩa của Bông nhé.',
  'picnic.bell': 'Con rung chuông để mời các bạn ăn nhé!',
  'picnic.pair': 'Mỗi bạn một củ nhé!',
  'picnic.spare': 'Mỗi bạn một củ. Cà rốt còn thừa, con để trong giỏ nhé!',
  'picnic.share': 'Chia hết bốn củ để hai bạn có phần bằng nhau nhé.',
  'picnic.retry': 'Con thử nhìn lại các đĩa nhé!',
  'picnic.success': 'Cảm ơn con! Mời các bạn cùng ăn nào!',
  'picnic.hint': 'Con cùng xem Nô Va làm nhé!',
}

describe('content catalog', () => {
  it('keeps every Vietnamese cue text verbatim from cues.json', () => {
    expect(Object.keys(cues).sort()).toEqual(Object.keys(expectedTexts).sort())
    for (const [id, text] of Object.entries(expectedTexts)) {
      expect(resolveCue(id, vi).text).toBe(text)
    }
  })

  it('gives every cue a non-empty visual hint', () => {
    for (const id of Object.keys(cues)) {
      expect(resolveCue(id, vi).visualHint.length).toBeGreaterThan(0)
    }
  })

  it('names audio files after the cue id under audio/vi', () => {
    for (const [id, cue] of Object.entries(cues)) {
      const [group, name] = id.split('.')
      expect(cue.file).toBe(`audio/vi/${group}/${name}.wav`)
    }
  })

  it('joins audio urls onto the base url with asset()', () => {
    expect(resolveCue('common.intro', vi).audio).toBe('/audio/vi/common/intro.wav')
    expect(resolveCue('picnic.pair', vi).audio).toBe('/audio/vi/picnic/pair.wav')
  })

  it('finds every prepared wav file on disk', () => {
    const missingFiles = Object.keys(cues).filter(
      (id) => !existsSync(resolve('public', cues[id]!.file)),
    )
    expect(missingFiles).toEqual([])
  })

  it('falls back to Vietnamese when a language has no table', () => {
    const en: Languages = { ui: 'en', instruction: 'en', learning: 'en' }
    expect(resolveCue('picnic.pair', en)).toEqual(resolveCue('picnic.pair', vi))
    expect(resolveCue('picnic.pair', en).text).toBe('Mỗi bạn một củ nhé!')
  })

  it('throws a descriptive error for unknown cue ids', () => {
    expect(() => resolveCue('picnic.nope', vi)).toThrow(/picnic\.nope/)
  })

  it('never lets two cues share one audio file, so speech cannot overlap', () => {
    const files = Object.values(cues).map((cue) => cue.file)
    expect(new Set(files).size).toBe(files.length)
  })
})

/** Fake HTMLAudioElement cho môi trường node: không có file, không có tiếng. */
class FakeAudio {
  static instances: FakeAudio[] = []

  src: string
  volume = 1
  paused = true

  private listeners = new Map<string, Set<() => void>>()

  constructor(src?: string) {
    this.src = src ?? ''
    FakeAudio.instances.push(this)
  }

  addEventListener(type: string, listener: () => void): void {
    const set = this.listeners.get(type) ?? new Set()
    set.add(listener)
    this.listeners.set(type, set)
  }

  removeEventListener(type: string, listener: () => void): void {
    this.listeners.get(type)?.delete(listener)
  }

  play(): Promise<void> {
    this.paused = false
    return Promise.resolve()
  }

  pause(): void {
    this.paused = true
  }

  end(): void {
    this.emit('ended')
  }

  private emit(type: string): void {
    for (const listener of [...(this.listeners.get(type) ?? [])]) listener()
  }
}

const cue: Cue = { text: 'Thử', audio: '/audio/vi/common/intro.wav', visualHint: 'Thử' }

describe('audio playback', () => {
  beforeEach(() => {
    vitest.stubGlobal('Audio', FakeAudio)
    FakeAudio.instances = []
    setVolume(1)
  })

  afterEach(() => {
    stopCue()
    vitest.unstubAllGlobals()
  })

  it('plays a cue and resolves when it ends', async () => {
    const done = playCue(cue)
    const audio = FakeAudio.instances[0]!
    expect(audio.src).toBe(cue.audio)
    expect(audio.paused).toBe(false)
    audio.end()
    await expect(done).resolves.toBeUndefined()
  })

  it('stops the previous cue when a new one is replayed', async () => {
    const first = playCue(cue)
    const second = playCue({ ...cue, audio: '/audio/vi/picnic/pair.wav' })
    const [a, b] = FakeAudio.instances
    expect(a!.paused).toBe(true)
    expect(b!.paused).toBe(false)
    await expect(first).resolves.toBeUndefined()
    b!.end()
    await expect(second).resolves.toBeUndefined()
  })

  it('resolves immediately for empty audio without touching Audio', async () => {
    const before = FakeAudio.instances.length
    await expect(playCue({ ...cue, audio: '' })).resolves.toBeUndefined()
    expect(FakeAudio.instances.length).toBe(before)
  })

  it('survives blocked playback instead of rejecting', async () => {
    FakeAudio.instances = []
    const blocked = vitest
      .spyOn(FakeAudio.prototype, 'play')
      .mockRejectedValueOnce(new Error('NotAllowedError'))
    const done = playCue(cue)
    await expect(done).resolves.toBeUndefined()
    blocked.mockRestore()
  })

  it('does not create audio at all when muted', async () => {
    setVolume(0)
    const before = FakeAudio.instances.length
    await expect(playCue(cue)).resolves.toBeUndefined()
    expect(FakeAudio.instances.length).toBe(before)
  })

  it('clamps volume into 0..1 and applies it to the playing element', () => {
    setVolume(2)
    const loud = playCue(cue)
    expect(FakeAudio.instances[0]!.volume).toBe(1)
    stopCue()
    void loud

    setVolume(-0.5)
    const silent = playCue(cue)
    // Âm lượng 0 không tạo phần tử âm thanh mới — chỉ có phần tử ở bước trên.
    expect(FakeAudio.instances.length).toBe(1)
    stopCue()
    void silent

    setVolume(0.4)
    playCue(cue)
    expect(FakeAudio.instances[1]!.volume).toBe(0.4)
  })

  it('stopCue pauses the current cue and resolves its promise', async () => {
    const done = playCue(cue)
    stopCue()
    expect(FakeAudio.instances[0]!.paused).toBe(true)
    await expect(done).resolves.toBeUndefined()
  })

  it('stopCue is safe when nothing is playing', () => {
    expect(() => stopCue()).not.toThrow()
  })
})
