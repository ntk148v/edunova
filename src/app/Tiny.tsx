import { useEffect, useRef, useState } from 'react'
import { resolveCue } from '../content/catalog'
import { habitats, type Habitat } from '../content/habitats'
import { asset } from '../runtime/registry'
import { waitForQuiet, type TinyGame } from '../runtime/tiny'
import { mountTiny } from '../runtime/tinyHost'
import { isSpeaking, playCue, playTone, stopCue } from './audio'
import { MapDefs, Vignette } from './mapArt'
import { FamilyTip } from './Parents'
import type { SessionClock } from './tinyClock'
import { peekabooGame, tinyGames } from './tinyGames'
import './play.css'
import './toybox.css'
import './tiny.css'

type Step = 'games' | 'habitats' | 'tip' | 'loading' | 'play' | 'ending' | 'failed' | 'bye'

/** Hold the corner this long to show the exit, which then waits this long for a tap elsewhere. */
const HOLD = 1500
const CONFIRM = 4000
const LOAD_LIMIT = 45000
/** Every toddler line is shorter than 4 s, so a voice still playing after this has stalled. */
const VOICE_LIMIT = 6000

interface Props {
  clock: SessionClock
  back(): void
}

const BackArrow = () => <svg aria-hidden="true" viewBox="0 0 32 32"><path d="M28 16H5M15 5 4 16l11 11" /></svg>

