import type { Detector, Palm } from './detector'
import type { FrameTiming } from './probe'

export type { Palm }

/** Startup steps an adult can see. No step reports fake progress. */
export type Stage = 'video' | 'model' | 'frame'

// The first model download can be slow on a weak network. The UI bounds the permission and video steps.
export const MODEL_MS = 120_000

export class StartupTimeout extends Error {
  readonly stage = 'model'
  constructor() {
    super('Hand model startup timed out')
  }
}

function within<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new StartupTimeout()), ms)
    promise.then(resolve, reject).finally(() => clearTimeout(timer))
  })
}

export interface Camera {
  /** Startup errors reject. A stopped or superseded start resolves silently. */
  start(
    onFrame: (palms: Palm[]) => void,
    onError?: (error: unknown) => void,
    onStage?: (stage: Stage) => void,
  ): Promise<void>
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

/** `onTiming` receives numbers only, for an adult's opt-in technical check. */
export function createCamera(deps: CameraDeps = browser, onTiming?: (timing: FrameTiming) => void): Camera {
  // Each start owns its resources, even while a previous permission prompt is pending.
  let active: (() => void) | undefined

  function stop() {
    const release = active
    active = undefined
    release?.()
  }

  const start: Camera['start'] = async (onFrame, onError, onStage) => {
    stop()
    const video = deps.createVideo()
    let stream: MediaStream | undefined
    let detector: Detector | undefined
    let frame: number | undefined
    let previous: number | undefined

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

    async function processFrame(ms: number, meta?: VideoFrameCallbackMetadata) {
      if (active !== release || !detector) return
      frame = undefined
      try {
        const begin = performance.now()
        const palms = await detector.detect(video, ms)
        const detected = performance.now()
        if (active === release) onFrame(palms)
        if (onTiming && active === release) {
          const origin = meta?.captureTime ?? meta?.presentationTime
          const latency = origin === undefined ? NaN : performance.now() - origin
          onTiming({
            detectMs: detected - begin,
            // Some browsers report a capture clock with a wrong offset. Drop impossible values.
            latencyMs: Number.isFinite(latency) && latency >= 0 ? latency : null,
            intervalMs: previous === undefined ? null : ms - previous,
            captured: meta?.captureTime !== undefined,
          })
          previous = ms
        }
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
      onStage?.('video')
      await video.play()
      if (active !== release) return

      onStage?.('model')
      const loading = deps.createDetector()
      // Take ownership on arrival. A detector that arrives after stop or timeout closes at once.
      void loading.then(value => {
        if (active === release) detector = value
        else value.close()
      }, () => {})
      await within(loading, MODEL_MS)
      if (active !== release) return
      onStage?.('frame')
      frame = video.requestVideoFrameCallback(processFrame)
    } catch (error) {
      if (active !== release) return
      stop()
      throw error
    }
  }

  return { start, stop }
}
