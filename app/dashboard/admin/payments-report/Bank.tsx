'use client';

import { AlertTriangle } from 'lucide-react';
import { formatDateTime } from '@/lib/dues';
import { naira, PaymentReport, STREAM_LABEL } from '@/lib/paymentReport';
import { Block, card, muted, Pill } from './ui';
import RuleEditor from './RuleEditor';
import Withdrawals from './Withdrawals';

/** A step in the running sum from "received" down to "still at the gateway". */
function Step({
    sign,
    name,
    note,
    value,
    total,
}: {
    sign?: '−' | '=';
    name: string;
    note?: string;
    value: number;
    total?: boolean;
}) {
    return (
        <li className={`flex items-center gap-3 py-3 ${total ? 'border-t-2 border-parade dark:border-white' : ''}`}>
            <span
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-base font-bold ${total ? 'bg-braid text-ink' : 'bg-parade/[0.07] dark:bg-white/10'}`}
                aria-hidden
            >
                {sign ?? '+'}
            </span>
            <span className="min-w-0 flex-1">
                <span className={`block text-sm ${total ? 'font-bold' : 'font-semibold'}`}>{name}</span>
                {note && <span className={`block text-xs ${muted}`}>{note}</span>}
            </span>
            <span className={`font-display font-extrabold ${total ? 'text-3xl' : 'text-xl'}`}>{naira(value)}</span>
        </li>
    );
}

/** Where the money sits: at the gateway, in the bank, held back for checking, and the charge rate behind the estimates. */
export default function Bank({ d, canEdit }: { d: PaymentReport; canEdit: boolean }) {
    const p = d.withdrawals.position;
    const unapplied = d.reconciliation.unapplied;
    return (
        <div className="space-y-4 sm:space-y-5">
            <Block title="Where the money is" hint="All time, so it should match the balance in your Bachs dashboard.">
                <ul className="divide-y divide-parade/10 dark:divide-white/10">
                    <Step
                        name="Received through the gateway"
                        note="Prices plus the charges payers added"
                        value={p.received}
                    />
                    <Step sign="−" name="Gateway charges" note="Taken from each payment" value={p.charges} />
                    <Step
                        sign="−"
                        name="Withdrawn to the bank"
                        note="What reached the bank account"
                        value={p.withdrawn}
                    />
                    <Step
                        sign="−"
                        name="Withdrawal fees"
                        note="Bachs takes a flat fee on each withdrawal"
                        value={p.withdrawalFees}
                    />
                    <Step sign="=" name="Still at the gateway" value={p.atGateway} total />
                </ul>
            </Block>

            <Withdrawals data={d.withdrawals} canEdit={canEdit} />

            {d.held.review.length > 0 && (
                <Block
                    title="Held for review"
                    hint="Money arrived but could not be applied on its own. It is not counted as received."
                >
                    <ul className="space-y-3">
                        {d.held.review.map((h) => (
                            <li key={h.id} className="rounded-xl bg-parade/[0.04] p-3.5 dark:bg-white/[0.05]">
                                <div className="flex items-start justify-between gap-3">
                                    <div className="min-w-0">
                                        <p className="text-sm font-bold">{STREAM_LABEL[h.stream]}</p>
                                        <p className={`text-xs ${muted}`}>{formatDateTime(h.createdAt)}</p>
                                    </div>
                                    <div className="text-right">
                                        <p className="font-display text-lg font-extrabold">{naira(h.amount)}</p>
                                        <Pill tone={h.resolved ? 'good' : 'warn'}>
                                            {h.resolved ? 'Resolved' : 'Held'}
                                        </Pill>
                                    </div>
                                </div>
                                {h.reason && <p className="mt-2 text-sm">{h.reason}</p>}
                            </li>
                        ))}
                    </ul>
                </Block>
            )}

            {unapplied.length > 0 && (
                <div
                    className={`${card} border-red-300 bg-red-50 p-4 text-sm text-red-800 dark:border-red-500/40 dark:bg-red-500/10 dark:text-red-200`}
                >
                    <p className="flex items-center gap-2 font-bold">
                        <AlertTriangle className="h-4 w-4" aria-hidden />
                        {unapplied.length} paid online without a matching record
                    </p>
                    <ul className="mt-2 space-y-1">
                        {unapplied.map((u) => (
                            <li key={u.id} className="flex justify-between gap-3">
                                <span>
                                    {STREAM_LABEL[u.stream]} · {formatDateTime(u.paidAt)}
                                </span>
                                <b>{naira(u.amount)}</b>
                            </li>
                        ))}
                    </ul>
                </div>
            )}

            <Block
                title="Gateway charge rate"
                hint={
                    d.rule.percent === null && d.rule.flat === null
                        ? 'Not set. Payments made before payers covered the charge show "Not set" until you enter it.'
                        : 'Used to estimate the charge on older payments. New payments use Bachs’s published rates for the method the payer chose.'
                }
            >
                {canEdit ? (
                    <RuleEditor rule={d.rule} />
                ) : (
                    <p className={`text-sm ${muted}`}>Only the system admin can change this.</p>
                )}
            </Block>
        </div>
    );
}
