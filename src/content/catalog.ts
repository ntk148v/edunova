import { asset } from '../runtime/registry'
import { cues as viCues } from './vi'

/** Một lời thoại: chữ trên màn hình, âm thanh và gợi ý hình ảnh đi cùng nhau. */
export interface Cue {
  /** Câu hiển thị và được ghi trọn trong tệp âm thanh tương ứng. */
  text: string
  /** URL âm thanh đầy đủ, ghép qua asset() theo base của lần triển khai. */
  audio: string
  /** Gợi ý hình ảnh cho trẻ chưa biết đọc, kể cả khi tắt âm. */
  visualHint: string
}

/** Nguồn lời thoại khai báo trong tệp nội dung: đường dẫn chưa ghép base. */
export interface CueSource {
  text: string
  file: string
  visualHint: string
}

/**
 * Tách ngôn ngữ giao diện, hướng dẫn và học tập. resolveCue dùng ngôn ngữ
 * hướng dẫn (instruction) để chọn lời thoại.
 */
export interface Languages {
  ui: string
  instruction: string
  learning: string
}

/** Mặc định cả ba lớp đều là tiếng Việt. */
export const defaultLanguages: Languages = { ui: 'vi', instruction: 'vi', learning: 'vi' }

/**
 * Bảng lời thoại theo mã ngôn ngữ. Thêm bảng mới chỉ bằng một bản dịch
 * có đủ id; thiếu bảng sẽ tự trở về tiếng Việt.
 */
const tables: Record<string, Record<string, CueSource>> = { vi: viCues }

/** Thứ tự bảng tra cho một cấu hình ngôn ngữ: ngôn ngữ hướng dẫn trước, tiếng Việt sau. */
function lookupOrder(langs: Languages): string[] {
  return [...new Set([langs.instruction, defaultLanguages.instruction])]
}

/**
 * Giải một lời thoại theo id. Bỏ qua bảng chưa có, trở về tiếng Việt khi
 * thiếu bản dịch; id không tồn tại là lỗi nội dung nên dừng sớm với thông báo rõ.
 */
export function resolveCue(id: string, langs: Languages = defaultLanguages): Cue {
  for (const lang of lookupOrder(langs)) {
    const source = tables[lang]?.[id]
    if (source) {
      return { text: source.text, audio: asset(source.file), visualHint: source.visualHint }
    }
  }
  throw new Error(`Không có lời thoại cho id "${id}"`)
}
