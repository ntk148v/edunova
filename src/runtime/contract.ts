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
  effect?(id: 'pop' | 'bell'): void
  /** A soft drum note: 0 low, 1 middle, 2 high. Silent when muted. */
  note?(index: 0 | 1 | 2): void
  /** Speak a cue. `ended` runs once when it ends on its own, or at once if it cannot play. */
  cue?(id: string, ended?: () => void): void
  onState?(state: PlayState): void
  onReady?(controls: Controls | null): void
  onError?(): void
}

export type Action =
  | { kind: 'select' | 'grab' | 'drop'; target: string }
  | { kind: 'cancel' | 'pause'; /** A deliberate hand release over nothing: return the item gently. */ gentle?: true }
  | { kind: 'pause'; /** The only hand left the camera for longer than the loss grace. */ reason: 'lost' }

export interface PlayState {
  task: string
  skill: string
  status: string
  hinted: boolean
  interrupted: boolean
  done: boolean
  /** Challenge level 1..6, also while done. Omitted in free play and in games without levels. */
  level?: number
  /** The optional extra challenge is on. It has no level and no record. */
  bonus?: boolean
  /** Full cue key for the heading and Nghe lại in the current state, e.g. 'music.echo.3'. Also set on done when it differs. */
  prompt?: string
  /** Route puzzle controls. A null budget means unlimited shots. */
  route?: {
    remaining: number | null
    canUndo: boolean
    stuck: boolean
    /** Friends rescued so far, in the extra challenge. */
    saved?: number
  }
}

export interface Controls {
  /** On wide targets a move within the same control must not repeat a held selection. */
  readonly requireDwellExit?: boolean
  hitTest(x: number, y: number): string | null
  dispatch(action: Action): void
  isGrabbable?(target: string): boolean
  /** Opt-in for webcam play: a pointing index fingertip selects this target at once, without a hold. */
  isTappable?(target: string): boolean
  /**
   * Opt-in for webcam play: this target is shot with silk. An open palm held still over it arms it
   * (see `hover`), then folding to index and little finger out dispatches one `select`.
   * It never selects by dwell or tap.
   */
  isSilkTarget?(target: string): boolean
  isHolding(): boolean
  /** Webcam aim over a grabbable item, or null. Only a highlight: it never changes the board. */
  hover?(target: string | null): void
  preview(x: number, y: number): void
  /**
   * Start a fresh challenge. Levelled games receive the 1-based level the child picked (default 1)
   * and act only from free play or a finished round.
   */
  next(level?: number): void
  /** Start the game's extra challenge. Like `next`, it acts only from free play or a finished round. */
  startBonus?(): void
}

/** SceneFactory tạo một Phaser.Scene mới từ cổng phiên. */
export type SceneFactory = (port: SessionPort) => Scene

/** Thao tác vào cùng một hợp đồng: chuột, chạm hoặc webcam (tay). */
export type InputKind = 'pointer' | 'touch' | 'hand'

/** Một trò chơi đăng ký vào registry; chưa nạp scene khi chỉ liệt kê. */
export interface Game {
  title?: string
  /** Only completed challenges count in open-ended play. */
  invitationOnly?: boolean
  id: string
  skills: string[]
  locales: string[]
  assets: string[]
  inputs: InputKind[]
  load(): Promise<SceneFactory>
}
