'use client';

import { useMemo, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ChevronDown, Search } from 'lucide-react';
import { useToast } from '@/context/ToastContext';
import api from '@/lib/api';
import { apiMessage } from '@/lib/errors';
import { FEE_LABEL, Line, naira, STREAM_LABEL } from '@/lib/paymentReport';
import { card, dayLabel, Empty, lagosDay, muted, Pill, STREAM_COLOR, timeLabel, usePrinting } from './ui';

/** One row of the breakdown: a name, a value, and an optional plain-words note. */
function Row({
    name,
    value,
    note,
    strong,
}: {
    name: string;
    value: React.ReactNode;
    note?: React.ReactNode;
    strong?: boolean;
}) {
    return (
        <div className="flex items-start justify-between gap-4 py-2">
            <div className="min-w-0">
                <p className={`text-sm ${strong ? 'font-bold' : ''}`}>{name}</p>
                {note && <p className={`text-xs ${muted}`}>{note}</p>}
            </div>
            <div
                className={`shrink-0 text-right text-sm ${strong ? 'font-display text-lg font-extrabold' : 'font-semibold'}`}
            >
                {value}
            </div>
        </div>
    );
}

/** The system admin types in what Bachs really charged on one payment (from the Bachs statement). */
function ActualFee({ line }: { line: Line }) {
    const qc = useQueryClient();
    const toast = useToast();
    const [editing, setEditing] = useState(false);
    const [value, setValue] = useState(line.gatewayFee?.toString() ?? '');
    const save = useMutation({
        mutationFn: () => api.patch(`/reports/payments/${line.id}/gateway-fee`, { gatewayFee: Number(value) }),
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: ['payments-report'] });
            toast.success('Charge saved');
            setEditing(false);
        },
        onError: (e) => toast.error('Could not save', apiMessage(e, 'Enter a number of naira.')),
    });
    if (!editing)
        return (
            <button onClick={() => setEditing(true)} className="no-print text-xs font-bold underline">
                Enter the actual charge
            </button>
        );
    return (
        <form
            onSubmit={(e) => {
                e.preventDefault();
                save.mutate();
            }}
            className="no-print flex items-center gap-2"
        >
            <input
                type="number"
                min={0}
                step="any"
                value={value}
                onChange={(e) => setValue(e.target.value)}
                className="h-9 w-28 px-2 text-sm"
                autoFocus
                aria-label="Actual gateway charge in naira"
            />
            <button disabled={save.isPending} className="text-sm font-bold underline">
                Save
            </button>
        </form>
    );
}

function Payment({ l, canEdit }: { l: Line; canEdit: boolean }) {
    const [open, setOpen] = useState(false);
    const color = STREAM_COLOR[l.stream];
    const org = l.stream === 'ORG_EXAM';
    const kept = org ? l.portalFee : l.gross;
    const net = Math.round((kept + l.payerFee - (l.gatewayFee ?? 0)) * 100) / 100;
    return (
        <li className="rpt-pay">
            <button
                type="button"
                onClick={() => setOpen((o) => !o)}
                aria-expanded={open}
                className="flex w-full items-start gap-3 px-4 py-3.5 text-left"
            >
                <span className="mt-1.5 h-9 w-1 shrink-0 rounded-full" style={{ background: color }} aria-hidden />
                <span className="min-w-0 flex-1">
                    <span className="block text-sm font-bold leading-snug">{l.description}</span>
                    <span className={`block text-xs ${muted}`}>
                        {l.payer || '—'}
                        {l.church !== '—' ? ` · ${l.church}` : ''}
                    </span>
                    <span className="mt-1.5 flex flex-wrap items-center gap-1.5">
                        <span className={`text-[11px] ${muted}`}>{timeLabel(l.paidAt)}</span>
                        <Pill tone={l.method === 'ONLINE' ? 'neutral' : 'warn'}>
                            {l.method === 'ONLINE' ? 'Online' : 'By hand'}
                        </Pill>
                        {l.payerFee > 0 && <Pill>+ {naira(l.payerFee)} charge</Pill>}
                    </span>
                </span>
                <span className="flex shrink-0 items-center gap-2">
                    <span className="text-right">
                        <span className="block font-display text-xl font-extrabold leading-none">{naira(l.gross)}</span>
                        <span className={`mt-1 block text-[11px] ${muted}`}>{STREAM_LABEL[l.stream]}</span>
                    </span>
                    <ChevronDown
                        className={`no-print h-4 w-4 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`}
                        aria-hidden
                    />
                </span>
            </button>
            <div
                className={`${open ? '' : 'hidden'} rpt-pay-detail mx-4 mb-4 rounded-xl bg-parade/[0.04] px-4 py-2 dark:bg-white/[0.05]`}
            >
                <div className="divide-y divide-parade/10 dark:divide-white/10">
                    <Row
                        name="Price"
                        note={org ? 'What the candidate was charged for the exam' : 'Credited to the account'}
                        value={naira(l.gross)}
                    />
                    {l.method === 'ONLINE' && (
                        <>
                            <Row
                                name="Charge paid by the payer"
                                note="Added on top to cover the gateway"
                                value={l.payerFee > 0 ? naira(l.payerFee) : '—'}
                            />
                            <Row
                                name="Taken by the gateway"
                                note={
                                    <>
                                        {FEE_LABEL[l.gatewayFeeSource]}
                                        {canEdit && l.gatewayFeeSource !== 'NONE' && (
                                            <>
                                                {' · '}
                                                <ActualFee line={l} />
                                            </>
                                        )}
                                    </>
                                }
                                value={l.gatewayFee === null ? 'Not set' : naira(l.gatewayFee)}
                            />
                        </>
                    )}
                    {org && <Row name="Owed to the organisation" value={naira(l.owedToOrganisation)} />}
                    {org && <Row name="Our portal fee" value={naira(l.portalFee)} />}
                    <Row name="Kept by the association" value={naira(net)} strong />
                    <Row
                        name="Reference"
                        value={<span className="break-all font-label text-[11px]">{l.reference}</span>}
                    />
                    {l.recordedBy && <Row name="Recorded by" value={l.recordedBy} />}
                </div>
            </div>
        </li>
    );
}

