import { afterEach, expect, it, vi } from 'vitest'
import { classify } from '../src/app/CameraControls'
import { createCamera, MODEL_MS, StartupTimeout, type Palm } from '../src/vision/camera'

afterEach(() => { vi.useRealTimers() })

function deferred<T>() {
  let resolve!: (value: T) => void
  const promise = new Promise<T>((done) => { resolve = done })
  return { promise, resolve }
}

function fixture() {
  const track = Object.assign(new EventTarget(), { stop: vi.fn() })
  const stream = { getTracks: () => [track] } as unknown as MediaStream
  const video = {
    srcObject: null,
    play: vi.fn(async () => {}),
    pause: vi.fn(),
    requestVideoFrameCallback: vi.fn((_callback: (ms: number) => void) => 0),
    cancelVideoFrameCallback: vi.fn(),
  }
  const detector = { detect: vi.fn(async (): Promise<Palm[]> => []), close: vi.fn() }
  const getUserMedia = vi.fn(async () => stream)
  const createDetector = vi.fn(async () => detector)
  const camera = createCamera({
    getUserMedia,
    createDetector,
    createVideo: () => video as unknown as HTMLVideoElement,
  })
  const onFrame = vi.fn()
  const onError = vi.fn()
  const nextFrame = () => video.requestVideoFrameCallback.mock.lastCall![0](100)
  return { camera, getUserMedia, stream, track, video, createDetector, detector, onFrame, onError, nextFrame }
}

it('stop before permission resolves releases every late track', async () => {
  const { camera, getUserMedia, track, stream, createDetector, onFrame } = fixture()
  const permission = deferred<MediaStream>()
  getUserMedia.mockReturnValueOnce(permission.promise)
  const pending = camera.start(onFrame)
  camera.stop()
  const other = { stop: vi.fn() }
  permission.resolve({ getTracks: () => [...stream.getTracks(), other] } as MediaStream)
  await pending
  expect(track.stop).toHaveBeenCalledTimes(1)
  expect(other.stop).toHaveBeenCalledTimes(1)
  expect(createDetector).not.toHaveBeenCalled()
  expect(onFrame).not.toHaveBeenCalled()
})

it('requests only video on start and skips model loading on denial', async () => {
  const { camera, getUserMedia, createDetector, onFrame } = fixture()
  expect(getUserMedia).not.toHaveBeenCalled()
  const denied = new DOMException('Denied', 'NotAllowedError')
  getUserMedia.mockRejectedValueOnce(denied)
  await expect(camera.start(onFrame)).rejects.toBe(denied)
  expect(getUserMedia).toHaveBeenCalledWith({ video: true, audio: false })
  expect(createDetector).not.toHaveBeenCalled()
})

it('releases the active camera when model loading fails', async () => {
  const { camera, track, video, createDetector, onFrame } = fixture()
  const error = new Error('Missing model')
  createDetector.mockRejectedValueOnce(error)
  await expect(camera.start(onFrame)).rejects.toBe(error)
  expect(track.stop).toHaveBeenCalledTimes(1)
  expect(video.srcObject).toBeNull()
  expect(video.requestVideoFrameCallback).not.toHaveBeenCalled()
})

it('closes a late detector without disturbing a newer session', async () => {
  const { camera, createDetector, detector, track, onFrame, video, stream } = fixture()
  const late = deferred<typeof detector>()
  const loading = deferred<void>()
  createDetector.mockImplementationOnce(() => {
    loading.resolve()
    return late.promise
  })
  const first = camera.start(onFrame)
  await loading.promise
  camera.stop()
  expect(track.stop).toHaveBeenCalledTimes(1)
  await camera.start(onFrame)
  const close = vi.fn()
  late.resolve({ ...detector, close })
  await first
  expect(close).toHaveBeenCalledTimes(1)
  expect(detector.close).not.toHaveBeenCalled()
  expect(video.srcObject).toBe(stream)
  expect(video.requestVideoFrameCallback).toHaveBeenCalledTimes(1)
  camera.stop()
})

