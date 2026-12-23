import { useEffect, useRef, useState } from 'react'
import { resolveCue } from '../content/catalog'
import type { Controls } from '../runtime/contract'
import { asset } from '../runtime/registry'
import type { Stage } from '../vision/camera'
import type { Probe, ProbeSummary, Stats } from '../vision/probe'
import { playCue, playTone, stopCue } from './audio'
import './camera.css'

type Phase = 'off' | 'asking' | 'starting' | 'seeking' | 'tracking' | 'paused' | 'error'

// An adult opens the page with this query to measure frame timing. Nothing is stored or sent.
const probing = () => new URLSearchParams(location.search).has('kiem-tra-camera')
const ms = (s: Stats | null) => s ? `${s.p50} / ${s.p95} / ${s.max} ms` : '—'

// 'permission' covers module loading and the browser prompt, which a parent may read slowly.
type Step = 'permission' | Stage
const stages: Record<Step, string> = {
  permission: 'Đang mở camera… Nếu trình duyệt hỏi, hãy cho phép dùng camera.',
  video: 'Đang bật hình từ camera…',
  model: 'Đang chuẩn bị nhận diện tay… Có thể mất đến 2 phút.',
  frame: 'Đang chờ hình đầu tiên từ camera…',
}
// The model step has its own bound in the camera. The first frame has the hand watchdog.
const limits: Partial<Record<Step, number>> = { permission: 120_000, video: 30_000 }
const fallback = 'rồi thử lại, hoặc chơi bằng chuột hoặc chạm nhé!'
const failures = {
  denied: `Trình duyệt chưa cho dùng camera. Hãy cho phép camera ${fallback}`,
  permission: `Camera chưa được mở. Hãy trả lời câu hỏi của trình duyệt về camera ${fallback}`,
  busy: `Camera đang bận. Hãy đóng ứng dụng khác đang dùng camera ${fallback}`,
  missing: `Không tìm thấy camera. Hãy cắm camera ${fallback}`,
  video: `Camera chưa gửi hình. Hãy kiểm tra camera ${fallback}`,
  model: `Chuẩn bị nhận diện tay quá 2 phút. Hãy kiểm tra mạng ${fallback}`,
  frame: `Chưa nhận được hình để nhận diện tay. Hãy kiểm tra camera ${fallback}`,
  other: 'Không dùng được camera. Hãy thử lại, hoặc cả nhà chơi bằng chuột hoặc chạm nhé!',
}
export type Failure = keyof typeof failures
const errorNames: Record<string, Failure> = {
  NotAllowedError: 'denied', SecurityError: 'denied',
  NotReadableError: 'busy', AbortError: 'busy',
  NotFoundError: 'missing',
}
export function classify(error: unknown): Failure {
  if (error instanceof DOMException) return errorNames[error.name] ?? 'other'
  if (typeof error === 'object' && error && 'stage' in error && typeof error.stage === 'string') {
    if (error.stage in failures) return error.stage as Failure
  }
  return 'other'
}

const openHand = 'M17 34V15a4 4 0 0 1 8 0v14V9a4 4 0 0 1 8 0v20V12a4 4 0 0 1 8 0v18V19a4 4 0 0 1 8 0v22c0 23-25 25-33 11L5 35q-1-9 7-6Z'
const fist = (
  <>
    <path d="M14 30q0-8 8-8h24q8 0 8 8v10c0 16-12 20-22 20S14 54 14 42Z" />
    <path d="M23 22v12M32 22v12M41 22v12M14 36q-8-1-6-9 2-5 10-3" />
  </>
)
const pointer = 'M18 6a4 4 0 0 1 8 0v12h8a5 5 0 0 1 5 5v6c0 5-4 9-9 9h-8c-6 0-10-4-10-10v-7a3 3 0 0 1 6 0v3Z'

// Same shapes as the live hand cursor, so a child meets them again during play.
function Hand({ closed, x = 0, y = 0 }: { closed?: boolean, x?: number, y?: number }) {
  return (
    <svg className={closed ? 'demo-fist' : 'demo-open'} x={10 + x} y={4 + y} width="40" height="40" viewBox="0 0 64 64">
      {closed ? fist : <path d={openHand} />}
    </svg>
  )
}
function Carrot({ x = 0, y = 0 }: { x?: number, y?: number }) {
  return (
    <g className="demo-carrot" transform={`translate(${x} ${y})`}>
      <path className="demo-leaf" d="M30 46q-8-4-8-10 6 1 8 6 2-5 8-6 0 6-8 10Z" />
      <path d="M22 47q8-4 16 0l-7 26q-1 2-2 0Z" />
    </g>
  )
}

