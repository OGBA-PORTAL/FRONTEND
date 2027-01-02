'use client';

import { CheckCircle2, Lock, Wallet } from 'lucide-react';
import PayChoice from '@/components/PayChoice';
import { useAuth } from '@/context/AuthContext';
import { usePayExamFees } from '@/lib/examFees';
import { usePayOrgExam } from '@/lib/orgMoney';
import { Exam } from '@/lib/types';
import { money } from '@/lib/programmes';

/** Shown in place of "Start Exam" when unpaid annual dues or an unpaid exam fee stop the member starting. */
export default function ExamAccessNotice({ access }: { access: NonNullable<Exam['access']> }) {
    const { user } = useAuth();
    const pay = usePayExamFees();
    const payOrg = usePayOrgExam();
    return (
        <div className="space-y-2">
            <div className="flex items-start gap-2 rounded-lg border border-braid/50 bg-braid/12 p-3 text-sm">
                <Lock className="w-4 h-4 mt-0.5 flex-shrink-0" aria-hidden />
                <span>{access.reason}</span>
            </div>
            {access.needs === 'ORG_EXAM' && access.examId && (
                <button
                    onClick={() => payOrg.mutate({ examId: access.examId!, amount: access.amount })}
                    disabled={payOrg.isPending}
                    className="flex w-full items-center justify-center gap-2 rounded-lg bg-parade py-3 text-sm font-bold text-white disabled:opacity-60 dark:bg-braid dark:text-ink"
                >
                    <Wallet className="w-4 h-4" aria-hidden />
                    Pay {access.amount ? money(access.amount) : 'the fee'} online
                </button>
            )}
            {access.needs === 'EXAM_FEE' && user && (
                <PayChoice
                    due={access.price ?? access.amount ?? 0}
                    paid={access.paid ?? 0}
                    busy={pay.isPending}
                    onPay={(instalment, amount) => pay.mutate({ userIds: [user.id], instalment, amount })}
                    className="flex w-full items-center justify-center gap-2 rounded-lg bg-parade py-3 text-sm font-bold text-white disabled:opacity-60 dark:bg-braid dark:text-ink"
                >
                    <Wallet className="w-4 h-4" aria-hidden />
                    Pay {access.amount ? money(access.amount) : 'the fee'} online
                </PayChoice>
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