it('bounds a stalled model download, then closes the late detector on arrival', async () => {
  vi.useFakeTimers()
  const { camera, createDetector, detector, track, video, onFrame } = fixture()
  const late = deferred<typeof detector>()
  createDetector.mockReturnValueOnce(late.promise)
  const onStage = vi.fn()
  const pending = camera.start(onFrame, undefined, onStage)
  const outcome = pending.then(() => 'resolved', (error: unknown) => error)
  await vi.advanceTimersByTimeAsync(MODEL_MS - 1)
  expect(onStage.mock.calls).toEqual([['video'], ['model']])
  expect(track.stop).not.toHaveBeenCalled()
  await vi.advanceTimersByTimeAsync(1)
  const error = await outcome
  expect(error).toBeInstanceOf(StartupTimeout)
  expect((error as StartupTimeout).stage).toBe('model')
  expect(track.stop).toHaveBeenCalledTimes(1)
  expect(video.srcObject).toBeNull()
  late.resolve(detector)
  await late.promise
  expect(detector.close).toHaveBeenCalledTimes(1)
  expect(video.requestVideoFrameCallback).not.toHaveBeenCalled()
  expect(onFrame).not.toHaveBeenCalled()
  expect(onStage).toHaveBeenCalledTimes(2)
})

it.each([
  ['NotAllowedError', 'denied'], ['SecurityError', 'denied'], ['NotReadableError', 'busy'],
  ['AbortError', 'busy'], ['NotFoundError', 'missing'], ['TypeError', 'other'],
])('classifies a %s camera error as %s', (name, failure) => {
  expect(classify(new DOMException('', name))).toBe(failure)
})

it('classifies each startup timeout by its step', () => {
  for (const stage of ['permission', 'video', 'model', 'frame']) expect(classify({ stage })).toBe(stage)
  expect(classify(new StartupTimeout())).toBe('model')
  expect(classify(new Error('Detector failed'))).toBe('other')
})

it('cancel during a slow model load stays silent and a retry starts cleanly', async () => {
  vi.useFakeTimers()
  const { camera, createDetector, detector, track, video, onFrame, onError } = fixture()
  const late = deferred<typeof detector>()
  createDetector.mockReturnValueOnce(late.promise)
  const first = camera.start(onFrame, onError)
  await vi.advanceTimersByTimeAsync(1000)
  camera.stop()
  expect(track.stop).toHaveBeenCalledTimes(1)
  const onStage = vi.fn()
  await camera.start(onFrame, onError, onStage)
  expect(onStage.mock.calls).toEqual([['video'], ['model'], ['frame']])
  // The cancelled timer and the late detector must not touch the new session.
  await vi.advanceTimersByTimeAsync(MODEL_MS)
  late.resolve({ ...detector, close: vi.fn() })
  await expect(first).resolves.toBeUndefined()
  expect(onError).not.toHaveBeenCalled()
  expect(detector.close).not.toHaveBeenCalled()
  expect(video.requestVideoFrameCallback).toHaveBeenCalledTimes(1)
  camera.stop()
  expect(detector.close).toHaveBeenCalledTimes(1)
})

it('stop twice cancels the first scheduled frame and releases each resource once', async () => {
  const { camera, detector, video, track, onFrame, nextFrame } = fixture()
  await camera.start(onFrame)
  camera.stop()
  camera.stop()
  nextFrame()
  expect(video.cancelVideoFrameCallback).toHaveBeenCalledWith(0)
  expect(video.srcObject).toBeNull()
  expect(track.stop).toHaveBeenCalledTimes(1)
  expect(detector.close).toHaveBeenCalledTimes(1)
  expect(detector.detect).not.toHaveBeenCalled()
})

it('does not queue frames or emit stale inference after stop', async () => {
  const { camera, detector, onFrame, video, nextFrame } = fixture()
  const result = deferred<Palm[]>()
  detector.detect.mockReturnValueOnce(result.promise)
  await camera.start(onFrame)
  nextFrame()
  expect(detector.detect).toHaveBeenCalledWith(video, 100)
  expect(video.requestVideoFrameCallback).toHaveBeenCalledTimes(1)
  camera.stop()
  result.resolve([{ x: 0.25, y: 0.5 }])
  await result.promise
  expect(onFrame).not.toHaveBeenCalled()
  expect(video.requestVideoFrameCallback).toHaveBeenCalledTimes(1)
})

it('reports both hands unmirrored so input can pause, then schedules another frame', async () => {
  const { camera, detector, onFrame, video, nextFrame } = fixture()
  const palms = [{ x: 0.12, y: 0.5 }, { x: 0.8, y: 0.6 }]
  detector.detect.mockResolvedValueOnce(palms)
  await camera.start(onFrame)
  await nextFrame()
  expect(onFrame).toHaveBeenCalledWith(palms)
  expect(video.requestVideoFrameCallback).toHaveBeenCalledTimes(2)
  camera.stop()
})

