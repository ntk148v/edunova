import { useState, type ReactNode } from 'react'
import type { Game } from '../runtime/contract'
import { asset } from '../runtime/registry'
import { adventures, firstPage, games, workshops } from './games'
import { MapDefs, Vignette } from './mapArt'
import './toybox.css'

interface Props {
  last?: string
  older?: boolean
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

export function Toybox({ last, older, play, back, stars, fresh, note, children }: Props) {
  const [night, setNight] = useState(false)
  // Each tap restarts the firefly's glow, so the same light can shine again and again.
  const [glows, setGlows] = useState([0, 0, 0])
  const stops = older ? adventures : games
  const [other, setOther] = useState(() => !!older && workshops.some(item => item.id === last))
  const visible = older ? other ? workshops : firstPage : games
  const next = visible.find(toy => !stars.includes(toy.id))?.id
  const bonus = stars.length > 0

  function sing(index: 0 | 1 | 2) {
    note(index)
    setGlows(current => current.map((count, at) => at === index ? count + 1 : count))
  }

  return (
    <main className="welcome journey-map" data-night={night || undefined}
      style={{ backgroundImage: `url(${asset(older ? 'art/silk/river.webp' : 'art/common/valley.png')})` }}>
      <div className="welcome-stage toy-room">
        <header className="welcome-bar">
          <button type="button" data-hand="back" aria-label="Quay lại" onClick={back}>
            <svg aria-hidden="true" viewBox="0 0 32 32"><path d="M28 16H5M15 5 4 16l11 11" /></svg>
            <span>Quay lại</span>
          </button>
          {children}
        </header>
        {older ? (
          <div className="map-pages">
            <h1>Hộp đồ chơi</h1>
            <button type="button" data-hand="map-page" onClick={() => setOther(!other)}>
              {other ? 'Trò trước' : 'Thêm trò'}
              <svg viewBox="0 0 32 32" aria-hidden="true"><path d={other ? 'M27 16H5M15 5 4 16l11 11' : 'M5 16h22M17 5l11 11-11 11'} /></svg>
            </button>
          </div>
        ) : <h1>Hộp đồ chơi</h1>}
        <div className="journey" data-adventure={older || undefined}>
          <MapDefs />
          {/* The trail winds around the middle; no stop sits there, so a hand fresh from the center selects nothing. */}
          {(other ? [
            ['wide', 'M-5 65Q4 32 13 32C26 32 21 72 38 72S61 32 78 32Q96 32 105 65'],
            ['tall', 'M-5 8Q12 20 26 20C60 20 74 30 74 50S26 65 26 80Q26 93 54 107'],
          ] : older ? [
            ['wide', 'M-5 56Q6 33 13 33C25 33 21 68 35 68S51 33 65 33S74 68 87 68Q96 68 105 34'],
            ['tall', 'M-5 10Q14 25 25 25C50 25 75 9 75 25S25 50 25 75S58 75 75 75Q95 75 104 99'],
          ] : [
            ['wide', 'M-3 87C2 83 5 75 9 75C17 75 17 25 25 25C33 25 31 75 39 75C51 75 52 25 64 25C77 25 80 75 90 75C95 75 98 67 103 61'],
            ['tall', 'M14 -3C18 6 20 14 26 14C46 14 74 8 74 25C74 42 26 33 26 50C26 67 74 58 74 75C74 90 26 80 26 92'],
          ] as const).map(([shape, d]) => (
            <svg key={shape} className="journey-road" data-shape={shape} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              <path d={d} />
              <path d={d} />
              <path d={d} />
            </svg>
          ))}
          <div className="toy-chest">
            {visible.map(toy => {
              const earned = stars.includes(toy.id)
              return (
                <button type="button" key={toy.id} data-hand={toy.id} data-toy={toy.id}
                  data-star={earned ? (fresh === toy.id ? 'fresh' : 'earned') : undefined}
                  data-next={toy.id === next || undefined}
                  aria-describedby={earned ? 'journey-earned' : undefined}
                  onClick={() => play(toy)}>
                  <span className="stop-plot"><Vignette id={toy.id} /></span>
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
          <p className="journey-stars" role="img" aria-label={`Bé có ${stars.length} trên ${stops.length} ngôi sao`}>
            {stops.map(toy => (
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
