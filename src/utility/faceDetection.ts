'use client'

export type FaceCheckStatus = 'idle' | 'checking' | 'ok' | 'no_face' | 'too_small' | 'error'

export interface FaceCheckResult {
  ok: boolean
  status: Exclude<FaceCheckStatus, 'idle' | 'checking'>
  faceCount: number
  message: string
}

const MEDIAPIPE_VERSION = '1.5.0'
const WASM_CDN_URL = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MEDIAPIPE_VERSION}/wasm`
const MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite'

let detectorPromise: Promise<any> | null = null

const getFaceDetector = async () => {
  if (!detectorPromise) {
    detectorPromise = (async () => {
      const { FaceDetector, FilesetResolver } = await import('@mediapipe/tasks-vision')
      const vision = await FilesetResolver.forVisionTasks(WASM_CDN_URL)

      return FaceDetector.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: MODEL_URL
        },
        runningMode: 'IMAGE',
        minDetectionConfidence: 0.45
      })
    })().catch(err => {
      detectorPromise = null
      throw err
    })
  }

  return detectorPromise
}

const loadImageFromFile = (file: File | Blob): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()

    img.crossOrigin = 'anonymous'
    img.onload = () => {
      URL.revokeObjectURL(url)
      resolve(img)
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('Failed to decode image'))
    }
    img.src = url
  })

const toDetectionCanvas = (img: HTMLImageElement, maxDim = 640): HTMLCanvasElement => {
  const natW = img.naturalWidth || img.width
  const natH = img.naturalHeight || img.height
  const scale = Math.min(1, maxDim / Math.max(natW, natH, 1))
  const width = Math.max(1, Math.round(natW * scale))
  const height = Math.max(1, Math.round(natH * scale))

  const canvas = document.createElement('canvas')

  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')

  if (ctx) {
    ctx.drawImage(img, 0, 0, width, height)
  }

  return canvas
}


export const detectFaceInImage = async (file: File | Blob): Promise<FaceCheckResult> => {
  try {
    const [detector, img] = await Promise.all([getFaceDetector(), loadImageFromFile(file)])
    const canvas = toDetectionCanvas(img)
    const result = detector.detect(canvas)
    const detections = result?.detections || []

    if (detections.length === 0) {
      return {
        ok: false,
        status: 'no_face',
        faceCount: 0,
        message: 'Your face is not clearly visible. Please retake the selfie.'
      }
    }

    let maxRatio = 0
    for (const det of detections) {
      const box = det?.boundingBox

      if (box) {
        const wRatio = box.width / Math.max(canvas.width, 1)
        const hRatio = box.height / Math.max(canvas.height, 1)

        maxRatio = Math.max(maxRatio, Math.min(wRatio, hRatio))
      }
    }

    if (maxRatio > 0 && maxRatio < 0.08) {
      return {
        ok: false,
        status: 'too_small',
        faceCount: detections.length,
        message: 'Your face is too far away! Please move closer and retake the selfie.'
      }
    }

    return {
      ok: true,
      status: 'ok',
      faceCount: detections.length,
      message: detections.length > 1 ? `Face verified (${detections.length})` : 'Face verified'
    }
  } catch (err) {
    console.warn('Face detector unavailable, skipping block:', err)

   
    return {
      ok: true,
      status: 'error',
      faceCount: 0,
      message: ''
    }
  }
}
