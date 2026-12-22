import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision'
import { asset } from '../runtime/registry'

/** Normalized camera coordinates. Mirror once at the input layer. */
export interface Palm {
  x: number
  y: number
}

export interface Detector {
  detect(video: HTMLVideoElement, ms: number): Palm[] | Promise<Palm[]>
  close(): void
}

// Wrist and the four finger bases are less sensitive to finger movement than tips.
const palmIndices = [0, 5, 9, 13, 17]

function center(points: Palm[]): Palm {
  let x = 0
  let y = 0
  for (const index of palmIndices) {
    const point = points[index]
    if (!point || !Number.isFinite(point.x) || !Number.isFinite(point.y)) {
      throw new Error('Invalid hand landmarks')
    }
    x += point.x
    y += point.y
  }
  return {
    x: Math.min(1, Math.max(0, x / palmIndices.length)),
    y: Math.min(1, Math.max(0, y / palmIndices.length)),
  }
}

export async function createDetector(): Promise<Detector> {
  const wasm = await FilesetResolver.forVisionTasks(asset('vision/wasm'))
  const model = await HandLandmarker.createFromOptions(wasm, {
    baseOptions: { modelAssetPath: asset('vision/hand_landmarker.task') },
    runningMode: 'VIDEO',
    numHands: 2,
  })
  return {
    detect: (video, ms) => model.detectForVideo(video, ms).landmarks.map(center),
    close: () => model.close(),
  }
}
