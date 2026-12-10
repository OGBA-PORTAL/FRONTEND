'use client';

import { useMemo, useState } from 'react';
import { Loader2, Search, Wallet } from 'lucide-react';
import Pager from '@/components/Pager';
import { useDebounced } from '@/lib/members';
import { CATEGORY_NAME, FEES_PAGE_SIZE, FeeRow, useExamFees, usePayExamFees, useRecordExamFees } from '@/lib/examFees';
import { money } from '@/lib/programmes';

const badge: Record<string, string> = {
    PAID: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300',
    UNPAID: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300',
    NO_EXAM: 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400',
    FREE: 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400',
};
const label: Record<string, string> = { PAID: 'Paid', UNPAID: 'Unpaid', NO_EXAM: 'No exam left', FREE: 'No fee' };

/** One church's members and what each owes for their next exam. Pick members, pay for them in one go. */
export default function ExamFeesTable({ churchId, canRecord }: { churchId?: string; canRecord: boolean }) {
    const [search, setSearch] = useState('');
    const [page, setPage] = useState(1);
    const [picked, setPicked] = useState<Record<string, FeeRow>>({});
    const debounced = useDebounced(search);
    const list = useExamFees(churchId, debounced, page, canRecord ? !!churchId : true);
    const pay = usePayExamFees();
    const record = useRecordExamFees();

    const rows = list.data?.rows ?? [];
    const unpaidHere = rows.filter((r) => r.status === 'UNPAID');
    const chosen = useMemo(() => Object.values(picked), [picked]);
    const chosenTotal = chosen.reduce((s, r) => s + r.amount, 0);
    const summary = list.data?.summary;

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

    return (
        <div className="space-y-4">
            <div className="grid grid-cols-3 gap-3">
                {[
                    ['Unpaid', summary?.unpaid ?? 0, 'text-amber-600'],
                    ['Paid', summary?.paid ?? 0, 'text-emerald-600'],
                    ['Still to pay', money(summary?.owed ?? 0), 'text-slate-900 dark:text-slate-100'],
                ].map(([k, v, c]) => (
                    <div
                        key={String(k)}
                        className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4"
                    >
                        <p className="text-xs text-slate-500">{k}</p>
                        <p className={`text-2xl font-extrabold ${c}`}>{v}</p>
                    </div>
                ))}
            </div>

            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                <div className="flex flex-wrap items-center gap-3 p-4 border-b border-slate-100 dark:border-slate-800">
                    <div className="relative flex-1 min-w-[200px]">
                        <Search
                            className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                            aria-hidden
                        />
                        <input
                            value={search}
                            onChange={(e) => {
                                setSearch(e.target.value);
                                setPage(1);
                            }}
                            placeholder="Search by name or RA number"
                            aria-label="Search members"
                            className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 text-sm"
                        />
                    </div>
                    {chosen.length > 0 && (
                        <div className="flex items-center gap-2">
                            <button
                                onClick={() => pay.mutate(chosen.map((r) => r.id))}
                                disabled={pay.isPending}
                                className="px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-bold flex items-center gap-2 disabled:opacity-60"
                            >
                                {pay.isPending ? (
                                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden />
                                ) : (
                                    <Wallet className="w-4 h-4" aria-hidden />
                                )}
                                Pay {chosen.length} online · {money(chosenTotal)}
                            </button>
                            {canRecord && (
                                <button
                                    onClick={() =>
                                        record.mutate(
                                            chosen.map((r) => r.id),
                                            { onSuccess: () => setPicked({}) },
                                        )
                                    }
                                    disabled={record.isPending}
                                    className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-600 text-sm font-semibold text-slate-700 dark:text-slate-200 disabled:opacity-60"
                                >
                                    Record as paid
                                </button>
                            )}
                        </div>
                    )}
                </div>

                {list.isLoading ? (
                    <div className="p-10 flex justify-center">
                        <Loader2 className="w-6 h-6 animate-spin text-slate-400" aria-hidden />
                    </div>
                ) : rows.length === 0 ? (
                    <p className="p-8 text-center text-sm text-slate-500">No active members found.</p>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead className="text-left text-xs uppercase tracking-wide text-slate-500 border-b border-slate-100 dark:border-slate-800">
                                <tr>
                                    <th className="p-3 w-10">
                                        <input
                                            type="checkbox"
                                            checked={allHere}
                                            onChange={toggleAll}
                                            disabled={unpaidHere.length === 0}
                                            aria-label="Select all unpaid on this page"
                                        />
                                    </th>
                                    <th className="p-3">Member</th>
                                    <th className="p-3">Rank</th>
                                    <th className="p-3">Next exam</th>
                                    <th className="p-3 text-right">Fee</th>
                                    <th className="p-3">Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                {rows.map((r) => (
                                    <tr key={r.id} className="border-b border-slate-50 dark:border-slate-800/60">
                                        <td className="p-3">
                                            <input
                                                type="checkbox"
                                                checked={!!picked[r.id]}
                                                disabled={r.status !== 'UNPAID'}
                                                onChange={() => toggle(r)}
                                                aria-label={`Select ${r.firstName} ${r.lastName}`}
                                            />
                                        </td>
                                        <td className="p-3">
                                            <p className="font-semibold text-slate-900 dark:text-slate-100">
                                                {r.firstName} {r.lastName}
                                            </p>
                                            <p className="text-xs text-slate-400">{r.raNumber}</p>
                                        </td>
                                        <td className="p-3 text-slate-600 dark:text-slate-300">
                                            {r.rank ?? 'No rank yet'}
                                        </td>
                                        <td className="p-3 text-slate-600 dark:text-slate-300">
                                            {r.nextLevel ? (
                                                <>
                                                    Level {r.nextLevel}
                                                    {r.category && (
                                                        <span className="text-xs text-slate-400">
                                                            {' '}
                                                            · {CATEGORY_NAME[r.category]}
                                                        </span>
                                                    )}
                                                </>
                                            ) : (
                                                '—'
                                            )}
                                        </td>
                                        <td className="p-3 text-right font-semibold">
                                            {r.status === 'NO_EXAM' || r.status === 'FREE' ? '—' : money(r.amount)}
                                        </td>
                                        <td className="p-3">
                                            <span
                                                className={`px-2.5 py-1 rounded-full text-xs font-bold ${badge[r.status]}`}
                                            >
                                                {label[r.status]}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
                <Pager page={page} pageSize={FEES_PAGE_SIZE} total={list.data?.total ?? 0} onPage={setPage} />
            </div>
        </div>
    );
}
