'use client';

import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { CalendarDays, ChevronLeft, ChevronRight, X } from 'lucide-react';

/** Value is "YYYY-MM-DDTHH:mm" in the user's local time (same shape a datetime-local input uses). */
interface Parts {
    y: number;
    m: number;
    d: number;
    h: number;
    mi: number;
}
const pad = (n: number) => String(n).padStart(2, '0');
const parse = (v: string): Parts | null => {
    const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(v);
    return match ? { y: +match[1], m: +match[2], d: +match[3], h: +match[4], mi: +match[5] } : null;
};
const format = (p: Parts) => `${p.y}-${pad(p.m)}-${pad(p.d)}T${pad(p.h)}:${pad(p.mi)}`;

const WEEKDAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];
const MINUTES = Array.from({ length: 12 }, (_, i) => i * 5);
const POPOVER_W = 296;
const POPOVER_H = 410;

function display(p: Parts) {
    const d = new Date(p.y, p.m - 1, p.d, p.h, p.mi);
    return `${d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })} · ${d.toLocaleTimeString('en-GB', { hour: 'numeric', minute: '2-digit', hour12: true })}`;
}

const chip =
    'px-2.5 py-1.5 rounded-lg text-sm bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 border border-transparent focus:outline-none focus:border-amber-400';

