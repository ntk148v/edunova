import { asset } from '../runtime/registry'
import type { Cue } from '../content/catalog'

/**
 * Phát lời thoại bằng một phần tử âm thanh duy nhất: câu mới luôn dừng câu cũ
 * nên hai lời không bao giờ chồng lên nhau. Âm thanh chỉ được gọi sau tương
 * tác của người dùng; nếu trình duyệt chặn hoặc tệp lỗi, playCue vẫn kết thúc
 * êm để trẻ tiếp tục qua chữ và gợi ý hình ảnh.
 */

/** Âm lượng hiện tại trong khoảng 0..1; 0 là tắt tiếng. */
let volume = 1

/** Câu đang phát, kèm mã lượt để nhận diện câu bị thay thế. */
interface Current {
  audio: HTMLAudioElement
  /** The cue's own audio path, to recognise a replay of the same voice. */
  source: string
  token: number
  finish: () => void
  /** Waits for this voice to end on its own; dropped when the voice is cancelled. */
  ended: (() => void)[]
}

let current: Current | null = null
let tokenCounter = 0

let effect: HTMLAudioElement | undefined

export function playEffect(id: 'pop' | 'bell') {
  if (!volume) return
  effect?.pause()
  effect = new Audio(asset('audio/vi/bubbles/' + id + '.wav'))
  effect.volume = volume
  void effect.play().catch(() => {})
}

let tones: AudioContext | undefined

/** A short soft tone for picking up (rising) or dropping (falling). Generated here, no file. */
export function playTone(id: 'pick' | 'drop') {
  // Feedback only: a missing or blocked audio device must never stop hand input.
  try {
    if (!volume || typeof AudioContext === 'undefined') return
    tones ??= new AudioContext()
    // A suspended context would queue tones and play them late. Drop this one instead.
    if (tones.state !== 'running') return void tones.resume().catch(() => {})
    const at = tones.currentTime
    const oscillator = tones.createOscillator()
    const gain = tones.createGain()
    oscillator.frequency.setValueAtTime(id === 'pick' ? 520 : 660, at)
    oscillator.frequency.exponentialRampToValueAtTime(id === 'pick' ? 780 : 440, at + 0.12)
    gain.gain.setValueAtTime(0.0001, at)
    gain.gain.exponentialRampToValueAtTime(0.25 * volume, at + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.14)
    oscillator.connect(gain).connect(tones.destination)
    oscillator.onended = () => gain.disconnect()
    oscillator.start(at)
    oscillator.stop(at + 0.15)
  } catch {
    // Ignore: the child still sees the item move.
  }
}

/** G3, C4 and E4: three soft drum pitches that always sound well together. */
const DRUMS = [196, 262, 330] as const

/** A soft hand-drum note, generated here, no file. Muted or blocked audio stays silent. */
export function playNote(index: 0 | 1 | 2) {
  try {
    if (!volume || typeof AudioContext === 'undefined') return
    tones ??= new AudioContext()
    const context = tones
    const strike = () => {
      if (!volume || tones !== context || context.state !== 'running') return
      const at = context.currentTime
      const base = DRUMS[index] ?? DRUMS[0]
      const body = context.createOscillator()
      const ring = context.createOscillator()
      const gain = context.createGain()
      const filter = context.createBiquadFilter()
      body.type = 'sine'
      ring.type = 'triangle'
      // The skin starts a little sharp and settles onto the note, like a tapped drum.
      body.frequency.setValueAtTime(base * 1.6, at)
      body.frequency.exponentialRampToValueAtTime(base, at + 0.07)
      ring.frequency.setValueAtTime(base * 2, at)
      filter.type = 'lowpass'
      filter.frequency.setValueAtTime(1400, at)
      gain.gain.setValueAtTime(0.0001, at)
      gain.gain.exponentialRampToValueAtTime(0.3 * volume, at + 0.008)
      gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.5)
      const shimmer = context.createGain()
      shimmer.gain.setValueAtTime(0.18, at)
      ring.connect(shimmer).connect(gain)
      body.connect(gain)
      gain.connect(filter).connect(context.destination)
      body.onended = () => {
        shimmer.disconnect()
        gain.disconnect()
        filter.disconnect()
      }
      for (const oscillator of [body, ring]) {
        oscillator.start(at)
        oscillator.stop(at + 0.52)
      }
    }
    // A child taps the note: wake the device once and play it, never queue a backlog.
    if (context.state === 'running') strike()
    else void context.resume().then(strike).catch(() => {})
  } catch {
    // Ignore: the child still sees the light.
  }
}

