import type { Scene } from 'phaser'

export type { Scene }

/** Kết quả một lượt chơi: trẻ tự làm, có được giúp, hay chưa hoàn thành. */
export type Outcome = 'independent' | 'helped' | 'incomplete'

/** Kết quả playing session được trẻ xác nhận, gửi về phiên điều phối. */
export interface Result {
  game: string
  task: string
  skill: string
  outcome: Outcome
}

/**
 * Cổng phiên giữa React (điều phối) và scene Phaser (diễn ra trò chơi).
 * Scene chỉ báo kết quả khi trẻ xác nhận, không tự chạy lượt tiếp theo.
 */
export interface SessionPort {
  report(result: Result): void
  exit(): void
}

/** SceneFactory tạo một Phaser.Scene mới từ cổng phiên. */
export type SceneFactory = (port: SessionPort) => Scene

/** Thao tác vào cùng một hợp đồng: chuột, chạm hoặc webcam (tay). */
export type InputKind = 'pointer' | 'touch' | 'hand'

/** Một trò chơi đăng ký vào registry; chưa nạp scene khi chỉ liệt kê. */
export interface Game {
  id: string
  skills: string[]
  locales: string[]
  assets: string[]
  inputs: InputKind[]
  load(): Promise<SceneFactory>
}
