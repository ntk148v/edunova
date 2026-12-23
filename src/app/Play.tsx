import { useEffect, useEffectEvent, useRef, useState, type ReactNode } from 'react'
import { resolveCue } from '../content/catalog'
import { assess } from '../learning/assess'
import type { Controls, Game, PlayState, SessionPort } from '../runtime/contract'
import { mount } from '../runtime/host'
import './play.css'

type Props = SessionPort & { game: Game; tip?: string; children?: ReactNode }

export function Play({ game, tip, exit, report, cue, effect, note, onReady, onState, onError, children }: Props) {
  const host = useRef<HTMLDivElement>(null)
  const controls = useRef<Controls | null>(null)
  const [state, setState] = useState<PlayState>()
  const [failed, setFailed] = useState(false)

  function recordRound(round: PlayState, end: 'done' | 'stop') {
    const { task, skill, hinted, interrupted } = round
    const mode = task === 'demo' || task === 'free' ? task : 'guided'
    const outcome = assess(mode, interrupted ? 'interrupted' : end, hinted)
    if (outcome) report({ game: game.id, task, skill, outcome })
  }

  function leave() {
    if (state && !state.done && !failed && !game.invitationOnly) recordRound(state, 'stop')
    exit()
  }

  const quit = useEffectEvent(leave)
  const record = useEffectEvent(report)
  const narrate = useEffectEvent((id: string, ended?: () => void) => cue?.(id, ended))
  const sound = useEffectEvent((index: 0 | 1 | 2) => note?.(index))
  const ready = useEffectEvent((input: Controls | null) => onReady?.(input))
  const publish = useEffectEvent((value: PlayState) => {
    if (value.done && !state?.done) recordRound(value, 'done')
    setState(value)
    onState?.(value)
  })
  const fail = useEffectEvent(() => onError?.())

  useEffect(() => {
    if (failed) return
    function failLoad() {
      window.clearTimeout(timer)
      setFailed(true)
      fail()
    }
    const timer = window.setTimeout(failLoad, 45000)
    const dispose = mount(host.current!, game, {
      exit: quit,
      report: record,
      cue: narrate,
      effect,
      note: sound,
      onReady(input) {
        controls.current = input
        ready(input)
      },
      onState(value) {
        window.clearTimeout(timer)
        publish(value)
      },
      onError: failLoad,
    })
    return () => {
      window.clearTimeout(timer)
      dispose()
    }
  }, [game, failed])

  const prompt = state && !failed ? `${game.id}.${state.done ? 'success' : state.task}` : null
  const invite = state?.task === 'free'
  const replay = game.invitationOnly || state?.hinted || state?.task === 'share'
  return (
    <section className="play">
      <header>
        <button type="button" onClick={leave}>
          <svg viewBox="0 0 32 32" aria-hidden="true">
            <path d="M28 16H5M15 5 4 16l11 11" />
          </svg>
          <span>Thoát</span>
        </button>
        {prompt && <h1 aria-live="polite">{tip && state?.task === 'free' ? tip : resolveCue(prompt).text}</h1>}
        <p role="status" className={prompt ? 'play-summary' : undefined}>
          {failed ? 'Không tải được trò chơi.' : state?.status ?? 'Đang mở trò chơi…'}
        </p>
        <button type="button" disabled={!prompt} onClick={() => prompt && cue?.(prompt)}>
          <svg viewBox="0 0 32 32" aria-hidden="true">
            <path fill="currentColor" stroke="none"
              d="M4 10h4l7-6q3-2 3 2v20q0 4-3 2l-7-6H4q-2 0-2-2v-8q0-2 2-2Z" />
            <path d="M22 11q4 5 0 10M26 7q8 9 0 18" />
          </svg>
          <span>Nghe lại</span>
        </button>
        {children}
      </header>
      <div className="play-board">
        <div className="play-frame">
          <div className="stage" ref={host} />
          {!prompt && (
            <div className="game-loading">
              {failed ? (
                <button type="button" onClick={() => window.location.reload()}>Tải lại trang</button>
              ) : (
                <>
                  <span role="progressbar" aria-label="Đang tải trò chơi" />
                  <strong>{game.title}</strong>
                </>
              )}
            </div>
          )}
          {(state?.done || invite) && !failed && (
            <button type="button" data-hand="next" className={invite ? (game.id === 'bubbles' ? 'invite low-next' : 'invite') : undefined} onClick={() => controls.current?.next()}>
              {invite ? 'Thử thách' : replay ? 'Chơi lại' : 'Chơi tiếp'}
              <svg viewBox="0 0 32 32" aria-hidden="true">
                <path d={!invite && replay ? 'M4 5v9h9M4 14a12 12 0 1 1 1 8' : 'M4 16h23M17 5l11 11-11 11'} />
              </svg>
            </button>
          )}
        </div>
      </div>
    </section>
  )
}
