'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import api from '@/lib/api';
import { captureSnapshot, loadFaceDetector, sampleFaces } from './faceDetector';
import { IncidentTracker, ProctorEventType } from './tracker';

export type CameraResult = 'ACTIVE' | 'DENIED' | 'UNAVAILABLE';

export const WARNING_TEXT: Record<ProctorEventType, string> = {
    FACE_MISSING: "We can't see your face. Stay in front of the camera.",
    MULTIPLE_FACES: 'More than one person is in view. Take the exam alone.',
    LOOKING_AWAY: 'Keep your eyes on the screen.',
    TAB_SWITCH: 'You left the exam page. Stay on this page.',
    FULLSCREEN_EXIT: 'You left full screen. Return to full screen to continue.',
};

interface Options {
    attemptId: string | undefined;
    /** Monitoring runs only while true (e.g. not while paused or submitting). */
    active: boolean;
    stream: MediaStream | null;
    camera: CameraResult;
    videoRef: React.RefObject<HTMLVideoElement | null>;
    getAnswers: () => Record<string, number>;
    onAutoSubmitted: () => void;
}

export interface Warning {
    type: ProctorEventType;
    remaining: number;
    at: number;
}

/** Watches the camera and the page; the server decides what counts as a warning and when to auto-submit. */
export function useProctor({ attemptId, active, stream, camera, videoRef, getAnswers, onAutoSubmitted }: Options) {
    const [violations, setViolations] = useState(0);
    const [max, setMax] = useState(3);
    const [warning, setWarning] = useState<Warning | null>(null);
    const [detectorReady, setDetectorReady] = useState<boolean | null>(null);
    const submitted = useRef(false);
    const latest = useRef({ getAnswers, onAutoSubmitted });
    useEffect(() => {
        latest.current = { getAnswers, onAutoSubmitted };
    });

    const send = useCallback(
        async (
            type: ProctorEventType | 'CAMERA_OK' | 'CAMERA_DENIED' | 'CAMERA_UNAVAILABLE',
            withSnapshot = false,
            detail?: string,
        ) => {
            if (!attemptId || submitted.current) return;
            try {
                const snapshot = withSnapshot && videoRef.current ? captureSnapshot(videoRef.current) : undefined;
                const res = await api.post(`/exams/attempts/${attemptId}/proctor`, {
                    type,
                    detail,
                    snapshot,
                    answers: latest.current.getAnswers(),
                });
                const d = res.data.data;
                setMax(d.max);
                if (d.counted) {
                    setViolations(d.violationCount);
                    setWarning({ type: type as ProctorEventType, remaining: d.remaining, at: Date.now() });
                }
                if (d.autoSubmitted) {
                    submitted.current = true;
                    latest.current.onAutoSubmitted();
                }
            } catch {
                /* Monitoring must never break the exam; the server already rejects stale attempts. */
            }
        },
        [attemptId, videoRef],
    );

    // Tell the server how this attempt is monitored (once).
    useEffect(() => {
        if (!attemptId) return;
        void send(camera === 'ACTIVE' ? 'CAMERA_OK' : camera === 'DENIED' ? 'CAMERA_DENIED' : 'CAMERA_UNAVAILABLE');
    }, [attemptId, camera, send]);

    // Page signals: leaving the tab/window, leaving full screen; block copy/paste.
    useEffect(() => {
        if (!active) return;
        const hidden = () => document.visibilityState === 'hidden' && void send('TAB_SWITCH');
        const blur = () => void send('TAB_SWITCH');
        const fs = () => !document.fullscreenElement && void send('FULLSCREEN_EXIT');
        const block = (e: Event) => e.preventDefault();
        document.addEventListener('visibilitychange', hidden);
        window.addEventListener('blur', blur);
        document.addEventListener('fullscreenchange', fs);
        for (const ev of ['copy', 'cut', 'paste', 'contextmenu']) document.addEventListener(ev, block);
        return () => {
            document.removeEventListener('visibilitychange', hidden);
            window.removeEventListener('blur', blur);
            document.removeEventListener('fullscreenchange', fs);
            for (const ev of ['copy', 'cut', 'paste', 'contextmenu']) document.removeEventListener(ev, block);
        };
    }, [active, send]);

    // Camera signals, analysed on this device. Only violation snapshots leave it.
    useEffect(() => {
        if (!active || !stream) return;
        let stop = false;
        let timer: ReturnType<typeof setInterval> | undefined;
        const tracker = new IncidentTracker();
        void loadFaceDetector().then((detector) => {
            if (stop) return;
            setDetectorReady(!!detector);
            if (!detector) return;
            timer = setInterval(() => {
                const video = videoRef.current;
                if (!video || video.readyState < 2) return;
                const incidents = tracker.update(sampleFaces(detector, video), Date.now());
                for (const type of incidents) void send(type, true);
            }, 600);
        });
        return () => {
            stop = true;
            if (timer) clearInterval(timer);
        };
    }, [active, stream, send, videoRef]);

    const detecting: 'loading' | 'on' | 'off' =
        !active || !stream || detectorReady === false ? 'off' : detectorReady ? 'on' : 'loading';
    return { violations, max, warning, detecting, dismissWarning: () => setWarning(null) };
}
