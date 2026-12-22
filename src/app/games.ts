import type { Game } from '../runtime/contract'

/**
 * Danh sách game đã đăng ký. MVP bắt đầu trống: trò picnic sẽ được thêm
 * khi scene của nó sẵn sàng, nên màn hình chính luôn ở trạng thái chuẩn bị.
 */
export const games: Game[] = []
