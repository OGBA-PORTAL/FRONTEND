'use client';

import { Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { CheckCircle2, Clock, Loader2, XCircle } from 'lucide-react';
import ProtectedRoute from '@/components/ProtectedRoute';
import api from '@/lib/api';
import { PaymentStatus } from '@/lib/payments';
import { money } from '@/lib/programmes';

const WHAT = { DUES: 'annual dues', REGISTRATION: 'programme fee', TEAM: 'team fee', EXAM_FEES: 'exam fees' } as const;

function Result() {
    const params = useSearchParams();
    const checkoutId = params.get('checkout_id');
    const cancelled = params.get('cancelled') === '1' && !checkoutId;

    // We only read our own record. Coming back from the payment page proves nothing; the confirmation arrives separately.
    const { data, isError } = useQuery<PaymentStatus>({
        queryKey: ['payment-status', checkoutId],
        queryFn: async () => (await api.get('/payments/status', { params: { checkoutId } })).data.data,
        enabled: !!checkoutId,
        refetchInterval: (q) => (q.state.data?.status === 'PENDING' && q.state.dataUpdateCount < 20 ? 3000 : false),
    });

    let icon = <Loader2 className="w-10 h-10 animate-spin text-slate-400" aria-hidden />;
    let title = 'Confirming your payment…';
    let body = 'This usually takes a few seconds.';

    if (cancelled || (data && data.status === 'EXPIRED')) {
        icon = <XCircle className="w-10 h-10 text-slate-400" aria-hidden />;
        title = 'Payment cancelled';
        body = 'Nothing was charged. You can start again whenever you are ready.';
    } else if (!checkoutId || isError) {
        icon = <XCircle className="w-10 h-10 text-red-500" aria-hidden />;
        title = 'We could not find this payment';
        body = 'If money left your account, it will be applied once it is confirmed. Check again in a few minutes.';
    } else if (data?.status === 'PAID') {
        icon = <CheckCircle2 className="w-10 h-10 text-emerald-500" aria-hidden />;
        title = 'Payment received';
        body = `${money(data.amount)} for ${WHAT[data.purpose]} is now recorded. Thank you.`;
    } else if (data?.status === 'REVIEW') {
        icon = <Clock className="w-10 h-10 text-amber-500" aria-hidden />;
        title = 'Payment received, being checked';
        body = 'The association will confirm it shortly. You do not need to pay again.';
    }

    return (
        <div className="max-w-md mx-auto mt-16 text-center bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-8">
            <div className="flex justify-center mb-4">{icon}</div>
            <h1 className="text-xl font-extrabold text-slate-900 dark:text-slate-100">{title}</h1>
            <p className="text-sm text-slate-500 mt-2">{body}</p>
            {data?.status === 'PAID' && (
                <Link
                    href={`/payment/receipt/${data.id}`}
                    className="inline-block mt-6 mr-2 px-5 py-2.5 rounded-xl border border-blue-600 text-blue-700 dark:text-blue-300 text-sm font-bold"
                >
                    View receipt
                </Link>
            )}
            <Link
                href="/dashboard"
                className="inline-block mt-6 px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-bold"
            >
                Back to my dashboard
            </Link>
        </div>
    );
}

export default function PaymentReturnPage() {
    return (
        <ProtectedRoute>
            <Suspense fallback={null}>
                <Result />
            </Suspense>
        </ProtectedRoute>
    );
}
