/**
 * Quy tắc thuần cho trò "Bong bóng sắc màu" ở lượt hướng dẫn.
 * Bé chấm (pop) bong bóng; mỗi quả hợp lệ (id nguyên 1–4) được ghi đúng một lần.
 * Chuông chỉ kêu khi bé đã chấm đúng hai quả khác nhau.
 */

import type { Mark } from './levels'

/** id bong bóng hợp lệ là số nguyên từ 1 đến số quả trên màn (mặc định 4 như màn 1). */
function isValidPop(id: number, total = 4): boolean {
  return Number.isInteger(id) && id >= 1 && id <= total
}

/**
 * Chấm một quả bong bóng. Trả về tập mới, không sửa tập cũ.
 * Quả không hợp lệ (ngoài 1–4, không phải số nguyên) bị bỏ qua, giữ nguyên tập.
 * Chấm lại quả đã chấm vẫn chỉ ghi một lần trong tập.
 */
export function pop(ids: ReadonlySet<number>, id: number, total = 4): ReadonlySet<number> {
  if (!isValidPop(id, total)) {
    return ids
  }
  const next = new Set(ids)
  next.add(id)
  return next
}

/**
 * Rung chuông ở lượt đếm: đúng khi bé đã chấm đúng `target` quả hợp lệ khác nhau (mặc định hai).
 * Chỉ đếm quả hợp lệ trong tập; thừa hoặc thiếu đều chưa đạt.
 */
export function checkCount(ids: ReadonlySet<number>, target = 2, total = 4): boolean {
  let count = 0
  for (const id of ids) {
    if (isValidPop(id, total)) {
      count += 1
    }
  }
  return count === target
}

/**
 * Lượt theo mẫu: quả mang hình `mark` có đúng là hình tiếp theo của mẫu không.
 * Sau khi đã đủ mẫu thì không quả nào đúng nữa; bé cần gõ chuông.
 */
export function follows(pattern: readonly Mark[], step: number, mark: Mark | undefined): boolean {
  return step < pattern.length && mark !== undefined && pattern[step] === mark
}

/** Chuông ở lượt theo mẫu chỉ đạt khi bé đã làm vỡ đủ các hình theo đúng thứ tự. */
export function complete(pattern: readonly Mark[], step: number): boolean {
  return step === pattern.length
}
