import { useMutation } from '@tanstack/react-query';
import { useToast } from '@/context/ToastContext';
import api from '@/lib/api';
import { apiMessage } from '@/lib/programmes';

export interface OrgMoney {
    organisationId: string;
    feePerHead: number;
    candidatesPaid: number;
    gross: number;
    platformFees: number;
    earned: number;
    paidOut: number;
    balance: number;
}
export interface OrgPayment {
    id: string;
    candidate: string;
    raNumber: string;
    exam: string;
    amount: number;
    platformFee: number;
    orgAmount: number;
    paidAt: string | null;
}
export interface OrgPayout {
    id: string;
    amount: number;
    reference: string | null;
    note: string | null;
    createdAt: string;
}
export interface OrgStatement {
    summary: OrgMoney;
    payments: OrgPayment[];
    payouts: OrgPayout[];
}

/** A candidate pays for an organisation's exam; the server works out the price and sends back the checkout page. */
export function usePayOrgExam() {
    const toast = useToast();
    return useMutation({
        mutationFn: async (examId: string) =>
            (await api.post(`/exams/${examId}/pay`)).data.data as { checkoutUrl: string },
        onSuccess: (d) => window.location.assign(d.checkoutUrl),
        onError: (e) => toast.error('Could not start the payment', apiMessage(e, 'Please try again.')),
    });
}
