'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { naira } from '@/lib/paymentReport';

export const label = 'font-label text-[10px] uppercase tracking-[0.18em] text-parade/55 dark:text-white/50';
export const card = 'rounded-2xl border border-parade/12 bg-white dark:border-white/10 dark:bg-white/[0.04]';
export const muted = 'text-parade/60 dark:text-white/55';

/** One colour per kind of payment, always shown with its name too, never colour alone. */
export const STREAM_COLOR: Record<string, string> = {
    DUES: '#d4a93c',
    EXAM_FEES: '#38bdf8',
    PROGRAMME: '#34d399',
    TEAM: '#a78bfa',
    ORG_EXAM: '#fb7185',
};

/** The calendar day in Nigeria (UTC+1), so a 12:30 am payment belongs to that day. */
export const lagosDay = (iso: string) => new Date(new Date(iso).getTime() + 3_600_000).toISOString().slice(0, 10);
export const dayLabel = (iso: string) =>
    new Date(`${lagosDay(iso)}T12:00:00Z`).toLocaleDateString('en-GB', {
        weekday: 'long',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        timeZone: 'UTC',
    });
export const timeLabel = (iso: string) =>
    new Date(iso)
        .toLocaleTimeString('en-GB', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'Africa/Lagos' })
        .toLowerCase();

export const pct = (part: number, whole: number) => (whole > 0 ? Math.round((part / whole) * 100) : 0);

/** True while the browser is printing, so lists can show every row instead of the first few. */
export function usePrinting() {
    const [printing, setPrinting] = useState(false);
    useEffect(() => {
        const on = () => setPrinting(true);
        const off = () => setPrinting(false);
        window.addEventListener('beforeprint', on);
        window.addEventListener('afterprint', off);
        return () => {
            window.removeEventListener('beforeprint', on);
            window.removeEventListener('afterprint', off);
        };
    }, []);
    return printing;
}

export interface Segment {
    name: string;
    value: number;
    color: string;
}

/** A single horizontal bar cut into proportional pieces. Tiny pieces keep a visible sliver. */
export function StackBar({ segments, height = 14 }: { segments: Segment[]; height?: number }) {
    const total = segments.reduce((s, x) => s + Math.max(x.value, 0), 0);
    return (
        <div
            className="flex w-full overflow-hidden rounded-full bg-parade/10 dark:bg-white/10"
            style={{ height }}
            role="img"
            aria-label={segments.map((s) => `${s.name} ${naira(s.value)}`).join(', ')}
        >
            {total > 0 &&
                segments
                    .filter((s) => s.value > 0)
                    .map((s) => (
                        <div
                            key={s.name}
                            style={{ width: `${Math.max((s.value / total) * 100, 1.5)}%`, background: s.color }}
                            className="h-full first:rounded-l-full last:rounded-r-full"
                        />
                    ))}
        </div>
    );
}

/** A coloured dot, a name and an amount: the legend row under a bar. */
export function Legend({ items, total, dark }: { items: Segment[]; total?: number; dark?: boolean }) {
    const sub = dark ? 'text-white/65' : 'text-parade/60 dark:text-white/55';
    const faint = dark ? 'text-white/50' : 'text-parade/50 dark:text-white/45';
    return (
        <ul className="grid gap-2 sm:grid-cols-3">
            {items.map((i) => (
                <li key={i.name} className="flex items-start gap-2.5">
                    <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: i.color }} />
                    <span className="min-w-0">
                        <span className={`block text-xs ${sub}`}>{i.name}</span>
                        <span className="block font-display text-xl font-extrabold leading-tight">
                            {naira(i.value)}
                        </span>
                        {total ? (
                            <span className={`block text-[11px] ${faint}`}>
                                {pct(i.value, total)}% of what payers paid
                            </span>
                        ) : null}
                    </span>
                </li>
            ))}
        </ul>
    );
}

/** A labelled bar showing how far along something is. `mark` draws a tick, e.g. the half-way point for exams. */
export function Meter({
    value,
    of,
    mark,
    color = '#d4a93c',
}: {
    value: number;
    of: number;
    mark?: number;
    color?: string;
}) {
    const p = Math.min(pct(value, of), 100);
    return (
        <div className="relative h-2.5 w-full rounded-full bg-parade/10 dark:bg-white/10">
            <div className="h-full rounded-full" style={{ width: `${p}%`, background: color }} />
            {mark !== undefined && (
                <span
                    className="absolute -top-1 h-4.5 w-0.5 bg-parade/70 dark:bg-white/70"
                    style={{ left: `${mark}%`, height: '1.125rem' }}
                    aria-hidden
                />
            )}
        </div>
    );
}

export function Pill({
    children,
    tone = 'neutral',
}: {
    children: ReactNode;
    tone?: 'neutral' | 'good' | 'warn' | 'bad';
}) {
    const t = {
        neutral: 'bg-parade/[0.07] text-parade/70 dark:bg-white/10 dark:text-white/65',
        good: 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300',
        warn: 'bg-braid/20 text-parade dark:text-braid-bright',
        bad: 'bg-red-500/15 text-red-700 dark:text-red-300',
    }[tone];
    return (
        <span
            className={`inline-flex items-center whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold ${t}`}
        >
            {children}
        </span>
    );
}

export function Empty({ children }: { children: ReactNode }) {
    return <p className="py-10 text-center text-sm text-parade/55 dark:text-white/45">{children}</p>;
}

/** A titled block with an optional one-line explanation, so every section says what it is. */
export function Block({
    title,
    hint,
    children,
    className = '',
}: {
    title: string;
    hint?: string;
    children: ReactNode;
    className?: string;
}) {
    return (
        <section className={`${card} rpt-card p-4 sm:p-5 ${className}`}>
            <h3 className="font-display text-xl font-extrabold uppercase leading-none">{title}</h3>
            {hint && <p className={`mt-1.5 text-sm ${muted}`}>{hint}</p>}
            <div className="mt-4">{children}</div>
        </section>
    );
}
