'use client';

import ProtectedRoute from '@/components/ProtectedRoute';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Plus, Loader2, Search, ChevronRight } from 'lucide-react';
import Pager from '@/components/Pager';
import { PAGE_SIZE, useDebounced, useMemberPage, useMemberStats } from '@/lib/members';
import { User } from '@/lib/types';
import MemberDetailsModal from '@/components/MemberDetailsModal';
import InviteAndApprovals from '@/components/InviteAndApprovals';
import RegisterMembersModal from '@/components/RegisterMembersModal';
import { useAuth } from '@/context/AuthContext';
import { useFeeStatuses } from '@/lib/examFees';

export default function ChurchMembersPage() {
    const { user: currentUser } = useAuth();
    const qc = useQueryClient();
    const [showRegister, setShowRegister] = useState(false);
    const [search, setSearch] = useState('');
    const [roleFilter, setRoleFilter] = useState<'' | 'RA' | 'CHURCH_ADMIN'>('');
    const [page, setPage] = useState(1);
    const [selectedUser, setSelectedUser] = useState<User | null>(null);

    const debounced = useDebounced(search);
    const list = useMemberPage({ search: debounced, role: roleFilter }, page);
    const stats = useMemberStats();
    const pending = useMemberPage({ status: 'PENDING_ACTIVATION' }, 1, 100);
    const members = list.data?.users ?? [];
    const total = list.data?.total ?? 0;
    const feeStatus = useFeeStatuses(members.filter((u) => u.status === 'ACTIVE').map((u) => u.id)).data ?? {};
    const isLoading = list.isLoading;
    const everyone = stats.data?.total ?? 0;

    const refreshMembers = () => {
        qc.invalidateQueries({ queryKey: ['members'] });
        qc.invalidateQueries({ queryKey: ['members-stats'] });
    };

    const statusTag = (status: string) =>
        status === 'ACTIVE'
            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
            : status === 'SUSPENDED'
              ? 'bg-red-500/15 text-red-700 dark:text-red-400'
              : 'bg-braid/20 text-parade dark:text-braid-bright';

    const UserRow = ({ user }: { user: User }) => {
        const fee = feeStatus[user.id];
        return (
            <li>
                <button
                    onClick={() => setSelectedUser(user)}
                    className="group flex w-full items-center gap-4 px-1 py-4 text-left sm:gap-5"
                >
                    <span className="w-11 shrink-0 text-center font-display text-4xl font-black leading-none text-parade/30 transition-colors group-hover:text-braid dark:text-white/25">
                        {user.role === 'CHURCH_ADMIN'
                            ? '★'
                            : user.ranks?.level != null
                              ? String(user.ranks.level).padStart(2, '0')
                              : '–'}
                    </span>
                    <span className="min-w-0 flex-1">
                        <span className="block truncate text-base font-bold">
                            {user.firstName} {user.lastName}
                        </span>
                        <span className="mt-0.5 block truncate font-label text-[10px] uppercase tracking-[0.14em] text-parade/55 dark:text-white/45">
                            {user.raNumber} ·{' '}
                            {user.role === 'CHURCH_ADMIN' ? 'Church admin' : (user.ranks?.name ?? 'No rank yet')}
                        </span>
                    </span>
                    <span className="flex shrink-0 flex-wrap items-center justify-end gap-2">
                        {fee === 'PAID' && (
                            <span className="hidden rounded-full bg-emerald-500/15 px-2.5 py-1 font-label text-[10px] uppercase tracking-[0.12em] text-emerald-700 dark:text-emerald-400 sm:inline-flex">
                                Fee paid
                            </span>
                        )}
                        {fee === 'PART' && (
                            <span className="hidden rounded-full bg-braid/20 px-2.5 py-1 font-label text-[10px] uppercase tracking-[0.12em] sm:inline-flex">
                                Fee part paid
                            </span>
                        )}
                        {fee === 'UNPAID' && (
                            <span className="hidden rounded-full bg-braid/20 px-2.5 py-1 font-label text-[10px] uppercase tracking-[0.12em] sm:inline-flex">
                                Fee unpaid
                            </span>
                        )}
                        <span
                            className={`rounded-full px-2.5 py-1 font-label text-[10px] uppercase tracking-[0.12em] ${statusTag(user.status)}`}
                        >
                            {user.status === 'PENDING_ACTIVATION' ? 'Pending' : user.status}
                        </span>
                    </span>
                    <ChevronRight className="h-5 w-5 shrink-0 text-parade/25 transition-all group-hover:translate-x-0.5 group-hover:text-braid dark:text-white/25" />
                </button>
            </li>
        );
    };

    return (
        <ProtectedRoute allowedRoles={['CHURCH_ADMIN']}>
            <div className="mx-auto max-w-5xl space-y-8 pb-10">
                <div className="flex flex-wrap items-end justify-between gap-6">
                    <div className="flex items-end gap-5">
                        <span className="font-display text-[6.5rem] font-black leading-[0.8] text-braid sm:text-[8rem]">
                            {stats.isLoading ? '–' : everyone}
                        </span>
                        <div className="pb-1.5">
                            <p className="font-label text-[11px] uppercase tracking-[0.24em] text-braid">
                                {currentUser?.churches?.name ?? 'Your church'}
                            </p>
                            <h2 className="mt-1 font-display text-4xl font-black uppercase leading-[0.92] sm:text-5xl">
                                Members
                            </h2>
                        </div>
                    </div>
                    <button
                        onClick={() => setShowRegister(true)}
                        className="inline-flex items-center gap-2 rounded-lg bg-parade px-5 py-3 text-sm font-bold text-white active:scale-[0.97] dark:bg-braid dark:text-ink"
                    >
                        <Plus className="h-4 w-4" />
                        Register members
                    </button>
                </div>

                <InviteAndApprovals pending={pending.data?.users ?? []} />

                <section>
                    <div className="flex flex-wrap items-center justify-between gap-4 border-b-2 border-parade pb-4 dark:border-white/70">
                        <div
                            role="group"
                            aria-label="Filter by role"
                            className="flex gap-1 overflow-x-auto rounded-xl bg-parade/[0.06] p-1 dark:bg-white/[0.06]"
                        >
                            {(
                                [
                                    ['', 'All'],
                                    ['RA', 'RA members'],
                                    ['CHURCH_ADMIN', 'Church admins'],
                                ] as const
                            ).map(([value, label]) => (
                                <button
                                    key={value}
                                    onClick={() => {
                                        setRoleFilter(value);
                                        setPage(1);
                                    }}
                                    aria-pressed={roleFilter === value}
                                    className={`whitespace-nowrap rounded-lg px-4 py-2 text-sm font-bold transition-colors ${
                                        roleFilter === value
                                            ? 'bg-parade text-white dark:bg-braid dark:text-ink'
                                            : 'text-parade/60 hover:text-parade dark:text-white/55 dark:hover:text-white'
                                    }`}
                                >
                                    {label}
                                </button>
                            ))}
                        </div>
                        <div className="relative w-full sm:w-72">
                            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-parade/40 dark:text-white/40" />
                            <input
                                value={search}
                                onChange={(e) => {
                                    setSearch(e.target.value);
                                    setPage(1);
                                }}
                                placeholder="Search name or RA number"
                                aria-label="Search members"
                                className="h-11 w-full pl-10 pr-4 text-sm"
                            />
                        </div>
                    </div>

                    {isLoading ? (
                        <div className="flex justify-center py-20">
                            <Loader2 className="h-8 w-8 animate-spin text-braid" />
                        </div>
                    ) : members.length === 0 ? (
                        <div className="py-16 text-center">
                            <p className="font-display text-4xl font-black uppercase">
                                {debounced || roleFilter ? 'No member matches' : 'No members yet'}
                            </p>
                            <p className="mx-auto mt-2 max-w-sm text-sm text-parade/60 dark:text-white/50">
                                {debounced || roleFilter
                                    ? 'Try a different search or filter.'
                                    : 'Register the first member, or share the self-registration link above.'}
                            </p>
                        </div>
                    ) : (
                        <ul
                            className={`divide-y divide-parade/10 dark:divide-white/10 ${list.isPlaceholderData ? 'opacity-60' : ''}`}
                        >
                            {members.map((user) => (
                                <UserRow key={user.id} user={user} />
                            ))}
                        </ul>
                    )}
                    <Pager page={page} pageSize={PAGE_SIZE} total={total} onPage={setPage} />
                </section>
            </div>

            {selectedUser && (
                <MemberDetailsModal
                    user={selectedUser}
                    onClose={() => {
                        setSelectedUser(null);
                        refreshMembers();
                    }}
                />
            )}

            {showRegister && (
                <RegisterMembersModal
                    churchName={currentUser?.churches?.name ?? 'Your church'}
                    onClose={() => setShowRegister(false)}
                    onRegistered={refreshMembers}
                />
            )}
        </ProtectedRoute>
    );
}
