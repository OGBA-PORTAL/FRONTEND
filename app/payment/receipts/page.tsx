'use client';

import '@/components/landing/fonts';
import Link from 'next/link';
import { ArrowUpRight, Loader2 } from 'lucide-react';
import ProtectedRoute from '@/components/ProtectedRoute';
import { useMyPayments } from '@/lib/payments';
import { money } from '@/lib/programmes';

export default function ReceiptsPage() {
    const { data = [], isLoading, isError, refetch } = useMyPayments();
    return (
        <ProtectedRoute>
            <div className="font-body mx-auto max-w-2xl space-y-8 px-4 py-8">
                <div className="flex items-end justify-between gap-4">
                    <div>
                        <p className="font-label text-[11px] uppercase tracking-[0.24em] text-braid">
                            Every online payment
                        </p>
                        <h1 className="mt-1.5 font-display text-5xl font-black uppercase leading-[0.9]">
                            Receipts<span className="text-braid">.</span>
                        </h1>
                    </div>
                    <Link
                        href="/dashboard"
                        className="text-sm font-bold underline decoration-braid decoration-2 underline-offset-4"
                    >
                        Dashboard
                    </Link>
                </div>
                <div className="h-0.5 bg-parade dark:bg-white/70" />
                {isLoading ? (
                    <Loader2 className="h-6 w-6 animate-spin text-braid" aria-hidden />
                ) : isError ? (
                    <p className="text-sm text-red-600">
                        Could not load your receipts.{' '}
                        <button onClick={() => refetch()} className="font-bold underline">
                            Try again
                        </button>
                    </p>
                ) : data.length === 0 ? (
                    <div className="py-12 text-center">
                        <p className="font-display text-4xl font-black uppercase">No receipts yet</p>
                        <p className="mt-2 text-sm opacity-65">Payments you make online will appear here.</p>
                    </div>
                ) : (
                    <ul className="divide-y divide-parade/10 dark:divide-white/10">
                        {data.map((p) => (
                            <li key={p.id}>
                                <Link href={`/payment/receipt/${p.id}`} className="group flex items-center gap-4 py-5">
                                    <span className="min-w-0 flex-1">
                                        <span className="block truncate font-display text-2xl font-extrabold uppercase leading-tight">
                                            {p.label}
                                        </span>
                                        <span className="mt-0.5 block font-label text-[10px] uppercase tracking-[0.14em] opacity-60">
                                            {new Date(p.paidAt).toLocaleDateString('en-GB', {
                                                day: 'numeric',
                                                month: 'long',
                                                year: 'numeric',
                                            })}
                                        </span>
                                    </span>
                                    <span className="font-display text-3xl font-black text-braid">
                                        {money(p.amount)}
                                    </span>
                                    <ArrowUpRight className="h-5 w-5 shrink-0 opacity-30 transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-braid group-hover:opacity-100" />
                                </Link>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </ProtectedRoute>
    );
}
