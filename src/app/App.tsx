import { useEffect, useRef, useState } from 'react'
import { resolveCue } from '../content/catalog'
import { journey, shouldRecord } from '../learning/journey'
import { openProgress, type Settings } from '../learning/store'
import { playCue, playEffect, playNote, setVolume, stopCue } from './audio'
import { useCamera } from './CameraControls'
import { Toybox } from './Toybox'
import type { Game, Result } from '../runtime/contract'
import { firstGame, games, pilotGame } from './games'
import { FamilyTip, Parents } from './Parents'
import { Play } from './Play'
import { Welcome } from './Welcome'

type Screen = 'welcome' | 'parents' | 'play' | 'finished' | 'toys'

/** Free-play headings while the camera is on, for toys played with the index fingertip. */
const cameraTips: Record<string, string> = {
  bubbles: 'Giơ ngón trỏ chạm vào bong bóng để làm vỡ nhé!',
  music: 'Con chỉ ngón trỏ vào từng chiếc trống để gõ nhé!',
}

export function App() {
  const [screen, setScreen] = useState<Screen>('welcome')
  const [progress] = useState(() => openProgress(() => window.localStorage))
  const [settings, setSettings] = useState(() => progress.settings)
  const lastVolume = useRef(1)
  const camera = useCamera(screen === 'toys' ? 'common.toys' : 'common.intro')
  // ?pilot keeps the earlier picnic-only family trial. Everyone else plays all five games from the map.
  const expanded = !new URLSearchParams(location.search).has('pilot')
  const [game, setGame] = useState<Game>(firstGame)
  // Stars before this round, to greet a newly earned one on the map.
  const starsBefore = useRef<string[]>([])
  const [fresh, setFresh] = useState<string | null>(null)
  const stars = () => journey(progress.all(), games).stars
  function start(selected: Game) {
    starsBefore.current = stars()
    setGame(selected)
    navigate('play')
  }

  useEffect(() => {
    function sync(event: StorageEvent) {
      if (progress.sync(event)) setSettings(progress.settings)
    }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [progress])

  useEffect(() => {
    setVolume(settings.volume)
    if (settings.volume > 0) lastVolume.current = settings.volume
  }, [settings.volume])

  function navigate(next: Screen) {
    if (next !== 'play' && next !== 'toys') camera.stop()
    // The new-star greeting lasts only while the map stays open.
    if (next !== 'toys') setFresh(null)
    stopCue()
    setScreen(next)
  }

  function configure(next: Partial<Settings>) {
    progress.configure(next)
    setSettings(progress.settings)
  }

  // On the map an abandoned replay keeps the earlier finished result. The pilot records every round.
  function record(result: Result) {
    if (!expanded || shouldRecord(progress.latest(result.game, result.task), result)) progress.put(result)
  }

  function openMap() {
    navigate('toys')
    void playCue(resolveCue('common.toys'))
  }

  /** Thoát goes straight back to the map. The pilot still ends on the family tip. */
  function finish() {
    if (!expanded) return navigate('finished')
    camera.stop()
    navigate('toys')
    setFresh(stars().find(id => !starsBefore.current.includes(id)) ?? null)
  }

  function reset() {
    const cleared = progress.clear()
    setFresh(null)
    setSettings(progress.settings)
    return cleared
  }

  if (screen === 'parents') {
    return <Parents expanded={expanded} progress={progress} settings={settings} configure={configure}
      reset={reset} back={() => navigate('welcome')} />
  }

  if (screen === 'toys') {
    return <>
      <Toybox play={start} back={() => navigate('welcome')} stars={stars()} fresh={fresh} note={playNote}>{camera.buttons}</Toybox>
      {camera.overlay}
      {camera.notice}
    </>
  }

  if (screen === 'play') {
    return (
      <main data-family={settings.family}>
        <Play game={game} exit={finish} report={record}
          tip={camera.active ? cameraTips[game.id] : undefined} camera={camera.active}
          onReady={camera.onReady} onError={camera.stop}
          effect={playEffect} note={playNote} cue={(id, ended) => void playCue(resolveCue(id), ended)}>
          {camera.buttons}
        </Play>
        {camera.overlay}
        {camera.notice}
      </main>
    )
  }

  return (
    <>
      {screen === 'finished' && <FamilyTip dismiss={() => navigate('welcome')} />}
      <Welcome
        onPlay={expanded ? openMap : () => start(pilotGame)}
        pilot={!expanded}
        onParents={() => navigate('parents')}
        onHint={() => void playCue(resolveCue('common.intro'))}
        muted={settings.volume === 0}
        onSound={() => configure({ volume: settings.volume ? 0 : lastVolume.current })}
      />
    </>
  )
}
