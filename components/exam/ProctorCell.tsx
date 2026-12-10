'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Camera, CameraOff, Loader2, ShieldAlert, X } from 'lucide-react';
import api from '@/lib/api';

interface AttemptFlags {
    id: string;
    violationCount?: number;
    cameraStatus?: 'UNKNOWN' | 'ACTIVE' | 'DENIED' | 'UNAVAILABLE';
    autoSubmitted?: boolean;
}
interface ProctorEvent {
    id: string;
    type: string;
    counted: boolean;
    createdAt: string;
    snapshotUrl: string | null;
}

const LABELS: Record<string, string> = {
    FACE_MISSING: 'Face not visible',
    MULTIPLE_FACES: 'More than one person',
    LOOKING_AWAY: 'Looking away',
    TAB_SWITCH: 'Left the exam page',
    FULLSCREEN_EXIT: 'Left full screen',
    CAMERA_OK: 'Camera on',
    CAMERA_DENIED: 'Camera permission denied',
    CAMERA_UNAVAILABLE: 'No camera found',
};

function Review({ attemptId, onClose }: { attemptId: string; onClose: () => void }) {
    const { data, isLoading, isError } = useQuery<{
        attempt: { member: { firstName: string; lastName: string; raNumber: string } | null };
        events: ProctorEvent[];
    }>({
        queryKey: ['proctor-review', attemptId],
        queryFn: async () => (await api.get(`/exams/attempts/${attemptId}/proctor`)).data.data,
    });
    return (
        <div
            className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4 sm:p-10"
            onMouseDown={(e) => e.target === e.currentTarget && onClose()}
            role="dialog"
            aria-modal="true"
            aria-label="Monitoring review"
        >
            <div className="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-2xl max-h-[calc(100dvh-5rem)] flex flex-col overflow-hidden shadow-2xl">
                <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                    <div>
                        <p className="text-[0.68rem] font-semibold tracking-[0.18em] uppercase text-amber-600">
                            Monitoring review
                        </p>
                        <h2 className="text-lg font-extrabold text-slate-900 dark:text-slate-100">
                            {data?.attempt.member
                                ? `${data.attempt.member.firstName} ${data.attempt.member.lastName}`
                                : 'Attempt'}
                        </h2>
                    </div>
                    <button
                        onClick={onClose}
                        aria-label="Close"
                        className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                        <X className="w-5 h-5 text-slate-500" />
                    </button>
                </div>
                <div className="p-6 overflow-y-auto">
                    {isLoading ? (
                        <Loader2 className="w-5 h-5 animate-spin text-slate-400" />
                    ) : isError ? (
                        <p className="text-sm text-red-600">Could not load the review.</p>
                    ) : data && data.events.length === 0 ? (
                        <p className="text-sm text-slate-500">Nothing was recorded for this attempt.</p>
                    ) : (
                        <ol className="space-y-4">
                            {data?.events.map((e) => (
                                <li key={e.id} className="flex gap-4">
                                    <time className="w-20 flex-none text-xs font-mono text-slate-400 pt-1">
                                        {new Date(e.createdAt).toLocaleTimeString('en-GB')}
                                    </time>
                                    <div className="flex-1">
                                        <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                                            {LABELS[e.type] ?? e.type}
                                            {e.counted && (
                                                <span className="ml-2 text-[0.65rem] font-bold uppercase tracking-wider text-red-600 bg-red-50 dark:bg-red-900/20 px-1.5 py-0.5 rounded">
                                                    Warning
                                                </span>
                                            )}
                                        </p>
                                        {e.snapshotUrl && (
                                            <a href={e.snapshotUrl} target="_blank" rel="noreferrer">
                                                {/* eslint-disable-next-line @next/next/no-img-element -- short-lived signed URL */}
                                                <img
                                                    src={e.snapshotUrl}
                                                    alt="Snapshot taken at the time of the warning"
                                                    className="mt-2 w-40 rounded-lg border border-slate-200 dark:border-slate-700"
                                                />
                                            </a>
                                        )}
                                    </div>
                                </li>
                            ))}
                        </ol>
                    )}
                    <p className="text-xs text-slate-400 mt-6">
                        Snapshots are private and removed automatically after 30 days.
                    </p>
                </div>
            </div>
        </div>
    );
}

/** Monitoring summary for one attempt in a results table, with a review timeline. */
export default function ProctorCell({ attempt }: { attempt: AttemptFlags }) {
    const [open, setOpen] = useState(false);
    const warnings = attempt.violationCount ?? 0;
    const camera = attempt.cameraStatus ?? 'UNKNOWN';
    const notMonitored = camera === 'DENIED' || camera === 'UNAVAILABLE';
    const clean = warnings === 0 && !attempt.autoSubmitted && camera === 'ACTIVE';

    if (camera === 'UNKNOWN' && warnings === 0 && !attempt.autoSubmitted)
        return <span className="text-xs text-slate-300 dark:text-slate-600">—</span>;
    return (
        <div className="flex flex-wrap items-center gap-1.5">
            {attempt.autoSubmitted && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[0.7rem] font-bold bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300">
                    <ShieldAlert className="w-3 h-3" /> Auto-submitted
                </span>
            )}
            {warnings > 0 && (
                <span className="px-2 py-0.5 rounded-md text-[0.7rem] font-semibold bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300">
                    {warnings} warning{warnings === 1 ? '' : 's'}
                </span>
            )}
            {notMonitored && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[0.7rem] font-semibold bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    <CameraOff className="w-3 h-3" /> Not monitored
                </span>
            )}
            {clean && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[0.7rem] font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-300">
                    <Camera className="w-3 h-3" /> Clean
                </span>
            )}
            {!clean && (
                <button onClick={() => setOpen(true)} className="text-[0.7rem] text-blue-600 hover:underline">
                    Review
                </button>
            )}
            {open && <Review attemptId={attempt.id} onClose={() => setOpen(false)} />}
        </div>
    );
}
