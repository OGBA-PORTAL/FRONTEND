'use client';

import { naira, PaymentReport } from '@/lib/paymentReport';
import { card, muted, StackBar } from './ui';

/** For each organisation that runs exams: what came in, what we kept, what we owe them and what has been paid out. */
export default function Organisations({ rows }: { rows: PaymentReport['organisations'] }) {
    return (
        <ul className="space-y-3">
            {rows.map((o) => (
                <li key={o.id} className={`${card} rpt-card p-4 sm:p-5`}>
                    <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                            <p className="text-base font-bold leading-tight">{o.name}</p>
                            <p className={`text-xs ${muted}`}>
                                {o.code} · {o.payments} payment{o.payments === 1 ? '' : 's'} in this period
                            </p>
                        </div>
                        <div className="text-right">
                            <p className="font-display text-2xl font-extrabold leading-none">{naira(o.balance)}</p>
                            <p className={`mt-1 text-[11px] ${muted}`}>we owe them now</p>
                        </div>
                    </div>
                    <div className="mt-4">
                        <StackBar
                            segments={[
                                { name: 'Our portal fee', value: o.portalFee, color: '#d4a93c' },
                                { name: 'Their share', value: o.owed, color: '#fb7185' },
                            ]}
                        />
                    </div>
                    <dl className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
                        {[
                            ['Paid in', o.paidIn],
                            ['Portal fee kept', o.portalFee],
                            ['Their share', o.owed],
                            ['Paid out so far', o.paidOut],
                        ].map(([k, v]) => (
                            <div key={String(k)}>
                                <dt className={`text-xs ${muted}`}>{k}</dt>
                                <dd className="font-bold">{naira(Number(v))}</dd>
                            </div>
                        ))}
                    </dl>
                </li>
            ))}
        </ul>
    );
}
