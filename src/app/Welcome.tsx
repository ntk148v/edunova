import { asset } from '../runtime/registry'
import type { Age } from './games'
import './theme.css'
import './silk.css'

interface WelcomeProps {
  onPlay: () => void
  /** The picnic-only trial keeps its original heading. */
  pilot?: boolean
  age?: Age
  chooseAge?(age: Age): void
  onParents: () => void
  onSound: () => void
  onHint: () => void
  muted: boolean
}

function Nova() {
  return (
    <span
      className="nova-sprite"
      aria-hidden="true"
      style={{ backgroundImage: `url(${asset('art/picnic/sheet.png')})` }}
    />
  )
}

function Sparkles() {
  return (
    <svg className="sparkles" viewBox="0 0 52 64" aria-hidden="true">
      <path d="M17 11Q20 30 33 33Q20 36 17 55Q14 36 1 33Q14 30 17 11Z" />
      <path d="M39 2Q41 10 47 12Q41 14 39 22Q37 14 31 12Q37 10 39 2Z" />
    </svg>
  )
}

const AGES: [Age, string][] = [['tiny', '1–3 tuổi'], ['young', '3–5 tuổi'], ['older', '6–8 tuổi']]

export function Welcome({ onPlay, pilot, age = 'young', chooseAge, onParents, onSound, onHint, muted }: WelcomeProps) {
  const older = age === 'older'
  const heading = pilot ? ['Bữa tiệc', 'thỏ con'] : older ? ['Khám phá', 'cùng Tơ'] : age === 'tiny' ? ['Bé chơi', 'cùng ba mẹ'] : ['Chơi cùng', 'Bông']
  return (
    <main
      className="welcome"
      data-older={older || undefined}
      data-tiny={age === 'tiny' || undefined}
      style={{ backgroundImage: `url(${asset(older ? 'art/silk/river.png' : 'art/common/valley.png')})` }}
    >
      <div className="welcome-stage">
        <header className="welcome-bar">
          <div className="welcome-brand">
            <Nova />
            <span>Edu<span>Nova</span></span>
          </div>
          <button className="welcome-sound" type="button" onClick={onSound}
            aria-label={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}>
            <svg viewBox="0 0 32 32" aria-hidden="true">
              <path fill="currentColor" stroke="none"
                d="M4 10h4l7-6q3-2 3 2v20q0 4-3 2l-7-6H4q-2 0-2-2v-8q0-2 2-2Z" />
              {muted
                ? <path d="m23 13 6 6m0-6-6 6" />
                : <path d="M22 11q4 5 0 10M26 7q8 9 0 18" />}
            </svg>
          </button>
          <button type="button" onClick={onParents}>
            <svg viewBox="0 0 32 32" aria-hidden="true">
              <circle cx="11.5" cy="9" r="5" />
              <circle cx="23.5" cy="14" r="3.8" />
              <path d="M2 27a9.5 9.5 0 0 1 16-7M17 28a6.5 6.5 0 0 1 13 0" />
            </svg>
            Phụ huynh
          </button>
        </header>

        <h1 className="welcome-title">
          <span>{heading[0]}</span>{' '}
          <span>{heading[1]}</span>
          <Sparkles />
          <Sparkles />
        </h1>

        <div className="welcome-actions">
          {!pilot && <div className="age-choice" role="group" aria-label="Chọn nhóm tuổi">
            {AGES.map(([value, label]) => (
              <button key={value} type="button" aria-pressed={age === value} onClick={() => chooseAge?.(value)}>{label}</button>
            ))}
          </div>}
          <button type="button" className="welcome-play" onClick={onPlay}>
            <svg viewBox="0 0 32 32" aria-hidden="true">
              <path fill="currentColor" stroke="none"
                d="M5 6C5 2 8 1 11 3L27 13Q31 16 27 19L11 29C8 31 5 30 5 26Z" />
            </svg>
            Chơi ngay
          </button>
        </div>

        <div className="welcome-friends">
          <button type="button" data-hand="bong" aria-label={older ? "Chơi cùng Tơ" : "Chơi cùng Bông"} onClick={onPlay}>
            <img
              src={asset(older ? 'art/silk/hero.png' : 'art/common/bong.png')}
              width={older ? 1254 : 1312} height={older ? 1254 : 1199}
              alt="" draggable="false"
            />
          </button>
          <button type="button" data-hand="nova" aria-label="Nghe Nova hướng dẫn" onClick={onHint}>
            <Nova />
          </button>
        </div>
      </div>
    </main>
  )
}
