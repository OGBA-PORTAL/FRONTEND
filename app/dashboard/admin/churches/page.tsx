'use client';

import ProtectedRoute from '@/components/ProtectedRoute';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import Pager from '@/components/Pager';
import { PAGE_SIZE, useMemberPage } from '@/lib/members';
import { Church } from '@/lib/types';
import { useState } from 'react';
import { Church as ChurchIcon, Search, Users, MapPin, Hash, Loader2, X, Award, Shield } from 'lucide-react';

function ChurchMembersList({ churchId }: { churchId: string }) {
    const [page, setPage] = useState(1);
    const { data, isLoading } = useMemberPage({ churchId }, page);
    const churchMembers = data?.users ?? [];

    if (isLoading)
        return (
            <div className="py-8 flex justify-center">
                <Loader2 className="w-6 h-6 animate-spin text-blue-500" />
            </div>
        );

    if (churchMembers.length === 0) {
        return (
            <div className="text-center py-8 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-dashed border-slate-200 dark:border-slate-700">
                <Users className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
                <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
                    No members registered in this church yet
                </p>
            </div>
        );
    }

    return (
        <div className="space-y-2">
            {churchMembers.map((member) => (
                <div
                    key={member.id}
                    className="flex items-center gap-3 p-3 rounded-xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 transition-colors hover:border-blue-200 dark:hover:border-blue-800/50"
                >
                    <div
                        className="w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm text-white flex-shrink-0"
                        style={{
                            background:
                                member.role === 'CHURCH_ADMIN'
                                    ? 'linear-gradient(135deg, #10b981, #059669)'
                                    : 'linear-gradient(135deg, #3b82f6, #2563eb)',
                        }}
                    >
                        {member.firstName?.[0]}
                        {member.lastName?.[0]}
                    </div>
                    <div className="flex-1 min-w-0">
                        <p className="font-semibold text-sm text-slate-800 dark:text-slate-200 truncate">
                            {member.firstName} {member.lastName}
                        </p>
                        <div className="flex items-center gap-2 mt-0.5 text-xs text-slate-500 dark:text-slate-400 flex-wrap">
                            <span>{member.raNumber}</span>
                            {member.role === 'CHURCH_ADMIN' ? (
                                <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium">
                                    <Shield className="w-3 h-3" />
                                    Admin
                                </span>
                            ) : (
                                member.ranks && (
                                    <span className="flex items-center gap-1 text-amber-600 dark:text-amber-500 font-medium">
                                        <Award className="w-3 h-3" />
                                        {member.ranks.name}
                                    </span>
                                )
                            )}
                        </div>
                    </div>
                    <div
                        className={`px-2 py-1 flex-shrink-0 text-[10px] font-bold rounded uppercase tracking-wider ${
                            member.status === 'ACTIVE'
                                ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
                                : member.status === 'SUSPENDED'
                                  ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
                                  : 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400'
                        }`}
                    >
                        {member.status}
                    </div>
                </div>
            ))}
            <Pager page={page} pageSize={PAGE_SIZE} total={data?.total ?? 0} onPage={setPage} />
        </div>
    );
}

