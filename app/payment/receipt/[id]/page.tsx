'use client';

import Loader from '@/components/Loader';
import '@/components/landing/fonts';
import { useRef, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { toBlob } from 'html-to-image';
import { ArrowLeft, Download, Loader2, Printer, Share2 } from 'lucide-react';
import ProtectedRoute from '@/components/ProtectedRoute';
import api from '@/lib/api';
import logo from '@/app/assets/ralogo.png';
import { Receipt } from '@/lib/payments';
import { naira2 } from '@/lib/gatewayFees';
import { money } from '@/lib/programmes';
import { useToast } from '@/context/ToastContext';

const when = (d: string | null) =>
    d
        ? new Date(d).toLocaleString('en-GB', {
              day: 'numeric',
              month: 'long',
              year: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
          })
        : '';

/** Ten rising bars: the ten ranks of the Royal Ambassadors, the portal's signature mark. */
function Staircase() {
    return (
        <div aria-hidden className="flex items-end gap-[3px]">
            {Array.from({ length: 10 }, (_, i) => (
                <span
                    key={i}
                    className="w-2 rounded-[1px] bg-braid"
                    style={{ height: 4 + i * 2.2, opacity: 0.35 + i * 0.065 }}
                />
            ))}
        </div>
    );
}

function ReceiptView() {
    const { id } = useParams<{ id: string }>();
    const toast = useToast();
    const card = useRef<HTMLDivElement>(null);
    const [busy, setBusy] = useState<'share' | 'save' | null>(null);
    const { data, isLoading, isError } = useQuery<Receipt>({
        queryKey: ['receipt', id],
        queryFn: async () => (await api.get(`/payments/${id}/receipt`)).data.data,
    });

    const makeImage = async () => {
        if (!card.current) throw new Error('no card');
        await document.fonts.ready;
        const blob = await toBlob(card.current, { pixelRatio: 3, cacheBust: true });
        if (!blob) throw new Error('no image');
        return blob;
    };
    const fileName = `OGBA-receipt-${data?.receiptNo ?? id}.png`;

    const save = async () => {
        setBusy('save');
        try {
            const url = URL.createObjectURL(await makeImage());
            const a = Object.assign(document.createElement('a'), { href: url, download: fileName });
            a.click();
            URL.revokeObjectURL(url);
        } catch {
            toast.error('Could not make the image', 'Use Print to save it as a PDF instead.');
        } finally {
            setBusy(null);
        }
    };

    const share = async () => {
        setBusy('share');
        try {
            const file = new File([await makeImage()], fileName, { type: 'image/png' });
            if (navigator.canShare?.({ files: [file] })) {
                await navigator.share({ files: [file], title: 'OGBA payment receipt' });
            } else {
                // Desktop browsers without file sharing: hand over the picture instead.
                const url = URL.createObjectURL(file);
                Object.assign(document.createElement('a'), { href: url, download: fileName }).click();
                URL.revokeObjectURL(url);
                toast.success('Receipt saved', 'Sharing is not available here, so the image was downloaded.');
            }
        } catch (e) {
            if ((e as Error)?.name !== 'AbortError')
                toast.error('Could not share', 'Download the image and send it from your gallery.');
        } finally {
            setBusy(null);
        }
    };

    if (isLoading)
        return (
            <div className="mt-20 flex justify-center">
                <Loader />
            </div>
        );
    if (isError || !data)
        return (
            <div className="font-body mx-auto mt-16 max-w-md text-center">
                <p className="font-display text-4xl font-black uppercase">Receipt not found</p>
                <p className="mt-2 text-sm opacity-70">It may not be paid yet, or it belongs to someone else.</p>
                <Link href="/payment/receipts" className="mt-4 inline-block text-sm font-bold text-braid">
                    All receipts
                </Link>
            </div>
        );

    const details = [
        { k: 'Receipt no.', v: data.receiptNo, mono: true },
        { k: 'Paid on', v: when(data.paidAt) },
        { k: 'Paid by', v: data.paidBy },
        { k: 'Church', v: data.church },
    ].filter((d) => d.v);

    return (
        <div className="font-body mx-auto max-w-[26rem] px-4 py-6">
            <div className="mb-4 flex items-center justify-between print:hidden">
                <Link href="/payment/receipts" className="inline-flex items-center gap-1.5 text-sm font-bold">
                    <ArrowLeft className="h-4 w-4" /> All receipts
                </Link>
            </div>

            {/* Everything inside this wrapper becomes the shared picture. */}
            <div ref={card} className="bg-chalk p-5 print:p-0">
                <article className="relative overflow-hidden rounded-3xl bg-white text-parade shadow-[0_18px_50px_-20px_rgba(11,27,74,0.45)] print:shadow-none">
                    <header className="relative bg-parade px-6 pb-7 pt-6 text-white">
                        <div className="flex items-center gap-3.5">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                                src={logo.src}
                                alt="Royal Ambassadors"
                                width={52}
                                height={52}
                                className="h-[52px] w-[52px] rounded-full bg-chalk object-contain p-0.5"
                            />
                            <div>
                                <p className="font-display text-2xl font-black uppercase leading-none">
                                    OGBA Royal Ambassadors
                                </p>
                                <p className="mt-1 font-label text-[9px] uppercase tracking-[0.2em] text-white/60">
                                    Ogbomoso Goshen Baptist Association
                                </p>
                            </div>
                        </div>
                        <p className="mt-6 font-label text-[10px] uppercase tracking-[0.26em] text-braid">
                            Amount paid
                        </p>
                        <p className="mt-1 font-display text-[4.25rem] font-black leading-[0.9] text-braid-bright">
                            {money(data.amount)}
                        </p>
                        <p className="mt-3 text-sm text-white/80">{data.label}</p>
                        <span className="absolute right-5 top-[9.4rem] -rotate-12 rounded-md border-2 border-emerald-400 px-2.5 py-0.5 font-display text-xl font-black uppercase tracking-[0.12em] text-emerald-400">
                            Paid
                        </span>
                        <div className="absolute inset-x-0 bottom-0 h-1.5 bg-braid" />
                    </header>

                    <div className="px-6 py-6">
                        <p className="font-label text-[10px] uppercase tracking-[0.22em] text-parade/55">
                            What this covers
                        </p>
                        <ul className="mt-2 divide-y divide-parade/10">
                            {data.lines.map((l, i) => (
                                <li key={i} className="flex items-start justify-between gap-4 py-2.5 text-sm">
                                    <span className="min-w-0">{l.description}</span>
                                    <span className="shrink-0 font-bold">{money(l.amount)}</span>
                                </li>
                            ))}
                        </ul>
                        {(data.fee ?? 0) > 0 && (
                            <div className="flex items-start justify-between gap-4 border-t border-parade/10 py-2.5 text-sm">
                                <span className="min-w-0">
                                    Payment charge
                                    <span className="block text-xs text-parade/55">
                                        What the payment gateway takes for handling the payment
                                    </span>
                                </span>
                                <span className="shrink-0 font-bold">{naira2(data.fee!)}</span>
                            </div>
                        )}
                        <div className="flex items-baseline justify-between border-t-2 border-parade pt-3">
                            <span className="font-label text-[10px] uppercase tracking-[0.22em]">Total paid</span>
                            <span className="font-display text-3xl font-black">
                                {(data.fee ?? 0) > 0 ? naira2(data.total ?? data.amount) : money(data.amount)}
                            </span>
                        </div>
                    </div>

                    {/* Tear line */}
                    <div className="relative">
                        <span className="absolute -left-3 top-1/2 h-6 w-6 -translate-y-1/2 rounded-full bg-chalk" />
                        <span className="absolute -right-3 top-1/2 h-6 w-6 -translate-y-1/2 rounded-full bg-chalk" />
                        <div className="mx-6 border-t-2 border-dashed border-parade/25" />
                    </div>

                    <dl className="grid grid-cols-2 gap-x-4 gap-y-4 px-6 py-6">
                        {details.map((d) => (
                            <div key={d.k}>
                                <dt className="font-label text-[9px] uppercase tracking-[0.2em] text-parade/55">
                                    {d.k}
                                </dt>
                                <dd
                                    className={`mt-1 text-sm font-bold leading-snug ${d.mono ? 'font-label text-xs' : ''}`}
                                >
                                    {d.v}
                                </dd>
                            </div>
                        ))}
                    </dl>

                    <footer className="flex items-end justify-between gap-4 bg-chalk px-6 py-5">
                        <div className="min-w-0 text-[11px] leading-relaxed text-parade/65">
                            <p>Paid online through Bachs.</p>
                            {data.chargeId && <p className="break-all font-label text-[10px]">Ref {data.chargeId}</p>}
                            <p className="mt-1 font-semibold text-parade">raogba.org</p>
                        </div>
                        <Staircase />
                    </footer>
                </article>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-2 print:hidden">
                <button
                    onClick={share}
                    disabled={busy !== null}
                    className="col-span-2 inline-flex items-center justify-center gap-2 rounded-lg bg-parade px-5 py-3.5 text-sm font-bold text-white disabled:opacity-60 dark:bg-braid dark:text-ink"
                >
                    {busy === 'share' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Share2 className="h-4 w-4" />}
                    Share receipt
                </button>
                <button
                    onClick={save}
                    disabled={busy !== null}
                    className="inline-flex items-center justify-center gap-2 rounded-lg border border-parade/25 px-4 py-3 text-sm font-bold disabled:opacity-60 dark:border-white/25"
                >
                    {busy === 'save' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
                    Save image
                </button>
                <button
                    onClick={() => window.print()}
                    className="inline-flex items-center justify-center gap-2 rounded-lg border border-parade/25 px-4 py-3 text-sm font-bold dark:border-white/25"
                >
                    <Printer className="h-4 w-4" /> Print / PDF
                </button>
            </div>
        </div>
    );
}

export default function ReceiptPage() {
    return (
        <ProtectedRoute>
            <ReceiptView />
        </ProtectedRoute>
    );
}
