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
  token: number
  finish: () => void
}

let current: Current | null = null
let tokenCounter = 0

/**
 * Dừng câu đang phát và kết thúc promise của câu đó (bị ngắt, không phải lỗi).
 * Gọi khi không có gì đang phát cũng vô hại.
 */
export function stopCue(): void {
  const playing = current
  current = null
  if (playing) {
    playing.finish()
    playing.audio.pause()
  }
}

/**
 * Phát một lời thoại, dừng câu cũ khi nghe lại. Promise hoàn thành khi câu
 * phát xong, bị dừng, bị thay thế, bị chặn bởi trình duyệt hoặc gặp tệp lỗi.
 */
export function playCue(cue: Cue): Promise<void> {
  stopCue()
  if (volume <= 0 || cue.audio === '') return Promise.resolve()

  const audio = new Audio(cue.audio)
  audio.volume = volume
  const token = ++tokenCounter

  return new Promise<void>((resolve) => {
    let settled = false
    function finish(): void {
      if (settled) return
      settled = true
      if (current && current.token === token) current = null
      audio.removeEventListener('ended', finish)
      audio.removeEventListener('error', finish)
      resolve()
    }

    audio.addEventListener('ended', finish)
    audio.addEventListener('error', finish)
    current = { audio, token, finish }
    audio.play().catch(() => finish())
  })
}

/**
 * Đặt âm lượng trong khoảng 0..1, cắt bớt giá trị ngoài khoảng. Khi đang có
 * câu phát, áp dụng ngay; giá trị không hợp lệ được bỏ qua.
 */
export function setVolume(next: number): void {
  if (!Number.isFinite(next)) return
  volume = Math.min(1, Math.max(0, next))
  if (volume === 0) stopCue()
  else if (current) current.audio.volume = volume
}
