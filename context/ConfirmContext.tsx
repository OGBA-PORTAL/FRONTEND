'use client';

import { AlertTriangle, HelpCircle } from 'lucide-react';
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';

export interface ConfirmOptions {
    title: string;
    message?: string;
    confirmLabel?: string;
    cancelLabel?: string;
    /** 'danger' for anything that deletes or cannot be undone. */
    tone?: 'default' | 'danger';
    /** The person must type this exactly (any case) before the confirm button works. */
    requireText?: string;
}
type Ask = (o: ConfirmOptions) => Promise<boolean>;

const ConfirmContext = createContext<Ask | null>(null);

/** In-app replacement for window.confirm and window.prompt: `if (await confirm({ title: 'Delete this?' })) …` */
export function useConfirm(): Ask {
    const ask = useContext(ConfirmContext);
    if (!ask) throw new Error('useConfirm must be used inside ConfirmProvider');
    return ask;
}

export function ConfirmProvider({ children }: { children: React.ReactNode }) {
    const [state, setState] = useState<{ o: ConfirmOptions; done: (ok: boolean) => void } | null>(null);
    const ask = useCallback<Ask>((o) => new Promise((resolve) => setState({ o, done: resolve })), []);
    const close = (ok: boolean) => {
        state?.done(ok);
        setState(null);
    };
    return (
        <ConfirmContext.Provider value={ask}>
            {children}
            {state && <Dialog o={state.o} onClose={close} />}
        </ConfirmContext.Provider>
    );
}

function Dialog({ o, onClose }: { o: ConfirmOptions; onClose: (ok: boolean) => void }) {
    const danger = o.tone === 'danger';
    const [typed, setTyped] = useState('');
    const box = useRef<HTMLDivElement>(null);
    const cancelRef = useRef<HTMLButtonElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);
    const ready = !o.requireText || typed.trim().toUpperCase() === o.requireText.toUpperCase();

    useEffect(() => {
        const before = document.activeElement as HTMLElement | null;
        (inputRef.current ?? cancelRef.current)?.focus();
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') return onClose(false);
            if (e.key !== 'Tab' || !box.current) return;
            const items = box.current.querySelectorAll<HTMLElement>('button:not([disabled]), input');
            if (!items.length) return;
            const first = items[0];
            const last = items[items.length - 1];
            if (e.shiftKey && document.activeElement === first) (e.preventDefault(), last.focus());
            else if (!e.shiftKey && document.activeElement === last) (e.preventDefault(), first.focus());
        };
        document.addEventListener('keydown', onKey);
        return () => {
            document.removeEventListener('keydown', onKey);
            before?.focus?.();
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const Icon = danger ? AlertTriangle : HelpCircle;
    return (
        <div
            className="dash-theme font-body fixed inset-0 z-[10000] flex items-end justify-center bg-ink/70 p-4 backdrop-blur-sm animate-in fade-in duration-150 sm:items-center"
            onMouseDown={(e) => e.target === e.currentTarget && onClose(false)}
        >
            <div
                ref={box}
                role="alertdialog"
                aria-modal="true"
                aria-labelledby="confirm-title"
                aria-describedby={o.message ? 'confirm-message' : undefined}
                className="w-full max-w-md overflow-hidden rounded-2xl bg-chalk text-parade shadow-2xl animate-in zoom-in-95 slide-in-from-bottom-4 duration-200 dark:bg-[#07102b] dark:text-slate-200"
            >
                <div className="bg-parade px-6 pb-5 pt-5 text-white">
                    <p
                        className={`flex items-center gap-2 font-label text-[11px] uppercase tracking-[0.24em] ${
                            danger ? 'text-red-300' : 'text-braid'
                        }`}
                    >
                        <Icon className="h-4 w-4" aria-hidden /> {danger ? 'This cannot be undone' : 'Please confirm'}
                    </p>
                    <h2 id="confirm-title" className="mt-1.5 font-display text-4xl font-black uppercase leading-[0.92]">
                        {o.title}
                    </h2>
                </div>
                <div className={`h-1 ${danger ? 'bg-red-500' : 'bg-braid'}`} />
                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        if (ready) onClose(true);
                    }}
                    className="space-y-4 px-6 py-5"
                >
                    {o.message && (
                        <p id="confirm-message" className="text-sm leading-relaxed text-parade/80 dark:text-white/75">
                            {o.message}
                        </p>
                    )}
                    {o.requireText && (
                        <div>
                            <label
                                htmlFor="confirm-type"
                                className="mb-1.5 block font-label text-[10px] uppercase tracking-[0.18em] text-parade/55 dark:text-white/50"
                            >
                                Type {o.requireText} to confirm
                            </label>
                            <input
                                id="confirm-type"
                                ref={inputRef}
                                value={typed}
                                onChange={(e) => setTyped(e.target.value)}
                                autoComplete="off"
                                className="h-11 w-full px-3 text-sm"
                            />
                        </div>
                    )}
                    <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                        <button
                            type="button"
                            ref={cancelRef}
                            onClick={() => onClose(false)}
                            className="h-11 rounded-lg border border-parade/20 px-5 text-sm font-bold hover:bg-parade/5 dark:border-white/20 dark:hover:bg-white/5"
                        >
                            {o.cancelLabel ?? 'Cancel'}
                        </button>
                        <button
                            type="submit"
                            disabled={!ready}
                            className={`h-11 rounded-lg px-5 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-40 ${
                                danger
                                    ? 'bg-red-600 text-white hover:bg-red-700'
                                    : 'bg-parade text-white dark:bg-braid dark:text-ink'
                            }`}
                        >
                            {o.confirmLabel ?? (danger ? 'Delete' : 'Confirm')}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
