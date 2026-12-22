import type { Outcome } from '../runtime/contract'

/** Cách trẻ vào lượt: tự khám phá, xem mẫu, hay nhiệm vụ có hướng dẫn. */
export type AssessMode = 'free' | 'demo' | 'guided'

/** Cách một lượt kết thúc: trẻ xác nhận xong, dừng, hay bị gián đoạn. */
export type AssessEnd = 'done' | 'stop' | 'interrupted'

/**
 * Chuyển một lượt chơi thành mức kết quả để lưu. Chỉ nhiệm vụ có hướng dẫn
 * kết thúc trọn vẹn mới được chấm: lượt gián đoạn không phải là chưa hoàn
 * thành, còn demo và khám phá tự do không bao giờ được ghi.
 */
export function assess(mode: AssessMode, end: AssessEnd, hinted: boolean): Outcome | null {
  if (mode !== 'guided' || end === 'interrupted') return null
  if (end === 'stop') return 'incomplete'
  return hinted ? 'helped' : 'independent'
}
