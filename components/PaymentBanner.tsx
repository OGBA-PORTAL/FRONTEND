'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, X } from 'lucide-react';
import { useMyPayments } from '@/lib/payments';
import { money } from '@/lib/programmes';

const KEY = 'ogba-seen-payments';
const DAY = 24 * 60 * 60 * 1000;

/** "Payment received" with a receipt link, for a payment made in the last day, until it is dismissed. */
export default function PaymentBanner() {
    const { data = [] } = useMyPayments();
    const [seen, setSeen] = useState<string[] | null>(null);
    const [now, setNow] = useState(0);
    useEffect(() => {
        setNow(Date.now());
        try {
            setSeen(JSON.parse(localStorage.getItem(KEY) ?? '[]'));
        } catch {
            setSeen([]);
        }
    }, []);
    const fresh = seen && data.find((p) => !seen.includes(p.id) && now - new Date(p.paidAt).getTime() < DAY);
    if (!fresh) return null;
    const dismiss = () => {
        const next = [...(seen ?? []), fresh.id].slice(-50);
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
