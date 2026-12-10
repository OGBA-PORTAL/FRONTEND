'use client';

import { useEffect, useRef, useState } from 'react';
import { Camera, CameraOff, CheckCircle, Loader2, ShieldCheck } from 'lucide-react';
import { loadFaceDetector, sampleFaces } from '@/lib/proctor/faceDetector';
import { CameraResult } from '@/lib/proctor/useProctor';

type Phase = 'idle' | 'requesting' | 'active' | 'denied' | 'unavailable';

/** The step before an exam starts: explains the rules, turns the camera on and checks it can see the child. */
export default function ProctorGate({
    onReady,
}: {
    onReady: (setup: { stream: MediaStream | null; camera: CameraResult }) => void;
}) {
    const videoRef = useRef<HTMLVideoElement>(null);
    const streamRef = useRef<MediaStream | null>(null);
    const [phase, setPhase] = useState<Phase>('idle');
    const [seen, setSeen] = useState<'checking' | 'yes' | 'no'>('checking');
    const [detectorOk, setDetectorOk] = useState(true);
    const handedOver = useRef(false);

    useEffect(
        () => () => {
            if (!handedOver.current) streamRef.current?.getTracks().forEach((t) => t.stop());
        },
        [],
    );

    const turnOn = async () => {
        setPhase('requesting');
        if (!navigator.mediaDevices?.getUserMedia) return setPhase('unavailable');
        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                video: { width: 640, height: 480, facingMode: 'user' },
                audio: false,
            });
            streamRef.current = stream;
            setPhase('active');
        } catch (err) {
            setPhase((err as DOMException).name === 'NotAllowedError' ? 'denied' : 'unavailable');
        }
    };

    // Attach the stream and watch for a face so the child knows the camera works.
    useEffect(() => {
        if (phase !== 'active' || !streamRef.current || !videoRef.current) return;
        const video = videoRef.current;
        video.srcObject = streamRef.current;
        void video.play();
        let stop = false;
        let timer: ReturnType<typeof setInterval> | undefined;
        void loadFaceDetector().then((detector) => {
            if (stop) return;
            if (!detector) {
                setDetectorOk(false);
                return setSeen('yes');
            }
            timer = setInterval(() => {
                if (video.readyState < 2) return;
                setSeen(sampleFaces(detector, video).faces === 1 ? 'yes' : 'no');
            }, 500);
        });
        return () => {
            stop = true;
            if (timer) clearInterval(timer);
        };
    }, [phase]);

    const start = (stream: MediaStream | null, camera: CameraResult) => {
        void document.documentElement.requestFullscreen?.().catch(() => undefined); // needs this click as its permission
        handedOver.current = true;
        onReady({ stream, camera });
    };

    const bullet = 'flex gap-3 text-sm text-slate-600 dark:text-slate-300';
    const dot = <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-amber-500 flex-none" aria-hidden />;

    return (
        <div className="max-w-2xl mx-auto py-8 px-4">
            <p className="text-xs font-semibold tracking-[0.18em] uppercase text-amber-600 dark:text-amber-400">
                Before you start
            </p>
            <h1 className="text-3xl font-extrabold text-slate-900 dark:text-slate-100 mt-1">Exam rules</h1>

            <ul className="mt-6 space-y-3">
                <li className={bullet}>
                    {dot}
                    <span>
                        Take the exam <b>alone</b>, with your face in front of the camera.
                    </span>
                </li>
                <li className={bullet}>
                    {dot}
                    <span>Stay on this page and in full screen. Do not switch tabs or windows.</span>
                </li>
                <li className={bullet}>
                    {dot}
                    <span>
                        You get <b>3 warnings</b>. On the 3rd, your exam is submitted automatically and graded on what
                        you have answered.
                    </span>
                </li>
            </ul>

            <div className="mt-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 p-4 flex gap-3 text-xs text-slate-500 dark:text-slate-400">
                <ShieldCheck className="w-5 h-5 text-emerald-600 flex-none" aria-hidden />
                <p>
                    Your video is checked on this device and is not recorded. When a warning happens, one small photo is
                    saved. Only exam officials can see it, and it is deleted after 30 days.
                </p>
            </div>

            <div className="mt-6 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                {phase === 'idle' || phase === 'requesting' ? (
                    <button
                        onClick={turnOn}
                        disabled={phase === 'requesting'}
                        className="w-full py-3.5 rounded-xl font-bold text-white flex items-center justify-center gap-2 disabled:opacity-60"
                        style={{ background: 'linear-gradient(135deg, #1e3a8a, #3b82f6)' }}
                    >
                        {phase === 'requesting' ? (
                            <Loader2 className="w-5 h-5 animate-spin" />
                        ) : (
                            <Camera className="w-5 h-5" />
                        )}
                        {phase === 'requesting' ? 'Waiting for permission…' : 'Turn on camera'}
                    </button>
                ) : phase === 'active' ? (
                    <div className="grid sm:grid-cols-[220px_1fr] gap-5 items-center">
                        <video ref={videoRef} muted playsInline className="w-full rounded-2xl bg-black -scale-x-100" />
                        <div className="space-y-4">
                            <p
                                className={`flex items-center gap-2 text-sm font-semibold ${seen === 'yes' ? 'text-emerald-600' : 'text-amber-600'}`}
                            >
                                {seen === 'yes' ? (
                                    <CheckCircle className="w-4 h-4" />
                                ) : (
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                )}
                                {seen === 'yes'
                                    ? detectorOk
                                        ? 'I can see you.'
                                        : 'Camera is working.'
                                    : seen === 'no'
                                      ? 'I cannot see one face. Move closer and face the screen.'
                                      : 'Checking your camera…'}
                            </p>
                            <button
                                onClick={() => start(streamRef.current, 'ACTIVE')}
                                disabled={seen !== 'yes'}
                                className="w-full py-3.5 rounded-xl font-bold text-[#0e1a45] bg-amber-400 hover:bg-amber-300 disabled:opacity-50 transition"
                            >
                                Start exam
                            </button>
                        </div>
                    </div>
                ) : (
                    <div className="space-y-4">
                        <p className="flex items-start gap-3 text-sm text-slate-600 dark:text-slate-300">
                            <CameraOff className="w-5 h-5 text-amber-600 flex-none" aria-hidden />
                            <span>
                                {phase === 'denied'
                                    ? 'Camera permission was blocked. Allow the camera in your browser, then try again.'
                                    : 'No camera was found on this device.'}{' '}
                                You can still take the exam, but it will be marked <b>not monitored</b> for the
                                officials to review.
                            </span>
                        </p>
                        <div className="flex gap-3">
                            <button
                                onClick={turnOn}
                                className="flex-1 py-3 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-700 dark:text-slate-200"
                            >
                                Try again
                            </button>
                            <button
                                onClick={() => start(null, phase === 'denied' ? 'DENIED' : 'UNAVAILABLE')}
                                className="flex-1 py-3 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-sm font-bold"
                            >
                                Start without camera
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
