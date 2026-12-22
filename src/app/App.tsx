import { useState } from 'react'
import { games } from './games'
import { Play } from './Play'

export function App() {
  const [playing, setPlaying] = useState(false)
  const game = games[0]
  return (
    <main>
      {playing && game ? (
        <Play game={game} exit={() => setPlaying(false)} />
      ) : (
        <section>
          <h1>Thung lũng EduNova</h1>
          <button type="button" disabled={!game} onClick={() => setPlaying(true)}>Chơi ngay</button>
        </section>
      )}
    </main>
  )
}
