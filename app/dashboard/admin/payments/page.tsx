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

interface Held {
    id: string;
    purpose: 'DUES' | 'REGISTRATION' | 'TEAM' | 'EXAM_FEES';
    amount: number;
    payerName: string | null;
    churchName: string | null;
    paidAt: string | null;
    reviewReason: string | null;
    chargeId: string | null;
    resolution: string | null;
    resolvedAt: string | null;
}
const WHAT = { DUES: 'Annual dues', REGISTRATION: 'Programme fee', TEAM: 'Team fee', EXAM_FEES: 'Exam fees' } as const;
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
            <div className="max-w-5xl space-y-5">
                <header>
                    <h1 className="text-3xl font-extrabold text-slate-900 dark:text-slate-100">Payments to review</h1>
                    <p className="text-slate-500 text-sm mt-1">
                        Money that arrived but could not be applied on its own, for example a fee that was already paid.
                        Refund or fix it in the Bachs dashboard, then close it out here with a note of what you did.
                    </p>
                </header>
                <div className="flex gap-2" role="tablist">
                    {(['open', 'resolved'] as const).map((t) => (
                        <button
                            key={t}
                            role="tab"
                            aria-selected={tab === t}
                            onClick={() => setTab(t)}
                            className={`px-4 py-2 rounded-lg text-sm font-semibold ${tab === t ? 'bg-blue-600 text-white' : 'border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'}`}
                        >
                            {t === 'open' ? 'Needs review' : 'Resolved'}
                        </button>
                    ))}
                </div>

                {list.isLoading ? (
                    <Loader2 className="w-6 h-6 animate-spin text-slate-400" aria-hidden />
                ) : list.isError ? (
                    <p className="text-sm text-red-600">Could not load the payments. Refresh to try again.</p>
                ) : rows.length === 0 ? (
                    <p className="text-sm text-slate-500">
                        {tab === 'open' ? 'Nothing to review. Every payment was applied.' : 'Nothing resolved yet.'}
                    </p>
                ) : (
                    <ul className="space-y-3">
                        {rows.map((p) => (
                            <li
                                key={p.id}
                                className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5"
                            >
                                <div className="flex flex-wrap items-start justify-between gap-3">
                                    <div>
                                        <p className="font-bold text-slate-900 dark:text-slate-100">
                                            {WHAT[p.purpose]} · {money(p.amount)}
                                        </p>
                                        <p className="text-sm text-slate-500">
                                            {p.churchName ?? 'No church'} · paid by {p.payerName ?? 'unknown'} ·{' '}
                                            {when(p.paidAt)}
                                        </p>
                                    </div>
                                    <Link href={`/payment/receipt/${p.id}`} className="text-xs text-blue-600">
                                        Receipt
                                    </Link>
                                </div>
                                <p className="mt-3 text-sm p-3 rounded-lg bg-amber-50 dark:bg-amber-900/20 text-amber-800 dark:text-amber-300">
                                    {p.reviewReason}
                                </p>
                                {p.chargeId && (
                                    <p className="text-xs text-slate-400 mt-2 font-mono">
                                        Bachs reference: {p.chargeId}
                                    </p>
                                )}
                                {tab === 'resolved' ? (
                                    <p className="text-sm text-slate-600 dark:text-slate-300 mt-3">
                                        <b>Done:</b> {p.resolution}{' '}
                                        <span className="text-slate-400">({when(p.resolvedAt)})</span>
                                    </p>
                                ) : openId === p.id ? (
                                    <form
                                        className="mt-3 flex flex-wrap gap-2"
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
                                            className="flex-1 min-w-[240px] px-3 py-2 rounded-lg text-sm border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                                        />
                                        <button
                                            disabled={resolve.isPending || note.trim().length < 3}
                                            className="px-4 py-2 rounded-lg bg-emerald-600 text-white text-sm font-semibold disabled:opacity-50"
                                        >
                                            Mark resolved
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setOpenId(null)}
                                            className="px-3 py-2 text-sm text-slate-500"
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
                                        className="mt-3 text-sm text-blue-600 font-semibold"
                                    >
                                        Close out…
                                    </button>
                                )}
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </ProtectedRoute>
    );
}
