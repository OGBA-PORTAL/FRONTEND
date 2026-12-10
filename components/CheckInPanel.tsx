'use client';

import { useEffect, useRef, useState } from 'react';
import { Camera, CameraOff, CheckCircle, Loader2, ScanLine, AlertCircle } from 'lucide-react';
import api from '@/lib/api';
import { apiMessage } from '@/lib/programmes';

interface Detector {
    detect(source: HTMLVideoElement): Promise<{ rawValue: string }[]>;
}
declare global {
    interface Window {
        BarcodeDetector?: new (opts: { formats: string[] }) => Detector;
    }
}

interface Result {
    ok: boolean;
    text: string;
    warn?: string;
}

/** Check people in by typing/pasting an RA number or scanning the QR on their slip (camera, where the browser supports it). */
export default function CheckInPanel({ programmeId, onChecked }: { programmeId: string; onChecked: () => void }) {
    const [ra, setRa] = useState('');
    const [busy, setBusy] = useState(false);
    const [result, setResult] = useState<Result | null>(null);
    const [scanning, setScanning] = useState(false);
    const videoRef = useRef<HTMLVideoElement>(null);
    const busyRef = useRef(false);
    const lastRef = useRef('');
    const canScan = typeof window !== 'undefined' && !!window.BarcodeDetector;

    const submit = async (raNumber: string) => {
        const value = raNumber.trim();
        if (!value || busyRef.current) return;
        busyRef.current = true;
        setBusy(true);
        try {
            const { data } = (await api.post(`/programmes/${programmeId}/checkin`, { raNumber: value })).data;
            const name = `${data.member.firstName} ${data.member.lastName}`;
            setResult({
                ok: true,
                text: data.alreadyCheckedIn ? `${name} was already checked in.` : `${name} checked in.`,
                warn: data.paymentOutstanding ? 'Fee not fully paid yet.' : undefined,
            });
            if (!data.alreadyCheckedIn) onChecked();
            setRa('');
        } catch (e) {
            setResult({ ok: false, text: apiMessage(e, 'Could not check in.') });
        } finally {
            busyRef.current = false;
            setBusy(false);
        }
    };

    useEffect(() => {
        if (!scanning || !window.BarcodeDetector) return;
        let stream: MediaStream | null = null;
        let timer: ReturnType<typeof setInterval>;
        const detector = new window.BarcodeDetector({ formats: ['qr_code'] });
        navigator.mediaDevices
            .getUserMedia({ video: { facingMode: 'environment' } })
            .then((s) => {
                stream = s;
                if (videoRef.current) {
                    videoRef.current.srcObject = s;
                    void videoRef.current.play();
                }
                timer = setInterval(async () => {
                    if (!videoRef.current || busyRef.current) return;
                    const codes = await detector.detect(videoRef.current).catch(() => []);
                    const value = codes[0]?.rawValue;
                    if (value && value !== lastRef.current) {
                        lastRef.current = value;
                        void submit(value);
                        setTimeout(() => (lastRef.current = ''), 3000); // allow rescanning later, not instantly
                    }
                }, 400);
            })
            .catch(() => {
                setResult({ ok: false, text: 'Camera not available. Type the RA number instead.' });
                setScanning(false);
            });
        return () => {
            clearInterval(timer);
            stream?.getTracks().forEach((t) => t.stop());
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps -- submit only uses refs and stable props
    }, [scanning]);

    return (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5">
            <div className="flex items-center gap-2 font-bold text-slate-800 dark:text-slate-100 mb-3">
                <ScanLine className="w-4 h-4 text-blue-600" /> Check-in
            </div>
            <form
                onSubmit={(e) => {
                    e.preventDefault();
                    void submit(ra);
                }}
                className="flex gap-2"
            >
                <input
                    value={ra}
                    onChange={(e) => setRa(e.target.value)}
                    placeholder="RA number e.g. RA/OGBA/TBC/2026/0007"
                    className="flex-1 px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 rounded-lg font-mono"
                />
                <button
                    disabled={busy || !ra.trim()}
                    className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm disabled:opacity-60 flex items-center gap-2"
                >
                    {busy && <Loader2 className="w-4 h-4 animate-spin" />} Check in
                </button>
                {canScan && (
                    <button
                        type="button"
                        onClick={() => setScanning((s) => !s)}
                        className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-sm flex items-center gap-2 dark:text-slate-200"
                    >
                        {scanning ? <CameraOff className="w-4 h-4" /> : <Camera className="w-4 h-4" />}{' '}
                        {scanning ? 'Stop' : 'Scan QR'}
                    </button>
                )}
            </form>
            {scanning && (
                <video ref={videoRef} muted playsInline className="mt-3 w-full max-w-sm rounded-xl bg-black" />
            )}
            {result && (
                <div
                    className={`mt-3 p-3 rounded-xl text-sm flex items-center gap-2 ${result.ok ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-300' : 'bg-red-50 text-red-700 dark:bg-red-900/20 dark:text-red-300'}`}
                >
                    {result.ok ? <CheckCircle className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
                    <span>{result.text}</span>
                    {result.warn && <span className="ml-auto font-semibold text-amber-600">{result.warn}</span>}
                </div>
            )}
        </div>
    );
}