export default function AdminChurchesPage() {
    const [search, setSearch] = useState('');
    const [selected, setSelected] = useState<Church | null>(null);

    const { data: churches = [], isLoading } = useQuery<Church[]>({
        queryKey: ['churches'],
        queryFn: async () => {
            const res = await api.get('/churches');
            return res.data.data.churches;
        },
    });

    const filtered = churches.filter(
        (c) =>
            search === '' ||
            c.name.toLowerCase().includes(search.toLowerCase()) ||
            c.code.toLowerCase().includes(search.toLowerCase()),
    );

    return (
        <ProtectedRoute allowedRoles={['SYSTEM_ADMIN', 'ASSOCIATION_OFFICER']}>
            <div className="space-y-5 max-w-7xl mx-auto">
                {/* Header */}
                <div>
                    <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-200">Churches</h1>
                    <p className="text-slate-400 dark:text-slate-500 text-sm mt-0.5">
                        {churches.length} registered assemblies
                    </p>
                </div>

                {/* Search */}
                <div
                    className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-100 dark:border-slate-800 transition-colors"
                    style={{ boxShadow: '0 2px 12px rgba(0,0,0,0.06)' }}
                >
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                        <input
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search by church name or code..."
                            className="w-full pl-9 pr-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400 dark:text-slate-200 dark:placeholder-slate-500 transition-all"
                        />
                    </div>
                </div>

                {/* Grid */}
                {isLoading ? (
                    <div className="flex items-center justify-center py-20">
                        <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
                    </div>
                ) : filtered.length === 0 ? (
                    <div className="bg-white dark:bg-slate-900 rounded-2xl p-16 text-center border border-slate-100 dark:border-slate-800 transition-colors">
                        <ChurchIcon className="w-12 h-12 text-slate-200 dark:text-slate-700 mx-auto mb-3" />
                        <p className="text-slate-500 dark:text-slate-400 font-medium">No churches found</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                        {filtered.map((church) => (
                            <button
                                key={church.id}
                                onClick={() => setSelected(church)}
                                className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 p-5 text-left hover:shadow-md hover:border-blue-200 dark:hover:border-blue-800 transition-all group"
                                style={{ boxShadow: '0 2px 12px rgba(0,0,0,0.06)' }}
                            >
                                {/* Icon */}
                                <div
                                    className="w-12 h-12 rounded-2xl flex items-center justify-center mb-4 transition-colors"
                                    style={{ background: 'linear-gradient(135deg, #eff6ff, #dbeafe)' }}
                                >
                                    <ChurchIcon className="w-6 h-6 text-blue-600" />
                                </div>
                                <h3 className="font-bold text-slate-800 dark:text-slate-200 text-sm leading-snug mb-1 group-hover:text-blue-700 dark:group-hover:text-blue-400 transition-colors">
                                    {church.name}
                                </h3>
                                <div className="flex items-center gap-1.5 text-xs text-slate-400 dark:text-slate-500 mb-3">
                                    <Hash className="w-3 h-3" />
                                    <span className="font-mono">{church.code}</span>
                                </div>
                                {church.address && (
                                    <div className="flex items-start gap-1.5 text-xs text-slate-400 dark:text-slate-500">
                                        <MapPin className="w-3 h-3 mt-0.5 flex-shrink-0" />
                                        <span className="line-clamp-2">{church.address}</span>
                                    </div>
                                )}
                                <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                                    <Users className="w-3.5 h-3.5 text-blue-400" />
                                    <span>View members</span>
                                </div>
                            </button>
                        ))}
                    </div>
                )}
            </div>

            {/* Church Detail Modal */}
            {selected && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col transition-colors">
                        <div className="flex items-center justify-between p-6 border-b border-slate-100 dark:border-slate-800 flex-shrink-0">
                            <div className="flex items-center gap-4">
                                <div
                                    className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0"
                                    style={{ background: 'linear-gradient(135deg, #1e3a8a, #3b82f6)' }}
                                >
                                    <ChurchIcon className="w-6 h-6 text-white" />
                                </div>
                                <div>
                                    <h2 className="text-xl font-bold text-slate-800 dark:text-slate-200 leading-snug">
                                        {selected.name}
                                    </h2>
                                    <div className="flex items-center gap-3 mt-1">
                                        <p className="text-slate-500 dark:text-slate-400 text-sm font-mono flex items-center gap-1">
                                            <Hash className="w-3.5 h-3.5" />
                                            {selected.code}
                                        </p>
                                        <p className="text-blue-500 text-sm font-medium flex items-center gap-1">
                                            <Users className="w-3.5 h-3.5" />
                                            Members below
                                        </p>
                                    </div>
                                </div>
                            </div>
                            <button
                                onClick={() => setSelected(null)}
                                className="w-8 h-8 flex items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                            >
                                <X className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                            </button>
                        </div>

                        <div className="flex-1 overflow-y-auto p-6 space-y-6">
                            {/* Church Info */}
                            <div className="bg-slate-50 dark:bg-slate-800/50 rounded-2xl p-4 border border-slate-100 dark:border-slate-800 grid gap-3 sm:grid-cols-2">
                                {[
                                    { label: 'Address', value: selected.address ?? 'Not provided' },
                                    { label: 'Phone', value: selected.phone ?? 'Not provided' },
                                    { label: 'Email', value: selected.email ?? 'Not provided' },
                                ].map(({ label, value }) => (
                                    <div key={label}>
                                        <p className="text-xs text-slate-400 dark:text-slate-500 mb-0.5">{label}</p>
                                        <p className="text-sm font-medium text-slate-700 dark:text-slate-300 truncate">
                                            {value}
                                        </p>
                                    </div>
                                ))}
                            </div>

                            {/* Members List */}
                            <div>
                                <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200 mb-4 flex items-center gap-2">
                                    <Users className="w-4 h-4 text-blue-500" />
                                    Church Members
                                </h3>

                                <ChurchMembersList churchId={selected.id} />
                            </div>
                        </div>

                        <div className="p-6 border-t border-slate-100 dark:border-slate-800 flex-shrink-0">
                            <button
                                onClick={() => setSelected(null)}
                                className="w-full py-3 rounded-xl border-2 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-sm font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                            >
                                Close Window
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </ProtectedRoute>
    );
}
