// Tạo trang nghe thử lời hướng dẫn, một tệp HTML tự chứa, chạy không cần mạng.
// Chạy từ thư mục gốc: node scripts/listen.mjs > docs/pilot/private/nghe.html
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { cues } from '../src/content/vi.ts'

const toybox = (id) => id === 'common.toys' || /^(bubbles|house|bridge|music|silk|scale|frog|detective|rail|words|garden)\./.test(id)
const ids = Object.keys(cues)
const tiny = ids.filter((id) => id.startsWith('tiny.'))
const main = ids.filter((id) => !toybox(id) && !id.startsWith('tiny.'))
const toys = ids.filter(toybox)
if (main.length !== 15 || toys.length !== 122 || tiny.length !== 28) {
  throw new Error(`Cần 15 câu chung và cà rốt, 122 câu Hộp đồ chơi và 28 câu nhóm 1–3 tuổi, có ${main.length}, ${toys.length} và ${tiny.length}`)
}

const escape = (s) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
const data = (path, type) => `data:${type};base64,${readFileSync(new URL(`../public/${path}`, import.meta.url)).toString('base64')}`

const item = (id) => {
  const { text, file } = cues[id]
  return `<li>
  <p class="id"><code>${escape(id)}</code></p>
  <p class="line" lang="vi">${escape(text)}</p>
  <audio controls preload="metadata" aria-label="Nghe ${escape(id)}: ${escape(text)}" src="${data(file, 'audio/wav')}"></audio>
</li>`
}

const css = `/* Hallmark · shape: app screen · genre: playful · theme: custom (EduNova, src/app/theme.css)
 * idea: "Người lớn nghe từng câu trên loa thật." · vibe: "Sunlit Vietnamese cut-paper picture book"
 * paper: oklch(98% 0.028 87) · accent: oklch(49% 0.095 178) · display and body: system fonts
 * nav: none · signature: each line set large beside its own player · v2.0.0 */
/* Hallmark · pre-emit critique: P4 H4 E4 S4 R4 V4 · weakest: H, a utility sheet with no picture by design */
:root {
  --font-display: system-ui, sans-serif;
  --font-body: system-ui, sans-serif;
  --font-code: ui-monospace, monospace;
  --color-paper: oklch(98% 0.028 87);
  --color-ink: oklch(33% 0.063 185);
  --color-accent: oklch(49% 0.095 178);
  --color-accent-ink: var(--color-paper);
  --color-focus: oklch(29% 0.11 260);
  --color-crust: oklch(86% 0.068 80);
  --color-light: oklch(99% 0.01 85);
  --radius: 1.25rem;
}
*, *::before, *::after { box-sizing: border-box; }
html, body { overflow-x: clip; }
html { scrollbar-color: var(--color-accent) var(--color-paper); }
::selection { color: var(--color-accent-ink); background: var(--color-accent); }
body { margin: 0; font: 1.0625rem/1.5 var(--font-body); color: var(--color-ink); background: var(--color-paper); }
main { width: min(100% - 2rem, 46rem); margin: 0 auto; padding: 2.5rem 0 4rem; }
h1, h2 { min-width: 0; margin: 0; font: 800 2.25rem/1.15 var(--font-display); color: var(--color-accent); overflow-wrap: break-word; text-wrap: balance; }
h2 { margin-top: 2.5rem; font-size: 1.6rem; }
.lead { margin: 0.75rem 0 0; max-width: 38rem; }
.note { margin: 0.35rem 0 0; font-size: 0.95rem; }
ol { list-style: none; margin: 1rem 0 0; padding: 0; display: grid; gap: 0.9rem; }
li { padding: 1rem 1.1rem; background: var(--color-light); border: 2px solid var(--color-crust); border-radius: var(--radius); }
li p { margin: 0; }
.id code { font: 0.9rem/1.4 var(--font-code); }
.note code { white-space: nowrap; }
.line { margin-top: 0.25rem; font-size: 1.25rem; font-weight: 700; }
audio { display: block; width: 100%; margin-top: 0.75rem; }
audio:focus-visible { outline: 3px solid var(--color-focus); outline-offset: 3px; }
@media (prefers-reduced-motion: reduce) { * { animation: none; transition: none; } }`

// Chỉ một tệp phát tại một thời điểm: tệp mới bắt đầu thì dừng các tệp khác.
const js = `document.addEventListener('play', (e) => {
  for (const a of document.querySelectorAll('audio')) if (a !== e.target) a.pause()
}, true)`
const hash = createHash('sha256').update(js).digest('base64')

process.stdout.write(`<!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; media-src data:; style-src 'unsafe-inline'; script-src 'sha256-${hash}'; form-action 'none'; base-uri 'none'">
<meta name="description" content="Trang nghe thử ${ids.length} lời hướng dẫn tiếng Việt của EduNova trước buổi chơi thử.">
<meta name="referrer" content="no-referrer">
<title>Nghe thử lời hướng dẫn EduNova</title>
<style>
${css}
</style>
</head>
<body>
<main>
<h1>Nghe thử lời hướng dẫn</h1>
<p class="lead">Nghe từng câu trên loa sẽ dùng khi chơi. Đánh dấu kết quả trên bản giấy.</p>
<section aria-labelledby="main-title">
<h2 id="main-title">Bữa tiệc thỏ con</h2>
<p class="note">${main.length} câu dùng chung và trong Bữa tiệc thỏ con.</p>
<ol>
${main.map(item).join('\n')}
</ol>
</section>
<section aria-labelledby="toys-title">
<h2 id="toys-title">Hộp đồ chơi</h2>
<p class="note">${toys.length} câu cho bản đồ và mười một trò chơi.</p>
<ol>
${toys.map(item).join('\n')}
</ol>
</section>
<section aria-labelledby="tiny-title">
<h2 id="tiny-title">Nhóm 1–3 tuổi</h2>
<p class="note">${tiny.length} câu cho Ú òa và Chạm bạn kêu.</p>
<ol>
${tiny.map(item).join('\n')}
</ol>
</section>
</main>
<script>${js}</script>
</body>
</html>
`)
