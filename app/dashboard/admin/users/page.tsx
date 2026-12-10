'use client';

import { motion } from 'motion/react';
import ProtectedRoute from '@/components/ProtectedRoute';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { User, Church, Rank } from '@/lib/types';
import { useState, useMemo, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
    Users,
    Search,
    CheckCircle,
    XCircle,
    Loader2,
    X,
    UserPlus,
    Shield,
    BookOpen,
    Building2,
    ChevronRight,
    GraduationCap,
    AlertCircle,
    List,
    MoreVertical,
    Ban,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import MemberDetailsModal from '@/components/MemberDetailsModal';
import BulkConfirmModal from '@/components/BulkConfirmModal';
import Pager from '@/components/Pager';
import { PAGE_SIZE, useDebounced, useMemberPage, useMemberStats } from '@/lib/members';
import { apiMessage } from '@/lib/errors';

// Schema with conditional validation
const createUserSchema = z
    .object({
        firstName: z.string().min(1, 'First name required'),
        lastName: z.string().min(1, 'Last name required'),
        role: z.enum(['RA', 'CHURCH_ADMIN', 'ASSOCIATION_OFFICER', 'SYSTEM_ADMIN']),
        password: z.string().min(6, 'Password must be at least 6 characters'),
        churchId: z.string().optional(),
        rankId: z.string().optional(),
    })
    .superRefine((data, ctx) => {
        if (data.role !== 'RA' && data.password.length < 10) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                message: 'Executive accounts need at least 10 characters',
                path: ['password'],
            });
        }
        if (data.role === 'CHURCH_ADMIN' && !data.churchId) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                message: 'Church is required for Church Admin',
                path: ['churchId'],
            });
        }
    });

type CreateUserForm = z.infer<typeof createUserSchema>;

const roleColors: Record<string, string> = {
    RA: 'bg-parade/8 text-parade dark:bg-white/10 dark:text-white/80',
    CHURCH_ADMIN: 'bg-braid/20 text-[#7a5d12] dark:text-braid-bright',
    ASSOCIATION_OFFICER: 'bg-parade text-white dark:bg-braid dark:text-ink',
    SYSTEM_ADMIN: 'bg-ink text-braid-bright',
};

