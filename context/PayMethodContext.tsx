'use client';

import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Landmark, CreditCard, X } from 'lucide-react';
import '@/components/landing/fonts';
import { FEE_RULES, naira2, quote, type PayMethod } from '@/lib/gatewayFees';
import { money } from '@/lib/programmes';

type Choose = (opts?: { amount?: number }) => Promise<PayMethod | null>;
const Ctx = createContext<Choose | null>(null);

/** Asks how the payer will pay (it decides the small gateway charge they add) before any checkout starts. */
export function usePayMethod(): Choose {
    const c = useContext(Ctx);
    if (!c) throw new Error('usePayMethod must be used within PayMethodProvider');
    return c;
}

export function PayMethodProvider({ children }: { children: ReactNode }) {
    const [ask, setAsk] = useState<{ amount?: number } | null>(null);
    const resolver = useRef<((m: PayMethod | null) => void) | null>(null);

    const choose = useCallback<Choose>(
        (opts) =>
            new Promise((resolve) => {
                resolver.current = resolve;
                setAsk(opts ?? {});
            }),
        [],
    );
    const done = (m: PayMethod | null) => {
        resolver.current?.(m);
        resolver.current = null;
        setAsk(null);
    };

    return (
        <Ctx.Provider value={choose}>
            {children}
            {ask &&
                typeof document !== 'undefined' &&
                createPortal(
                    <div
                        className="dash-theme font-body fixed inset-0 z-[60] flex items-end justify-center bg-ink/70 backdrop-blur-sm sm:items-center"
                        onClick={() => done(null)}
                    >
                        <div
                            role="dialog"
                            aria-label="How will you pay?"
                            onClick={(e) => e.stopPropagation()}
                            className="w-full max-w-sm overflow-hidden rounded-t-2xl bg-white text-parade shadow-2xl dark:bg-parade dark:text-white sm:rounded-2xl"
                        >
                            <div className="flex items-start justify-between bg-parade px-5 py-4 text-white">
                                <div>
                                    <p className="font-label text-[10px] uppercase tracking-[0.2em] text-braid-bright">
                                        Secure checkout
                                    </p>
                                    <h2 className="font-display text-2xl font-extrabold uppercase leading-none">
                                        How will you pay?
                                    </h2>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => done(null)}
                                    aria-label="Close"
                                    className="rounded-md p-1 text-white/70 hover:text-white"
                                >
                                    <X className="h-5 w-5" aria-hidden />
                                </button>
                            </div>
                            <div className="h-1.5 bg-braid" />
                            <ul className="space-y-2 p-5">
                                {(['TRANSFER', 'CARD'] as const).map((m) => {
                                    const r = FEE_RULES[m];
                                    const q = ask.amount ? quote(ask.amount, m) : null;
                                    const Icon = m === 'CARD' ? CreditCard : Landmark;
                                    return (
                                        <li key={m}>
                                            <button
                                                type="button"
                                                onClick={() => done(m)}
                                                className="flex w-full items-center gap-3 rounded-lg border border-parade/15 px-4 py-3 text-left transition-colors hover:border-braid hover:bg-braid/10 dark:border-white/15"
                                            >
                                                <Icon className="h-5 w-5 shrink-0 text-braid" aria-hidden />
                                                <span className="min-w-0 flex-1">
                                                    <span className="block text-sm font-bold">{r.label}</span>
                                                    <span className="block text-xs text-parade/60 dark:text-white/50">
                                                        {q
                                                            ? `Charge ${naira2(q.fee)}`
                                                            : `Charge ${r.percent}%, never more than ${money(r.cap)}`}
                                                    </span>
                                                </span>
                                                {q && (
                                                    <span className="font-display text-xl font-extrabold">
                                                        {naira2(q.total)}
                                                    </span>
                                                )}
                                            </button>
                                        </li>
                                    );
                                })}
                            </ul>
                            <p className="px-5 pb-5 text-xs text-parade/60 dark:text-white/50">
                                {ask.amount ? `${money(ask.amount)} goes to the association. ` : ''}
                                The charge is what the payment gateway takes for handling the payment. The association
                                does not keep it.
                            </p>
                        </div>
                    </div>,
                    document.body,
                )}
        </Ctx.Provider>
    );
}
