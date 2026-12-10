'use client';

import Link from 'next/link';
import { Loader2, Receipt } from 'lucide-react';
import ProtectedRoute from '@/components/ProtectedRoute';
import { useMyPayments } from '@/lib/payments';
import { money } from '@/lib/programmes';

export default function ReceiptsPage() {
    const { data = [], isLoading, isError, refetch } = useMyPayments();
    return (
        <ProtectedRoute>
            <div className="max-w-2xl mx-auto py-6 space-y-4">
                <div className="flex items-end justify-between">
                    <div>
                        <h1 className="text-3xl font-extrabold text-slate-900 dark:text-slate-100">Receipts</h1>
                        <p className="text-sm text-slate-500 mt-1">Every payment you made online.</p>
                    </div>
                    <Link href="/dashboard" className="text-sm text-blue-600">
                        Dashboard
                    </Link>
                </div>
                {isLoading ? (
                    <Loader2 className="w-6 h-6 animate-spin text-slate-400" aria-hidden />
                ) : isError ? (
                    <p className="text-sm text-red-600">
                        Could not load your receipts.{' '}
                        <button onClick={() => refetch()} className="underline font-semibold">
                            Try again
                        </button>
                    </p>
                ) : data.length === 0 ? (
                    <p className="text-sm text-slate-500">No online payments yet.</p>
                ) : (
                    <ul className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
                        {data.map((p) => (
                            <li key={p.id}>
                                <Link
                                    href={`/payment/receipt/${p.id}`}
                                    className="flex items-center justify-between gap-3 p-4 hover:bg-slate-50 dark:hover:bg-slate-800/50"
                                >
                                    <span className="flex items-center gap-3">
                                        <Receipt className="w-5 h-5 text-slate-400" aria-hidden />
                                        <span>
                                            <span className="block font-semibold text-slate-800 dark:text-slate-100">
                                                {p.label}
                                            </span>
                                            <span className="block text-xs text-slate-500">
                                                {new Date(p.paidAt).toLocaleDateString('en-GB', {
                                                    day: 'numeric',
                                                    month: 'long',
                                                    year: 'numeric',
                                                })}
                                            </span>
                                        </span>
                                    </span>
                                    <span className="font-bold text-slate-900 dark:text-slate-100">
                                        {money(p.amount)}
                                    </span>
                                </Link>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </ProtectedRoute>
    );
}
