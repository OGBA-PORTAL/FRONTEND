'use client';

import { naira, PaymentReport, STREAM_LABEL } from '@/lib/paymentReport';
import { card, Empty, muted, StackBar, STREAM_COLOR } from './ui';

/** What each church paid in the period, split by kind, beside what it still owes today. */
export default function Churches({ d }: { d: PaymentReport }) {
    const rows = d.summary.byChurch;
    if (rows.length === 0)
        return (
            <div className={card}>
                <Empty>No church payments in this period.</Empty>
            </div>
        );
    const top = Math.max(...rows.map((c) => c.totals.gross), 1);
    return (
        <ul className="space-y-3">
            {rows.map((c) => {
                const owed = d.outstanding.find((o) => o.church === c.church)?.total ?? 0;
                const parts = Object.entries(c.byStream).filter(([, v]) => v > 0);
                return (
                    <li key={c.churchId ?? c.church} className={`${card} rpt-card p-4 sm:p-5`}>
                        <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                                <p className="text-base font-bold leading-tight">{c.church}</p>
                                <p className={`text-xs ${muted}`}>
                                    {c.totals.count} payment{c.totals.count === 1 ? '' : 's'}
                                </p>
                            </div>
                            <div className="text-right">
                                <p className="font-display text-2xl font-extrabold leading-none">
                                    {naira(c.totals.gross)}
                                </p>
                                <p className={`mt-1 text-[11px] ${muted}`}>paid in this period</p>
                            </div>
                        </div>
                        <div className="mt-3" style={{ width: `${Math.max((c.totals.gross / top) * 100, 8)}%` }}>
                            <StackBar
                                height={10}
                                segments={parts.map(([k, v]) => ({
                                    name: STREAM_LABEL[k] ?? k,
                                    value: v,
                                    color: STREAM_COLOR[k] ?? '#94a3b8',
                                }))}
                            />
                        </div>
                        <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs">
                            {parts.map(([k, v]) => (
                                <li key={k} className="flex items-center gap-1.5">
                                    <span className="h-2 w-2 rounded-full" style={{ background: STREAM_COLOR[k] }} />
                                    {STREAM_LABEL[k] ?? k} <b>{naira(v)}</b>
                                </li>
                            ))}
                        </ul>
                        {owed > 0 && (
                            <p className="mt-3 rounded-lg bg-braid/15 px-3 py-2 text-xs">
                                Still owes <b>{naira(owed)}</b> today. See the <b>Who owes</b> tab for the breakdown.
                            </p>
                        )}
                    </li>
                );
            })}
        </ul>
    );
}
