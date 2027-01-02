import { useMutation, useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { apiMessage } from '@/lib/errors';
import { useToast } from '@/context/ToastContext';
import { usePayMethod } from '@/context/PayMethodContext';

export type PayKind = 'dues' | 'registrations' | 'teams';

/** The shares a payer can choose. The server works out the money from the code; the browser never sends an amount. */
export type Instalment = 'FULL' | 'HALF' | 'QUARTER';

/** The choices to offer for something owing: a share only while it is smaller than the balance. Mirrors the server. */
export function availableInstalments(due: number, paid: number): { code: Instalment; amount: number }[] {
    const cents = (n: number) => Math.round(n * 100);
    const owed = cents(due) - cents(paid);
    if (owed <= 0) return [];
    const out: { code: Instalment; amount: number }[] = [];
    for (const [code, share] of [
        ['QUARTER', 0.25],
        ['HALF', 0.5],
    ] as const) {
        const part = Math.min(owed, Math.round(cents(due) * share));
        if (part > 0 && part < owed) out.push({ code, amount: part / 100 });
    }
    return [...out, { code: 'FULL', amount: owed / 100 }];
}

export interface PaymentStatus {
    id: string;
    status: 'PENDING' | 'PAID' | 'EXPIRED' | 'REVIEW';
    purpose: 'DUES' | 'REGISTRATION' | 'TEAM' | 'EXAM_FEES' | 'ORG_EXAM';
    amount: number;
    /** The gateway charge the payer added on top of the price. */
    fee?: number;
    currency: string;
}

/**
 * Starts an online payment for what is still owed and sends the payer to the secure checkout page.
 * The amount is worked out by the server; the browser only says what is being paid for.
 */
export function usePayOnline() {
    const toast = useToast();
    const choose = usePayMethod();
    return useMutation({
        // `amount` is only for showing the payer the total; the server works out what is really charged
        mutationFn: async ({
            kind,
            id,
            instalment,
            amount,
        }: {
            kind: PayKind;
            id: string;
            instalment?: Instalment;
            amount?: number;
        }) => {
            const method = await choose({ amount });
            if (!method) return null; // the payer closed the dialog
            return (await api.post(`/payments/${kind}/${id}`, { instalment: instalment ?? 'FULL', method })).data
                .data as { checkoutUrl: string };
        },
        onSuccess: (d) => {
            if (d) window.location.assign(d.checkoutUrl);
        },
        onError: (e) => toast.error('Could not start the payment', apiMessage(e, 'Please try again.')),
    });
}

export interface PaidPayment {
    id: string;
    purpose: PaymentStatus['purpose'];
    label: string;
    amount: number;
    paidAt: string;
}
export interface Receipt {
    id: string;
    receiptNo: string;
    label: string;
    amount: number;
    currency: string;
    paidAt: string | null;
    /** The gateway charge the payer added, and what they paid in all. */
    fee?: number;
    total?: number;
    chargeId: string | null;
    paidBy: string | null;
    church: string | null;
    lines: { description: string; amount: number }[];
}

export function useMyPayments() {
    return useQuery<PaidPayment[]>({
        queryKey: ['my-payments'],
        queryFn: async () => (await api.get('/payments/mine')).data.data.payments,
    });
}
