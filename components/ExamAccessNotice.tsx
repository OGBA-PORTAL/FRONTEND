'use client';

import { CheckCircle2, Loader2, Lock, Wallet } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { usePayExamFees } from '@/lib/examFees';
import { Exam } from '@/lib/types';
import { money } from '@/lib/programmes';

/** Shown in place of "Start Exam" when unpaid annual dues or an unpaid exam fee stop the member starting. */
export default function ExamAccessNotice({ access }: { access: NonNullable<Exam['access']> }) {
    const { user } = useAuth();
    const pay = usePayExamFees();
    return (
        <div className="space-y-2">
            <div className="flex items-start gap-2 p-3 rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-sm">
                <Lock className="w-4 h-4 mt-0.5 flex-shrink-0" aria-hidden />
                <span>{access.reason}</span>
            </div>
            {access.needs === 'EXAM_FEE' && user && (
                <button
                    onClick={() => pay.mutate([user.id])}
                    disabled={pay.isPending}
                    className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold disabled:opacity-60"
                >
                    {pay.isPending ? (
                        <Loader2 className="w-4 h-4 animate-spin" aria-hidden />
                    ) : (
                        <Wallet className="w-4 h-4" aria-hidden />
                    )}
                    Pay {access.amount ? money(access.amount) : 'the fee'} online
                </button>
            )}
        </div>
    );
}

/** Shown above Start Exam once the member's exam fee is paid, so they can see it went through. */
export function FeePaidNote({ amount }: { amount?: number }) {
    return (
        <p className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300 mb-2">
            <CheckCircle2 className="w-4 h-4" aria-hidden />
            Exam fee paid{amount ? ` (${money(amount)})` : ''}. You can start.
        </p>
    );
}
