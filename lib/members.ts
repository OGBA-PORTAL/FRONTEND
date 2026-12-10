import { useEffect, useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { User } from '@/lib/types';

export const PAGE_SIZE = 25;

/** A value that follows `value` after the user stops typing. */
export function useDebounced<T>(value: T, ms = 300): T {
    const [v, setV] = useState(value);
    useEffect(() => {
        const t = setTimeout(() => setV(value), ms);
        return () => clearTimeout(t);
    }, [value, ms]);
    return v;
}

export interface MemberFilters {
    search?: string;
    role?: string;
    status?: string;
    churchId?: string;
}
export interface MemberPage {
    users: User[];
    total: number;
}

/** One page of members, filtered and searched on the server. Keeps the old page on screen while the next loads. */
export function useMemberPage(filters: MemberFilters, page: number, pageSize = PAGE_SIZE, enabled = true) {
    return useQuery<MemberPage>({
        queryKey: ['members', filters, page, pageSize],
        queryFn: async () => {
            const params: Record<string, string | number> = { page, pageSize };
            if (filters.search) params.search = filters.search;
            if (filters.role) params.role = filters.role;
            if (filters.status) params.status = filters.status;
            if (filters.churchId) params.churchId = filters.churchId;
            const res = await api.get('/users', { params });
            return { users: res.data.data.users, total: res.data.meta?.total ?? res.data.data.users.length };
        },
        placeholderData: keepPreviousData,
        enabled,
    });
}

export interface ChurchCounts {
    churchId: string | null;
    total: number;
    ra: number;
    churchAdmins: number;
    active: number;
    suspended: number;
    pending: number;
    raActive: number;
    raSuspended: number;
}
export interface MemberStats {
    total: number;
    byRole: Record<string, number>;
    byStatus: Record<string, number>;
    byChurch: ChurchCounts[];
}

export function useMemberStats() {
    return useQuery<MemberStats>({
        queryKey: ['members-stats'],
        queryFn: async () => (await api.get('/users/stats')).data.data,
    });
}