function stopTones() {
  void tones?.close().catch(() => {})
  tones = undefined
}

export function stopCue(): void {
  effect?.pause()
  effect = undefined
  stopTones()
  stopSpeech()
}

/** A voice is playing now. */
export function isSpeaking(): boolean {
  return current !== null
}

/** Stops the voice and returns its waiting callbacks without calling them. */
function stopSpeech(): (() => void)[] {
  const playing = current
  current = null
  if (!playing) return []
  playing.finish()
  playing.audio.pause()
  return playing.ended
}

function callOnce(ended?: () => void): (() => void) | undefined {
  let called = false
  return ended && (() => {
    if (called) return
    called = true
    ended()
  })
}

/**
 * Phát một lời thoại, dừng câu cũ khi nghe lại. Promise hoàn thành khi câu
 * phát xong, bị dừng, bị thay thế, bị chặn bởi trình duyệt hoặc gặp tệp lỗi.
 *
 * `ended` runs once: when the voice ends on its own, at once when muted, and when
 * the file is missing or blocked. A newer cue, stopCue or exit drops it. Replaying
 * the same voice ("Nghe lại") keeps it waiting until the replay ends.
 *
 * `started` runs once when the voice really starts playing, or at once when it cannot
 * play (muted, missing, blocked), so motion timed to the voice still follows the tap.
 * A cue replaced before it starts never calls it.
 */
export function playCue(cue: Cue, ended?: () => void, started?: () => void): Promise<void> {
  const replaced = current?.source
  const waiting = stopSpeech()
  const callbacks = [
    ...(replaced === cue.audio ? waiting : []),
    callOnce(ended),
  ].filter((call): call is () => void => call !== undefined)
  const done = () => callbacks.forEach(call => call())
  const start = callOnce(started) ?? (() => {})
  if (volume <= 0 || cue.audio === '') {
    start()
    done()
    return Promise.resolve()
  }

  const audio = new Audio(cue.audio)
  audio.volume = volume
  const token = ++tokenCounter

  return new Promise<void>((resolve) => {
    let settled = false
    function finish(): void {
      if (settled) return
      settled = true
      if (current && current.token === token) current = null
      audio.removeEventListener('ended', complete)
      audio.removeEventListener('error', fail)
      audio.removeEventListener('playing', start)
      resolve()
    }
    // Natural end: the voice is done, so go on.
    function complete(): void {
      if (settled) return
      finish()
      done()
    }
    // A missing file or a blocked play: the voice will not come, so start and end now.
    function fail(): void {
      if (settled) return
      start()
      complete()
    }

    audio.addEventListener('ended', complete)
    audio.addEventListener('error', fail)
    audio.addEventListener('playing', start)
    current = { audio, source: cue.audio, token, finish, ended: callbacks }
    audio.play().catch(fail)
  })
}

/**
 * Đặt âm lượng trong khoảng 0..1, cắt bớt giá trị ngoài khoảng. Khi đang có
 * câu phát, áp dụng ngay; giá trị không hợp lệ được bỏ qua.
 */
export function setVolume(next: number): void {
  if (!Number.isFinite(next)) return
  volume = Math.min(1, Math.max(0, next))
  if (volume === 0) {
    // Muting ends the voice for good: whoever waits for it goes on in silence.
    const waiting = current?.ended ?? []
    stopCue()
    waiting.forEach(call => call())
  } else {
    if (current) current.audio.volume = volume
    if (effect) effect.volume = volume
  }
}
