'use client';

import { useQuery } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import ProtectedRoute from '@/components/ProtectedRoute';
import api from '@/lib/api';
import { DuesPayment, DuesYear, formatDate, isOverdue } from '@/lib/dues';
import { usePayOnline } from '@/lib/payments';
import { money } from '@/lib/programmes';

function YearCard({ y }: { y: DuesYear }) {
    const mine = y.myDues;
    const payOnline = usePayOnline();
    const payments = useQuery<DuesPayment[]>({
        queryKey: ['dues', y.id, 'mine'],
        queryFn: async () => (await api.get(`/dues/${y.id}`)).data.data.payments,
        enabled: !!mine && Number(mine.amountPaid) > 0,
    });
    if (!mine)
        return (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5">
                <p className="text-xs font-semibold tracking-widest uppercase text-slate-400">Annual dues</p>
                <h2 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">{y.year}</h2>
                <p className="text-sm text-slate-500 mt-2">
                    The association has not set your church&apos;s amount for {y.year} yet. Nothing is owed until it is.
                </p>
            </div>
        );
    const paid = mine.paymentStatus === 'PAID';
    const owing = Math.max(Number(mine.amountDue) - Number(mine.amountPaid), 0);
    const overdue = isOverdue(y, paid);
    return (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5">
            <div className="flex items-start justify-between gap-3">
                <div>
                    <p className="text-xs font-semibold tracking-widest uppercase text-slate-400">Annual dues</p>
                    <h2 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">{y.year}</h2>
                    {y.dueDate && (
                        <p className={`text-sm mt-0.5 ${overdue ? 'text-red-600' : 'text-slate-500'}`}>
                            {overdue ? 'Was due' : 'Due'} {formatDate(y.dueDate)}
                        </p>
                    )}
                </div>
                <span
                    className={`px-3 py-1 rounded-full text-xs font-bold ${paid ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300' : overdue ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300' : 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300'}`}
                >
                    {paid ? 'Paid' : overdue ? 'Overdue' : 'Pending'}
                </span>
            </div>
            <dl className="grid grid-cols-3 gap-3 mt-4 text-sm">
                <div>
                    <dt className="text-slate-500">Amount</dt>
                    <dd className="font-bold text-slate-900 dark:text-slate-100">{money(Number(mine.amountDue))}</dd>
                </div>
                <div>
                    <dt className="text-slate-500">Paid</dt>
                    <dd className="font-bold text-emerald-600">{money(Number(mine.amountPaid))}</dd>
                </div>
                <div>
                    <dt className="text-slate-500">Balance</dt>
                    <dd className={`font-bold ${owing ? 'text-amber-600' : 'text-slate-400'}`}>{money(owing)}</dd>
                </div>
            </dl>
            {!paid && (
                <div className="mt-4 flex flex-wrap items-center gap-3">
                    <button
                        onClick={() => payOnline.mutate({ kind: 'dues', id: mine.id })}
                        disabled={payOnline.isPending}
                        className="px-4 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-bold disabled:opacity-60 flex items-center gap-2"
                    >
                        {payOnline.isPending && <Loader2 className="w-4 h-4 animate-spin" aria-hidden />}
                        Pay {money(owing)} online
                    </button>
                    <p className="text-xs text-slate-500">Or pay the association directly and ask them to record it.</p>
                </div>
            )}
            {(payments.data?.length ?? 0) > 0 && (
                <ul className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 text-sm space-y-1">
                    {payments.data!.map((p) => (
                        <li key={p.id} className="flex justify-between text-slate-600 dark:text-slate-300">
                            <span>
                                {formatDate(p.createdAt)}
                                {p.note ? `, ${p.note}` : ''}
                            </span>
                            <span className="font-semibold">{money(Number(p.amount))}</span>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}

export default function ChurchDuesPage() {
    const { data: years = [], isLoading } = useQuery<DuesYear[]>({
        queryKey: ['dues'],
        queryFn: async () => (await api.get('/dues')).data.data.years,
    });
    return (
        <ProtectedRoute allowedRoles={['CHURCH_ADMIN']}>
            <div className="space-y-6">
                <div>
                    <h1 className="text-3xl font-extrabold text-slate-900 dark:text-slate-100">Annual dues</h1>
                    <p className="text-slate-500 text-sm mt-1">
                        What your church owes the association each year, and what has been paid.
                    </p>
                </div>
                {isLoading ? (
                    <Loader2 className="w-6 h-6 animate-spin text-slate-400" />
                ) : years.length === 0 ? (
                    <p className="text-slate-500 text-sm">No dues have been set for any year yet.</p>
                ) : (
                    <div className="grid gap-5 md:grid-cols-2">
                        {years.map((y) => (
                            <YearCard key={y.id} y={y} />
                        ))}
                    </div>
                )}
            </div>
        </ProtectedRoute>
    );
}
