'use client';

import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Trash2 } from 'lucide-react';
import { useConfirm } from '@/context/ConfirmContext';
import { useToast } from '@/context/ToastContext';
import api from '@/lib/api';
import { formatDateTime } from '@/lib/dues';
import { apiMessage } from '@/lib/errors';
import { naira, PaymentReport } from '@/lib/paymentReport';

const label = 'font-label text-[10px] uppercase tracking-[0.18em] text-parade/55 dark:text-white/50';
const card = 'rounded-2xl border border-parade/12 bg-white p-5 dark:border-white/10 dark:bg-white/[0.04]';
const th =
    'px-3 py-2 text-left font-label text-[10px] font-normal uppercase tracking-[0.14em] text-parade/55 dark:text-white/50';
const td = 'px-3 py-2.5 align-top';

const nowLocal = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60_000).toISOString().slice(0, 16);

/** Money moved from the gateway to the association's bank, and where the rest of it sits. */
export default function Withdrawals({ data, canEdit }: { data: PaymentReport['withdrawals']; canEdit: boolean }) {
    const qc = useQueryClient();
    const toast = useToast();
    const confirm = useConfirm();
    const [open, setOpen] = useState(false);
    const [when, setWhen] = useState(nowLocal);
    const [amount, setAmount] = useState('');
    const [fee, setFee] = useState('50');
    const [reference, setReference] = useState('');
    const refresh = () => qc.invalidateQueries({ queryKey: ['payments-report'] });

    const add = useMutation({
        mutationFn: () =>
            api.post('/reports/withdrawals', {
                withdrawnAt: new Date(when).toISOString(),
                amount: Number(amount),
                fee: Number(fee) || 0,
                reference: reference.trim() || null,
            }),
        onSuccess: () => {
            refresh();
            setOpen(false);
            setAmount('');
            setReference('');
            setWhen(nowLocal());
            toast.success('Withdrawal recorded', 'The balance at the gateway has gone down.');
        },
        onError: (e) => toast.error('Could not record the withdrawal', apiMessage(e, 'Check the amount and date.')),
    });
    const remove = useMutation({
        mutationFn: (id: string) => api.delete(`/reports/withdrawals/${id}`),
        onSuccess: () => {
            refresh();
            toast.success('Withdrawal removed');
        },
        onError: (e) => toast.error('Could not remove it', apiMessage(e, 'Please try again.')),
    });

    const p = data.position;
    return (
        <section className={`${card} rpt-card overflow-x-auto`}>
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                    <p className={label}>Withdrawals to the bank</p>
                    <p className="mt-1 text-xs text-parade/55 dark:text-white/45">
                        Still at the gateway, all time:{' '}
                        <strong className="text-parade dark:text-white">{naira(p.atGateway)}</strong> (received{' '}
                        {naira(p.received)}, charges {naira(p.charges)}, withdrawn {naira(p.withdrawn)}, withdrawal fees{' '}
                        {naira(p.withdrawalFees)}). This should match the balance in your Bachs dashboard.
                    </p>
                </div>
                {canEdit && (
                    <button
                        onClick={() => setOpen((o) => !o)}
                        className="no-print rounded-lg bg-parade px-3.5 py-2 text-sm font-semibold text-white dark:bg-braid dark:text-ink"
                    >
                        {open ? 'Cancel' : 'Record a withdrawal'}
                    </button>
                )}
            </div>

            {canEdit && open && (
                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        add.mutate();
                    }}
                    className="no-print mt-4 grid gap-3 rounded-xl bg-parade/[0.04] p-4 sm:grid-cols-4 dark:bg-white/[0.04]"
                >
                    <label className="text-xs font-semibold">
                        Date and time
                        <input
                            type="datetime-local"
                            required
                            value={when}
                            onChange={(e) => setWhen(e.target.value)}
                            className="mt-1 w-full"
                        />
                    </label>
                    <label className="text-xs font-semibold">
                        Amount that reached the bank (₦)
                        <input
                            type="number"
                            required
                            min={0.01}
                            step="any"
                            value={amount}
                            onChange={(e) => setAmount(e.target.value)}
                            className="mt-1 w-full"
                        />
                    </label>
                    <label className="text-xs font-semibold">
                        Gateway fee (₦)
                        <input
                            type="number"
                            min={0}
                            step="any"
                            value={fee}
                            onChange={(e) => setFee(e.target.value)}
                            className="mt-1 w-full"
                        />
                    </label>
                    <label className="text-xs font-semibold">
                        Reference (optional)
                        <input
                            value={reference}
                            onChange={(e) => setReference(e.target.value)}
                            maxLength={100}
                            className="mt-1 w-full"
                        />
                    </label>
                    <div className="sm:col-span-4">
                        <button
                            disabled={add.isPending}
                            className="rounded-lg bg-parade px-4 py-2 text-sm font-semibold text-white disabled:opacity-60 dark:bg-braid dark:text-ink"
                        >
                            {add.isPending ? 'Saving…' : 'Save withdrawal'}
                        </button>
                    </div>
                </form>
            )}

            {data.list.length === 0 ? (
                <p className="mt-4 text-sm text-parade/60 dark:text-white/50">
                    No withdrawals recorded in this period.
                </p>
            ) : (
                <>
                    <table className="mt-3 w-full text-sm">
                        <thead>
                            <tr>
                                <th className={th}>Date and time</th>
                                <th className={th}>Reached the bank</th>
                                <th className={th}>Gateway fee</th>
                                <th className={th}>Reference</th>
                                <th className={th}>Recorded by</th>
                                {canEdit && <th className={`${th} no-print`} />}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-parade/10 dark:divide-white/10">
                            {data.list.map((w) => (
                                <tr key={w.id}>
                                    <td className={`${td} whitespace-nowrap`}>{formatDateTime(w.withdrawnAt)}</td>
                                    <td className={`${td} font-bold`}>{naira(w.amount)}</td>
                                    <td className={td}>{naira(w.fee)}</td>
                                    <td className={td}>{w.reference ?? '—'}</td>
                                    <td className={td}>{w.recordedBy ?? '—'}</td>
                                    {canEdit && (
                                        <td className={`${td} no-print`}>
                                            <button
                                                aria-label="Remove withdrawal"
                                                onClick={async () => {
                                                    if (
                                                        await confirm({
                                                            title: 'Remove this withdrawal?',
                                                            message: `${naira(w.amount)} on ${formatDateTime(w.withdrawnAt)} is taken out of the record, and the balance at the gateway goes back up by that amount.`,
                                                            confirmLabel: 'Remove',
                                                            tone: 'danger',
                                                        })
                                                    )
                                                        remove.mutate(w.id);
                                                }}
                                            >
                                                <Trash2 className="h-4 w-4 text-red-600" aria-hidden />
                                            </button>
                                        </td>
                                    )}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    <p className="mt-2 text-xs text-parade/55 dark:text-white/45">
                        This period: {naira(data.totals.withdrawn)} withdrawn in {data.totals.count}{' '}
                        {data.totals.count === 1 ? 'withdrawal' : 'withdrawals'}, with {naira(data.totals.fees)} in
                        withdrawal fees.
                    </p>
                </>
            )}
        </section>
    );
}
