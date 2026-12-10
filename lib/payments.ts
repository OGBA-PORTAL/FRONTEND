import { useMutation } from '@tanstack/react-query';
import api from '@/lib/api';
import { apiMessage } from '@/lib/errors';
import { useToast } from '@/context/ToastContext';

export type PayKind = 'dues' | 'registrations' | 'teams';

export interface PaymentStatus {
    status: 'PENDING' | 'PAID' | 'EXPIRED' | 'REVIEW';
    purpose: 'DUES' | 'REGISTRATION' | 'TEAM' | 'EXAM_FEES';
    amount: number;
    currency: string;
}

/**
 * Starts an online payment for what is still owed and sends the payer to the secure checkout page.
 * The amount is worked out by the server; the browser only says what is being paid for.
 */
export function usePayOnline() {
    const toast = useToast();
    return useMutation({
        mutationFn: async ({ kind, id }: { kind: PayKind; id: string }) =>
            (await api.post(`/payments/${kind}/${id}`)).data.data as { checkoutUrl: string },
        onSuccess: (d) => window.location.assign(d.checkoutUrl),
        onError: (e) => toast.error('Could not start the payment', apiMessage(e, 'Please try again.')),
    });
}
