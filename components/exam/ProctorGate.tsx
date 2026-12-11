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

    const rules: React.ReactNode[] = [
        <>
            Take the exam <b>alone</b>, with your face in front of the camera.
        </>,
        <>Stay on this page and in full screen. Do not switch tabs or windows.</>,
        <>
            You get <b>3 warnings</b>. On the 3rd, your exam is submitted automatically and graded on what you have
            answered.
        </>,
    ];
    return (
        <div className="mx-auto max-w-2xl px-4 py-8">
            <p className="font-label text-[11px] uppercase tracking-[0.24em] text-braid">Before you start</p>
            <h1 className="mt-1.5 font-display text-6xl font-black uppercase leading-[0.9]">
                Exam <span className="text-braid">rules.</span>
            </h1>
            <div className="mt-5 h-0.5 bg-parade dark:bg-white/70" />

            <ol className="mt-6 space-y-4">
                {rules.map((r, i) => (
                    <li key={i} className="flex gap-4">
                        <span className="w-10 shrink-0 font-display text-5xl font-black leading-[0.8] text-braid">
                            {i + 1}
                        </span>
                        <p className="pt-0.5 text-[15px] leading-relaxed">{r}</p>
                    </li>
                ))}
            </ol>

            <div className="mt-6 flex gap-3 rounded-xl border border-parade/12 bg-white p-4 text-xs leading-relaxed text-parade/70 dark:border-white/10 dark:bg-white/[0.04] dark:text-white/60">
                <ShieldCheck className="h-5 w-5 flex-none text-emerald-600" aria-hidden />
                <p>
                    Your video is checked on this device and is not recorded. When a warning happens, one small photo is
                    saved. Only exam officials can see it, and it is deleted after 30 days.
                </p>
            </div>

            <div className="mt-6 overflow-hidden rounded-2xl bg-parade p-5 text-white">
                {phase === 'idle' || phase === 'requesting' ? (
                    <button
                        onClick={turnOn}
                        disabled={phase === 'requesting'}
                        className="flex w-full items-center justify-center gap-2 rounded-lg bg-braid py-3.5 text-sm font-bold text-ink disabled:opacity-60"
                    >
                        {phase === 'requesting' ? (
                            <Loader2 className="h-5 w-5 animate-spin" />
                        ) : (
                            <Camera className="h-5 w-5" />
                        )}
                        {phase === 'requesting' ? 'Waiting for permission…' : 'Turn on camera'}
                    </button>
                ) : phase === 'active' ? (
                    <div className="grid items-center gap-5 sm:grid-cols-[220px_1fr]">
                        <video ref={videoRef} muted playsInline className="w-full -scale-x-100 rounded-xl bg-black" />
                        <div className="space-y-4">
                            <p
                                className={`flex items-center gap-2 text-sm font-semibold ${seen === 'yes' ? 'text-emerald-300' : 'text-braid-bright'}`}
                            >
                                {seen === 'yes' ? (
                                    <CheckCircle className="h-4 w-4" />
                                ) : (
                                    <Loader2 className="h-4 w-4 animate-spin" />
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
                                className="w-full rounded-lg bg-braid py-3.5 text-sm font-bold text-ink transition-opacity disabled:opacity-40"
                            >
                                Start exam
                            </button>
                        </div>
                    </div>
                ) : (
                    <div className="space-y-4">
                        <p className="flex items-start gap-3 text-sm leading-relaxed text-white/80">
                            <CameraOff className="h-5 w-5 flex-none text-braid" aria-hidden />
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
                                className="flex-1 rounded-lg border border-white/25 py-3 text-sm font-bold hover:bg-white/10"
                            >
                                Try again
                            </button>
                            <button
                                onClick={() => start(null, phase === 'denied' ? 'DENIED' : 'UNAVAILABLE')}
                                className="flex-1 rounded-lg bg-braid py-3 text-sm font-bold text-ink"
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
