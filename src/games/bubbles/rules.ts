/**
 * Quy tắc thuần cho trò "Bong bóng sắc màu" ở lượt hướng dẫn.
 * Bé chấm (pop) bong bóng; mỗi quả hợp lệ (id nguyên 1–4) được ghi đúng một lần.
 * Chuông chỉ kêu khi bé đã chấm đúng hai quả khác nhau.
 */

/** id bong bóng hợp lệ là số nguyên từ 1 đến 4. */
function isValidPop(id: number): boolean {
  return Number.isInteger(id) && id >= 1 && id <= 4
}

/**
 * Chấm một quả bong bóng. Trả về tập mới, không sửa tập cũ.
 * Quả không hợp lệ (ngoài 1–4, không phải số nguyên) bị bỏ qua, giữ nguyên tập.
 * Chấm lại quả đã chấm vẫn chỉ ghi một lần trong tập.
 */
export function pop(ids: ReadonlySet<number>, id: number): ReadonlySet<number> {
  if (!isValidPop(id)) {
    return ids
  }
  const next = new Set(ids)
  next.add(id)
  return next
}

/**
 * Rung chuông ở lượt hướng dẫn: đúng khi bé đã chấm đúng hai quả hợp lệ khác nhau.
 * Chỉ đếm quả hợp lệ trong tập; thừa hoặc thiếu đều chưa đạt.
 */
export function checkCount(ids: ReadonlySet<number>): boolean {
  let count = 0
  for (const id of ids) {
    if (isValidPop(id)) {
      count += 1
    }
  }
  return count === 2
}
