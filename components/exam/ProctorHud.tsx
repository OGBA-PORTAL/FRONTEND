'use client';

import { useEffect } from 'react';
import { AlertTriangle, Maximize } from 'lucide-react';
import { Warning, WARNING_TEXT } from '@/lib/proctor/useProctor';

interface Props {
    videoRef: React.RefObject<HTMLVideoElement | null>;
    hasCamera: boolean;
    violations: number;
    max: number;
    warning: Warning | null;
    onDismiss: () => void;
}

/** What the child sees while monitored: their own camera, the warning count, and a clear message when a warning is given. */
export default function ProctorHud({ videoRef, hasCamera, violations, max, warning, onDismiss }: Props) {
    useEffect(() => {
        if (!warning) return;
        const t = setTimeout(onDismiss, 9000);
        return () => clearTimeout(t);
    }, [warning, onDismiss]);

    return (
        <>
            {warning && (
                <div
                    role="alert"
                    className="fixed top-4 left-1/2 -translate-x-1/2 z-[110] w-[min(92vw,34rem)] rounded-2xl bg-red-600 text-white shadow-2xl p-4 flex gap-3 items-start"
                >
                    <AlertTriangle className="w-6 h-6 flex-none mt-0.5" aria-hidden />
                    <div className="flex-1">
                        <p className="font-bold">
                            Warning {violations} of {max}
                        </p>
                        <p className="text-sm text-red-50">{WARNING_TEXT[warning.type]}</p>
                        <p className="text-xs text-red-100 mt-1">
                            {warning.remaining === 1
                                ? '1 more warning and your exam is submitted.'
                                : `${warning.remaining} warnings left before your exam is submitted.`}
                        </p>
                        {warning.type === 'FULLSCREEN_EXIT' && (
                            <button
                                onClick={() => {
                                    void document.documentElement.requestFullscreen?.().catch(() => undefined);
                                    onDismiss();
                                }}
                                className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-white text-red-700 text-xs font-bold px-3 py-1.5"
                            >
                                <Maximize className="w-3.5 h-3.5" /> Return to full screen
                            </button>
                        )}
                    </div>
                    <button
                        onClick={onDismiss}
                        aria-label="Dismiss"
                        className="text-red-100 hover:text-white text-lg leading-none"
                    >
                        ×
                    </button>
                </div>
            )}

            <div className="fixed bottom-4 right-4 z-40 rounded-2xl bg-slate-900/90 backdrop-blur p-2 shadow-xl w-40">
                {hasCamera ? (
                    <video
                        ref={videoRef}
                        muted
                        playsInline
                        autoPlay
                        className="w-full rounded-xl bg-black -scale-x-100"
                    />
                ) : (
                    <div className="h-20 rounded-xl bg-slate-800 text-slate-400 text-[0.7rem] grid place-items-center text-center px-2">
                        Camera off · not monitored
                    </div>
                )}
                <div className="mt-2 flex items-center justify-between text-[0.7rem] text-slate-300">
                    <span className="flex items-center gap-1.5">
                        <i className={`h-2 w-2 rounded-full ${hasCamera ? 'bg-emerald-400' : 'bg-slate-500'}`} />
                        {hasCamera ? 'Monitoring' : 'Not monitored'}
                    </span>
                    <span aria-label={`${violations} of ${max} warnings`} className="flex gap-1">
                        {Array.from({ length: max }, (_, i) => (
                            <i
                                key={i}
                                className={`h-2 w-4 rounded-sm ${i < violations ? 'bg-red-500' : 'bg-slate-600'}`}
                            />
                        ))}
                    </span>
                </div>
            </div>
        </>
    );
}
