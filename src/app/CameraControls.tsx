import { useEffect, useRef, useState } from 'react'
import { resolveCue } from '../content/catalog'
import type { Controls } from '../runtime/contract'
import { asset } from '../runtime/registry'
import type { Stage } from '../vision/camera'
import type { Probe, ProbeSummary, Stats } from '../vision/probe'
import { playCue, stopCue } from './audio'
import './camera.css'

type Phase = 'off' | 'asking' | 'starting' | 'seeking' | 'tracking' | 'paused' | 'error'

// An adult opens the page with this query to measure frame timing. Nothing is stored or sent.
const probing = () => new URLSearchParams(location.search).has('kiem-tra-camera')
// Covers module loading, the permission prompt and video start. The model step has its own bound.
const CAMERA_MS = 30_000
const ms = (s: Stats | null) => s ? `${s.p50} / ${s.p95} / ${s.max} ms` : '—'

const stages: Record<Stage | 'camera', string> = {
  camera: 'Đang mở camera…',
  model: 'Đang chuẩn bị nhận diện tay… Lần đầu có thể mất vài phút.',
  frame: 'Đang chờ hình đầu tiên từ camera…',
}
type Failure = 'denied' | 'video' | 'model' | 'other'
const failures: Record<Failure, string> = {
  denied: 'Trình duyệt chưa cho dùng camera. Hãy cho phép camera rồi thử lại, hoặc chơi bằng chuột hoặc chạm nhé!',
  video: 'Camera chưa gửi hình. Hãy đóng ứng dụng khác đang dùng camera rồi thử lại, hoặc chơi bằng chuột hoặc chạm nhé!',
  model: 'Chuẩn bị nhận diện tay quá lâu. Hãy kiểm tra mạng rồi thử lại, hoặc chơi bằng chuột hoặc chạm nhé!',
  other: 'Không dùng được camera. Hãy thử lại, hoặc cả nhà chơi bằng chuột hoặc chạm nhé!',
}
// The in-flow welcome notice can open below the fold on a portrait screen.
const reveal = (element: HTMLElement | null) => {
  if (element?.closest('.welcome-actions')) element.scrollIntoView({ block: 'nearest' })
}
function classify(error: unknown): Failure {
  if (error instanceof DOMException && (error.name === 'NotAllowedError' || error.name === 'SecurityError')) return 'denied'
  if (typeof error === 'object' && error && 'stage' in error) {
    if (error.stage === 'model') return 'model'
    if (error.stage === 'video') return 'video'
  }
  return 'other'
}

export function useCamera(introduction: string) {
  const intro = useRef(introduction)
  useEffect(() => { intro.current = introduction }, [introduction])
  const [phase, setPhase] = useState<Phase>('off')
  const [stage, setStage] = useState<Stage | 'camera'>('camera')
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
    setStage('camera')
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
        drawProgress(point, progress) {
          const ring = cursor.current
          if (!ring) return
          ring.hidden = !point
          if (!point) return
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
    if (phase !== 'starting' || stage !== 'camera') return
    // Late tracks after this timeout are released by the camera itself.
    const timer = setTimeout(() => failStart.current?.({ stage: 'video' }), CAMERA_MS)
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
          <p>Camera giúp bé chọn đồ vật bằng cách giữ tay yên cho đến khi vòng tròn đầy.</p>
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
          <p>Đưa một tay vào giữa và giữ yên nhé!</p>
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
      {active && <div ref={cursor} className="hand-cursor" hidden role="progressbar" aria-label="Giữ tay để chọn" />}
    </>
  )
  return {
    buttons, overlay, notice, active, stop, toggle,
    onReady(input: Controls | null) { controls.current = input },
  }
}