export default function DateTimeField({
    label,
    value,
    onChange,
    placeholder = 'Choose date and time',
}: {
    label: string;
    value: string;
    onChange: (v: string) => void;
    placeholder?: string;
}) {
    const id = useId();
    const btn = useRef<HTMLButtonElement>(null);
    const pop = useRef<HTMLDivElement>(null);
    const [open, setOpen] = useState(false);
    const [pos, setPos] = useState({ left: 0, top: 0 });
    const parts = parse(value);
    const today = new Date();
    const [view, setView] = useState({ y: parts?.y ?? today.getFullYear(), m: parts?.m ?? today.getMonth() + 1 });

    const openPicker = () => {
        const p = parse(value);
        setView({ y: p?.y ?? today.getFullYear(), m: p?.m ?? today.getMonth() + 1 });
        setOpen(true);
    };

    // Fixed positioning keeps the popover from being clipped by the scrolling form.
    useLayoutEffect(() => {
        if (!open || !btn.current) return;
        const r = btn.current.getBoundingClientRect();
        const below = window.innerHeight - r.bottom > POPOVER_H + 12;
        setPos({
            left: Math.max(8, Math.min(r.left, window.innerWidth - POPOVER_W - 8)),
            top: below ? r.bottom + 8 : Math.max(8, r.top - POPOVER_H - 8),
        });
    }, [open]);

    useEffect(() => {
        if (!open) return;
        const close = (e: Event) => {
            if (e.target instanceof Node && (pop.current?.contains(e.target) || btn.current?.contains(e.target)))
                return;
            setOpen(false);
        };
        const key = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                e.stopPropagation();
                setOpen(false);
                btn.current?.focus();
            }
        };
        document.addEventListener('mousedown', close);
        window.addEventListener('scroll', close, true);
        document.addEventListener('keydown', key, true);
        return () => {
            document.removeEventListener('mousedown', close);
            window.removeEventListener('scroll', close, true);
            document.removeEventListener('keydown', key, true);
        };
    }, [open]);

    const set = (patch: Partial<Parts>) => {
        const base = parts ?? { y: view.y, m: view.m, d: 1, h: 9, mi: 0 };
        onChange(format({ ...base, ...patch }));
    };

    const first = new Date(view.y, view.m - 1, 1);
    const lead = (first.getDay() + 6) % 7; // Monday first
    const days = new Date(view.y, view.m, 0).getDate();
    const shift = (delta: number) =>
        setView(({ y, m }) => {
            const d = new Date(y, m - 1 + delta, 1);
            return { y: d.getFullYear(), m: d.getMonth() + 1 };
        });

    const h12 = parts ? ((parts.h + 11) % 12) + 1 : 9;
    const pm = parts ? parts.h >= 12 : false;
    const to24 = (hour12: number, isPm: boolean) => (hour12 % 12) + (isPm ? 12 : 0);

    return (
        <div>
            <button
                ref={btn}
                id={id}
                type="button"
                aria-label={`${label}: ${parts ? display(parts) : 'not set'}`}
                aria-haspopup="dialog"
                aria-expanded={open}
                onClick={() => (open ? setOpen(false) : openPicker())}
                className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm text-left bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-400/70 focus:border-amber-400 transition"
            >
                <CalendarDays className="w-4 h-4 text-slate-400 flex-none" aria-hidden />
                <span className={`flex-1 truncate ${parts ? 'text-slate-900 dark:text-slate-100' : 'text-slate-400'}`}>
                    {parts ? display(parts) : placeholder}
                </span>
            </button>

            {open &&
                createPortal(
                    <div
                        ref={pop}
                        role="dialog"
                        aria-label={`Choose ${label.toLowerCase()}`}
                        style={{ position: 'fixed', left: pos.left, top: pos.top, width: POPOVER_W, zIndex: 80 }}
                        className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl p-4 text-slate-900 dark:text-slate-100"
                    >
                        <div className="flex items-center justify-between mb-3">
                            <button
                                type="button"
                                onClick={() => shift(-1)}
                                aria-label="Previous month"
                                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
                            >
                                <ChevronLeft className="w-4 h-4" />
                            </button>
                            <div className="text-sm font-bold">
                                {new Date(view.y, view.m - 1, 1).toLocaleDateString('en-GB', {
                                    month: 'long',
                                    year: 'numeric',
                                })}
                            </div>
                            <button
                                type="button"
                                onClick={() => shift(1)}
                                aria-label="Next month"
                                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
                            >
                                <ChevronRight className="w-4 h-4" />
                            </button>
                        </div>
                        <div className="grid grid-cols-7 gap-y-1 text-center">
                            {WEEKDAYS.map((w) => (
                                <div
                                    key={w}
                                    className="text-[0.65rem] font-semibold tracking-wider text-slate-400 uppercase pb-1"
                                >
                                    {w}
                                </div>
                            ))}
                            {Array.from({ length: lead }, (_, i) => (
                                <span key={`b${i}`} />
                            ))}
                            {Array.from({ length: days }, (_, i) => {
                                const day = i + 1;
                                const selected = parts?.y === view.y && parts.m === view.m && parts.d === day;
                                const isToday =
                                    today.getFullYear() === view.y &&
                                    today.getMonth() + 1 === view.m &&
                                    today.getDate() === day;
                                return (
                                    <button
                                        key={day}
                                        type="button"
                                        onClick={() => set({ y: view.y, m: view.m, d: day })}
                                        aria-pressed={selected}
                                        className={`h-9 w-9 mx-auto rounded-full text-sm transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-500 ${
                                            selected
                                                ? 'bg-[#0e1a45] text-white font-bold dark:bg-amber-400 dark:text-[#0e1a45]'
                                                : isToday
                                                  ? 'ring-1 ring-amber-500 text-amber-600 dark:text-amber-400 font-semibold hover:bg-slate-100 dark:hover:bg-slate-800'
                                                  : 'hover:bg-slate-100 dark:hover:bg-slate-800'
                                        }`}
                                    >
                                        {day}
                                    </button>
                                );
                            })}
                        </div>

                        <div className="mt-4 pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2">
                            <span className="text-[0.65rem] font-semibold tracking-[0.14em] uppercase text-slate-500 mr-auto">
                                Time
                            </span>
                            <select
                                aria-label="Hour"
                                className={chip}
                                value={h12}
                                disabled={!parts}
                                onChange={(e) => set({ h: to24(+e.target.value, pm) })}
                            >
                                {Array.from({ length: 12 }, (_, i) => i + 1).map((h) => (
                                    <option key={h} value={h}>
                                        {h}
                                    </option>
                                ))}
                            </select>
                            <span aria-hidden>:</span>
                            <select
                                aria-label="Minute"
                                className={chip}
                                value={parts ? (Math.round(parts.mi / 5) * 5) % 60 : 0}
                                disabled={!parts}
                                onChange={(e) => set({ mi: +e.target.value })}
                            >
                                {MINUTES.map((m) => (
                                    <option key={m} value={m}>
                                        {pad(m)}
                                    </option>
                                ))}
                            </select>
                            <div
                                role="radiogroup"
                                aria-label="AM or PM"
                                className="flex rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700"
                            >
                                {(['AM', 'PM'] as const).map((x) => (
                                    <button
                                        key={x}
                                        type="button"
                                        role="radio"
                                        aria-checked={(x === 'PM') === pm}
                                        disabled={!parts}
                                        onClick={() => set({ h: to24(h12, x === 'PM') })}
                                        className={`px-2.5 py-1.5 text-xs font-bold disabled:opacity-40 ${(x === 'PM') === pm ? 'bg-[#0e1a45] text-white dark:bg-amber-400 dark:text-[#0e1a45]' : 'text-slate-500'}`}
                                    >
                                        {x}
                                    </button>
                                ))}
                            </div>
                        </div>
                        {!parts && <p className="text-xs text-slate-400 mt-2">Pick a day first, then set the time.</p>}

                        <div className="mt-4 flex items-center justify-between">
                            <button
                                type="button"
                                onClick={() => {
                                    onChange('');
                                    setOpen(false);
                                }}
                                className="text-xs text-slate-500 hover:text-red-600 flex items-center gap-1"
                            >
                                <X className="w-3 h-3" /> Clear
                            </button>
                            <button
                                type="button"
                                onClick={() => setOpen(false)}
                                className="px-4 py-1.5 rounded-lg text-sm font-semibold bg-[#0e1a45] text-white dark:bg-amber-400 dark:text-[#0e1a45]"
                            >
                                Done
                            </button>
                        </div>
                    </div>,
                    document.body,
                )}
        </div>
    );
}
