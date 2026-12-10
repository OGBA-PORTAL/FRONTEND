import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { apiMessage } from '@/lib/errors';
import { useToast } from '@/context/ToastContext';

export type FeeStatus = 'PAID' | 'UNPAID' | 'NO_EXAM' | 'FREE';

export interface FeeRow {
    id: string;
    firstName: string;
    lastName: string;
    raNumber: string;
    rank: string | null;
    nextLevel: number | null;
    category: 'JUNIOR' | 'INTERMEDIATE' | 'SENIOR' | null;
    amount: number;
    status: FeeStatus;
}
export interface FeePage {
    rows: FeeRow[];
    total: number;
    page: number;
    pageSize: number;
    summary: { unpaid: number; paid: number; owed: number };
}
export interface FeeRate {
    id: string;
    category: string;
    label: string;
    minLevel: number;
    maxLevel: number;
    amount: number;
}

export const CATEGORY_NAME: Record<string, string> = {
    JUNIOR: 'Junior',
    INTERMEDIATE: 'Intermediate',
    SENIOR: 'Senior',
};

export const FEES_PAGE_SIZE = 25;

export function useExamFees(churchId: string | undefined, search: string, page: number, enabled = true) {
    return useQuery<FeePage>({
        queryKey: ['exam-fees', churchId ?? 'own', search, page],
        queryFn: async () =>
            (
                await api.get('/exam-fees', {
                    params: { churchId, search: search || undefined, page, pageSize: FEES_PAGE_SIZE },
                })
            ).data.data,
        enabled,
        placeholderData: keepPreviousData,
    });
}

/** Paid / unpaid tag for the members on screen. */
export function useFeeStatuses(ids: string[]) {
    return useQuery<Record<string, FeeStatus>>({
        queryKey: ['exam-fee-status', ids.join(',')],
        queryFn: async () =>
            (await api.get('/exam-fees/status', { params: { ids: ids.join(',') } })).data.data.statuses,
        enabled: ids.length > 0,
    });
}

export function useFeeRates() {
    return useQuery<FeeRate[]>({
        queryKey: ['exam-fee-rates'],
        queryFn: async () => (await api.get('/exam-fees/rates')).data.data.rates,
    });
}

/** One checkout for the chosen members' exam fees; sends the payer to the secure payment page. */
export function usePayExamFees() {
    const toast = useToast();
    return useMutation({
        mutationFn: async (userIds: string[]) =>
            (await api.post('/exam-fees/pay', { userIds })).data.data as { checkoutUrl: string },
        onSuccess: (d) => window.location.assign(d.checkoutUrl),
        onError: (e) => toast.error('Could not start the payment', apiMessage(e, 'Please try again.')),
    });
}

/** Association only: cash or transfer received outside the app. */
export function useRecordExamFees() {
    const toast = useToast();
    const qc = useQueryClient();
    return useMutation({
        mutationFn: async (userIds: string[]) =>
            (await api.post('/exam-fees/record', { userIds })).data.data as { recorded: number; total: number },
        onSuccess: (d) => {
            qc.invalidateQueries({ queryKey: ['exam-fees'] });
            qc.invalidateQueries({ queryKey: ['exam-fees-paid'] });
            toast.success('Payment recorded', `${d.recorded} member${d.recorded === 1 ? '' : 's'} marked as paid.`);
        },
        onError: (e) => toast.error('Could not record the payment', apiMessage(e, 'Please try again.')),
    });
}

export function useUpdateRate() {
    const toast = useToast();
    const qc = useQueryClient();
    return useMutation({
        mutationFn: async ({ id, amount }: { id: string; amount: number }) =>
            api.patch(`/exam-fees/rates/${id}`, { amount }),
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: ['exam-fee-rates'] });
            qc.invalidateQueries({ queryKey: ['exam-fees'] });
            toast.success('Fee updated', 'Unpaid exam fees now use the new amount.');
        },
        onError: (e) => toast.error('Could not change the fee', apiMessage(e, 'Please try again.')),
    });
}

export interface PaidRow {
    id: string;
    userId: string;
    firstName: string;
    lastName: string;
    raNumber: string;
    rankLevel: number;
    category: 'JUNIOR' | 'INTERMEDIATE' | 'SENIOR';
    amount: number;
    method: 'ONLINE' | 'MANUAL';
    paidAt: string | null;
    paymentId: string | null;
    /** The member has already sat the exam this fee paid for. */
    used: boolean;
}
export interface PaidPage {
    rows: PaidRow[];
    total: number;
    page: number;
    pageSize: number;
    summary: { count: number; sum: number };
}

/** Everyone who has paid an exam fee for the church, whatever their state now. */
export function usePaidFees(churchId: string | undefined, search: string, page: number, enabled = true) {
    return useQuery<PaidPage>({
        queryKey: ['exam-fees-paid', churchId ?? 'own', search, page],
        queryFn: async () =>
            (
                await api.get('/exam-fees/paid', {
                    params: { churchId, search: search || undefined, page, pageSize: FEES_PAGE_SIZE },
                })
            ).data.data,
        enabled,
        placeholderData: keepPreviousData,
    });
}
