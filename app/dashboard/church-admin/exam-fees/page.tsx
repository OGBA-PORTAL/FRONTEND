'use client';

import Link from 'next/link';
import ProtectedRoute from '@/components/ProtectedRoute';
import ExamFeesTable from '@/components/ExamFeesTable';
import { useFeeRates } from '@/lib/examFees';
import { money } from '@/lib/programmes';

export default function ChurchExamFeesPage() {
    const rates = useFeeRates();
    return (
        <ProtectedRoute allowedRoles={['CHURCH_ADMIN']}>
            <div className="max-w-5xl space-y-6">
                <header>
                    <Link href="/payment/receipts" className="float-right text-sm text-blue-600">
                        Receipts
                    </Link>
                    <h1 className="text-3xl font-extrabold text-slate-900 dark:text-slate-100">Exam fees</h1>
                    <p className="text-slate-500 mt-1">
                        Pick the members you are paying for and pay for them together. Members you cannot pay for yet
                        can be paid for later.
                    </p>
                    {(rates.data?.length ?? 0) > 0 && (
                        <p className="text-sm text-slate-500 mt-2">
                            {rates.data!.map((r, i) => (
                                <span key={r.id}>
                                    {i > 0 && ' · '}
                                    {r.label.split(' (')[0]} {money(r.amount)}
                                </span>
                            ))}
                        </p>
                    )}
                </header>
                <ExamFeesTable canRecord={false} />
            </div>
        </ProtectedRoute>
    );
}
