'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import ProtectedRoute from '@/components/ProtectedRoute';
import api from '@/lib/api';
import { apiMessage } from '@/lib/errors';
import { useToast } from '@/context/ToastContext';
import { money } from '@/lib/programmes';
import { PageHead } from '@/components/dashboard/ui';

interface Held {
    id: string;
    purpose: 'DUES' | 'REGISTRATION' | 'TEAM' | 'EXAM_FEES' | 'ORG_EXAM';
    amount: number;
    payerName: string | null;
    churchName: string | null;
    paidAt: string | null;
    reviewReason: string | null;
    chargeId: string | null;
    resolution: string | null;
    resolvedAt: string | null;
}
const WHAT = {
    DUES: 'Annual dues',
    REGISTRATION: 'Programme fee',
    TEAM: 'Team fee',
    EXAM_FEES: 'Exam fees',
    ORG_EXAM: 'Organisation exam',
} as const;
const when = (d: string | null) =>
    d
        ? new Date(d).toLocaleString('en-GB', {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
          })
        : '';

export default function PaymentsReviewPage() {
    const qc = useQueryClient();
    const toast = useToast();
    const [tab, setTab] = useState<'open' | 'resolved'>('open');
    const [openId, setOpenId] = useState<string | null>(null);
    const [note, setNote] = useState('');
    const list = useQuery<Held[]>({
        queryKey: ['payments-review', tab],
        queryFn: async () =>
            (await api.get('/payments/review', { params: { resolved: tab === 'resolved' ? 1 : undefined } })).data.data
                .payments,
    });
    const resolve = useMutation({
        mutationFn: (v: { id: string; note: string }) => api.post(`/payments/${v.id}/resolve`, { note: v.note }),
        onSuccess: () => {
            setOpenId(null);
            setNote('');
            qc.invalidateQueries({ queryKey: ['payments-review'] });
            toast.success('Closed out', 'The payment is marked as resolved.');
        },
        onError: (e) => toast.error('Could not close it out', apiMessage(e, 'Please try again.')),
    });
    const rows = list.data ?? [];

    return (
        <ProtectedRoute allowedRoles={['SYSTEM_ADMIN', 'ASSOCIATION_OFFICER']}>
            <div className="max-w-5xl space-y-8">
                <PageHead
                    eyebrow="Money that needs a human"
                    title={
                        <>
                            Payments to <span className="text-braid">review.</span>
                        </>
                    }
                />
                <p className="max-w-2xl text-sm text-parade/65 dark:text-white/55">
                    These payments arrived but could not be applied on their own, for example a fee that was already
                    paid. Refund or fix each one in the Bachs dashboard, then close it out here with a note of what you
                    did.
                </p>
                <div role="tablist" className="inline-flex gap-1 rounded-xl bg-parade/[0.06] p-1 dark:bg-white/[0.06]">
                    {(['open', 'resolved'] as const).map((t) => (
                        <button
                            key={t}
                            role="tab"
                            aria-selected={tab === t}
                            onClick={() => setTab(t)}
                            className={`rounded-lg px-4 py-2 text-sm font-bold transition-colors ${
                                tab === t
                                    ? 'bg-parade text-white dark:bg-braid dark:text-ink'
                                    : 'text-parade/60 hover:text-parade dark:text-white/55 dark:hover:text-white'
                            }`}
                        >
                            {t === 'open' ? 'Needs review' : 'Resolved'}
                        </button>
                    ))}
                </div>

                {list.isLoading ? (
                    <Loader2 className="h-6 w-6 animate-spin text-braid" aria-hidden />
                ) : list.isError ? (
                    <p className="text-sm text-red-600">Could not load the payments. Refresh to try again.</p>
                ) : rows.length === 0 ? (
                    <div className="py-14 text-center">
                        <p className="font-display text-4xl font-black uppercase">
                            {tab === 'open' ? 'All clear' : 'Nothing resolved yet'}
                        </p>
                        <p className="mt-2 text-sm text-parade/60 dark:text-white/50">
                            {tab === 'open' ? 'Every payment was applied.' : 'Closed-out payments will be listed here.'}
                        </p>
                    </div>
                ) : (
                    <ul className="space-y-4">
                        {rows.map((p) => (
                            <li
                                key={p.id}
                                className="overflow-hidden rounded-2xl border border-parade/12 bg-white dark:border-white/10 dark:bg-white/[0.04]"
                            >
                                <div className="flex flex-wrap items-start justify-between gap-4 p-5">
                                    <div className="min-w-0">
                                        <p className="font-label text-[10px] uppercase tracking-[0.2em] text-braid">
                                            {WHAT[p.purpose]}
                                        </p>
                                        <p className="mt-1 font-display text-5xl font-black leading-none">
                                            {money(p.amount)}
                                        </p>
                                        <p className="mt-2 text-sm text-parade/65 dark:text-white/55">
                                            {p.churchName ?? 'No church'} · paid by {p.payerName ?? 'unknown'} ·{' '}
                                            {when(p.paidAt)}
                                        </p>
                                    </div>
                                    <Link
                                        href={`/payment/receipt/${p.id}`}
                                        className="text-sm font-bold underline decoration-braid decoration-2 underline-offset-4"
                                    >
                                        Receipt
                                    </Link>
                                </div>
                                <p className="border-y border-braid/40 bg-braid/15 px-5 py-3 text-sm">
                                    <span className="font-label text-[10px] uppercase tracking-[0.18em] text-parade/60 dark:text-white/55">
                                        Why it is here{' '}
                                    </span>
                                    <br />
                                    {p.reviewReason}
                                </p>
                                <div className="p-5">
                                    {p.chargeId && (
                                        <p className="mb-3 font-label text-[10px] uppercase tracking-[0.14em] text-parade/50 dark:text-white/45">
                                            Bachs reference · {p.chargeId}
                                        </p>
                                    )}
                                    {tab === 'resolved' ? (
                                        <p className="text-sm">
                                            <b>Done:</b> {p.resolution}{' '}
                                            <span className="text-parade/50 dark:text-white/45">
                                                ({when(p.resolvedAt)})
                                            </span>
                                        </p>
                                    ) : openId === p.id ? (
                                        <form
                                            className="flex flex-wrap gap-2"
                                            onSubmit={(e) => {
                                                e.preventDefault();
                                                if (note.trim().length >= 3) resolve.mutate({ id: p.id, note });
                                            }}
                                        >
                                            <input
                                                autoFocus
                                                aria-label="What was done"
                                                value={note}
                                                onChange={(e) => setNote(e.target.value)}
                                                maxLength={300}
                                                placeholder="What did you do? e.g. Refunded ₦2,000 in Bachs"
                                                className="h-11 min-w-[240px] flex-1 px-3 text-sm"
                                            />
                                            <button
                                                disabled={resolve.isPending || note.trim().length < 3}
                                                className="h-11 rounded-lg bg-parade px-5 text-sm font-bold text-white disabled:opacity-50 dark:bg-braid dark:text-ink"
                                            >
                                                Mark resolved
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setOpenId(null)}
                                                className="h-11 rounded-lg border border-parade/20 px-4 text-sm font-bold dark:border-white/20"
                                            >
                                                Cancel
                                            </button>
                                        </form>
                                    ) : (
                                        <button
                                            onClick={() => {
                                                setOpenId(p.id);
                                                setNote('');
                                            }}
                                            className="rounded-lg border border-parade/20 px-4 py-2.5 text-sm font-bold hover:bg-parade/5 dark:border-white/20 dark:hover:bg-white/5"
                                        >
                                            Close it out
                                        </button>
                                    )}
                                </div>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </ProtectedRoute>
    );
}