// A wordless picture of both hand moves. Motion runs only without a reduced-motion preference.
function GestureDemo() {
  return (
    <div className="gesture-demo" aria-hidden="true">
      <svg viewBox="0 -8 160 88">
        <ellipse className="demo-plate" cx="130" cy="72" rx="26" ry="6" />
        <g className="demo-move">
          <g className="demo-carry"><Carrot /></g>
          <g className="demo-carry"><g className="demo-hand"><Hand /><Hand closed /></g></g>
        </g>
        <g className="demo-still">
          <Carrot /><Hand y={-10} />
          <path className="demo-path" d="M44 16q34-16 68 0m-9-7 9 7-11 2" />
          <Carrot x={50} /><Hand closed x={50} />
          <Carrot x={100} y={-4} /><Hand x={100} y={-12} />
        </g>
      </svg>
      <svg viewBox="0 0 80 80">
        <circle className="demo-ripple" cx="40" cy="28" r="18" />
        <circle className="demo-bubble" cx="40" cy="28" r="16" />
        <g className="demo-tap">
          <svg className="demo-point" x="23" y="28" width="34" height="31" viewBox="0 0 44 40"><path d={pointer} /></svg>
        </g>
      </svg>
    </div>
  )
}

const silkHand = (
  <>
    <path d="M16 36 10 10q0-8 8-4l8 20h15l6-13q7-5 8 3l-4 26c-3 21-26 24-36 9L3 34q-1-9 7-4Z" />
    <rect x="24" y="23" width="10" height="18" rx="5" fill="var(--color-gold)" />
    <rect x="34" y="24" width="10" height="18" rx="5" fill="var(--color-gold)" />
  </>
)

function SilkDemo() {
  return <div className="gesture-demo" aria-hidden="true">
    <svg viewBox="0 0 166 64" fill="var(--color-paper)" stroke="var(--color-ink)" strokeWidth="3" strokeLinejoin="round">
      <path d={openHand} />
      <path d="M64 32h29m-9-9 9 9-9 9" fill="none" />
      <g transform="translate(105)">
        {silkHand}
      </g>
    </svg>
  </div>
}

function HoldDemo() {
  return <div className="gesture-demo" aria-hidden="true">
    <svg viewBox="0 0 96 88">
      <circle cx="48" cy="44" r="39" fill="var(--color-paper)" stroke="var(--color-gold)" strokeWidth="6" />
      <Hand x={18} y={10} />
    </svg>
  </div>
}

