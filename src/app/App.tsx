import { useEffect, useRef, useState } from 'react'
import { resolveCue } from '../content/catalog'
import { openProgress, type Settings } from '../learning/store'
import { playCue, setVolume, stopCue } from './audio'
import { useCamera } from './CameraControls'
import { games } from './games'
import { FamilyTip, Parents } from './Parents'
import { Play } from './Play'
import { Welcome } from './Welcome'

type Screen = 'welcome' | 'parents' | 'play' | 'finished'

export function App() {
  const [screen, setScreen] = useState<Screen>('welcome')
  const [progress] = useState(() => openProgress(() => window.localStorage))
  const [settings, setSettings] = useState(() => progress.settings)
  const lastVolume = useRef(1)
  const camera = useCamera()
  const game = games[0]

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
    if (next !== 'play' || !camera.active) camera.stop()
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
    return <Parents progress={progress} settings={settings} configure={configure}
      reset={reset} back={() => navigate('welcome')} />
  }

  if (game && screen === 'play') {
    return (
      <main data-family={settings.family}>
        <Play game={game} exit={() => navigate('finished')} report={progress.put}
          onReady={camera.onReady} onError={camera.stop}
          cue={id => void playCue(resolveCue(id))}>
          {camera.buttons}
        </Play>
        {camera.overlay}
      </main>
    )
  }

  return (
    <>
      {screen === 'finished' && <FamilyTip dismiss={() => navigate('welcome')} />}
      <Welcome
        onPlay={() => navigate('play')}
        onCamera={camera.toggle}
        cameraButtons={camera.active ? camera.buttons : null}
        onDirectPlay={() => { camera.stop(); navigate('play') }}
        onParents={() => navigate('parents')}
        onHint={() => void playCue(resolveCue('common.intro'))}
        muted={settings.volume === 0}
        onSound={() => configure({ volume: settings.volume ? 0 : lastVolume.current })}
      />
      {camera.overlay}
    </>
  )
}
