import type { Game } from './contract'

/**
 * Ghép đường dẫn tài nguyên tương đối với base URL của lần triển khai.
 * Mặc định lấy từ import.meta.env.BASE_URL (Vite bơm theo tùy chọn `base`).
 */
export function asset(path: string, base: string = import.meta.env.BASE_URL): string {
  const prefix = base.endsWith('/') ? base : `${base}/`
  const suffix = path.replace(/^\/+/, '')
  return `${prefix}${suffix}`
}

/**
 * Liệt kê id của các game đã đăng ký. Chỉ đọc metadata, không gọi load()
 * nên không bao giờ nạp scene chỉ để hiển thị danh sách.
 */
export function entries(games: Game[]): string[] {
  return games.map((game) => game.id)
}
