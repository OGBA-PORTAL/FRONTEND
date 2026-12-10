'use client';

import Link from 'next/link';
import ProtectedRoute from '@/components/ProtectedRoute';
import ExamFeesTable from '@/components/ExamFeesTable';
import { useFeeRates } from '@/lib/examFees';
import { money } from '@/lib/programmes';
import { PageHead } from '@/components/dashboard/ui';

export default function ChurchExamFeesPage() {
    const rates = useFeeRates();
    return (
        <ProtectedRoute allowedRoles={['CHURCH_ADMIN']}>
            <div className="mx-auto max-w-6xl space-y-8">
                <PageHead
                    eyebrow="Pay for several members at once"
                    title={
                        <>
                            Exam <span className="text-braid">fees.</span>
                        </>
                    }
                    action={
                        <Link
                            href="/payment/receipts"
                            className="text-sm font-bold underline decoration-braid decoration-2 underline-offset-4"
                        >
                            Your receipts
                        </Link>
                    }
                />

                {(rates.data?.length ?? 0) > 0 && (
                    <div className="flex flex-wrap gap-x-10 gap-y-3 border-y border-parade/15 py-4 dark:border-white/15">
                        {rates.data!.map((r) => (
                            <div key={r.id} className="flex items-baseline gap-3">
                                <span className="font-label text-[10px] uppercase tracking-[0.2em] text-parade/55 dark:text-white/45">
                                    {r.label.split(' (')[0]}
                                </span>
                                <span className="font-display text-3xl font-black tabular-nums">{money(r.amount)}</span>
                            </div>
                        ))}
                    </div>
                )}

                <ExamFeesTable canRecord={false} />
            </div>
        </ProtectedRoute>
    );
}
