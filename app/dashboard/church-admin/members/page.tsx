'use client';

import ProtectedRoute from '@/components/ProtectedRoute';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Users, Plus, Loader2, Search, Award, CheckCircle, ChevronRight, AlertCircle } from 'lucide-react';
import Pager from '@/components/Pager';
import { PAGE_SIZE, useDebounced, useMemberPage, useMemberStats } from '@/lib/members';
import { User } from '@/lib/types';
import MemberDetailsModal from '@/components/MemberDetailsModal';
import InviteAndApprovals from '@/components/InviteAndApprovals';
import RegisterMembersModal from '@/components/RegisterMembersModal';
import { useAuth } from '@/context/AuthContext';
import { useFeeStatuses } from '@/lib/examFees';

const roleColors: Record<string, string> = {
    RA: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
    CHURCH_ADMIN: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
};

const statusColors: Record<string, string> = {
    ACTIVE: 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400',
    SUSPENDED: 'bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400',
    PENDING_ACTIVATION: 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400',
};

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

    const UserRow = ({ user }: { user: User }) => (
        <div
            onClick={() => setSelectedUser(user)}
            className="flex items-center justify-between p-4 bg-white dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer transition-colors group"
        >
            <div className="flex items-center gap-4">
                <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center text-white text-sm font-bold flex-shrink-0 shadow-sm"
                    style={{ background: 'linear-gradient(135deg, #0b1b4a, #1f3a8a)' }}
                >
                    {user.firstName[0]}
                    {user.lastName[0]}
                </div>
                <div>
                    <h4 className="text-sm font-bold text-slate-800 dark:text-slate-100 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                        {user.firstName} {user.lastName}
                    </h4>
                    <div className="flex items-center gap-3 text-xs text-slate-500 mt-1 font-medium">
                        <span className="font-mono">{user.raNumber}</span>
                        {user.ranks && (
                            <>
                                <span className="hidden sm:inline">&bull;</span>
                                <span className="hidden sm:inline text-amber-600 dark:text-amber-500 flex items-center gap-1">
                                    <Award className="w-3 h-3" /> {user.ranks.name}
                                </span>
                            </>
                        )}
                    </div>
                </div>
            </div>
            <div className="flex items-center gap-4">
                <span
                    className={`hidden md:inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-semibold ${roleColors[user.role]}`}
                >
                    {user.role === 'CHURCH_ADMIN' ? 'Church Admin' : 'RA Member'}
                </span>
                {feeStatus[user.id] === 'PAID' && (
                    <span className="hidden sm:inline-flex px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300">
                        Exam fee paid
                    </span>
                )}
                {feeStatus[user.id] === 'UNPAID' && (
                    <span className="hidden sm:inline-flex px-2.5 py-1 rounded-lg text-xs font-semibold bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300">
                        Fee unpaid
                    </span>
                )}
                <span
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold ${statusColors[user.status]}`}
                >
                    {user.status === 'ACTIVE' ? (
                        <CheckCircle className="w-3 h-3" />
                    ) : (
                        <AlertCircle className="w-3 h-3" />
                    )}
                    <span className="hidden sm:inline">{user.status}</span>
                </span>
                <ChevronRight className="w-5 h-5 text-slate-300 dark:text-slate-600 group-hover:text-blue-500 dark:group-hover:text-blue-400 transition-colors" />
            </div>
        </div>
    );

    return (
        <ProtectedRoute allowedRoles={['CHURCH_ADMIN']}>
            <div className="space-y-6 max-w-7xl mx-auto pb-10">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                    <div>
                        <h1 className="text-3xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight">
                            Church Members
                        </h1>
                        <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">
                            Manage all {everyone} registered members in your church.
                        </p>
                    </div>
                    <div className="flex items-center gap-3 relative">
                        <button
                            onClick={() => setShowRegister(true)}
                            className="flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-white text-sm font-bold transition-all hover:opacity-90 active:scale-95 shadow-lg shadow-blue-500/25 sm:w-auto w-full"
                            style={{ background: 'linear-gradient(135deg, #0b1b4a, #1f3a8a)' }}
                        >
                            <Plus className="w-4 h-4" />
                            Register Member
                        </button>
                    </div>
                </div>

                <InviteAndApprovals pending={pending.data?.users ?? []} />

                {/* Main Content Area */}
                <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-sm border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col min-h-[600px]">
                    {/* Search & filter */}
                    <div className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30">
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-4">
                            <div
                                role="group"
                                aria-label="Filter by role"
                                className="flex bg-slate-100 dark:bg-slate-800 p-1.5 rounded-xl self-start w-full md:w-auto overflow-x-auto"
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
                                        className={`px-4 py-2 rounded-lg text-sm font-bold transition-all whitespace-nowrap ${roleFilter === value ? 'bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-100 shadow-sm' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'}`}
                                    >
                                        {label}
                                    </button>
                                ))}
                            </div>
                            <div className="relative w-full md:w-72 flex-shrink-0">
                                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                                <input
                                    value={search}
                                    onChange={(e) => {
                                        setSearch(e.target.value);
                                        setPage(1);
                                    }}
                                    placeholder="Search by name, RA#..."
                                    aria-label="Search members"
                                    className="w-full pl-10 pr-4 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-blue-500/30 dark:text-slate-200 transition-all shadow-sm"
                                />
                            </div>
                        </div>
                    </div>

                    <div className="flex-1 bg-slate-50/30 dark:bg-slate-900 overflow-y-auto">
                        {isLoading ? (
                            <div className="h-full flex flex-col items-center justify-center p-12">
                                <Loader2 className="w-8 h-8 animate-spin text-blue-500 mb-4" />
                                <p className="text-slate-500 font-medium">Loading members...</p>
                            </div>
                        ) : members.length === 0 ? (
                            <div className="h-full flex flex-col items-center justify-center p-12 text-center">
                                <Users className="w-16 h-16 text-slate-200 dark:text-slate-800 mb-4" />
                                <h3 className="text-lg font-bold text-slate-700 dark:text-slate-300">
                                    {debounced || roleFilter ? 'No members match' : 'No Members Found'}
                                </h3>
                                <p className="text-slate-500 dark:text-slate-400 mt-1 max-w-sm">
                                    {debounced || roleFilter
                                        ? 'Try a different search or filter.'
                                        : 'There are no members registered in your church yet. Start by registering the first user.'}
                                </p>
                            </div>
                        ) : (
                            <div
                                className={`divide-y divide-slate-100 dark:divide-slate-800 ${list.isPlaceholderData ? 'opacity-60' : ''}`}
                            >
                                {members.map((user) => (
                                    <UserRow key={user.id} user={user} />
                                ))}
                            </div>
                        )}
                    </div>
                    <Pager page={page} pageSize={PAGE_SIZE} total={total} onPage={setPage} />
                </div>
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