/** The 1–3 group: parents pick a game and a habitat, read a tip, and the session ends after five minutes. */
export function Tiny({ clock, back }: Props) {
  const [step, setStep] = useState<Step>(() => (clock.expired() ? 'bye' : 'games'))
  const [game, setGame] = useState<TinyGame>(peekabooGame)
  const [habitat, setHabitat] = useState<Habitat>(habitats[0]!)
  const [run, setRun] = useState(0)
  const [confirming, setConfirming] = useState(false)
  const stepRef = useRef(step)
  stepRef.current = step
  const host = useRef<HTMLDivElement>(null)
  const hold = useRef<number>(undefined)

  // Mount the scene for one run. Leaving the run (exit, end, retry) disposes it.
  useEffect(() => {
    if (!run) return
    const fail = () => { window.clearTimeout(timer); setStep('failed') }
    const timer = window.setTimeout(fail, LOAD_LIMIT)
    let cap: number | undefined
    const dispose = mountTiny(host.current!, game, habitat, {
      cue(id, ended) {
        if (stepRef.current === 'ending' || stepRef.current === 'bye') return
        // A voice that never ends (a stalled file) counts as done after VOICE_LIMIT, so later lines still play.
        window.clearTimeout(cap)
        let done = false
        const finish = () => { if (done) return; done = true; window.clearTimeout(mine); ended?.() }
        const mine = window.setTimeout(() => { if (!done) { stopCue(); finish() } }, VOICE_LIMIT)
        cap = mine
        void playCue(resolveCue(id), finish)
      },
      speaking: isSpeaking,
      tap: () => playTone('pick'),
      ready() {
        window.clearTimeout(timer)
        setStep(current => (current === 'loading' ? 'play' : current))
      },
      onError: fail,
    })
    return () => { window.clearTimeout(timer); window.clearTimeout(cap); dispose() }
  }, [run, game, habitat])

  // The session clock: on expiry, end gently from the scene, at once elsewhere in this group.
  useEffect(() => {
    if (!clock.started() || step === 'bye' || step === 'ending') return
    const timer = window.setTimeout(() => setStep(stepRef.current === 'play' ? 'ending' : 'bye'), clock.remaining())
    return () => window.clearTimeout(timer)
  }, [clock, step])

  // Ending: no new taps, let the voice finish (at most 3 s), then close the scene.
  useEffect(() => {
    if (step !== 'ending') return
    return waitForQuiet(isSpeaking, () => { stopCue(); setRun(0); setStep('bye') }, 3000)
  }, [step])

  // The invitation to play away from the screen, after any voice still playing.
  useEffect(() => {
    if (step !== 'bye') return
    setRun(0)
    return waitForQuiet(isSpeaking, () => void playCue(resolveCue(game.bye)), 4000)
  }, [step, game])

  useEffect(() => () => window.clearTimeout(hold.current), [])
  useEffect(() => {
    if (!confirming) return
    const timer = window.setTimeout(() => setConfirming(false), CONFIRM)
    return () => window.clearTimeout(timer)
  }, [confirming])

  function begin() {
    clock.start()
    if (clock.expired()) return setStep('bye')
    setStep('loading')
    setRun(n => n + 1)
  }

  function leave() {
    setConfirming(false)
    stopCue()
    setRun(0)
    setStep('habitats')
  }

  const press = () => { window.clearTimeout(hold.current); hold.current = window.setTimeout(() => setConfirming(true), HOLD) }
  const release = () => window.clearTimeout(hold.current)

  if (step === 'bye') {
    return (
      <main className="welcome tiny-bye" style={{ backgroundImage: `url(${asset('art/common/valley.png')})` }}>
        <div className="welcome-stage">
          <span className="nova-sprite" aria-hidden="true"
            style={{ backgroundImage: `url(${asset('art/picnic/sheet.png')})` }} />
          <div className="tiny-card">
            <h1>{resolveCue(game.bye).text}</h1>
            <p>Hôm nay mình chơi trên màn hình đủ rồi. Cả nhà chơi tiếp cùng nhau nhé.</p>
          </div>
          <div className="welcome-actions">
            <button type="button" className="welcome-play" onClick={back}>Về trang đầu</button>
          </div>
        </div>
      </main>
    )
  }

  if (step === 'games' || step === 'habitats') {
    const choosingGame = step === 'games'
    return (
      <main className="welcome journey-map tiny-map" style={{ backgroundImage: `url(${asset('art/common/valley.png')})` }}>
        <div className="welcome-stage toy-room">
          <header className="welcome-bar">
            <button type="button" aria-label="Quay lại" onClick={choosingGame ? back : () => setStep('games')}>
              <BackArrow /><span>Quay lại</span>
            </button>
          </header>
          <h1>{choosingGame ? 'Bé chơi gì nhỉ?' : 'Đi đâu chơi nhỉ?'}</h1>
          <div className="journey" data-tiny>
            <MapDefs />
            <svg className="journey-road" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              {[0, 1, 2].map(i => <path key={i} d="M-4 60C20 40 35 75 50 55S80 35 104 50" />)}
            </svg>
            <div className="toy-chest">
              {choosingGame
                ? tinyGames.map(g => (
                  <button type="button" key={g.id} data-toy={'tiny-' + g.id}
                    onClick={() => { setGame(g); setStep('habitats') }}>
                    <span className="stop-plot"><Vignette id={'tiny-' + g.id} /></span>
                    <span className="stop-name">{g.title}</span>
                  </button>
                ))
                : habitats.map(h => (
                  <button type="button" key={h.id} data-toy={'tiny-' + h.id}
                    onClick={() => { setHabitat(h); setStep('tip') }}>
                    <span className="stop-plot"><Vignette id={'tiny-' + h.id} /></span>
                    <span className="stop-name">{h.title}</span>
                  </button>
                ))}
            </div>
          </div>
        </div>
      </main>
    )
  }

  if (step === 'tip') {
    return (
      <main className="welcome tiny-tip" style={{ backgroundImage: `url(${asset('art/common/valley.png')})` }}>
        <div className="welcome-stage">
          <header className="welcome-bar">
            <button type="button" aria-label="Quay lại" onClick={() => setStep('habitats')}>
              <BackArrow /><span>Quay lại</span>
            </button>
          </header>
          <FamilyTip tips={[game.tip]} />
          <div className="welcome-actions">
            <button type="button" className="welcome-play" onClick={begin}>Bắt đầu</button>
          </div>
        </div>
      </main>
    )
  }

  return (
    <section className="play tiny-play" data-game={'tiny-' + game.id}>
      <header>
        <h1>{game.title} · {habitat.title}</h1>
        <p role="status" className="play-summary">
          {step === 'failed' ? 'Không tải được trò chơi.' : step === 'loading' ? 'Đang mở trò chơi…' : `${game.title} ở ${habitat.title}`}
        </p>
        <button type="button" className="tiny-hold" aria-label="Giữ để thoát"
          onPointerDown={press} onPointerUp={release} onPointerLeave={release} onPointerCancel={release}
          onKeyDown={e => { if (e.key === 'Enter' && !e.repeat) press() }} onKeyUp={release}
          onContextMenu={e => e.preventDefault()}>
          <svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 4v11M9 8a10 10 0 1 0 14 0" /></svg>
        </button>
      </header>
      <div className="play-board" inert={step === 'ending'}>
        <div className="play-frame">
          <div className="stage" ref={host} />
          {step === 'failed' && (
            <button type="button" className="tiny-retry" onClick={() => { setStep('loading'); setRun(n => n + 1) }}>Thử lại</button>
          )}
        </div>
      </div>
      {confirming && <button type="button" className="tiny-exit" onClick={leave}>Thoát</button>}
    </section>
  )
}
