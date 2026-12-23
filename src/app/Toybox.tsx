import { useState, type ReactNode } from 'react'
import type { Game } from '../runtime/contract'
import { asset } from '../runtime/registry'
import { toys } from './games'
import './toybox.css'

interface Props {
  back(): void
  play(game: Game): void
  /** Toy ids that earned their star. */
  stars: readonly string[]
  /** A star earned in the last round, greeted with a little pop. */
  fresh?: string | null
  note(index: 0 | 1 | 2): void
  children: ReactNode
}

const STAR = 'm12 2 3 6.5 7 .8-5.2 4.8 1.4 7L12 17.6 5.8 21l1.4-7L2 9.3l7-.8Z'
const MOON = 'M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5Z'
const fireflies = ['Đom đóm trầm', 'Đom đóm vừa', 'Đom đóm cao'] as const

export function Toybox({ play, back, stars, fresh, note, children }: Props) {
  const [night, setNight] = useState(false)
  // Each tap restarts the firefly's glow, so the same light can shine again and again.
  const [glows, setGlows] = useState([0, 0, 0])
  const next = toys.find(toy => !stars.includes(toy.id))?.id
  const bonus = stars.length > 0

  function sing(index: 0 | 1 | 2) {
    note(index)
    setGlows(current => current.map((count, at) => at === index ? count + 1 : count))
  }

  return (
    <main className="welcome journey-map" data-night={night || undefined}
      style={{ backgroundImage: `url(${asset('art/common/valley.png')})` }}>
      <div className="welcome-stage toy-room">
        <header className="welcome-bar">
          <button type="button" data-hand="back" aria-label="Quay lại" onClick={back}>
            <svg aria-hidden="true" viewBox="0 0 32 32"><path d="M28 16H5M15 5 4 16l11 11" /></svg>
            <span>Quay lại</span>
          </button>
          {children}
        </header>
        <h1>Hộp đồ chơi</h1>
        <div className="journey">
          {/* The road winds through the middle; no stop sits there, so a hand fresh from the center selects nothing. */}
          <svg className="journey-road" data-shape="wide" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            <path d="M-2 78C4 72 7 66 11 66C21 66 22 34 32 34C47 34 53 66 68 66C78 66 79 34 89 34C94 34 97 28 102 22" />
            <path d="M-2 78C4 72 7 66 11 66C21 66 22 34 32 34C47 34 53 66 68 66C78 66 79 34 89 34C94 34 97 28 102 22" />
          </svg>
          <svg className="journey-road" data-shape="tall" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            <path d="M8 -2C14 8 16 16 24 16C52 16 76 20 76 39C76 56 24 44 24 61C24 78 76 68 76 84C76 92 84 98 92 102" />
            <path d="M8 -2C14 8 16 16 24 16C52 16 76 20 76 39C76 56 24 44 24 61C24 78 76 68 76 84C76 92 84 98 92 102" />
          </svg>
          <div className="toy-chest">
            {toys.map(toy => {
              const earned = stars.includes(toy.id)
              return (
                <button type="button" key={toy.id} data-hand={toy.id} data-toy={toy.id}
                  data-star={earned ? (fresh === toy.id ? 'fresh' : 'earned') : undefined}
                  data-next={toy.id === next || undefined}
                  aria-describedby={earned ? 'journey-earned' : undefined}
                  onClick={() => play(toy)}>
                  <span className="stop-plot">
                    <img src={asset('art/common/' + toy.id + '.svg')} alt="" draggable="false" />
                  </span>
                  <span className="stop-name">{toy.title}</span>
                  <svg className="stop-star" viewBox="0 0 24 24" aria-hidden="true"><path d={STAR} /></svg>
                  {toy.id === next && (
                    <svg className="stop-hint" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v15M5 12l7 7 7-7" /></svg>
                  )}
                </button>
              )
            })}
          </div>
          <span id="journey-earned" hidden>Đã nhận ngôi sao</span>
        </div>
        <div className="journey-foot">
          <p className="journey-stars" role="img" aria-label={`Bé có ${stars.length} trên ${toys.length} ngôi sao`}>
            {toys.map(toy => (
              <svg key={toy.id} viewBox="0 0 24 24" data-on={stars.includes(toy.id) || undefined} aria-hidden="true">
                <path d={STAR} />
              </svg>
            ))}
          </p>
          {fresh && stars.includes(fresh) && !night && <p className="journey-news" role="status">Ngôi sao mới!</p>}
          {!bonus && (
            <p className="bonus" data-state="locked">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d={MOON} /></svg>
              Có 1 ngôi sao là mở bầu trời đêm
            </p>
          )}
          {bonus && !night && (
            <button type="button" className="bonus" data-state="open" data-hand="night" onClick={() => setNight(true)}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d={MOON} /></svg>
              Bầu trời đêm
            </button>
          )}
          {bonus && night && (
            <div className="bonus fireflies" data-state="night" role="group" aria-label="Đom đóm hát">
              {fireflies.map((label, index) => (
                <button type="button" key={label} className="firefly" data-hand={'firefly-' + index}
                  data-pitch={index} aria-label={label} onClick={() => sing(index as 0 | 1 | 2)}>
                  {/* The button stays still so a finger or a hand always finds it; only the light drifts. */}
                  <span className="firefly-drift">
                    <span key={glows[index]} className="firefly-light" data-lit={(glows[index] ?? 0) > 0 || undefined} />
                  </span>
                </button>
              ))}
              <button type="button" className="daybreak" data-hand="day" onClick={() => setNight(false)}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <circle cx="12" cy="12" r="4.5" />
                  <path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8" />
                </svg>
                Trời sáng
              </button>
            </div>
          )}
        </div>
      </div>
    </main>
  )
}
