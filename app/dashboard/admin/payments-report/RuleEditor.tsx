'use client';

import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import { useToast } from '@/context/ToastContext';
import api from '@/lib/api';
import { apiMessage } from '@/lib/errors';
import { PaymentReport } from '@/lib/paymentReport';
import { label } from './ui';

/** Gateway charge settings, shown to the system admin: the estimate rule used until Bachs's real figures are entered. */
export default function RuleEditor({ rule }: { rule: PaymentReport['rule'] }) {
    const qc = useQueryClient();
    const toast = useToast();
    const [open, setOpen] = useState(false);
    const [percent, setPercent] = useState(rule.percent?.toString() ?? '');
    const [flat, setFlat] = useState(rule.flat?.toString() ?? '');
    const [cap, setCap] = useState(rule.cap?.toString() ?? '');
    const save = useMutation({
        mutationFn: () => {
            const n = (v: string) => (v.trim() === '' ? null : Number(v));
            return api.put('/reports/payments/rule', { percent: n(percent), flat: n(flat), cap: n(cap) });
        },
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: ['payments-report'] });
            toast.success('Rate saved', 'Estimated gateway charges now use it.');
            setOpen(false);
        },
        onError: (e) => toast.error('Could not save', apiMessage(e, 'Check the numbers and try again.')),
    });
    const unset = rule.percent === null && rule.flat === null;
    return (
        <div className="no-print">
            <button
                onClick={() => setOpen((o) => !o)}
                className="text-sm font-bold underline decoration-braid decoration-2 underline-offset-4"
            >
                {unset ? 'Set the Bachs rate' : 'Change the Bachs rate'}
            </button>
            {open && (
                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        save.mutate();
                    }}
                    className="mt-3 grid gap-3 rounded-xl bg-parade/[0.05] p-4 dark:bg-white/[0.05] sm:grid-cols-[1fr_1fr_1fr_auto] sm:items-end"
                >
                    {[
                        ['Percentage (%)', percent, setPercent, '1.5'],
                        ['Flat amount (₦)', flat, setFlat, '100'],
                        ['Cap per payment (₦, optional)', cap, setCap, '2000'],
                    ].map(([name, val, set, ph]) => (
                        <div key={String(name)}>
                            <label className={`${label} mb-1.5 block`}>{String(name)}</label>
                            <input
                                type="number"
                                min={0}
                                step="any"
                                value={String(val)}
                                onChange={(e) => (set as (v: string) => void)(e.target.value)}
                                placeholder={String(ph)}
                                className="h-11 w-full px-3 text-sm"
                            />
                        </div>
                    ))}
                    <button
                        disabled={save.isPending}
                        className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-parade px-5 text-sm font-bold text-white disabled:opacity-60 dark:bg-braid dark:text-ink"
                    >
                        {save.isPending && <Loader2 className="h-4 w-4 animate-spin" />} Save
                    </button>
                    <p className="text-xs text-parade/55 dark:text-white/45 sm:col-span-4">
                        Use the figures from Bachs&apos;s pricing. Every online payment without a real charge is
                        estimated with this, past ones included, and marked &ldquo;Estimated&rdquo;. Leave all empty to
                        show charges as not set.
                    </p>
                </form>
            )}
        </div>
    );
}
