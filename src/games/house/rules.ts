/**
 * Quy tắc thuần cho trò "Ngôi nhà hình khối" ở chế độ có hướng dẫn.
 * Bé chọn một khối gỗ; chỉ khối hình tròn khớp ô cửa sổ.
 */

export type Shape = 'circle' | 'square' | 'triangle'

/** Kết quả khi bé chọn một hình: khớp ô cửa hoặc thử lại. */
export type Fit = 'fit' | 'retry'

/**
 * Kiểm tra hình trước khi hiệu ứng khớp chạy. Hàm thuần, không có trạng thái.
 * Chỉ hình tròn khớp; hình vuông và tam giác cho bé thử lại,
 * kể cả khi cùng màu hay cùng kích thước.
 */
export function choose(shape: Shape): Fit {
  return shape === 'circle' ? 'fit' : 'retry'
}
