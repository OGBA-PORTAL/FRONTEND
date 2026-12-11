'use client';

import { Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { CheckCircle2, Clock, Loader2, XCircle } from 'lucide-react';
import ProtectedRoute from '@/components/ProtectedRoute';
import '@/components/landing/fonts';
import api from '@/lib/api';
import { PaymentStatus } from '@/lib/payments';
import { money } from '@/lib/programmes';

const WHAT = {
    DUES: 'annual dues',
    REGISTRATION: 'programme fee',
    TEAM: 'team fee',
    EXAM_FEES: 'exam fees',
    ORG_EXAM: 'your exam',
} as const;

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

    let icon = <Loader2 className="h-10 w-10 animate-spin text-braid" aria-hidden />;
    let eyebrow = 'One moment';
    let title = 'Confirming your payment';
    let body = 'This usually takes a few seconds.';

    if (cancelled || (data && data.status === 'EXPIRED')) {
        icon = <XCircle className="h-10 w-10 text-white/60" aria-hidden />;
        eyebrow = 'Nothing was charged';
        title = 'Payment cancelled';
        body = 'You can start again whenever you are ready.';
    } else if (!checkoutId || isError) {
        icon = <XCircle className="h-10 w-10 text-red-400" aria-hidden />;
        eyebrow = 'Not found';
        title = 'We could not find this payment';
        body = 'If money left your account, it will be applied once it is confirmed. Check again in a few minutes.';
    } else if (data?.status === 'PAID') {
        icon = <CheckCircle2 className="h-10 w-10 text-emerald-400" aria-hidden />;
        eyebrow = 'Thank you';
        title = 'Payment received';
        body = `${money(data.amount)} for ${WHAT[data.purpose]} is now recorded.`;
    } else if (data?.status === 'REVIEW') {
        icon = <Clock className="h-10 w-10 text-braid" aria-hidden />;
        eyebrow = 'You do not need to pay again';
        title = 'Received, being checked';
        body = 'The association will confirm it shortly.';
    }

    return (
        <div className="font-body flex min-h-[100svh] items-center justify-center bg-chalk p-4 text-parade">
            <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white text-center shadow-xl shadow-parade/10">
                <div className="relative bg-parade px-7 pb-8 pt-7 text-white">
                    <div className="mb-4 flex justify-center">{icon}</div>
                    <p className="font-label text-[11px] uppercase tracking-[0.24em] text-braid">{eyebrow}</p>
                    <h1 className="mt-1.5 font-display text-5xl font-black uppercase leading-[0.9]">{title}</h1>
                    <div className="absolute inset-x-0 bottom-0 h-1.5 bg-braid" />
                </div>
                <div className="space-y-3 p-7">
                    <p className="text-sm leading-relaxed text-parade/65">{body}</p>
                    {data?.status === 'PAID' && (
                        <Link
                            href={`/payment/receipt/${data.id}`}
                            className="flex h-12 items-center justify-center rounded-xl border-2 border-parade text-sm font-bold"
                        >
                            View receipt
                        </Link>
                    )}
                    <Link
                        href="/dashboard"
                        className="flex h-12 items-center justify-center rounded-xl bg-parade text-sm font-bold text-white"
                    >
                        Back to my dashboard
                    </Link>
                </div>
            </div>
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
