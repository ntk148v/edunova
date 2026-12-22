import type { ReactNode } from 'react'
import type { Game } from '../runtime/contract'
import { asset } from '../runtime/registry'
import { toys } from './games'
import './toybox.css'

interface Props {
  back(): void
  play(game: Game): void
  children: ReactNode
}

export function Toybox({ play, back, children }: Props) {
  return (
    <main className="welcome" style={{ backgroundImage: `url(${asset('art/common/valley.png')})` }}>
      <div className="welcome-stage toy-room">
        <header className="welcome-bar">
          <button type="button" data-hand="back" aria-label="Quay lại" onClick={back}>
            <svg aria-hidden="true" viewBox="0 0 32 32"><path d="M28 16H5M15 5 4 16l11 11" /></svg>
            <span>Quay lại</span>
          </button>
          {children}
        </header>
        <h1>Hộp đồ chơi</h1>
        <div className="toy-chest">
          {toys.map(toy => (
            <button type="button" key={toy.id} data-hand={toy.id} onClick={() => play(toy)}>
              <img src={asset('art/common/' + toy.id + '.svg')} alt="" draggable="false" />
              <span>{toy.title}</span>
            </button>
          ))}
        </div>
      </div>
    </main>
  )
}
