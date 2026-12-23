import { useEffect, useRef, useState } from 'react'
import { resolveCue } from '../content/catalog'
import { openProgress, type Settings } from '../learning/store'
import { playCue, playEffect, setVolume, stopCue } from './audio'
import { useCamera } from './CameraControls'
import { Toybox } from './Toybox'
import type { Game } from '../runtime/contract'
import { firstGame, toys } from './games'
import { FamilyTip, Parents } from './Parents'
import { Play } from './Play'
import { Welcome } from './Welcome'

type Screen = 'welcome' | 'parents' | 'play' | 'finished' | 'toys'

export function App() {
  const [screen, setScreen] = useState<Screen>('welcome')
  const [progress] = useState(() => openProgress(() => window.localStorage))
  const [settings, setSettings] = useState(() => progress.settings)
  const lastVolume = useRef(1)
  const camera = useCamera(screen === 'toys' ? 'common.toys' : 'common.intro')
  const expanded = new URLSearchParams(location.search).has('toybox')
  const [game, setGame] = useState<Game>(firstGame)
  function start(selected: Game) {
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
    stopCue()
    setScreen(next)
  }

  function configure(next: Partial<Settings>) {
    progress.configure(next)
    setSettings(progress.settings)
  }

  function reset() {
    const cleared = progress.clear()
    setSettings(progress.settings)
    return cleared
  }

  if (screen === 'parents') {
    return <Parents expanded={expanded} progress={progress} settings={settings} configure={configure}
      reset={reset} back={() => navigate('welcome')} />
  }

  if (screen === 'toys') {
    return <>
      <Toybox play={start} back={() => navigate('welcome')}>{camera.buttons}</Toybox>
      {camera.overlay}
      {camera.notice}
    </>
  }

  if (screen === 'play') {
    return (
      <main data-family={settings.family}>
        <Play game={game} exit={() => navigate('finished')} report={progress.put}
          onReady={camera.onReady} onError={camera.stop}
          effect={playEffect} cue={id => void playCue(resolveCue(id))}>
          {camera.buttons}
        </Play>
        {camera.overlay}
        {camera.notice}
      </main>
    )
  }

  return (
    <>
      {screen === 'finished' && <FamilyTip tip={toys.find(toy => toy.id === game.id)?.tip} dismiss={() => navigate('welcome')} />}
      <Welcome
        onPlay={() => start(firstGame)}
        onToys={expanded ? () => {
          navigate('toys')
          void playCue(resolveCue('common.toys'))
        } : undefined}
        onCamera={camera.toggle}
        cameraButtons={camera.active ? camera.buttons : null}
        cameraNotice={camera.notice}
        onDirectPlay={() => { camera.stop(); start(firstGame) }}
        onParents={() => navigate('parents')}
        onHint={() => void playCue(resolveCue('common.intro'))}
        muted={settings.volume === 0}
        onSound={() => configure({ volume: settings.volume ? 0 : lastVolume.current })}
      />
      {camera.overlay}
    </>
  )
}
