import { useEffect, useEffectEvent, useRef, useState } from 'react'
import type { Controls, Game, PlayState, SessionPort } from '../runtime/contract'
import { mount } from '../runtime/host'

type Props = Omit<SessionPort, 'report'> & { game: Game; report?: SessionPort['report'] }

export function Play({ game, exit, report, cue, onReady, onState, onError }: Props) {
  const host = useRef<HTMLDivElement>(null)
  const controls = useRef<Controls | null>(null)
  const [state, setState] = useState<PlayState>()
  const [failed, setFailed] = useState(false)

  const quit = useEffectEvent(exit)
  const record = useEffectEvent<SessionPort['report']>(value => report?.(value))
  const narrate = useEffectEvent((id: string) => cue?.(id))
  const ready = useEffectEvent((input: Controls | null) => onReady?.(input))
  const publish = useEffectEvent((value: PlayState) => onState?.(value))
  const fail = useEffectEvent(() => onError?.())

  useEffect(() => mount(host.current!, game, {
    exit: quit,
    report: record,
    cue: narrate,
    onReady(input) {
      controls.current = input
      ready(input)
    },
    onState(value) {
      setState(value)
      publish(value)
    },
    onError() {
      setFailed(true)
      fail()
    },
  }), [game])

  return (
    <section className="play">
      <button type="button" onClick={exit}>Thoát</button>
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
