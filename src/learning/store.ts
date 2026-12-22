import type { Outcome, Result } from '../runtime/contract'

/** Cài đặt gia đình lưu cùng kết quả: âm lượng và bố cục gia đình. */
export interface Settings {
  volume: number
  family: boolean
}

/**
 * Kết quả học tập của một gia đình, đọc từ khóa `edunova.v1`. Khi trình duyệt
 * chặn hoặc lỗi lưu, phiên vẫn chơi được bằng bộ nhớ và `persistent` báo rõ
 * rằng dữ liệu sẽ không còn sau khi đóng trang.
 */
export interface Progress {
  put(result: Result): void
  latest(game: string, task: string): Result | null
  all(): Result[]
  /** Xóa kết quả đã lưu; trả về false khi bản ghi cũ không xóa được hoặc không xác nhận được xóa. */
  clear(): boolean
  readonly settings: Settings
  configure(settings: Settings): void
  readonly persistent: boolean
}

/** Khóa duy nhất của ứng dụng trong localStorage; clear không đụng khóa khác. */
const KEY = 'edunova.v1'

const DEFAULT_SETTINGS: Settings = { volume: 1, family: false }

const OUTCOMES: readonly Outcome[] = ['independent', 'helped', 'incomplete']

/** Bản ghi gốc trong storage; chỉ phiên bản 1 được đọc. */
interface Snapshot {
  version: 1
  results: Result[]
  settings: Settings
}

function isOutcome(value: unknown): value is Outcome {
  return typeof value === 'string' && (OUTCOMES as readonly string[]).includes(value)
}

/** Chỉ giữ bốn thuộc tính khai báo của Result; mục sai dạng bị bỏ qua. */
function pickResult(raw: unknown): Result | null {
  if (typeof raw !== 'object' || raw === null) return null
  const record = raw as Record<string, unknown>
  if (
    typeof record.game !== 'string' ||
    typeof record.task !== 'string' ||
    typeof record.skill !== 'string' ||
    !isOutcome(record.outcome)
  ) {
    return null
  }
  return { game: record.game, task: record.task, skill: record.skill, outcome: record.outcome }
}

/** Đọc cài đặt, kẹp âm lượng vào 0..1 và bỏ giá trị sai dạng. */
function pickSettings(raw: unknown): Settings {
  if (typeof raw !== 'object' || raw === null) return { ...DEFAULT_SETTINGS }
  const record = raw as Record<string, unknown>
  const volume =
    typeof record.volume === 'number' && Number.isFinite(record.volume)
      ? Math.min(1, Math.max(0, record.volume))
      : DEFAULT_SETTINGS.volume
  const family = typeof record.family === 'boolean' ? record.family : DEFAULT_SETTINGS.family
  return { volume, family }
}

function emptySnapshot(): Snapshot {
  return { version: 1, results: [], settings: { ...DEFAULT_SETTINGS } }
}

/** Phân tích văn bản lưu trong storage; JSON hỏng hay khác phiên bản trả về rỗng. */
function parse(text: string | null): Snapshot {
  if (text === null) return emptySnapshot()
  try {
    const raw: unknown = JSON.parse(text)
    if (typeof raw !== 'object' || raw === null) return emptySnapshot()
    const record = raw as Record<string, unknown>
    if (record.version !== 1) return emptySnapshot()
    const results = Array.isArray(record.results)
      ? record.results.map(pickResult).filter((item): item is Result => item !== null)
      : []
    return { version: 1, results, settings: pickSettings(record.settings) }
  } catch {
    return emptySnapshot()
  }
}

export function openProgress(storage: () => Storage): Progress {
  // Bộ nhớ phiên luôn dùng được; storage chỉ là lớp giữ dữ liệu qua lại trang.
  let snapshot = emptySnapshot()
  let store: Storage | null = null
  let persistent = false

  try {
    store = storage()
    snapshot = parse(store.getItem(KEY))
    persistent = true
  } catch {
    // Giữ tham chiếu store nếu đã lấy được trước khi lỗi xảy ra để clear vẫn
    // xóa được bản ghi cũ, thay vì báo thành công mà không đụng tới storage.
    persistent = false
  }

  /** Ghi bản ghi xuống storage; lỗi ghi chỉ tắt `persistent`, giữ tham chiếu để clear vẫn xóa được. */
  function save(): void {
    if (!store) return
    try {
      store.setItem(KEY, JSON.stringify(snapshot))
      persistent = true
    } catch {
      persistent = false
    }
  }

  return {
    put(result: Result): void {
      const clean = pickResult(result)
      if (!clean) return
      snapshot.results = snapshot.results.filter(
        (item) => item.game !== clean.game || item.task !== clean.task,
      )
      snapshot.results.unshift(clean)
      save()
    },

    latest(game: string, task: string): Result | null {
      return snapshot.results.find((item) => item.game === game && item.task === task) ?? null
    },

    all(): Result[] {
      return snapshot.results.map((item) => ({ ...item }))
    },

    clear(): boolean {
      snapshot = emptySnapshot()
      // Không có storage thì không xác nhận được xóa; báo false để UI cảnh báo.
      if (!store) return false
      try {
        store.removeItem(KEY)
        return true
      } catch {
        return false
      }
    },

    get settings(): Settings {
      return { ...snapshot.settings }
    },

    configure(next: Settings): void {
      snapshot.settings = pickSettings(next)
      save()
    },

    get persistent(): boolean {
      return persistent
    },
  }
}
