import type { FaceDetector } from '@mediapipe/tasks-vision';
import { FaceSample, yawRatio } from './tracker';

let loading: Promise<FaceDetector | null> | null = null;

/** Loads the on-device face detector once. Resolves null if the browser cannot run it (monitoring then falls back to tab/fullscreen signals). */
export function loadFaceDetector(): Promise<FaceDetector | null> {
    loading ??= (async () => {
        try {
            const { FaceDetector, FilesetResolver } = await import('@mediapipe/tasks-vision');
            const vision = await FilesetResolver.forVisionTasks('/mediapipe/wasm');
            const make = (delegate: 'GPU' | 'CPU') =>
                FaceDetector.createFromOptions(vision, {
                    baseOptions: { modelAssetPath: '/mediapipe/blaze_face_short_range.tflite', delegate },
                    runningMode: 'VIDEO',
                    minDetectionConfidence: 0.5,
                });
            return await make('GPU').catch(() => make('CPU'));
        } catch (err) {
            console.warn('Face detection unavailable', err);
            return null;
        }
    })();
    return loading;
}

export function sampleFaces(detector: FaceDetector, video: HTMLVideoElement): FaceSample {
    const { detections } = detector.detectForVideo(video, performance.now());
    return { faces: detections.length, yaw: detections.length === 1 ? yawRatio(detections[0].keypoints) : null };
}

/**
 * How bright the current picture is, 0 (pure black) to 255. A black picture means a closed privacy shutter, an infrared
 * camera picked by mistake, or another app holding the camera, none of which face detection can tell apart from "no face".
 */
export function frameBrightness(video: HTMLVideoElement): number | null {
    if (!video.videoWidth) return null;
    const canvas = document.createElement('canvas');
    canvas.width = 32;
    canvas.height = 24;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return null;
    ctx.drawImage(video, 0, 0, 32, 24);
    const { data } = ctx.getImageData(0, 0, 32, 24);
    let sum = 0;
    for (let i = 0; i < data.length; i += 4) sum += data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114;
    return sum / (data.length / 4);
}

/** A small JPEG of the current frame (base64, no prefix) — evidence for reviewers, kept small on purpose. */
export function captureSnapshot(video: HTMLVideoElement): string | undefined {
    if (!video.videoWidth) return undefined;
    const canvas = document.createElement('canvas');
    canvas.width = 320;
    canvas.height = Math.round((320 * video.videoHeight) / video.videoWidth);
    canvas.getContext('2d')?.drawImage(video, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.6).split(',')[1];
}