/** Every payment, newest first, grouped by day. Tap one to see exactly how it breaks down. */
export default function Feed({ lines, canEdit }: { lines: Line[]; canEdit: boolean }) {
    const printing = usePrinting();
    const [q, setQ] = useState('');
    const [limit, setLimit] = useState(30);
    const found = useMemo(() => {
        const s = q.trim().toLowerCase();
        if (!s) return lines;
        return lines.filter((l) =>
            [l.payer, l.church, l.description, l.reference, l.organisation ?? '', l.recordedBy ?? '']
                .join(' ')
                .toLowerCase()
                .includes(s),
        );
    }, [lines, q]);
    const shown = printing ? found : found.slice(0, limit);
    const days = useMemo(() => {
        const m = new Map<string, Line[]>();
        for (const l of shown)
            (m.get(lagosDay(l.paidAt)) ?? m.set(lagosDay(l.paidAt), []).get(lagosDay(l.paidAt))!).push(l);
        return [...m.entries()];
    }, [shown]);

    return (
        <div className="space-y-4">
            <div className="no-print relative">
                <Search
                    className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-parade/40 dark:text-white/40"
                    aria-hidden
                />
                <input
                    type="search"
                    value={q}
                    onChange={(e) => {
                        setQ(e.target.value);
                        setLimit(30);
                    }}
                    placeholder="Search name, church or reference"
                    className="h-12 w-full pl-10 pr-3 text-sm"
                    aria-label="Search payments"
                />
            </div>
            {found.length === 0 ? (
                <Empty>{q ? 'No payment matches that search.' : 'No payments in this period.'}</Empty>
            ) : (
                days.map(([day, rows]) => {
                    const total = rows.reduce((s, r) => s + r.gross, 0);
                    return (
                        <section key={day} className="rpt-day">
                            <div className="sticky top-12 z-[1] -mx-1 flex items-baseline justify-between bg-chalk/95 px-1 py-2 backdrop-blur dark:bg-ink/95 sm:top-0">
                                <h3 className="text-sm font-bold">{dayLabel(rows[0].paidAt)}</h3>
                                <p className={`text-xs ${muted}`}>
                                    {rows.length} · {naira(total)}
                                </p>
                            </div>
                            <ul className={`${card} rpt-card mt-1 divide-y divide-parade/10 dark:divide-white/10`}>
                                {rows.map((l) => (
                                    <Payment key={l.id} l={l} canEdit={canEdit} />
                                ))}
                            </ul>
                        </section>
                    );
                })
            )}
            {!printing && found.length > limit && (
                <button
                    onClick={() => setLimit((n) => n + 30)}
                    className="no-print h-12 w-full rounded-xl border border-parade/20 text-sm font-bold dark:border-white/20"
                >
                    Show 30 more ({found.length - limit} left)
                </button>
            )}
        </div>
    );
}
