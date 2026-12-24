import { useEffect, useRef, useState } from 'react'
import { resolveCue } from '../content/catalog'
import { journey, shouldRecord } from '../learning/journey'
import { openProgress, type Settings } from '../learning/store'
import { playCue, playEffect, playNote, setVolume, stopCue } from './audio'
import { useCamera } from './CameraControls'
import { Toybox } from './Toybox'
import type { Game, Result } from '../runtime/contract'
import { adventures, detectiveGame, firstGame, games, pilotGame, silkGame, railGame, wordsGame, gardenGame, type Age } from './games'
import { FamilyTip, Parents } from './Parents'
import { Play } from './Play'
import { Tiny } from './Tiny'
import { createSessionClock } from './tinyClock'
import { Welcome } from './Welcome'

type Screen = 'welcome' | 'parents' | 'play' | 'finished' | 'toys' | 'tiny'

/** Free-play headings while the camera is on, for games with special gestures. */
const cameraTips: Record<string, string> = {
  rail: 'Giữ tay trên ô sáng để xoay ray!',
  words: 'Giữ tay trên tranh để nghe tên!',
  garden: 'Giữ tay trên mây để tưới!',
  detective: 'Giữ tay trên thẻ để hỏi Nova nhé!',
  scale: 'Giữ tay trên giỏ để chọn nhé!',
  frog: 'Giữ tay trên mũi tên để ếch nhảy nhé!',
  silk: 'Xòe tay ngắm, gập ngón giữa và áp út để bắn!',
  bubbles: 'Giơ ngón trỏ chạm vào bong bóng để làm vỡ nhé!',
  music: 'Con chỉ ngón trỏ vào từng chiếc trống để gõ nhé!',
}

const shortcuts = {
  'ky-su': railGame, 'dao-chu': wordsGame, 'hat-mam': gardenGame,
  'tham-tu': detectiveGame, 'ban-to': silkGame,
}

export function App() {
  const query = new URLSearchParams(location.search)
  // The family trial takes precedence over game shortcuts.
  const expanded = !query.has('pilot')
  const entry = expanded ? Object.entries(shortcuts).find(([key]) => query.has(key))?.[1] : undefined
  const shortcut = !!entry
  const [age, setAge] = useState<Age>(shortcut ? 'older' : 'young')
  const older = age === 'older'
  // The toddler session clock lives in memory: a reload starts a new session.
  const [clock] = useState(() => createSessionClock())
  const stops = older ? adventures : games
  const [screen, setScreen] = useState<Screen>(shortcut ? 'play' : 'welcome')
  const [progress] = useState(() => openProgress(() => window.localStorage))
  const [settings, setSettings] = useState(() => progress.settings)
  const lastVolume = useRef(1)
  const [game, setGame] = useState<Game>(entry ?? firstGame)
  const gesture = !older ? 'picnic' : screen === 'play' && game.id === 'silk' ? 'silk' : 'hold'
  const camera = useCamera(screen === 'toys' ? 'common.toys' : 'common.intro', gesture)
  // Stars before this round, to greet a newly earned one on the map.
  const starsBefore = useRef(journey(progress.all(), stops).stars)
  const [fresh, setFresh] = useState<string | null>(null)
  const stars = () => journey(progress.all(), stops).stars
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
    if (shortcut) {
      const url = new URL(location.href)
      for (const key of Object.keys(shortcuts)) url.searchParams.delete(key)
      history.replaceState(history.state, '', url)
    }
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
    return <Parents age={age} expanded={expanded} progress={progress} settings={settings} configure={configure}
      reset={reset} back={() => navigate('welcome')} />
  }

  if (screen === 'toys') {
    return <>
      <Toybox older={older} play={start} back={() => navigate('welcome')} stars={stars()} fresh={fresh} note={playNote}>{camera.buttons}</Toybox>
      {camera.overlay}
      {camera.notice}
    </>
  }

  if (screen === 'tiny') {
    return <main data-family={settings.family}><Tiny clock={clock} back={() => navigate('welcome')} /></main>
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
        onPlay={!expanded ? () => start(pilotGame) : age === 'tiny' ? () => navigate('tiny') : openMap}
        age={age} chooseAge={setAge}
        pilot={!expanded}
        onParents={() => navigate('parents')}
        onHint={() => void playCue(resolveCue(older ? 'silk.intro' : age === 'tiny' ? 'tiny.peekaboo_intro' : 'common.intro'))}
        muted={settings.volume === 0}
        onSound={() => configure({ volume: settings.volume ? 0 : lastVolume.current })}
      />
    </>
  )
}
