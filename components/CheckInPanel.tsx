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
        <section className="relative overflow-hidden rounded-2xl bg-parade p-5 text-white sm:p-6">
            <p className="flex items-center gap-2 font-label text-[11px] uppercase tracking-[0.24em] text-braid">
                <ScanLine className="h-4 w-4" /> At the gate
            </p>
            <h2 className="mt-1 font-display text-4xl font-black uppercase leading-[0.9]">Check-in</h2>
            <form
                onSubmit={(e) => {
                    e.preventDefault();
                    void submit(ra);
                }}
                className="mt-4 flex flex-col gap-2 sm:flex-row"
            >
                <input
                    value={ra}
                    onChange={(e) => setRa(e.target.value)}
                    placeholder="RA number e.g. RA/OGBA/TBC/2026/0007"
                    className="h-12 sm:flex-1 rounded-lg border-0 px-4 font-label text-sm !text-parade"
                />
                <div className="flex gap-2">
                    <button
                        disabled={busy || !ra.trim()}
                        className="flex h-12 flex-1 items-center justify-center gap-2 rounded-lg bg-braid px-5 text-sm font-bold text-ink disabled:opacity-60 sm:flex-none"
                    >
                        {busy && <Loader2 className="h-4 w-4 animate-spin" />} Check in
                    </button>
                    {canScan && (
                        <button
                            type="button"
                            onClick={() => setScanning((s) => !s)}
                            className="flex h-12 items-center gap-2 rounded-lg border border-white/25 px-4 text-sm font-bold hover:bg-white/10"
                        >
                            {scanning ? <CameraOff className="h-4 w-4" /> : <Camera className="h-4 w-4" />}{' '}
                            {scanning ? 'Stop' : 'Scan QR'}
                        </button>
                    )}
                </div>
            </form>
            {scanning && (
                <video ref={videoRef} muted playsInline className="mt-4 w-full max-w-sm rounded-xl bg-black" />
            )}
            {result && (
                <div
                    className={`mt-4 flex flex-wrap items-center gap-2 rounded-lg p-3 text-sm font-semibold ${result.ok ? 'bg-emerald-400 text-ink' : 'bg-red-500 text-white'}`}
                >
                    {result.ok ? <CheckCircle className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
                    <span>{result.text}</span>
                    {result.warn && (
                        <span className="ml-auto rounded-full bg-ink/15 px-2.5 py-0.5 text-xs">{result.warn}</span>
                    )}
                </div>
            )}
            <div className="absolute inset-x-0 bottom-0 h-1.5 bg-braid" />
        </section>
    );
}