it.each(['inference', 'unplug'])('stops and reports %s failure', async (cause) => {
  const { camera, detector, onFrame, onError, video, nextFrame, track } = fixture()
  await camera.start(onFrame, onError)
  if (cause === 'unplug') {
    track.dispatchEvent(new Event('ended'))
  } else {
    detector.detect.mockRejectedValueOnce(new Error('Detector failed'))
    await nextFrame()
  }
  expect(onFrame).not.toHaveBeenCalled()
  expect(onError).toHaveBeenCalledTimes(1)
  expect(detector.close).toHaveBeenCalledTimes(1)
  expect(video.srcObject).toBeNull()
  expect(track.stop).toHaveBeenCalledTimes(1)
})

it('loads the local video model and keeps only normalized palm centers, a hand shape and a clamped index fingertip', async () => {
  const hand = Array.from({ length: 21 }, () => ({ x: 1, y: 1, z: 0 }))
  hand[0] = { x: 0, y: 1, z: 0 }
  hand[5] = hand[9] = hand[13] = hand[17] = { x: 0.5, y: 0.5, z: 1 }
  const other = Array(21).fill({ x: 1.1, y: -0.1, z: 0 })
  const close = vi.fn()
  const createFromOptions = vi.fn(async () => ({
    detectForVideo: () => ({ landmarks: [hand, other] }),
    close,
  }))
  vi.doMock('@mediapipe/tasks-vision', async (importOriginal) => ({
    ...await importOriginal<typeof import('@mediapipe/tasks-vision')>(),
    HandLandmarker: { createFromOptions },
  }))
  try {
    const { createDetector } = await import('../src/vision/detector')
    const detector = await createDetector()
    const base = import.meta.env.BASE_URL
    expect(createFromOptions).toHaveBeenCalledWith(
      expect.objectContaining({ wasmBinaryPath: expect.stringContaining(base + 'vision/wasm/') }),
      expect.objectContaining({
        baseOptions: { modelAssetPath: base + 'vision/hand_landmarker.task' },
        numHands: 2,
        runningMode: 'VIDEO',
      }),
    )
    const frames = await detector.detect({} as HTMLVideoElement, 10)
    expect(frames).toEqual([
      { x: 0.4, y: 0.6, pose: 'uncertain', tip: { x: 1, y: 1 } },
      { x: 1, y: 0, pose: 'uncertain', tip: { x: 1, y: 0 } },
    ])
    detector.close()
    expect(close).toHaveBeenCalledOnce()
  } finally {
    vi.doUnmock('@mediapipe/tasks-vision')
  }
})

it('reports frame timings only when a probe is attached', async () => {
  const track = Object.assign(new EventTarget(), { stop: vi.fn() })
  const callbacks: VideoFrameRequestCallback[] = []
  const video = {
    srcObject: null,
    play: vi.fn(async () => {}),
    pause: vi.fn(),
    requestVideoFrameCallback: vi.fn((callback: VideoFrameRequestCallback) => callbacks.push(callback)),
    cancelVideoFrameCallback: vi.fn(),
  }
  const onTiming = vi.fn()
  const camera = createCamera({
    getUserMedia: async () => ({ getTracks: () => [track] }) as unknown as MediaStream,
    createDetector: async () => ({ detect: () => [{ x: 0.2, y: 0.3 }], close() {} }),
    createVideo: () => video as unknown as HTMLVideoElement,
  }, onTiming)
  const onFrame = vi.fn()
  await camera.start(onFrame)
  const now = performance.now()
  await callbacks.at(-1)!(now, { captureTime: now - 40, presentationTime: now - 10 } as VideoFrameCallbackMetadata)
  await callbacks.at(-1)!(now + 33, { presentationTime: performance.now() - 10 } as VideoFrameCallbackMetadata)
  const [first, second] = onTiming.mock.calls.map(call => call[0])
  expect(first).toMatchObject({ intervalMs: null, captured: true })
  expect(first.latencyMs).toBeGreaterThanOrEqual(40)
  expect(second.captured).toBe(false)
  expect(second.intervalMs).toBeCloseTo(33, 9)
  expect(second.latencyMs).toBeGreaterThanOrEqual(10)
  await callbacks.at(-1)!(now + 66, { captureTime: performance.now() + 5000 } as VideoFrameCallbackMetadata)
  expect(onTiming.mock.lastCall![0].latencyMs).toBeNull()
  // Timings carry numbers only, never palm positions.
  expect(Object.keys(first).sort()).toEqual(['captured', 'detectMs', 'intervalMs', 'latencyMs'])
  camera.stop()
})
