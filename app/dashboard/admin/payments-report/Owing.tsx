'use client';

import { useMemo, useState } from 'react';
import { ChevronDown, Lock, LockOpen, Search } from 'lucide-react';
import { naira, type OwedItem, type Owing } from '@/lib/paymentReport';
import { card, Empty, Meter, muted, pct, Pill, StackBar, STREAM_COLOR } from './ui';

const KIND: Record<OwedItem['kind'], { name: string; color: string }> = {
    DUES: { name: 'Annual dues', color: STREAM_COLOR.DUES },
    EXAM_FEE: { name: 'Exam fees', color: STREAM_COLOR.EXAM_FEES },
    PROGRAMME: { name: 'Programmes', color: STREAM_COLOR.PROGRAMME },
    TEAM: { name: 'Team fees', color: STREAM_COLOR.TEAM },
};
/** Programme and team fees read as one line to most people. */
const GROUP = (k: OwedItem['kind']) => (k === 'TEAM' ? 'PROGRAMME' : k);

/** Who still owes money, church by church, with each church's dues progress and every member who has not paid. */
export default function OwingPanel({ rows }: { rows: Owing[] }) {
    const [open, setOpen] = useState<string | null>(null);
    const [kind, setKind] = useState<'ALL' | 'DUES' | 'EXAM_FEE' | 'PROGRAMME'>('ALL');
    const [q, setQ] = useState('');

    const sum = (k: 'DUES' | 'EXAM_FEE' | 'PROGRAMME') =>
        rows.reduce((s, r) => s + r.items.filter((i) => GROUP(i.kind) === k).reduce((a, i) => a + i.owed, 0), 0);
    const totals = { DUES: sum('DUES'), EXAM_FEE: sum('EXAM_FEE'), PROGRAMME: sum('PROGRAMME') };
    const grand = totals.DUES + totals.EXAM_FEE + totals.PROGRAMME;

    const view = useMemo(() => {
        const s = q.trim().toLowerCase();
        return rows
            .map((r) => {
                const items = r.items.filter((i) => kind === 'ALL' || GROUP(i.kind) === kind);
                const match =
                    !s || r.church.toLowerCase().includes(s) || items.some((i) => i.who.toLowerCase().includes(s));
                return match
                    ? {
                          ...r,
                          items:
                              s && !r.church.toLowerCase().includes(s)
                                  ? items.filter((i) => i.who.toLowerCase().includes(s))
                                  : items,
                      }
                    : null;
            })
            .filter((r): r is Owing => !!r && r.items.length > 0)
            .map((r) => ({ ...r, shown: r.items.reduce((s, i) => s + i.owed, 0) }))
            .sort((a, b) => b.shown - a.shown);
    }, [rows, kind, q]);

    if (rows.length === 0)
        return (
            <div className={`${card} p-2`}>
                <Empty>Nothing is owed. Every church and member is paid up.</Empty>
            </div>
        );

    const chip = (id: typeof kind, text: string, amount: number, color?: string) => (
        <button
            key={id}
            onClick={() => setKind(id)}
            aria-pressed={kind === id}
            className={`shrink-0 rounded-xl border px-3.5 py-2 text-left transition-colors ${kind === id ? 'border-parade bg-parade text-white dark:border-braid dark:bg-braid dark:text-ink' : 'border-parade/15 bg-white dark:border-white/15 dark:bg-white/[0.04]'}`}
        >
            <span className="flex items-center gap-1.5 text-xs font-semibold">
                {color && <span className="h-2 w-2 rounded-full" style={{ background: color }} />}
                {text}
            </span>
            <span className="block font-display text-lg font-extrabold leading-tight">{naira(amount)}</span>
        </button>
    );

    return (
        <div className="space-y-4">
            <div className={`${card} rpt-card p-4 sm:p-5`}>
                <p className="font-label text-[10px] uppercase tracking-[0.18em] text-parade/55 dark:text-white/50">
                    Unpaid today
                </p>
                <p className="mt-1 font-display text-4xl font-black leading-none">{naira(grand)}</p>
                <p className={`mt-1.5 text-sm ${muted}`}>
                    Across {rows.length} church{rows.length === 1 ? '' : 'es'}. This is today&apos;s position, not the
                    period chosen above.
                </p>
                <div className="mt-4">
                    <StackBar
                        segments={[
                            { name: 'Annual dues', value: totals.DUES, color: STREAM_COLOR.DUES },
                            { name: 'Exam fees', value: totals.EXAM_FEE, color: STREAM_COLOR.EXAM_FEES },
                            { name: 'Programmes', value: totals.PROGRAMME, color: STREAM_COLOR.PROGRAMME },
                        ]}
                    />
                </div>
            </div>

            <div className="no-print -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
                {chip('ALL', 'Everything', grand)}
                {chip('DUES', 'Annual dues', totals.DUES, STREAM_COLOR.DUES)}
                {chip('EXAM_FEE', 'Exam fees', totals.EXAM_FEE, STREAM_COLOR.EXAM_FEES)}
                {chip('PROGRAMME', 'Programmes', totals.PROGRAMME, STREAM_COLOR.PROGRAMME)}
            </div>

            <div className="no-print relative">
                <Search
                    className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-parade/40 dark:text-white/40"
                    aria-hidden
                />
                <input
                    type="search"
                    value={q}
                    onChange={(e) => setQ(e.target.value)}
                    placeholder="Find a church or a member"
                    className="h-12 w-full pl-10 pr-3 text-sm"
                    aria-label="Find a church or a member"
                />
            </div>

            {view.length === 0 ? (
                <Empty>No one matches that.</Empty>
            ) : (
                <ul className="space-y-3">
                    {view.map((r) => {
                        const key = r.churchId ?? r.church;
                        const isOpen = open === key;
                        const dues = r.items.find((i) => i.kind === 'DUES');
                        const people = r.items.filter((i) => i.kind !== 'DUES');
                        return (
                            <li key={key} className={`${card} rpt-card rpt-owing overflow-hidden`}>
                                <button
                                    type="button"
                                    onClick={() => setOpen(isOpen ? null : key)}
                                    aria-expanded={isOpen}
                                    className="w-full p-4 text-left sm:p-5"
                                >
                                    <span className="flex items-start justify-between gap-3">
                                        <span className="min-w-0">
                                            <span className="block text-base font-bold leading-tight">{r.church}</span>
                                            <span className={`mt-1 block text-xs ${muted}`}>
                                                {people.length > 0
                                                    ? `${people.length} unpaid item${people.length === 1 ? '' : 's'} for members`
                                                    : 'Church dues only'}
                                            </span>
                                        </span>
                                        <span className="flex shrink-0 items-center gap-2">
                                            <span className="text-right">
                                                <span className="block font-display text-2xl font-extrabold leading-none">
                                                    {naira(r.shown)}
                                                </span>
                                                <span className={`block text-[11px] ${muted}`}>still owed</span>
                                            </span>
                                            <ChevronDown
                                                className={`no-print h-4 w-4 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                                                aria-hidden
                                            />
                                        </span>
                                    </span>
                                    {dues && kind !== 'EXAM_FEE' && kind !== 'PROGRAMME' && (
                                        <span className="mt-4 block">
                                            <span className="mb-1.5 flex items-center justify-between gap-2 text-xs">
                                                <span className={muted}>
                                                    {dues.what}: {naira(dues.paid)} of {naira(dues.due)} (
                                                    {pct(dues.paid, dues.due)}%)
                                                </span>
                                                {dues.examsOpen ? (
                                                    <Pill tone="good">
                                                        <LockOpen className="mr-1 h-3 w-3" aria-hidden />
                                                        Exams open
                                                    </Pill>
                                                ) : (
                                                    <Pill tone="warn">
                                                        <Lock className="mr-1 h-3 w-3" aria-hidden />
                                                        Exams locked
                                                    </Pill>
                                                )}
                                            </span>
                                            <Meter value={dues.paid} of={dues.due} mark={50} />
                                            <span className={`mt-1 block text-[10px] ${muted}`}>
                                                The tick marks half. Exams open once it is reached.
                                            </span>
                                        </span>
                                    )}
                                </button>
                                <div
                                    className={`${isOpen ? '' : 'hidden'} rpt-owing-body border-t border-parade/10 dark:border-white/10`}
                                >
                                    <ul className="divide-y divide-parade/10 dark:divide-white/10">
                                        {r.items.map((i, n) => (
                                            <li
                                                key={`${i.kind}-${i.who}-${n}`}
                                                className="flex items-start gap-3 px-4 py-3 sm:px-5"
                                            >
                                                <span
                                                    className="mt-1.5 h-7 w-1 shrink-0 rounded-full"
                                                    style={{ background: KIND[i.kind].color }}
                                                    aria-hidden
                                                />
                                                <span className="min-w-0 flex-1">
                                                    <span className="block text-sm font-semibold">{i.who}</span>
                                                    <span className={`block text-xs ${muted}`}>
                                                        {KIND[i.kind].name} · {i.what}
                                                    </span>
                                                    {i.paid > 0 && (
                                                        <span className={`block text-xs ${muted}`}>
                                                            Paid {naira(i.paid)} of {naira(i.due)}
                                                        </span>
                                                    )}
                                                </span>
                                                <span className="shrink-0 font-display text-lg font-extrabold">
                                                    {naira(i.owed)}
                                                </span>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            </li>
                        );
                    })}
                </ul>
            )}
        </div>
    );
}
