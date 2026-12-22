import { useEffect, useEffectEvent, useRef, useState, type ReactNode } from 'react'
import { assess } from '../learning/assess'
import type { Controls, Game, PlayState, SessionPort } from '../runtime/contract'
import { mount } from '../runtime/host'

type Props = SessionPort & { game: Game; children?: ReactNode }

export function Play({ game, exit, report, cue, onReady, onState, onError, children }: Props) {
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
    if (state && !state.done && !failed) recordRound(state, 'stop')
    exit()
  }

  const quit = useEffectEvent(leave)
  const record = useEffectEvent(report)
  const narrate = useEffectEvent((id: string) => cue?.(id))
  const ready = useEffectEvent((input: Controls | null) => onReady?.(input))
  const publish = useEffectEvent((value: PlayState) => {
    if (value.done && !state?.done) recordRound(value, 'done')
    setState(value)
    onState?.(value)
  })
  const fail = useEffectEvent(() => onError?.())

  useEffect(() => mount(host.current!, game, {
    exit: quit,
    report: record,
    cue: narrate,
    onReady(input) {
      controls.current = input
      ready(input)
    },
    onState: publish,
    onError() {
      setFailed(true)
      fail()
    },
  }), [game])

  return (
    <section className="play">
      <header>
        <button type="button" onClick={leave}>Thoát</button>
        <button type="button" disabled={!state || failed}
          onClick={() => state && cue?.(`${game.id}.${state.task}`)}>Nghe lại</button>
        {children}
      </header>
      <div className="stage" ref={host} style={{ maxWidth: 1200 }} />
      <p role="status">{failed ? 'Không tải được trò chơi.' : state?.status ?? 'Đang mở bữa tiệc…'}</p>
      {state?.done && (
        <button type="button" onClick={() => controls.current?.next()}>
          {state.hinted || state.task === 'share' ? 'Chơi lại' : 'Chơi tiếp'}
        </button>
      )}
    </section>
  )
}
