import { useEffect, useRef, useState } from 'react'
import { resolveCue } from '../content/catalog'
import type { Controls } from '../runtime/contract'
import { asset } from '../runtime/registry'
import { playCue, stopCue } from './audio'
import './camera.css'

type Phase = 'off' | 'asking' | 'starting' | 'seeking' | 'tracking' | 'paused' | 'error'

export function useCamera() {
  const [phase, setPhase] = useState<Phase>('off')
  const controls = useRef<Controls | null>(null)
  const cursor = useRef<HTMLDivElement>(null)
  const disconnect = useRef<(() => void) | null>(null)
  const pause = useRef<(() => void) | null>(null)
  const live = phase === 'seeking' || phase === 'tracking' || phase === 'paused'
  const active = live || phase === 'starting'

  function stop() {
    disconnect.current?.()
    disconnect.current = null
    pause.current = null
    setPhase('off')
  }

  async function enable() {
    setPhase('starting')
    controls.current?.dispatch({ kind: 'cancel' })
    let cancelled = false
    disconnect.current = () => { cancelled = true }
    function error() {
      stop()
      setPhase('error')
    }
    try {
      const [{ createCamera }, { connectHand }] = await Promise.all([
        import('../vision/camera'), import('../input/hand'),
      ])
      if (cancelled) return
      disconnect.current = connectHand(createCamera(), {
        controls: () => controls.current,
        ready: callback => { pause.current = callback },
        state: value => {
          setPhase(value)
          if (value === 'seeking') void playCue(resolveCue('common.hand'))
          if (value === 'paused') void playCue(resolveCue('common.pause'))
          if (value === 'tracking' && !controls.current) void playCue(resolveCue('common.intro'))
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
    } catch {
      if (!cancelled) error()
    }
  }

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
      {phase === 'error' && (
        <p className="camera-notice" role="alert">
          Không dùng được camera. Cả nhà chơi bằng chuột hoặc chạm nhé!
          <button type="button" onClick={stop} aria-label="Đóng thông báo">×</button>
        </p>
      )}
      {phase === 'starting' && <p className="camera-notice">Đang mở camera…</p>}
      {(phase === 'seeking' || phase === 'paused') && (
        <div className="camera-guide">
          <svg viewBox="0 0 64 64" aria-hidden="true">
            <path d="M17 34V15a4 4 0 0 1 8 0v14V9a4 4 0 0 1 8 0v20V12a4 4 0 0 1 8 0v18V19a4 4 0 0 1 8 0v22c0 23-25 25-33 11L5 35q-1-9 7-6Z" />
          </svg>
          {nova}
          <p>Đưa một tay vào giữa và giữ yên nhé!</p>
        </div>
      )}
      {active && <div ref={cursor} className="hand-cursor" hidden role="progressbar" aria-label="Giữ tay để chọn" />}
    </>
  )
  return {
    buttons, overlay, active, stop, toggle,
    onReady(input: Controls | null) { controls.current = input },
  }
}