export function useCamera(introduction: string, gesture: 'picnic' | 'silk' | 'hold') {
  const silk = gesture === 'silk'
  const demo = silk ? <SilkDemo /> : gesture === 'hold' ? <HoldDemo /> : <GestureDemo />
  const intro = useRef(introduction)
  useEffect(() => { intro.current = introduction }, [introduction])
  const [phase, setPhase] = useState<Phase>('off')
  const [stage, setStage] = useState<Step>('permission')
  const [failure, setFailure] = useState<Failure>('other')
  const controls = useRef<Controls | null>(null)
  const cursor = useRef<HTMLDivElement>(null)
  const disconnect = useRef<(() => void) | null>(null)
  const pause = useRef<(() => void) | null>(null)
  const failStart = useRef<((cause: unknown) => void) | null>(null)
  const [probe, setProbe] = useState<Probe | null>(null)
  const [summary, setSummary] = useState<ProbeSummary | null>(null)
  const live = phase === 'seeking' || phase === 'tracking' || phase === 'paused'
  const active = live || phase === 'starting'

  function stop() {
    disconnect.current?.()
    disconnect.current = null
    pause.current = null
    setPhase('off')
  }

  async function enable() {
    disconnect.current?.()
    setPhase('starting')
    setStage('permission')
    controls.current?.dispatch({ kind: 'cancel' })
    let cancelled = false
    disconnect.current = () => { cancelled = true }
    function error(cause?: unknown) {
      if (cancelled) return
      stop()
      setFailure(classify(cause))
      setPhase('error')
    }
    failStart.current = error
    try {
      const [{ createCamera }, { connectHand }, measure] = await Promise.all([
        import('../vision/camera'), import('../input/hand'),
        probing() ? import('../vision/probe') : null,
      ])
      if (cancelled) return
      const next = measure?.createProbe() ?? null
      setProbe(next)
      setSummary(null)
      const close = connectHand(createCamera(undefined, next?.record), {
        controls: () => controls.current,
        ready: callback => { pause.current = callback },
        starting: setStage,
        state: value => {
          setPhase(value)
          if (value === 'seeking') void playCue(resolveCue('common.hand'))
          if (value === 'paused') void playCue(resolveCue('common.pause'))
          if (value === 'tracking' && !controls.current) void playCue(resolveCue(intro.current))
        },
        sound: playTone,
        drawProgress(point, progress, look) {
          const ring = cursor.current
          if (!ring) return
          ring.hidden = !point
          if (!point) return
          if (look) ring.dataset.look = look
          else delete ring.dataset.look
          ring.style.left = point.x + 'px'
          ring.style.top = point.y + 'px'
          ring.style.setProperty('--dwell', progress + 'turn')
          ring.setAttribute('aria-valuenow', String(Math.round(progress * 100)))
        },
        error,
      })
      disconnect.current = () => {
        cancelled = true
        close()
      }
    } catch (cause) {
      error(cause)
    }
  }

  useEffect(() => {
    const limit = phase === 'starting' ? limits[stage] : undefined
    if (!limit) return
    // Late tracks after this timeout are released by the camera itself.
    const timer = setTimeout(() => failStart.current?.({ stage }), limit)
    return () => clearTimeout(timer)
  }, [phase, stage])

  useEffect(() => {
    // Keep the last numbers readable after stop, but stop refreshing them.
    if (!probe || !live) return
    const timer = setInterval(() => setSummary(probe.summary()), 1000)
    return () => {
      clearInterval(timer)
      setSummary(probe.summary())
    }
  }, [probe, live])

  useEffect(() => {
    function hide() {
      if (document.hidden) stop()
    }
    function pointer(event: PointerEvent) {
      if (event.target instanceof HTMLCanvasElement) stop()
    }
    window.addEventListener('pagehide', stop)
    document.addEventListener('visibilitychange', hide)
    document.addEventListener('pointerdown', pointer, true)
    return () => {
      window.removeEventListener('pagehide', stop)
      document.removeEventListener('visibilitychange', hide)
      document.removeEventListener('pointerdown', pointer, true)
      disconnect.current?.()
    }
  }, [])

  function toggle() {
    stopCue()
    if (active) stop()
    else setPhase('asking')
  }

  const label = live ? 'Tắt camera' : active ? 'Hủy bật camera' : 'Bật camera'
  const buttons = (
    <>
      <button type="button" aria-label={label} onClick={toggle} className={active ? 'camera-on' : undefined}>
        <svg viewBox="0 0 32 32" aria-hidden="true" strokeWidth="3">
          <rect x="2" y="7" width="18" height="18" rx="4" />
          <path d="m20 13 8-5q2-1 2 1v14q0 2-2 1l-8-5" />
          {active && <circle cx="11" cy="16" r="4" fill="currentColor" stroke="none" />}
        </svg>
        <span>{label}</span>
      </button>
      {live && (
        <button type="button" onClick={() => pause.current?.()} disabled={phase !== 'tracking'}
          aria-label="Tạm dừng" title="Tạm dừng để đổi lượt">
          <svg viewBox="0 0 32 32" aria-hidden="true" strokeWidth="3">
            <path d="M10 6v20M22 6v20" strokeWidth="6" />
          </svg>
        </button>
      )}
    </>
  )
  const nova = <span className="nova-sprite" aria-hidden="true"
    style={{ backgroundImage: `url(${asset('art/picnic/sheet.png')})` }} />
  const notice = phase === 'error' ? (
    <p key="error" className="camera-notice" role="alert">
      {failures[failure]}
      <button type="button" onClick={enable}>Thử lại</button>
      <button type="button" onClick={stop} aria-label="Đóng thông báo">×</button>
    </p>
  ) : phase === 'starting' ? <p key={stage} className="camera-notice" aria-live="polite">{stages[stage]}</p> : null
  const overlay = (
    <>
      {phase === 'asking' && (
        <dialog className="camera-permission" aria-labelledby="camera-title"
          ref={element => { element?.showModal() }} onCancel={stop}>
          {nova}
          <h2 id="camera-title">Chơi bằng một tay</h2>
          {demo}
          <p>Đưa một tay vào giữa màn hình để bắt đầu.</p>
          {gesture === 'hold' ? <p>Xòe tay, giữ yên trên hình đến khi vòng tròn đầy. Di chuyển tay ra ngoài hình trước khi chọn lại.</p>
            : silk ? <p>Xòe tay ngắm đèn hoặc giỏ. Khi vòng vàng hiện ra, gập ngón giữa và ngón áp út.
            Giữ ngón trỏ và ngón út duỗi để bắn tơ. Xòe tay lại để bắn tiếp. Giữ yên trên nút để chọn.</p> : <ul>
            <li><strong>Cầm và thả:</strong> xòe tay chỉ vào đồ vật, nắm tay để cầm, di chuyển rồi xòe tay để thả.</li>
            <li><strong>Bong bóng và trống:</strong> chỉ ngón trỏ để chọc bong bóng hoặc gõ trống.</li>
            <li><strong>Chuông và nút:</strong> xòe tay, giữ yên đến khi vòng tròn đầy.</li>
          </ul>}
          <p>EduNova chỉ xử lý hình ảnh trên thiết bị này. Không dùng micro, không lưu hay gửi hình ảnh và vị trí tay.</p>
          <p>Tắt camera bất cứ lúc nào để chơi bằng chuột hoặc chạm.</p>
          <div>
            <button type="button" onClick={stop}>Quay lại</button>
            <button type="button" onClick={enable}>Bật camera</button>
          </div>
        </dialog>
      )}
      {(phase === 'seeking' || phase === 'paused') && (
        <div className="camera-guide">
          <svg viewBox="0 0 64 64" aria-hidden="true">
            <path d={openHand} />
          </svg>
          {nova}
          {demo}
          <p>Đưa một tay vào giữa và giữ yên nhé!<br />{gesture === 'hold' ? 'Giữ yên trên hình để chọn nhé!' : silk ? 'Rồi xòe tay ngắm đèn nhé!' : 'Rồi nắm tay để cầm, xòe tay để thả.'}</p>
        </div>
      )}
      {summary && (
        <aside className="camera-probe" aria-label="Đo kỹ thuật camera">
          <h2>Đo kỹ thuật camera</h2>
          <dl>
            <dt>Khung đã xử lý</dt><dd>{summary.frames}</dd>
            <dt>Khoảng cách khung</dt>
            <dd>{ms(summary.interval)}{summary.interval && ` · ~${Math.round(1000 / Math.max(1, summary.interval.p50))} khung/giây`}</dd>
            <dt>Nhận diện tay</dt><dd>{ms(summary.detect)}</dd>
            <dt>Trễ xử lý</dt><dd>{ms(summary.latency)}</dd>
            <dt>Giữ tay chủ động</dt><dd>{summary.holdMs} ms, tính riêng</dd>
          </dl>
          <p>Số liệu: trung vị / p95 / cao nhất của 300 khung gần nhất. Chỉ nằm trong bộ nhớ của trang này.</p>
          <p>{summary.captured
            ? 'Trễ xử lý tính từ lúc camera ghi khung hình đến khi xử lý xong thao tác.'
            : 'Trình duyệt không báo lúc ghi khung hình. Trễ xử lý tính từ lúc hiện khung hình, nên thấp hơn thực tế.'}</p>
        </aside>
      )}
      {active && <div ref={cursor} className="hand-cursor" hidden role="progressbar" aria-label="Giữ tay để chọn">
        <svg className="hand-open" viewBox="0 0 64 64" aria-hidden="true">
          <path d={openHand} />
        </svg>
        {silk && <svg className="hand-silk" viewBox="0 0 64 64" aria-hidden="true">{silkHand}</svg>}
        <svg className="hand-closed" viewBox="0 0 64 64" aria-hidden="true">{fist}</svg>
        {/* The fingertip touches the top center, where the aim dot sits. */}
        <svg className="hand-point" viewBox="0 0 44 40" aria-hidden="true">
          <path d={pointer} />
        </svg>
      </div>}
    </>
  )
  return {
    buttons, overlay, notice, active, stop, toggle,
    onReady(input: Controls | null) { controls.current = input },
  }
}
