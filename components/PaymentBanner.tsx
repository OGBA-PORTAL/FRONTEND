'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { CheckCircle2, X } from 'lucide-react';
import api from '@/lib/api';
import { PaidPayment } from '@/lib/payments';
import { money } from '@/lib/programmes';

const KEY = 'ogba-seen-payments';
const DAY = 24 * 60 * 60 * 1000;

const readSeen = (): string[] => {
    if (typeof window === 'undefined') return [];
    try {
        return JSON.parse(localStorage.getItem(KEY) ?? '[]');
    } catch {
        return [];
    }
};

/** "Payment received" with a receipt link, for a payment made in the last day, until it is dismissed. */
export default function PaymentBanner() {
    const [seen, setSeen] = useState<string[]>(readSeen);
    // The list is empty until it loads in the browser, so the server and first client render agree (no banner).
    const { data: fresh } = useQuery<PaidPayment | null>({
        queryKey: ['my-payments', 'recent'],
        queryFn: async () => {
            const all: PaidPayment[] = (await api.get('/payments/mine')).data.data.payments;
            return all.find((p) => Date.now() - new Date(p.paidAt).getTime() < DAY) ?? null;
        },
    });
    if (!fresh || seen.includes(fresh.id)) return null;
    const dismiss = () => {
        const next = [...seen, fresh.id].slice(-50);
        localStorage.setItem(KEY, JSON.stringify(next));
        setSeen(next);
    };
    return (
        <div
            role="status"
            className="mb-4 flex items-center gap-3 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 text-sm text-emerald-800 dark:text-emerald-200"
        >
            <CheckCircle2 className="w-5 h-5 flex-shrink-0" aria-hidden />
            <span className="flex-1">
                Payment received: {money(fresh.amount)} for {fresh.label.toLowerCase()}.{' '}
                <Link href={`/payment/receipt/${fresh.id}`} className="font-semibold underline">
                    View receipt
                </Link>
            </span>
            <button
                onClick={dismiss}
                aria-label="Dismiss"
                className="p-1 rounded hover:bg-emerald-100 dark:hover:bg-emerald-800/40"
            >
                <X className="w-4 h-4" aria-hidden />
            </button>
        </div>
    );
}
