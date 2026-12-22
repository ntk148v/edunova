import type { Detector, Palm } from './detector'

export type { Palm }

export interface Camera {
  /** Startup errors reject. A stopped or superseded start resolves silently. */
  start(onFrame: (palms: Palm[]) => void, onError?: (error: unknown) => void): Promise<void>
  stop(): void
}

export interface CameraDeps {
  getUserMedia(constraints: MediaStreamConstraints): Promise<MediaStream>
  createDetector(): Promise<Detector>
  /** The element provides the decoded-frame scheduler and its cancellation handle. */
  createVideo(): HTMLVideoElement
}

const browser: CameraDeps = {
  getUserMedia: (constraints) => navigator.mediaDevices.getUserMedia(constraints),
  createDetector: async () => (await import('./detector')).createDetector(),
  createVideo: () => document.createElement('video'),
}

export function createCamera(deps: CameraDeps = browser): Camera {
  // Each start owns its resources, even while a previous permission prompt is pending.
  let active: (() => void) | undefined

  function stop() {
    const release = active
    active = undefined
    release?.()
  }

  const start: Camera['start'] = async (onFrame, onError) => {
    stop()
    const video = deps.createVideo()
    let stream: MediaStream | undefined
    let detector: Detector | undefined
    let frame: number | undefined

    function release() {
      if (frame !== undefined) video.cancelVideoFrameCallback(frame)
      for (const track of stream?.getTracks() ?? []) {
        track.removeEventListener('ended', ended)
        track.stop()
      }
      video.pause()
      video.srcObject = null
      detector?.close()
    }
    active = release

    function fail(error: unknown) {
      if (active !== release) return
      stop()
      onError?.(error)
    }

    function ended() {
      fail(new Error('Camera disconnected'))
    }

    async function processFrame(ms: number) {
      if (active !== release || !detector) return
      frame = undefined
      try {
        const palms = await detector.detect(video, ms)
        if (active === release) onFrame(palms)
        // Schedule only after inference and delivery. onFrame may itself stop the session.
        if (active === release) frame = video.requestVideoFrameCallback(processFrame)
      } catch (error) {
        fail(error)
      }
    }

    try {
      stream = await deps.getUserMedia({ video: true, audio: false })
      if (active !== release) {
        for (const track of stream.getTracks()) track.stop()
        return
      }
      for (const track of stream.getTracks()) track.addEventListener('ended', ended)
      video.muted = true
      video.playsInline = true
      video.srcObject = stream
      await video.play()
      if (active !== release) return

      detector = await deps.createDetector()
      if (active !== release) {
        detector.close()
        return
      }
      frame = video.requestVideoFrameCallback(processFrame)
    } catch (error) {
      if (active !== release) return
      stop()
      throw error
    }
  }

  return { start, stop }
}
