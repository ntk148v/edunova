import { useEffect, useEffectEvent, useRef, useState, type ReactNode } from 'react'
import { resolveCue } from '../content/catalog'
import { assess } from '../learning/assess'
import type { Controls, Game, PlayState, SessionPort } from '../runtime/contract'
import { mount } from '../runtime/host'
import { bonusLabels, hasLevels, LEVELS, levelLabels, nextStep } from './levels'
import { Chicks, Vignette } from './mapArt'
import './play.css'

type Props = SessionPort & { game: Game; tip?: string; camera?: boolean; children?: ReactNode }

export function Play({ game, tip, camera, exit, report, cue, effect, note, onReady, onState, onError, children }: Props) {
  const host = useRef<HTMLDivElement>(null)
  const controls = useRef<Controls | null>(null)
  const [state, setState] = useState<PlayState>()
  const [failed, setFailed] = useState(false)
  const [hasBonus, setHasBonus] = useState(false)
  const [picking, setPicking] = useState(false)
  const opener = useRef<HTMLButtonElement>(null)
  // Set when the picker closes without a choice, so focus goes back to "Chọn màn".
  const refocus = useRef(false)

  function recordRound(round: PlayState, end: 'done' | 'stop') {
    if (round.bonus) return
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
        setHasBonus(!!input?.startBonus)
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

  const prompt = state && !failed ? state.prompt ?? `${game.id}.${state.done ? 'success' : state.task}` : null
  const invite = state?.task === 'free'
  const levelled = hasLevels(game.id)
  const step = state && levelled ? nextStep(state) : null
  const replay = step ? step.label === 'Chơi lại' : game.invitationOnly || state?.hinted || state?.task === 'share'
  const bonusLabel = hasBonus && bonusLabels[game.id]
  const nextClass = invite ? (game.id === 'bubbles' ? 'invite low-next' : 'invite')
    : state?.bonus && game.id === 'scale' ? 'balance-replay' : undefined
  // The picker opens only between challenges, so it never interrupts a scored round.
  // A finished round without a level (the pilot picnic) keeps the old buttons only.
  const choosing = levelled && !failed && (invite || (state?.done === true && (state.level !== undefined || state.bonus)))
  const open = picking && choosing

  function start(level?: number) {
    setPicking(false)
    controls.current?.next(level)
  }

  function startBonus() {
    setPicking(false)
    controls.current?.startBonus?.()
  }

  function openPicker() {
    // Free play may hold an item: return it before the board becomes inert.
    if (controls.current?.isHolding()) controls.current.dispatch({ kind: 'cancel' })
    setPicking(true)
  }

  function closePicker() {
    refocus.current = true
    setPicking(false)
  }

  // Escape closes the picker even when focus has left it, for example after a tap on the backdrop.
  const escape = useEffectEvent((event: KeyboardEvent) => {
    if (event.key === 'Escape') closePicker()
  })
  useEffect(() => {
    if (!open) return
    const button = opener.current
    const listen = (event: KeyboardEvent) => escape(event)
    window.addEventListener('keydown', listen)
    return () => {
      window.removeEventListener('keydown', listen)
      // Cleanup runs after the header has stopped being inert, so the opener can take focus again.
      if (refocus.current) button?.focus()
      refocus.current = false
    }
  }, [open])

  return (
    <section className="play" data-game={game.id}>
      <header inert={open}>
        <button type="button" onClick={leave}>
          <svg viewBox="0 0 32 32" aria-hidden="true">
            <path d="M28 16H5M15 5 4 16l11 11" />
          </svg>
          <span>Thoát</span>
        </button>
        {prompt && (
          <h1 aria-live="polite">
            {state?.level !== undefined && <><span className="level-badge">Màn {state.level}/{LEVELS}</span>{' '}</>}
            {tip && state?.task === 'free' ? tip : resolveCue(prompt).text}
          </h1>
        )}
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
        {choosing && (
          <button type="button" ref={opener} data-hand="levels" aria-label="Chọn màn" aria-haspopup="dialog"
            onClick={openPicker}>
            <svg viewBox="0 0 32 32" aria-hidden="true">
              <path d="M3 28h8v-7h7v-7h7V5h4" />
            </svg>
            <span>Chọn màn</span>
          </button>
        )}
        {children}
      </header>
      <div className="play-board" inert={open}>
        <div className="play-frame">
          <div className="stage" ref={host} />
          {state?.route && !failed && (
            <div className="route-tools" data-limited={state.route.remaining !== null || undefined}>
              {state.route.canUndo && <>
                <button type="button" data-hand="undo" aria-label="Hoàn tác" data-hint={state.route.stuck || undefined}
                  onClick={() => controls.current?.dispatch({ kind: 'select', target: 'undo' })}>
                  <svg viewBox="0 0 32 32" aria-hidden="true"><path d="M12 5 4 13l8 8M5 13h13q10 0 10 13" /></svg>
                </button>
                <button type="button" data-hand="retry" aria-label="Làm lại từ đầu"
                  onClick={() => controls.current?.dispatch({ kind: 'select', target: 'retry' })}>
                  <svg viewBox="0 0 32 32" aria-hidden="true"><path d="M4 5v9h9M4 14a12 12 0 1 1 1 8" /></svg>
                </button>
              </>}
              {state.route.stuck && <strong>Lùi một bước nhé!</strong>}
              {state.route.remaining !== null && (!state.route.stuck || state.bonus) &&
                <strong className="silk-count">Còn {state.route.remaining} sợi tơ</strong>}
              {state.route.saved !== undefined &&
                <strong className="saved-count"><Chicks />{state.route.saved}/3</strong>}
            </div>
          )}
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
            <button type="button" data-hand="next" className={nextClass} onClick={state?.bonus ? startBonus : () => start(step?.level)}>
              {invite ? 'Thử thách' : step ? step.label : replay ? 'Chơi lại' : 'Chơi tiếp'}
              <svg viewBox="0 0 32 32" aria-hidden="true">
                <path d={!invite && replay ? 'M4 5v9h9M4 14a12 12 0 1 1 1 8' : 'M4 16h23M17 5l11 11-11 11'} />
              </svg>
            </button>
          )}
        </div>
      </div>
      {open && (
        // Not a modal <dialog>: the top layer would hide the hand cursor. The rest of the screen is inert instead.
        <div className="level-picker" data-camera={camera || undefined} onClick={event => event.target === event.currentTarget && closePicker()}>
          <div className="level-sheet" role="dialog" aria-modal="true" aria-labelledby="level-title">
            <h2 id="level-title">Chọn màn</h2>
            <button type="button" className="level-close" data-hand="levels-close" aria-label="Đóng" onClick={closePicker}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 5 14 14M5 19 19 5" /></svg>
            </button>
            {/* Two columns with a gap at the screen centre, where a hand re-centers. */}
            <div className="level-grid">
              {levelLabels[game.id]!.map((label, i) => (
                <button type="button" key={i} data-hand={`level-${i + 1}`} aria-label={`Màn ${i + 1}`}
                  aria-describedby={`level-label-${i + 1}`} aria-current={state?.level === i + 1 || undefined} autoFocus={i === 0} onClick={() => start(i + 1)}>
                  <strong>{i + 1}</strong>
                  <span id={`level-label-${i + 1}`}>{label}</span>
                </button>
              ))}
            </div>
            {bonusLabel && (
              <button type="button" className="bonus-choice" data-hand="bonus" aria-current={state?.bonus}
                onClick={startBonus}>
                {game.id === 'silk' ? <Chicks trio /> : <Vignette id={game.id} />}
                {bonusLabel}
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  )
}
