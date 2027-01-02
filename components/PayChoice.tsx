'use client';

import { useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Loader2, X } from 'lucide-react';
import '@/components/landing/fonts';
import { availableInstalments, type Instalment } from '@/lib/payments';
import { money } from '@/lib/programmes';

const NAME: Record<Instalment, string> = { FULL: 'Pay it all', HALF: 'Pay half', QUARTER: 'Pay a quarter' };

/**
 * A pay button that asks "how much?" when a part payment is possible. With only the full balance on offer it pays
 * straight away. The amount shown is for the payer to read; the server works out what is really charged.
 */
export default function PayChoice({
    due,
    paid,
    busy,
    onPay,
    className,
    children,
}: {
    due: number;
    paid: number;
    busy?: boolean;
    onPay: (instalment: Instalment, amount: number) => void;
    className?: string;
    children: ReactNode;
}) {
    const [open, setOpen] = useState(false);
    const options = availableInstalments(due, paid);
    if (options.length === 0) return null;
    const click = () => (options.length === 1 ? onPay('FULL', options[0].amount) : setOpen(true));
    return (
        <>
            <button type="button" onClick={click} disabled={busy} className={className}>
                {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
                {children}
            </button>
            {open &&
                typeof document !== 'undefined' &&
                createPortal(
                    <div
                        className="dash-theme font-body fixed inset-0 z-50 flex items-end justify-center bg-ink/70 backdrop-blur-sm sm:items-center"
                        onClick={() => setOpen(false)}
                    >
                        <div
                            role="dialog"
                            aria-label="Pay how much?"
                            onClick={(e) => e.stopPropagation()}
                            className="relative w-full max-w-sm overflow-hidden rounded-t-2xl bg-white text-parade shadow-2xl dark:bg-parade dark:text-white sm:rounded-2xl"
                        >
                            <div className="flex items-start justify-between bg-parade px-5 py-4 text-white">
                                <div>
                                    <p className="font-label text-[10px] uppercase tracking-[0.2em] text-braid-bright">
                                        Part payment
                                    </p>
                                    <h2 className="font-display text-2xl font-extrabold uppercase leading-none">
                                        Pay how much?
                                    </h2>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setOpen(false)}
                                    aria-label="Close"
                                    className="rounded-md p-1 text-white/70 hover:text-white"
                                >
                                    <X className="h-5 w-5" aria-hidden />
                                </button>
                            </div>
                            <div className="h-1.5 bg-braid" />
                            <ul className="space-y-2 p-5">
                                {options.map((o) => (
                                    <li key={o.code}>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setOpen(false);
                                                onPay(o.code, o.amount);
                                            }}
                                            className="flex w-full items-center justify-between rounded-lg border border-parade/15 px-4 py-3 text-left transition-colors hover:border-braid hover:bg-braid/10 dark:border-white/15"
                                        >
                                            <span className="text-sm font-bold">
                                                {o.code === 'FULL' && options.length > 1
                                                    ? 'Pay the balance'
                                                    : NAME[o.code]}
                                            </span>
                                            <span className="font-display text-xl font-extrabold">
                                                {money(o.amount)}
                                            </span>
                                        </button>
                                    </li>
                                ))}
                            </ul>
                            <p className="px-5 pb-5 text-xs text-parade/60 dark:text-white/50">
                                The charge is what the payment gateway takes. It is added to your total and the
                                association does not keep it.
                            </p>
                        </div>
                    </div>,
                    document.body,
                )}
        </>
    );
}
