'use client';

import Loader from '@/components/Loader';
import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { CheckCircle2, Search, Wallet } from 'lucide-react';
import Pager from '@/components/Pager';
import { useDebounced } from '@/lib/members';
import PayChoice from '@/components/PayChoice';
import {
    CATEGORY_NAME,
    FEES_PAGE_SIZE,
    FeeRow,
    useAllowExamFee,
    useExamFees,
    usePaidFees,
    usePayExamFees,
    useRecordExamFees,
} from '@/lib/examFees';
import { money } from '@/lib/programmes';

type Tab = 'TO_PAY' | 'PAID';

const dateOf = (iso: string | null) =>
    iso ? new Date(iso).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';

/**
 * One church's exam fees. "To pay" lists members with what each owes for their next exam, to pick and pay in one go.
 * "Paid" is the ledger of everyone who has paid, with when and how.
 */
export default function ExamFeesTable({ churchId, canRecord }: { churchId?: string; canRecord: boolean }) {
    const [tab, setTab] = useState<Tab>('TO_PAY');
    const [search, setSearch] = useState('');
    const [page, setPage] = useState(1);
    const [picked, setPicked] = useState<Record<string, FeeRow>>({});
    const debounced = useDebounced(search);
    const enabled = canRecord ? !!churchId : true;
    const list = useExamFees(churchId, debounced, page, enabled && tab === 'TO_PAY');
    const paidList = usePaidFees(churchId, debounced, page, enabled && tab === 'PAID');
    // the tab counts come from whichever query last answered; fetch the other lightly for its number
    const countsFees = useExamFees(churchId, '', 1, enabled);
    const countsPaid = usePaidFees(churchId, '', 1, enabled);
    const pay = usePayExamFees();
    const record = useRecordExamFees();
    const allow = useAllowExamFee();

    const rows = list.data?.rows ?? [];
    const unpaidHere = rows.filter((r) => r.status === 'UNPAID' || r.status === 'PART');
    const chosen = useMemo(() => Object.values(picked), [picked]);
    const chosenTotal = chosen.reduce((s, r) => s + r.amount, 0);
    const chosenPaid = chosen.reduce((s, r) => s + (r.amountPaid ?? 0), 0);
    const summary = countsFees.data?.summary;
    const collected = countsPaid.data?.summary;

    const toggle = (r: FeeRow) =>
        setPicked((p) => {
            const next = { ...p };
            if (next[r.id]) delete next[r.id];
            else next[r.id] = r;
            return next;
        });
    const allHere = unpaidHere.length > 0 && unpaidHere.every((r) => picked[r.id]);
    const toggleAll = () =>
        setPicked((p) => {
            const next = { ...p };
            for (const r of unpaidHere) {
                if (allHere) delete next[r.id];
                else next[r.id] = r;
            }
            return next;
        });

    const switchTab = (t: Tab) => {
        setTab(t);
        setPage(1);
    };

    const active = tab === 'TO_PAY' ? list : paidList;
    const total = active.data?.total ?? 0;

    return (
        <div className="space-y-6">
            {/* the church's position, in four figures */}
            <div className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-parade/10 bg-parade/10 dark:border-white/10 dark:bg-white/10 lg:grid-cols-4">
                {[
                    ['Paid', collected?.count ?? 0, 'text-emerald-600 dark:text-emerald-400'],
                    ['Unpaid', summary?.unpaid ?? 0, 'text-braid'],
                    ['Collected', money(collected?.sum ?? 0), ''],
                    ['Still to pay', money(summary?.owed ?? 0), ''],
                ].map(([k, v, c]) => (
                    <div key={String(k)} className="bg-white p-5 dark:bg-[#0a1129]">
                        <p className="font-label text-[10px] uppercase tracking-[0.22em] text-parade/50 dark:text-white/45">
                            {k}
                        </p>
                        <p className={`mt-2 font-display text-5xl font-black leading-none tabular-nums ${c}`}>{v}</p>
                    </div>
                ))}
            </div>

            <div className="overflow-hidden rounded-2xl border border-parade/10 bg-white dark:border-white/10 dark:bg-white/[0.03]">
                <div className="flex flex-wrap items-center gap-3 border-b border-parade/10 p-4 dark:border-white/10">
                    <div className="relative flex rounded-full bg-parade/6 p-1 dark:bg-white/8" role="tablist">
                        {(
                            [
                                ['TO_PAY', 'To pay', summary?.unpaid],
                                ['PAID', 'Paid', collected?.count],
                            ] as const
                        ).map(([k, l, n]) => (
                            <button
                                key={k}
                                role="tab"
                                aria-selected={tab === k}
                                onClick={() => switchTab(k)}
                                className="relative rounded-full px-4 py-2 text-sm font-bold"
                            >
                                {tab === k && (
                                    <motion.span
                                        layoutId="fee-tab"
                                        className="absolute inset-0 rounded-full bg-parade dark:bg-braid"
                                        transition={{ type: 'spring', stiffness: 500, damping: 38 }}
                                    />
                                )}
                                <span
                                    className={`relative ${tab === k ? 'text-white dark:text-ink' : 'text-parade/65 dark:text-white/60'}`}
                                >
                                    {l} {n != null && <b className="ml-0.5 tabular-nums">{n}</b>}
                                </span>
                            </button>
                        ))}
                    </div>

                    <div className="relative ml-auto w-full sm:w-72">
                        <Search
                            className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-parade/40 dark:text-white/40"
                            aria-hidden
                        />
                        <input
                            value={search}
                            onChange={(e) => {
                                setSearch(e.target.value);
                                setPage(1);
                            }}
                            placeholder="Name or RA number"
                            aria-label="Search members"
                            className="h-11 w-full pl-11 pr-4 text-sm"
                        />
                    </div>
                </div>

                {tab === 'TO_PAY' && chosen.length > 0 && (
                    <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        className="overflow-hidden border-b border-braid/40 bg-braid/10"
                    >
                        <div className="flex flex-wrap items-center gap-3 px-5 py-3">
                            <p className="mr-auto text-sm font-semibold">
                                {chosen.length} selected ·{' '}
                                <span className="font-display text-xl font-extrabold">{money(chosenTotal)}</span>
                            </p>
                            <PayChoice
                                due={chosenTotal}
                                paid={chosenPaid}
                                busy={pay.isPending}
                                onPay={(instalment, amount) =>
                                    pay.mutate({ userIds: chosen.map((r) => r.id), instalment, amount })
                                }
                                className="flex items-center gap-2 rounded-lg bg-parade px-4 py-2.5 text-sm font-bold text-white disabled:opacity-60 dark:bg-braid dark:text-ink"
                            >
                                <Wallet className="h-4 w-4" aria-hidden />
                                Pay online
                            </PayChoice>
                            {canRecord && (
                                <button
                                    onClick={() =>
                                        record.mutate(
                                            chosen.map((r) => r.id),
                                            { onSuccess: () => setPicked({}) },
                                        )
                                    }
                                    disabled={record.isPending}
                                    className="rounded-lg border border-parade/25 px-4 py-2.5 text-sm font-bold disabled:opacity-60 dark:border-white/25"
                                >
                                    Record as paid
                                </button>
                            )}
                        </div>
                    </motion.div>
                )}

                {active.isLoading ? (
                    <div className="flex justify-center p-12">
                        <Loader />
                    </div>
                ) : tab === 'TO_PAY' ? (
                    rows.length === 0 ? (
                        <p className="p-12 text-center text-sm text-parade/55 dark:text-white/45">
                            No active members found.
                        </p>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                                <thead className="border-b border-parade/10 text-left font-label text-[10px] uppercase tracking-[0.18em] text-parade/50 dark:border-white/10 dark:text-white/45">
                                    <tr>
                                        <th className="w-12 p-4">
                                            <input
                                                type="checkbox"
                                                checked={allHere}
                                                onChange={toggleAll}
                                                disabled={unpaidHere.length === 0}
                                                aria-label="Select all unpaid on this page"
                                            />
                                        </th>
                                        <th className="p-4 font-normal">Member</th>
                                        <th className="p-4 font-normal">Sitting for</th>
                                        <th className="p-4 text-right font-normal">Fee</th>
                                        <th className="p-4 font-normal">Status</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-parade/10 dark:divide-white/10">
                                    {rows.map((r) => (
                                        <tr key={r.id} className="transition-colors hover:bg-braid/[0.06]">
                                            <td className="p-4">
                                                <input
                                                    type="checkbox"
                                                    checked={!!picked[r.id]}
                                                    disabled={r.status !== 'UNPAID' && r.status !== 'PART'}
                                                    onChange={() => toggle(r)}
                                                    aria-label={`Select ${r.firstName} ${r.lastName}`}
                                                />
                                            </td>
                                            <td className="p-4">
                                                <p className="font-semibold">
                                                    {r.firstName} {r.lastName}
                                                </p>
                                                <p className="font-label text-[11px] tracking-wide text-parade/50 dark:text-white/45">
                                                    {r.raNumber}
                                                </p>
                                            </td>
                                            <td className="p-4">
                                                {r.nextLevel ? (
                                                    <div className="flex items-center gap-3">
                                                        <span className="font-display text-3xl font-black leading-none tabular-nums text-braid">
                                                            {String(r.nextLevel).padStart(2, '0')}
                                                        </span>
                                                        <span className="text-xs text-parade/60 dark:text-white/50">
                                                            {r.category ? CATEGORY_NAME[r.category] : ''}
                                                        </span>
                                                    </div>
                                                ) : (
                                                    <span className="text-parade/40 dark:text-white/35">—</span>
                                                )}
                                            </td>
                                            <td className="p-4 text-right font-display text-xl font-extrabold tabular-nums">
                                                {r.status === 'NO_EXAM' || r.status === 'FREE' ? '—' : money(r.amount)}
                                            </td>
                                            <td className="p-4">
                                                <StatusPill status={r.status} />
                                                {r.status === 'PART' && (
                                                    <div className="mt-1.5 space-y-1">
                                                        <p className="text-xs text-parade/65 dark:text-white/55">
                                                            {money(r.amountPaid)} of {money(r.amount)} paid
                                                        </p>
                                                        {r.allowed && (
                                                            <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                                                                Exam allowed
                                                            </p>
                                                        )}
                                                        {canRecord && (
                                                            <button
                                                                onClick={() =>
                                                                    allow.mutate({ userId: r.id, allow: !r.allowed })
                                                                }
                                                                disabled={allow.isPending}
                                                                className="text-xs font-bold underline decoration-braid decoration-2 underline-offset-4 disabled:opacity-60"
                                                            >
                                                                {r.allowed ? 'Withdraw permission' : 'Allow exam'}
                                                            </button>
                                                        )}
                                                    </div>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )
                ) : (paidList.data?.rows.length ?? 0) === 0 ? (
                    <div className="mx-auto max-w-sm p-12 text-center">
                        <p className="font-display text-3xl font-extrabold uppercase">
                            {debounced ? 'No match' : 'No payments yet'}
                        </p>
                        <p className="mt-2 text-sm text-parade/55 dark:text-white/45">
                            {debounced
                                ? 'No paid member matches that search.'
                                : 'Members appear here once their exam fee is paid.'}
                        </p>
                    </div>
                ) : (
                    <ul className="divide-y divide-parade/10 dark:divide-white/10">
                        {paidList.data!.rows.map((r) => (
                            <li
                                key={r.id}
                                className="flex flex-wrap items-center gap-x-6 gap-y-2 px-5 py-4 transition-colors hover:bg-braid/[0.06]"
                            >
                                <span className="font-display text-4xl font-black leading-none tabular-nums text-braid">
                                    {String(r.rankLevel).padStart(2, '0')}
                                </span>
                                <div className="min-w-0 flex-1">
                                    <p className="truncate font-semibold">
                                        {r.firstName} {r.lastName}
                                    </p>
                                    <p className="font-label text-[11px] tracking-wide text-parade/50 dark:text-white/45">
                                        {r.raNumber} · {CATEGORY_NAME[r.category]}
                                    </p>
                                </div>
                                <div className="text-right">
                                    <p className="font-display text-2xl font-extrabold tabular-nums">
                                        {money(r.amount)}
                                    </p>
                                    <p className="text-xs text-parade/55 dark:text-white/45">{dateOf(r.paidAt)}</p>
                                </div>
                                <div className="flex w-36 flex-col items-end gap-1">
                                    <span className="rounded-full bg-parade/8 px-3 py-1 font-label text-[10px] uppercase tracking-wider dark:bg-white/10">
                                        {r.method === 'ONLINE' ? 'Paid online' : 'Recorded'}
                                    </span>
                                    <span
                                        className={`font-label text-[10px] uppercase tracking-wider ${r.used ? 'text-parade/40 dark:text-white/35' : 'text-emerald-600 dark:text-emerald-400'}`}
                                    >
                                        {r.used ? 'Exam sat' : 'Ready to sit'}
                                    </span>
                                </div>
                            </li>
                        ))}
                    </ul>
                )}
                <Pager page={page} pageSize={FEES_PAGE_SIZE} total={total} onPage={setPage} />
            </div>
        </div>
    );
}

function StatusPill({ status }: { status: FeeRow['status'] }) {
    if (status === 'PAID')
        return (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/12 px-3 py-1 font-label text-[10px] uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="h-3 w-3" /> Paid
            </span>
        );
    const map: Record<string, [string, string]> = {
        PART: ['Part paid', 'bg-braid/20 text-[#7a5d12] dark:text-braid-bright'],
        UNPAID: ['Unpaid', 'bg-braid/20 text-[#7a5d12] dark:text-braid-bright'],
        NO_EXAM: ['No exam left', 'bg-parade/8 text-parade/55 dark:bg-white/10 dark:text-white/50'],
        FREE: ['No fee', 'bg-parade/8 text-parade/55 dark:bg-white/10 dark:text-white/50'],
    };
    const [t, c] = map[status];
    return (
        <span className={`inline-flex rounded-full px-3 py-1 font-label text-[10px] uppercase tracking-wider ${c}`}>
            {t}
        </span>
    );
}
