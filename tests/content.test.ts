/// <reference types="node" />
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi as vitest } from 'vitest'
import { defaultLanguages, resolveCue } from '../src/content/catalog'
import type { Languages } from '../src/content/catalog'
import { adventures, games } from '../src/app/games'
import { WORDS } from '../src/games/words/rules'
import { cues } from '../src/content/vi'
import { playCue, playEffect, setVolume, stopCue } from '../src/app/audio'
import type { Cue } from '../src/content/catalog'

const vi = defaultLanguages

describe('content catalog', () => {
  it('uses the public name of Nova and keeps the spare carrot a discovery', () => {
    expect(resolveCue('common.intro').text).toContain('Nova')
    expect(resolveCue('picnic.pair').text).toBe('Mỗi bạn một củ nhé!')
    expect(resolveCue('picnic.spare').text).toBe('Mỗi bạn một củ. Con rung chuông khi chia xong nhé!')
    expect(resolveCue('picnic.share').text).toBe('Chia hết bốn củ để hai bạn có phần bằng nhau nhé.')
  })

  it('ships all assets declared by the registered games', () => {
    const missing = [...games, ...adventures].flatMap(game => game.assets).filter(path => !existsSync(resolve('public', path)))
    expect(missing).toEqual([])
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

  it.each(Object.entries(WORDS))('reads the picture name %s distinctly after a short pause', (id, word) => {
    const cue = resolveCue('words.name_' + id)
    expect(cue.text).toContain('“' + word + '”')
    const wav = readFileSync(resolve('public', cue.audio.slice(1)))
    // Piper exports mono, 16-bit PCM. Count audible 10 ms windows, excluding padding.
    expect(wav.toString('ascii', 36, 40)).toBe('data')
    expect(wav.readUInt16LE(20)).toBe(1)
    expect(wav.readUInt16LE(22)).toBe(1)
    expect(wav.readUInt32LE(24)).toBe(22050)
    expect(wav.readUInt16LE(34)).toBe(16)
    const step = Math.round(wav.readUInt32LE(24) / 100)
    const speech: number[] = []
    for (let offset = 44; offset + step * 2 <= wav.length; offset += step * 2) {
      let energy = 0
      for (let i = 0; i < step; i++) energy += wav.readInt16LE(offset + 2 * i) ** 2
      if (Math.sqrt(energy / step) >= 500) speech.push((offset - 44) / (step * 2))
    }
    const nameStart = speech.findIndex((frame, i) => i > 0 && frame - speech[i - 1]! >= 17)
    expect(nameStart).toBeGreaterThanOrEqual(40)
    expect(speech.length - nameStart).toBeGreaterThanOrEqual(20)
    expect((wav.length - 44) / (step * 2) - speech.at(-1)!).toBeGreaterThan(18)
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

  emit(type: string): void {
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

  it('respects mute and stops toy sounds on exit without cutting off speech', () => {
    setVolume(0)
    playEffect('pop')
    expect(FakeAudio.instances).toHaveLength(0)
    setVolume(0.5)
    playEffect('bell')
    void playCue(cue)
    const [bell, speech] = FakeAudio.instances
    expect(bell?.volume).toBe(0.5)
    expect(bell?.paused).toBe(false)
    expect(speech?.paused).toBe(false)
    stopCue()
    expect(bell?.paused).toBe(true)
    expect(speech?.paused).toBe(true)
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

  it('calls started once when the voice plays, at once when muted, and never for a replaced cue', () => {
    let first = 0
    let second = 0
    void playCue(cue, undefined, () => { first += 1 })
    void playCue({ ...cue, audio: '/audio/vi/picnic/pair.wav' }, undefined, () => { second += 1 })
    const [a, b] = FakeAudio.instances
    a!.emit('playing')
    expect(first).toBe(0)
    b!.emit('playing')
    b!.emit('playing')
    expect(second).toBe(1)
    let muted = 0
    setVolume(0)
    void playCue(cue, undefined, () => { muted += 1 })
    expect(muted).toBe(1)
  })

  it('calls started when the voice cannot play, so motion still follows the tap', () => {
    let started = 0
    void playCue(cue, undefined, () => { started += 1 })
    FakeAudio.instances[0]!.emit('error')
    expect(started).toBe(1)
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

  it('recovers after a media error and stops the active clip on mute', async () => {
    const failed = playCue(cue)
    FakeAudio.instances[0]!.emit('error')
    await expect(failed).resolves.toBeUndefined()
    const retry = playCue(cue)
    setVolume(0)
    expect(FakeAudio.instances[1]!.paused).toBe(true)
    await expect(retry).resolves.toBeUndefined()
  })

  it('stopCue is safe when nothing is playing', () => {
    expect(() => stopCue()).not.toThrow()
  })
})

describe('cue ended callback', () => {
  const other: Cue = { text: 'Khác', audio: '/audio/vi/common/hand.wav', visualHint: 'Khác' }

  beforeEach(() => {
    vitest.stubGlobal('Audio', FakeAudio)
    FakeAudio.instances = []
    setVolume(1)
  })

  afterEach(() => {
    stopCue()
    vitest.unstubAllGlobals()
  })

  it('runs once when the voice ends on its own', async () => {
    const ended = vitest.fn()
    const done = playCue(cue, ended)
    expect(ended).not.toHaveBeenCalled()
    FakeAudio.instances[0]!.end()
    FakeAudio.instances[0]!.end()
    await done
    expect(ended).toHaveBeenCalledTimes(1)
  })

  it('runs at once when muted, missing or blocked', async () => {
    const muted = vitest.fn()
    setVolume(0)
    await playCue(cue, muted)
    expect(muted).toHaveBeenCalledTimes(1)
    expect(FakeAudio.instances).toHaveLength(0)
    setVolume(1)

    const missing = vitest.fn()
    await playCue({ ...cue, audio: '' }, missing)
    expect(missing).toHaveBeenCalledTimes(1)

    const broken = vitest.fn()
    const failed = playCue(cue, broken)
    FakeAudio.instances.at(-1)!.emit('error')
    await failed
    expect(broken).toHaveBeenCalledTimes(1)

    const blocked = vitest.spyOn(FakeAudio.prototype, 'play').mockRejectedValueOnce(new Error('NotAllowedError'))
    const refused = vitest.fn()
    await playCue(cue, refused)
    expect(refused).toHaveBeenCalledTimes(1)
    blocked.mockRestore()
  })

  it('runs once when the family mutes during the voice', () => {
    const ended = vitest.fn()
    void playCue(cue, ended)
    setVolume(0)
    expect(ended).toHaveBeenCalledTimes(1)
    FakeAudio.instances[0]!.end()
    expect(ended).toHaveBeenCalledTimes(1)
  })

  it('never runs when exit, stopCue or a different cue cancels the voice', () => {
    const stopped = vitest.fn()
    void playCue(cue, stopped)
    stopCue()
    FakeAudio.instances[0]!.end()
    expect(stopped).not.toHaveBeenCalled()

    const replaced = vitest.fn()
    void playCue(cue, replaced)
    void playCue(other)
    FakeAudio.instances[1]!.end()
    FakeAudio.instances[2]!.end()
    expect(replaced).not.toHaveBeenCalled()
  })

  it('waits through a replay of the same voice and runs once when the replay ends', () => {
    const ended = vitest.fn()
    void playCue(cue, ended)
    void playCue(cue)
    FakeAudio.instances[0]!.end()
    expect(ended).not.toHaveBeenCalled()
    FakeAudio.instances[1]!.end()
    expect(ended).toHaveBeenCalledTimes(1)
  })
})
