import { useEffect, useRef, useState } from 'react'
import { resolveCue } from '../content/catalog'
import type { Controls } from '../runtime/contract'
import { asset } from '../runtime/registry'
import type { Stage } from '../vision/camera'
import type { Probe, ProbeSummary, Stats } from '../vision/probe'
import type { GrabMode } from '../input/hand'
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
// The in-flow welcome notice can open below the fold on a portrait screen.
const reveal = (element: HTMLElement | null) => {
  if (element?.closest('.welcome-actions')) element.scrollIntoView({ block: 'nearest' })
}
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

export function useCamera(introduction: string) {
  const intro = useRef(introduction)
  useEffect(() => { intro.current = introduction }, [introduction])
  const [phase, setPhase] = useState<Phase>('off')
  const [stage, setStage] = useState<Step>('permission')
  const [failure, setFailure] = useState<Failure>('other')
  // Kept in memory only, so a parent chooses again after a reload.
  const [grab, setGrab] = useState<GrabMode>('grip')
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
      }, grab)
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
  // A key per state remounts the notice, so the reveal runs again when its text grows.
  // The welcome screen places this in flow. A fixed notice there covers the main buttons on a phone.
  const notice = phase === 'error' ? (
    <p key="error" className="camera-notice" role="alert" ref={reveal}>
      {failures[failure]}
      <button type="button" onClick={enable}>Thử lại</button>
      <button type="button" onClick={stop} aria-label="Đóng thông báo">×</button>
    </p>
  ) : phase === 'starting' ? <p key={stage} className="camera-notice" aria-live="polite" ref={reveal}>{stages[stage]}</p> : null
  const overlay = (
    <>
      {phase === 'asking' && (
        <dialog className="camera-permission" aria-labelledby="camera-title"
          ref={element => { element?.showModal() }} onCancel={stop}>
          {nova}
          <h2 id="camera-title">Chơi bằng một tay</h2>
          <p>Đưa một tay vào giữa để bắt đầu. Với chuông và nút bấm, bé giữ tay yên cho đến khi vòng tròn đầy.</p>
          <fieldset>
            <legend>Cách cầm cà rốt và khối gỗ</legend>
            <label>
              <input type="radio" name="grab" checked={grab === 'grip'} onChange={() => setGrab('grip')} />
              <span><strong>Nắm tay để cầm</strong> Xòe tay chỉ vào đồ vật, nắm tay để cầm, di chuyển rồi xòe tay để thả.</span>
            </label>
            <label>
              <input type="radio" name="grab" checked={grab === 'dwell'} onChange={() => setGrab('dwell')} />
              <span><strong>Giữ yên để cầm</strong> Giữ tay yên trên đồ vật để cầm, rồi giữ yên trên chỗ thả.</span>
            </label>
          </fieldset>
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
            <path d="M17 34V15a4 4 0 0 1 8 0v14V9a4 4 0 0 1 8 0v20V12a4 4 0 0 1 8 0v18V19a4 4 0 0 1 8 0v22c0 23-25 25-33 11L5 35q-1-9 7-6Z" />
          </svg>
          {nova}
          <p>Đưa một tay vào giữa và giữ yên nhé!{grab === 'grip' && <><br />Rồi nắm tay để cầm, xòe tay để thả.</>}</p>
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
          <path d="M17 34V15a4 4 0 0 1 8 0v14V9a4 4 0 0 1 8 0v20V12a4 4 0 0 1 8 0v18V19a4 4 0 0 1 8 0v22c0 23-25 25-33 11L5 35q-1-9 7-6Z" />
        </svg>
        <svg className="hand-closed" viewBox="0 0 64 64" aria-hidden="true">
          <path d="M14 30q0-8 8-8h24q8 0 8 8v10c0 16-12 20-22 20S14 54 14 42Z" />
          <path d="M23 22v12M32 22v12M41 22v12M14 36q-8-1-6-9 2-5 10-3" />
        </svg>
      </div>}
    </>
  )
  return {
    buttons, overlay, notice, active, stop, toggle,
    onReady(input: Controls | null) { controls.current = input },
  }
}
