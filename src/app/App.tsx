import { entries } from '../runtime/registry'
import { games } from './games'

/**
 * Màn hình chính. Chưa có game nào đăng ký nên luôn ở trạng thái chuẩn bị:
 * không cho bấm vào chức năng chưa có, không tự phát lượt tiếp theo.
 */
export function App() {
  const available = entries(games)

  return (
    <main>
      <h1>Thung lũng EduNova</h1>
      {available.length === 0 ? (
        <section aria-live="polite">
          <p>Đang chuẩn bị ra mắt. Các bạn Bông và Nova sắp đến nơi!</p>
          <button type="button" disabled>
            Chơi ngay
          </button>
        </section>
      ) : (
        <section>
          <p>Chọn một trò chơi để bắt đầu nhé.</p>
          <button type="button">Chơi ngay</button>
        </section>
      )}
    </main>
  )
}