const statusColors: Record<string, string> = {
    ACTIVE: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-400',
    PENDING_ACTIVATION: 'bg-amber-500/15 text-amber-700 dark:text-amber-400',
    SUSPENDED: 'bg-red-500/12 text-red-700 dark:text-red-400',
};

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
    return (
        <button
            onClick={onClick}
            className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                on
                    ? 'border-braid bg-braid/20 text-parade dark:text-braid-bright'
                    : 'border-parade/15 text-parade/65 hover:border-parade/40 dark:border-white/15 dark:text-white/60 dark:hover:border-white/40'
            }`}
        >
            {children}
        </button>
    );
}

/** The members of one church, loaded a page at a time when its card is opened. */
function ChurchMembers({
    churchId,
    total,
    render,
}: {
    churchId: string;
    total: number;
    render: (u: User) => React.ReactNode;
}) {
    const [page, setPage] = useState(1);
    const { data, isLoading } = useMemberPage({ churchId }, page);
    if (isLoading)
        return (
            <div className="p-6 flex justify-center">
                <Loader2 className="w-5 h-5 animate-spin text-braid" />
            </div>
        );
    if (total === 0 || !data?.users.length)
        return <div className="p-8 text-center text-slate-500 text-sm">No members registered in this church yet.</div>;
    return (
        <>
            <div className="divide-y divide-parade/10 dark:divide-white/10">{data.users.map(render)}</div>
            <Pager page={page} pageSize={PAGE_SIZE} total={data.total} onPage={setPage} />
        </>
    );
}

export default function AdminUsersPage() {
    const { user: currentUser } = useAuth();
    const qc = useQueryClient();
    const toast = useToast();
    const [search, setSearch] = useState('');
    const [roleFilter, setRoleFilter] = useState('');
    const [statusFilter, setStatusFilter] = useState('');
    const [showCreate, setShowCreate] = useState(false);
    const [apiError, setApiError] = useState<string | null>(null);
    const [activeTab, setActiveTab] = useState<'ALL' | 'CHURCH'>('ALL');
    const [selectedUser, setSelectedUser] = useState<User | null>(null);
    const [expandedChurchId, setExpandedChurchId] = useState<string | null>(null);
    const [page, setPage] = useState(1);
    const [showGlobalBulk, setShowGlobalBulk] = useState(false);
    const [bulkConfirmOptions, setBulkConfirmOptions] = useState<{
        isOpen: boolean;
        type: 'ACTIVE' | 'SUSPENDED';
        targetCount: number;
        isGlobal: boolean;
        churchName?: string;
        churchId?: string;
    } | null>(null);

    // Queries
    const debouncedSearch = useDebounced(search);
    const list = useMemberPage(
        { search: debouncedSearch, role: roleFilter, status: statusFilter },
        page,
        PAGE_SIZE,
        activeTab === 'ALL',
    );
    const stats = useMemberStats();
    const { data: rankStats } = useQuery<{
        rankBreakdown?: { id: string; name: string; level: number; count: number }[];
    }>({
        queryKey: ['dashboard-stats'],
        queryFn: async () => (await api.get('/results/dashboard/stats')).data.data,
    });
    const rankSpread = rankStats?.rankBreakdown ?? [];
    const rankMax = Math.max(1, ...rankSpread.map((r) => r.count));
    const users = list.data?.users ?? [];
    const isLoading = list.isLoading;
    const refreshMembers = () => {
        qc.invalidateQueries({ queryKey: ['members'] });
        qc.invalidateQueries({ queryKey: ['members-stats'] });
    };

    const { data: churches = [] } = useQuery<Church[]>({
        queryKey: ['churches'],
        queryFn: async () => (await api.get('/churches')).data.data.churches,
    });

    const { data: ranks = [] } = useQuery<Rank[]>({
        queryKey: ['ranks'],
        queryFn: async () => (await api.get('/ranks')).data.data.ranks,
        enabled: showCreate,
    });

    const allowedCreateRoles = useMemo(() => {
        if (!currentUser) return [];
        if (currentUser.role === 'SYSTEM_ADMIN') return ['ASSOCIATION_OFFICER', 'CHURCH_ADMIN', 'RA'];
        if (currentUser.role === 'ASSOCIATION_OFFICER') return ['CHURCH_ADMIN', 'RA'];
        if (currentUser.role === 'CHURCH_ADMIN') return ['RA'];
        return [];
    }, [currentUser]);

    const {
        register,
        handleSubmit,
        reset,
        watch,
        setValue,
        formState: { errors, isSubmitting },
    } = useForm<CreateUserForm>({
        resolver: zodResolver(createUserSchema),
        defaultValues: { role: 'RA' },
    });

    const selectedRole = watch('role');

    useEffect(() => {
        if (showCreate && allowedCreateRoles.length > 0) {
            if (currentUser?.role === 'CHURCH_ADMIN') setValue('role', 'RA');
            else if (currentUser?.role === 'SYSTEM_ADMIN') setValue('role', 'ASSOCIATION_OFFICER');
        }
    }, [showCreate, allowedCreateRoles, currentUser, setValue]);

    useEffect(() => {
        if (currentUser?.role === 'CHURCH_ADMIN' && currentUser.churchId) {
            setValue('churchId', currentUser.churchId);
        }
    }, [currentUser, setValue, showCreate]);

    const createMutation = useMutation({
        mutationFn: (data: CreateUserForm) => {
            const payload: Record<string, unknown> = { ...data };
            if (!payload.rankId) payload.rankId = null;
            if (!payload.churchId) payload.churchId = null;
            return api.post('/auth/register', payload);
        },
        onSuccess: (res) => {
            refreshMembers();
            setShowCreate(false);
            reset();
            setApiError(null);
            const name = res?.data?.data?.user
                ? `${res.data.data.user.firstName} ${res.data.data.user.lastName}`
                : 'New member';
            toast.success('Member Registered', `${name}'s account has been created successfully.`);
        },
        onError: (err: unknown) => {
            const msg = apiMessage(err, 'Failed to create user');
            setApiError(msg);
            toast.error('Registration Failed', msg);
        },
    });

    const onSubmit = (data: CreateUserForm) => {
        if (
            (data.role === 'RA' || data.role === 'CHURCH_ADMIN') &&
            !data.churchId &&
            currentUser?.role !== 'CHURCH_ADMIN'
        ) {
            if (!data.churchId) return;
        }
        createMutation.mutate(data);
    };

    const bulkUpdateMutation = useMutation({
        mutationFn: ({ status, churchId }: { status: 'ACTIVE' | 'SUSPENDED'; churchId?: string }) =>
            api.patch('/users/bulk-status', { status, churchId }),
        onSuccess: (res, vars) => {
            refreshMembers();
            setShowGlobalBulk(false);
            setBulkConfirmOptions(null);
            const count = res.data?.data?.updatedCount ?? '?';
            if (vars.status === 'ACTIVE') {
                toast.success('Bulk Update Complete', `Successfully activated ${count} members.`);
            } else {
                toast.success('Bulk Update Complete', `Successfully suspended ${count} members.`);
            }
        },
        onError: (err: unknown) => {
            toast.error('Bulk Update Failed', apiMessage(err, 'Could not complete bulk update'));
        },
    });

    const raCounts = (churchId?: string) => {
        const rows = (stats.data?.byChurch ?? []).filter((c) => !churchId || c.churchId === churchId);
        const ra = churchId ? rows.reduce((n, c) => n + c.ra, 0) : (stats.data?.byRole.RA ?? 0);
        return {
            ra,
            active: rows.reduce((n, c) => n + c.raActive, 0),
            suspended: rows.reduce((n, c) => n + c.raSuspended, 0),
        };
    };
    /** How many RAs the action would change: everyone not already in the target state. */
    const bulkTargets = (status: 'ACTIVE' | 'SUSPENDED', churchId?: string) => {
        const c = raCounts(churchId);
        return c.ra - (status === 'ACTIVE' ? c.active : c.suspended);
    };

    const handleGlobalBulkAction = (status: 'ACTIVE' | 'SUSPENDED') => {
        const targetCount = bulkTargets(status);
        if (targetCount === 0)
            return toast.error('No Targets', `No qualifying RA members found to ${status.toLowerCase()}.`);
        setBulkConfirmOptions({ isOpen: true, type: status, targetCount, isGlobal: true, churchId: undefined });
        setShowGlobalBulk(false);
    };

    const handleChurchBulkAction = (churchId: string, status: 'ACTIVE' | 'SUSPENDED', e: React.MouseEvent) => {
        e.stopPropagation();
        const targetCount = bulkTargets(status, churchId);
        if (targetCount === 0)
            return toast.error(
                'No Targets',
                `No qualifying RA members found in this church to ${status.toLowerCase()}.`,
            );
        const church = churches.find((c) => c.id === churchId);
        setBulkConfirmOptions({
            isOpen: true,
            type: status,
            targetCount,
            isGlobal: false,
            churchId,
            churchName: church?.name,
        });
    };

    const executeBulkStatusUpdate = () => {
        if (!bulkConfirmOptions) return;
        bulkUpdateMutation.mutate({
            status: bulkConfirmOptions.type,
            churchId: bulkConfirmOptions.churchId, // undefined for global
        });
    };

    // Church cards: counts come from the server, so they stay right however many members there are
    const churchStats = useMemo(() => {
        const counts = new Map((stats.data?.byChurch ?? []).map((c) => [c.churchId, c]));
        return churches
            .map((church) => {
                const c = counts.get(church.id);
                return { ...church, total: c?.total ?? 0, raCount: c?.ra ?? 0, adminCount: c?.churchAdmins ?? 0 };
            })
            .sort((a, b) => b.total - a.total);
    }, [churches, stats.data]);

    const UserRow = ({ user }: { user: User }) => (
        <div
            onClick={() => setSelectedUser(user)}
            className="group flex cursor-pointer items-center justify-between px-5 py-4 transition-colors hover:bg-braid/[0.07]"
        >
            <div className="flex items-center gap-4">
                <div className="w-12 flex-shrink-0 text-center" title={user.ranks?.name ?? 'No rank yet'}>
                    <span
                        className={`font-display text-4xl font-black leading-none tabular-nums ${user.ranks ? 'text-braid' : 'text-parade/20 dark:text-white/20'}`}
                    >
                        {user.ranks ? String(user.ranks.level).padStart(2, '0') : '--'}
                    </span>
                </div>
                <div>
                    <h4 className="text-sm font-bold">
                        {user.firstName} {user.lastName}
                    </h4>
                    <div className="mt-1 flex items-center gap-3 text-xs text-parade/55 dark:text-white/45">
                        <span className="font-label tracking-wide">{user.raNumber}</span>
                        <span className="hidden sm:inline">&bull;</span>
                        <span className="hidden sm:inline">{user.churches?.name ?? 'System Level'}</span>
                    </div>
                </div>
            </div>
            <div className="flex items-center gap-4">
                <span
                    className={`hidden md:inline-flex items-center rounded-full px-3 py-1 font-label text-[10px] uppercase tracking-wider ${roleColors[user.role]}`}
                >
                    {user.role === 'SYSTEM_ADMIN'
                        ? 'Sys Admin'
                        : user.role === 'ASSOCIATION_OFFICER'
                          ? 'Assoc. Officer'
                          : user.role === 'CHURCH_ADMIN'
                            ? 'Church Admin'
                            : 'RA Member'}
                </span>
                <span
                    className={`inline-flex items-center gap-1 rounded-full px-3 py-1 font-label text-[10px] uppercase tracking-wider ${statusColors[user.status]}`}
                >
                    {user.status === 'ACTIVE' ? (
                        <CheckCircle className="w-3 h-3" />
                    ) : (
                        <AlertCircle className="w-3 h-3" />
                    )}
                    <span className="hidden sm:inline">{user.status}</span>
                </span>
                <ChevronRight className="h-5 w-5 text-parade/25 dark:text-white/25 transition-all group-hover:translate-x-0.5 group-hover:text-braid" />
            </div>
        </div>
    );

    return (
        <ProtectedRoute allowedRoles={['SYSTEM_ADMIN', 'ASSOCIATION_OFFICER']}>
            <div className="space-y-6 max-w-7xl mx-auto pb-10">
                <div className="grid items-end gap-8 lg:grid-cols-[auto_1fr]">
                    <div>
                        <p className="font-label text-[11px] uppercase tracking-[0.24em] text-braid">The roll</p>
                        <p className="mt-5 font-display text-[clamp(6rem,13vw,10.5rem)] font-black leading-[0.78] tabular-nums">
                            {stats.data?.total ?? '—'}
                        </p>
                        <p className="mt-3 font-display text-2xl font-extrabold uppercase">ambassadors on the portal</p>
                        <div className="mt-6">
                            {allowedCreateRoles.length > 0 ? (
                                <div className="relative flex items-center gap-3">
                                    <button
                                        onClick={() => {
                                            setShowCreate(true);
                                            setApiError(null);
                                            reset();
                                        }}
                                        className="inline-flex items-center gap-2 rounded-lg bg-parade px-5 py-3 text-sm font-bold text-white transition-transform hover:-translate-y-0.5 active:scale-[0.97] dark:bg-braid dark:text-ink"
                                    >
                                        <UserPlus className="h-4 w-4" /> Register member
                                    </button>
                                    {/* Global Bulk Actions Dropdown */}
                                    <div className="relative flex-shrink-0">
                                        <button
                                            onClick={() => setShowGlobalBulk(!showGlobalBulk)}
                                            className="flex items-center justify-center h-11 w-11 rounded-lg border border-parade/20 dark:border-white/20 hover:bg-parade/5 dark:hover:bg-white/5 transition-colors"
                                        >
                                            <MoreVertical className="w-5 h-5" />
                                        </button>

                                        {showGlobalBulk && (
                                            <>
                                                <div
                                                    className="fixed inset-0 z-10"
                                                    onClick={() => setShowGlobalBulk(false)}
                                                />
                                                <div className="absolute right-0 top-full mt-2 w-56 bg-white dark:bg-slate-800 rounded-xl shadow-xl border border-slate-100 dark:border-slate-700 py-2 z-20 animate-in fade-in slide-in-from-top-2">
                                                    <div className="px-3 pb-2 border-b border-slate-100 dark:border-slate-700 mb-2">
                                                        <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                                                            Global Actions
                                                        </p>
                                                    </div>
                                                    <button
                                                        onClick={() => handleGlobalBulkAction('ACTIVE')}
                                                        disabled={bulkUpdateMutation.isPending}
                                                        className="w-full text-left px-4 py-2 text-sm text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 flex items-center gap-2 transition-colors"
                                                    >
                                                        <CheckCircle className="w-4 h-4" /> Activate All RAs
                                                    </button>
                                                    <button
                                                        onClick={() => handleGlobalBulkAction('SUSPENDED')}
                                                        disabled={bulkUpdateMutation.isPending}
                                                        className="w-full text-left px-4 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 flex items-center gap-2 transition-colors"
                                                    >
                                                        <Ban className="w-4 h-4" /> Suspend All RAs
                                                    </button>
                                                </div>
                                            </>
                                        )}
                                    </div>
                                </div>
                            ) : null}
                        </div>
                    </div>

                    <div>
                        <p className="mb-3 flex justify-between font-label text-[10px] uppercase tracking-[0.22em] text-parade/50 dark:text-white/45">
                            <span>Members at each rank</span>
                            <span>Rank 01 → 10</span>
                        </p>
                        <div className="flex h-44 items-end gap-2">
                            {Array.from({ length: 10 }).map((_, i) => {
                                const row = rankSpread.find((r) => r.level === i + 1);
                                const n = row?.count ?? 0;
                                return (
                                    <div
                                        key={i}
                                        className="group flex h-full flex-1 flex-col justify-end"
                                        title={`${row?.name ?? 'Rank ' + (i + 1)}: ${n}`}
                                    >
                                        <span className="mb-1 text-center font-display text-lg font-extrabold tabular-nums opacity-0 transition-opacity group-hover:opacity-100">
                                            {n}
                                        </span>
                                        <motion.span
                                            initial={{ height: 0 }}
                                            animate={{ height: `${Math.max(n / rankMax, n ? 0.06 : 0.015) * 100}%` }}
                                            transition={{
                                                delay: 0.1 + i * 0.05,
                                                duration: 0.8,
                                                ease: [0.16, 1, 0.3, 1],
                                            }}
                                            className={`block w-full rounded-t-md ${n ? 'bg-gradient-to-b from-braid-bright to-braid' : 'bg-parade/10 dark:bg-white/10'}`}
                                        />
                                        <span className="mt-2 text-center font-label text-[10px] tracking-wider text-parade/50 dark:text-white/45">
                                            {String(i + 1).padStart(2, '0')}
                                        </span>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>

                {/* Main Content Area */}
                <div className="flex min-h-[600px] flex-col overflow-hidden rounded-2xl border border-parade/10 bg-white dark:border-white/10 dark:bg-white/[0.03]">
                    <div className="space-y-4 border-b border-parade/10 p-5 dark:border-white/10">
                        <div className="flex flex-wrap items-center gap-2">
                            {[
                                { k: 'ALL', label: 'Roster' },
                                { k: 'CHURCH', label: 'By church' },
                            ].map((t) => (
                                <button
                                    key={t.k}
                                    onClick={() => {
                                        setActiveTab(t.k as 'ALL' | 'CHURCH');
                                        setPage(1);
                                    }}
                                    className={`rounded-full px-4 py-2 text-sm font-bold transition-colors ${
                                        activeTab === t.k
                                            ? 'bg-parade text-white dark:bg-braid dark:text-ink'
                                            : 'text-parade/60 hover:bg-parade/6 dark:text-white/55 dark:hover:bg-white/8'
                                    }`}
                                >
                                    {t.label}
                                </button>
                            ))}
                            <div className="relative ml-auto w-full sm:w-80">
                                <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-parade/40 dark:text-white/40" />
                                <input
                                    value={search}
                                    onChange={(e) => {
                                        setSearch(e.target.value);
                                        setPage(1);
                                        setActiveTab('ALL');
                                    }}
                                    placeholder="Name or RA number"
                                    aria-label="Search members"
                                    className="h-11 w-full pl-11 pr-4 text-sm"
                                />
                            </div>
                        </div>

                        {activeTab === 'ALL' && (
                            <div className="flex flex-wrap gap-x-6 gap-y-3">
                                <div className="flex flex-wrap items-center gap-1.5">
                                    {[
                                        ['', 'Everyone', stats.data?.total],
                                        ['RA', 'Members', stats.data?.byRole?.RA],
                                        ['CHURCH_ADMIN', 'Church admins', stats.data?.byRole?.CHURCH_ADMIN],
                                        ['ASSOCIATION_OFFICER', 'Officers', stats.data?.byRole?.ASSOCIATION_OFFICER],
                                    ].map(([k, l, n]) => (
                                        <Chip
                                            key={k as string}
                                            on={roleFilter === k}
                                            onClick={() => {
                                                setRoleFilter(k as string);
                                                setPage(1);
                                            }}
                                        >
                                            {l} {n != null && <b className="ml-1 tabular-nums">{n as number}</b>}
                                        </Chip>
                                    ))}
                                </div>
                                <div className="flex flex-wrap items-center gap-1.5">
                                    {[
                                        ['', 'Any status', undefined],
                                        ['ACTIVE', 'Active', stats.data?.byStatus?.ACTIVE],
                                        ['PENDING_ACTIVATION', 'Pending', stats.data?.byStatus?.PENDING_ACTIVATION],
                                        ['SUSPENDED', 'Suspended', stats.data?.byStatus?.SUSPENDED],
                                    ].map(([k, l, n]) => (
                                        <Chip
                                            key={k as string}
                                            on={statusFilter === k}
                                            onClick={() => {
                                                setStatusFilter(k as string);
                                                setPage(1);
                                            }}
                                        >
                                            {l} {n != null && <b className="ml-1 tabular-nums">{n as number}</b>}
                                        </Chip>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>

                    {/* View Areas */}
                    <div className="flex-1 overflow-y-auto">
                        {activeTab === 'ALL' && isLoading ? (
                            <div className="h-full flex flex-col items-center justify-center p-12">
                                <Loader2 className="w-8 h-8 animate-spin text-braid mb-4" />
                                <p className="text-slate-500 font-medium">Loading network data...</p>
                            </div>
                        ) : activeTab === 'ALL' && users.length === 0 ? (
                            <div className="h-full flex flex-col items-center justify-center p-12 text-center">
                                <Users className="w-16 h-16 text-slate-200 dark:text-slate-800 mb-4" />
                                <h3 className="text-lg font-bold text-slate-700 dark:text-slate-300">
                                    {debouncedSearch || roleFilter || statusFilter
                                        ? 'No members match'
                                        : 'No Members Found'}
                                </h3>
                                <p className="text-slate-500 dark:text-slate-400 mt-1 max-w-sm">
                                    {debouncedSearch || roleFilter || statusFilter
                                        ? 'Try a different search or filter.'
                                        : 'There are no members registered in the system yet. Start by registering the first user.'}
                                </p>
                            </div>
                        ) : activeTab === 'ALL' ? (
                            <div
                                className={`divide-y divide-parade/10 dark:divide-white/10 ${list.isPlaceholderData ? 'opacity-60' : ''}`}
                            >
                                {users.map((user) => (
                                    <UserRow key={user.id} user={user} />
                                ))}
                            </div>
                        ) : (
                            <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
                                {churchStats.map((church) => (
                                    <div
                                        key={church.id}
                                        className={`bg-white dark:bg-white/[0.03] rounded-2xl border transition-all duration-300 overflow-hidden ${expandedChurchId === church.id ? 'border-braid md:col-span-2' : 'border-parade/10 dark:border-white/10 hover:border-braid/60'}`}
                                    >
                                        {/* Church Card Summary */}
                                        <div
                                            onClick={() =>
                                                setExpandedChurchId(expandedChurchId === church.id ? null : church.id)
                                            }
                                            className="p-5 cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                                        >
                                            <div className="flex items-start gap-4">
                                                <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-lg bg-parade/6 dark:bg-white/8">
                                                    <Building2 className="h-6 w-6 text-parade dark:text-braid-bright" />
                                                </div>
                                                <div>
                                                    <h3 className="font-display text-2xl font-extrabold uppercase leading-none">
                                                        {church.name}
                                                    </h3>
                                                    <p className="mt-1 font-label text-xs tracking-wider text-parade/50 dark:text-white/45">
                                                        {church.code}
                                                    </p>
                                                </div>
                                            </div>

                                            <div className="flex items-center gap-6 sm:gap-8">
                                                <div className="text-center">
                                                    <p className="font-display text-4xl font-black leading-none tabular-nums">
                                                        {church.total}
                                                    </p>
                                                    <p className="mt-1 font-label text-[9px] uppercase tracking-[0.18em] text-parade/45 dark:text-white/40">
                                                        Total
                                                    </p>
                                                </div>
                                                <div className="text-center mr-0 sm:mr-2">
                                                    <p className="font-display text-3xl font-black leading-none tabular-nums text-braid">
                                                        {church.adminCount}
                                                    </p>
                                                    <p className="mt-1 font-label text-[9px] uppercase tracking-[0.18em] text-parade/45 dark:text-white/40">
                                                        Admins
                                                    </p>
                                                </div>

                                                {/* Church Bulk Actions */}
                                                <div className="flex items-center gap-1 sm:gap-2 border-l border-slate-200 dark:border-slate-700 pl-3 sm:pl-4">
                                                    <button
                                                        onClick={(e) => handleChurchBulkAction(church.id, 'ACTIVE', e)}
                                                        disabled={bulkUpdateMutation.isPending}
                                                        className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 transition-colors"
                                                        title="Activate All RAs in Church"
                                                    >
                                                        <CheckCircle className="w-4 h-4" />
                                                    </button>
                                                    <button
                                                        onClick={(e) =>
                                                            handleChurchBulkAction(church.id, 'SUSPENDED', e)
                                                        }
                                                        disabled={bulkUpdateMutation.isPending}
                                                        className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                                                        title="Suspend All RAs in Church"
                                                    >
                                                        <Ban className="w-4 h-4" />
                                                    </button>
                                                </div>

                                                <div
                                                    className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center transition-transform duration-300 ml-2 hidden sm:flex"
                                                    style={{
                                                        transform:
                                                            expandedChurchId === church.id
                                                                ? 'rotate(90deg)'
                                                                : 'rotate(0)',
                                                    }}
                                                >
                                                    <ChevronRight className="w-4 h-4 text-slate-500" />
                                                </div>
                                            </div>
                                        </div>

                                        {/* Expanded Members List */}
                                        {expandedChurchId === church.id && (
                                            <div className="border-t border-parade/10 dark:border-white/10 max-h-[500px] overflow-y-auto custom-scrollbar">
                                                <ChurchMembers
                                                    churchId={church.id}
                                                    total={church.total}
                                                    render={(user) => <UserRow key={user.id} user={user} />}
                                                />
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                    {activeTab === 'ALL' && (
                        <Pager page={page} pageSize={PAGE_SIZE} total={list.data?.total ?? 0} onPage={setPage} />
                    )}
                </div>
            </div>

            {/* Member Details Modal Slide-over */}
            {selectedUser && <MemberDetailsModal user={selectedUser} onClose={() => setSelectedUser(null)} />}

            {/* Bulk Confirmation Modal */}
            {bulkConfirmOptions && (
                <BulkConfirmModal
                    isOpen={bulkConfirmOptions.isOpen}
                    onClose={() => setBulkConfirmOptions(null)}
                    onConfirm={executeBulkStatusUpdate}
                    actionType={bulkConfirmOptions.type}
                    targetCount={bulkConfirmOptions.targetCount}
                    isLoading={bulkUpdateMutation.isPending}
                    title={
                        bulkConfirmOptions.type === 'SUSPENDED' ? 'Confirm Mass Suspension' : 'Confirm Mass Activation'
                    }
                    description={
                        bulkConfirmOptions.isGlobal
                            ? `You are targeting all ${bulkConfirmOptions.targetCount} registered RAs across the entire portal.`
                            : `You are targeting ${bulkConfirmOptions.targetCount} RAs located specifically in ${bulkConfirmOptions.churchName}.`
                    }
                />
            )}

            {/* Create User Modal (Retained Original Structure) */}
            {showCreate && (
                <div className="dash-theme font-body fixed inset-0 z-50 flex items-center justify-center bg-ink/70 p-4 backdrop-blur-sm">
                    <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-parade/10 bg-white text-parade shadow-2xl dark:border-white/10 dark:bg-[#0b1230] dark:text-slate-200">
                        <div className="flex flex-shrink-0 items-start justify-between gap-4 border-b border-parade/10 px-8 py-6 dark:border-white/10">
                            <div>
                                <p className="font-label text-[10px] uppercase tracking-[0.24em] text-braid">
                                    New account
                                </p>
                                <h2 className="mt-1 font-display text-3xl font-black uppercase leading-none">
                                    Register a user
                                </h2>
                            </div>
                            <button
                                onClick={() => {
                                    setShowCreate(false);
                                    reset();
                                }}
                                className="flex h-9 w-9 items-center justify-center rounded-lg hover:bg-parade/8 dark:hover:bg-white/10"
                                aria-label="Close"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <div className="p-8 overflow-y-auto custom-scrollbar">
                            <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
                                {apiError && (
                                    <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/50 rounded-xl text-red-700 dark:text-red-400 text-sm mb-4 flex items-center gap-2">
                                        <XCircle className="w-4 h-4" />
                                        {apiError}
                                    </div>
                                )}

                                <div>
                                    <h3 className="mb-3 font-label text-[11px] uppercase tracking-[0.2em] text-parade/60 dark:text-white/55">
                                        1. Account Type
                                    </h3>
                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                        {allowedCreateRoles.map((role) => {
                                            const isActive = selectedRole === role;
                                            return (
                                                <label
                                                    key={role}
                                                    className={`relative flex flex-col items-center p-4 rounded-xl border-2 cursor-pointer transition-all ${
                                                        isActive
                                                            ? 'border-blue-500 bg-blue-50/50 dark:bg-blue-900/20 ring-1 ring-blue-500/20'
                                                            : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                                                    }`}
                                                >
                                                    <input
                                                        type="radio"
                                                        value={role}
                                                        {...register('role')}
                                                        className="sr-only"
                                                    />
                                                    {role === 'RA' && (
                                                        <BookOpen
                                                            className={`w-6 h-6 mb-2 ${isActive ? 'text-blue-600 dark:text-blue-400' : 'text-slate-400'}`}
                                                        />
                                                    )}
                                                    {role === 'CHURCH_ADMIN' && (
                                                        <Building2
                                                            className={`w-6 h-6 mb-2 ${isActive ? 'text-blue-600 dark:text-blue-400' : 'text-slate-400'}`}
                                                        />
                                                    )}
                                                    {role === 'ASSOCIATION_OFFICER' && (
                                                        <Shield
                                                            className={`w-6 h-6 mb-2 ${isActive ? 'text-blue-600 dark:text-blue-400' : 'text-slate-400'}`}
                                                        />
                                                    )}

                                                    <span
                                                        className={`text-sm font-bold ${isActive ? 'text-blue-700 dark:text-blue-400' : 'text-slate-600 dark:text-slate-400'}`}
                                                    >
                                                        {role === 'RA'
                                                            ? 'RA Member'
                                                            : role === 'CHURCH_ADMIN'
                                                              ? 'Church Admin'
                                                              : 'Assoc. Officer'}
                                                    </span>
                                                    <span className="text-[10px] text-slate-400 dark:text-slate-500 text-center mt-1">
                                                        {role === 'RA'
                                                            ? 'Student access'
                                                            : role === 'CHURCH_ADMIN'
                                                              ? 'Manages church members'
                                                              : 'Manages entire zone'}
                                                    </span>
                                                </label>
                                            );
                                        })}
                                    </div>
                                </div>

                                <div className="h-px bg-slate-100 dark:bg-slate-800" />

                                <div>
                                    <h3 className="text-sm font-bold text-slate-900 dark:text-slate-200 uppercase tracking-wider mb-4">
                                        2. Personal Information
                                    </h3>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                                        <div>
                                            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                                                First Name <span className="text-red-500">*</span>
                                            </label>
                                            <input
                                                {...register('firstName')}
                                                placeholder="e.g. Samuel"
                                                className="w-full px-4 py-3 border-2 border-slate-200 dark:border-slate-700 dark:bg-slate-800 rounded-xl text-sm focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 dark:text-slate-200 transition-all"
                                            />
                                            {errors.firstName && (
                                                <p className="text-xs text-red-500 mt-1">{errors.firstName.message}</p>
                                            )}
                                        </div>
                                        <div>
                                            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                                                Last Name <span className="text-red-500">*</span>
                                            </label>
                                            <input
                                                {...register('lastName')}
                                                placeholder="e.g. Adebayo"
                                                className="w-full px-4 py-3 border-2 border-slate-200 dark:border-slate-700 dark:bg-slate-800 rounded-xl text-sm focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 dark:text-slate-200 transition-all"
                                            />
                                            {errors.lastName && (
                                                <p className="text-xs text-red-500 mt-1">{errors.lastName.message}</p>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                {(selectedRole === 'RA' || selectedRole === 'CHURCH_ADMIN') && (
                                    <>
                                        <div className="h-px bg-slate-100 dark:bg-slate-800" />
                                        <div>
                                            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-200 uppercase tracking-wider mb-4">
                                                3. Assignment Details
                                            </h3>
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                                                {currentUser?.role !== 'CHURCH_ADMIN' && (
                                                    <div
                                                        className={
                                                            selectedRole === 'CHURCH_ADMIN' ? 'sm:col-span-2' : ''
                                                        }
                                                    >
                                                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                                                            Church Assignment <span className="text-red-500">*</span>
                                                        </label>
                                                        <div className="relative">
                                                            <Building2 className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                                                            <select
                                                                {...register('churchId')}
                                                                className="w-full pl-10 pr-4 py-3 border-2 border-slate-200 dark:border-slate-700 dark:bg-slate-800 rounded-xl text-sm focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 appearance-none bg-white transition-all cursor-pointer dark:text-slate-200"
                                                            >
                                                                <option value="">Select Church...</option>
                                                                {churches.map((c) => (
                                                                    <option key={c.id} value={c.id}>
                                                                        {c.name} ({c.code})
                                                                    </option>
                                                                ))}
                                                            </select>
                                                            <div className="absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none">
                                                                <ChevronRight className="w-4 h-4 text-slate-400 rotate-90" />
                                                            </div>
                                                        </div>
                                                        {errors.churchId && (
                                                            <p className="text-xs text-red-500 mt-1">
                                                                {errors.churchId.message}
                                                            </p>
                                                        )}
                                                    </div>
                                                )}

                                                {(selectedRole === 'RA' || selectedRole === 'CHURCH_ADMIN') && (
                                                    <div
                                                        className={
                                                            currentUser?.role === 'CHURCH_ADMIN' ? 'sm:col-span-2' : ''
                                                        }
                                                    >
                                                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                                                            Previous Rank (Already Attained){' '}
                                                            <span className="text-red-500">*</span>
                                                        </label>
                                                        <div className="relative">
                                                            <GraduationCap className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                                                            <select
                                                                {...register('rankId')}
                                                                className="w-full pl-10 pr-4 py-3 border-2 border-slate-200 dark:border-slate-700 dark:bg-slate-800 rounded-xl text-sm focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 appearance-none bg-white transition-all cursor-pointer dark:text-slate-200"
                                                            >
                                                                <option value="">None / N/A (Candidate)</option>
                                                                {ranks.map((r) => (
                                                                    <option key={r.id} value={r.id}>
                                                                        {r.name}
                                                                    </option>
                                                                ))}
                                                            </select>
                                                            <div className="absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none">
                                                                <ChevronRight className="w-4 h-4 text-slate-400 rotate-90" />
                                                            </div>
                                                        </div>
                                                        {errors.rankId && (
                                                            <p className="text-xs text-red-500 mt-1">
                                                                {errors.rankId.message}
                                                            </p>
                                                        )}
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </>
                                )}

                                <div>
                                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                                        Initial Password <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        {...register('password')}
                                        type="password"
                                        autoComplete="new-password"
                                        placeholder="Min. 6 characters"
                                        className="w-full px-4 py-3 border-2 border-slate-200 dark:border-slate-700 dark:bg-slate-800 rounded-xl text-sm focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 transition-all font-mono dark:text-slate-200"
                                    />
                                    {errors.password && (
                                        <p className="text-xs text-red-500 mt-1">{errors.password.message}</p>
                                    )}
                                </div>

                                <div className="pt-4 flex gap-4">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setShowCreate(false);
                                            reset();
                                        }}
                                        className="flex-1 py-3.5 rounded-xl border-2 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={isSubmitting || createMutation.isPending}
                                        className="flex-[2] py-3.5 rounded-xl text-white font-semibold flex items-center justify-center gap-2 transition-all hover:opacity-90 disabled:opacity-60 shadow-lg shadow-blue-500/25"
                                        style={{ background: 'linear-gradient(135deg, #0b1b4a, #1f3a8a)' }}
                                    >
                                        {isSubmitting || createMutation.isPending ? (
                                            <Loader2 className="w-5 h-5 animate-spin" />
                                        ) : (
                                            <UserPlus className="w-5 h-5" />
                                        )}
                                        Create Account
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}
        </ProtectedRoute>
    );
}
