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

/** A small JPEG of the current frame (base64, no prefix) — evidence for reviewers, kept small on purpose. */
export function captureSnapshot(video: HTMLVideoElement): string | undefined {
    if (!video.videoWidth) return undefined;
    const canvas = document.createElement('canvas');
    canvas.width = 320;
    canvas.height = Math.round((320 * video.videoHeight) / video.videoWidth);
    canvas.getContext('2d')?.drawImage(video, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.6).split(',')[1];
}
