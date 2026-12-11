'use client';

import ProtectedRoute from '@/components/ProtectedRoute';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import Pager from '@/components/Pager';
import { PAGE_SIZE, useMemberPage } from '@/lib/members';
import { Church } from '@/lib/types';
import { useState } from 'react';
import { Search, MapPin, Loader2, X, ArrowUpRight } from 'lucide-react';

function ChurchMembersList({ churchId }: { churchId: string }) {
    const [page, setPage] = useState(1);
    const { data, isLoading } = useMemberPage({ churchId }, page);
    const churchMembers = data?.users ?? [];

    if (isLoading)
        return (
            <div className="flex justify-center py-10">
                <Loader2 className="h-6 w-6 animate-spin text-braid" />
            </div>
        );

    if (churchMembers.length === 0)
        return (
            <p className="py-10 text-center text-sm text-parade/60 dark:text-white/50">
                No members registered in this church yet.
            </p>
        );

    return (
        <div>
            <ul className="divide-y divide-parade/10 dark:divide-white/10">
                {churchMembers.map((member) => (
                    <li key={member.id} className="flex items-center gap-4 py-3.5">
                        <span className="w-9 text-center font-display text-3xl font-black leading-none text-braid">
                            {member.role === 'CHURCH_ADMIN'
                                ? '★'
                                : member.ranks?.level != null
                                  ? String(member.ranks.level).padStart(2, '0')
                                  : '–'}
                        </span>
                        <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold">
                                {member.firstName} {member.lastName}
                            </p>
                            <p className="truncate font-label text-[10px] uppercase tracking-[0.14em] text-parade/55 dark:text-white/45">
                                {member.raNumber} ·{' '}
                                {member.role === 'CHURCH_ADMIN'
                                    ? 'Church admin'
                                    : (member.ranks?.name ?? 'No rank yet')}
                            </p>
                        </div>
                        <span
                            className={`rounded-full px-2.5 py-1 font-label text-[10px] uppercase tracking-[0.14em] ${
                                member.status === 'ACTIVE'
                                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                                    : member.status === 'SUSPENDED'
                                      ? 'bg-red-500/15 text-red-700 dark:text-red-400'
                                      : 'bg-braid/20 text-parade dark:text-braid-bright'
                            }`}
                        >
                            {member.status}
                        </span>
                    </li>
                ))}
            </ul>
            <Pager page={page} pageSize={PAGE_SIZE} total={data?.total ?? 0} onPage={setPage} />
        </div>
    );
}

export default function AdminChurchesPage() {
    const [search, setSearch] = useState('');
    const [selected, setSelected] = useState<Church | null>(null);

    const { data: churches = [], isLoading } = useQuery<Church[]>({
        queryKey: ['churches'],
        queryFn: async () => (await api.get('/churches')).data.data.churches,
    });

    const filtered = churches.filter(
        (c) =>
            search === '' ||
            c.name.toLowerCase().includes(search.toLowerCase()) ||
            c.code.toLowerCase().includes(search.toLowerCase()),
    );

    return (
        <ProtectedRoute allowedRoles={['SYSTEM_ADMIN', 'ASSOCIATION_OFFICER']}>
            <div className="mx-auto max-w-6xl space-y-8">
                <div className="flex flex-wrap items-end justify-between gap-6">
                    <div className="flex items-end gap-5">
                        <span className="font-display text-[7rem] font-black leading-[0.8] text-braid sm:text-[9rem]">
                            {isLoading ? '–' : churches.length}
                        </span>
                        <div className="pb-2">
                            <p className="font-label text-[11px] uppercase tracking-[0.24em] text-braid">Registered</p>
                            <h2 className="mt-1 font-display text-4xl font-black uppercase leading-[0.92] sm:text-5xl">
                                Assemblies
                            </h2>
                        </div>
                    </div>
                    <div className="relative w-full sm:w-80">
                        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-parade/40 dark:text-white/40" />
                        <input
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search name or code"
                            aria-label="Search churches"
                            className="h-12 w-full pl-10 pr-4 text-sm"
                        />
                    </div>
                </div>
                <div className="h-0.5 bg-parade dark:bg-white/70" />

                {isLoading ? (
                    <div className="flex justify-center py-20">
                        <Loader2 className="h-8 w-8 animate-spin text-braid" />
                    </div>
                ) : filtered.length === 0 ? (
                    <div className="py-16 text-center">
                        <p className="font-display text-4xl font-black uppercase">No church found</p>
                        <p className="mt-2 text-sm text-parade/60 dark:text-white/50">Try another name or code.</p>
                    </div>
                ) : (
                    <ul className="divide-y divide-parade/10 dark:divide-white/10">
                        {filtered.map((church) => (
                            <li key={church.id}>
                                <button
                                    onClick={() => setSelected(church)}
                                    className="group flex w-full items-center gap-4 py-5 text-left sm:gap-8"
                                >
                                    <span className="w-24 shrink-0 font-display text-3xl font-black uppercase leading-none text-parade/35 transition-colors group-hover:text-braid dark:text-white/30 sm:w-32 sm:text-4xl">
                                        {church.code}
                                    </span>
                                    <span className="min-w-0 flex-1">
                                        <span className="block truncate font-display text-2xl font-extrabold uppercase leading-tight sm:text-3xl">
                                            {church.name}
                                        </span>
                                        {church.address && (
                                            <span className="mt-1 flex items-center gap-1.5 truncate text-sm text-parade/55 dark:text-white/45">
                                                <MapPin className="h-3.5 w-3.5 shrink-0" />
                                                {church.address}
                                            </span>
                                        )}
                                    </span>
                                    <ArrowUpRight className="h-5 w-5 shrink-0 text-parade/30 transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-braid dark:text-white/30" />
                                </button>
                            </li>
                        ))}
                    </ul>
                )}
            </div>

            {selected && (
                <div className="dash-theme font-body fixed inset-0 z-50 flex justify-end bg-ink/70 backdrop-blur-sm animate-in fade-in duration-200">
                    <div className="absolute inset-0" onClick={() => setSelected(null)} />
                    <aside className="relative flex h-full w-full max-w-xl flex-col bg-chalk text-parade shadow-2xl animate-in slide-in-from-right duration-300 dark:bg-[#07102b] dark:text-slate-200">
                        <div className="flex items-start justify-between bg-parade px-6 py-5 text-white">
                            <div className="min-w-0">
                                <p className="font-label text-[11px] uppercase tracking-[0.24em] text-braid">
                                    Church · {selected.code}
                                </p>
                                <h2 className="mt-1 font-display text-4xl font-black uppercase leading-[0.9]">
                                    {selected.name}
                                </h2>
                            </div>
                            <button
                                onClick={() => setSelected(null)}
                                aria-label="Close"
                                className="rounded-lg p-2 hover:bg-white/10"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>
                        <div className="flex-1 space-y-8 overflow-y-auto px-6 py-7">
                            <dl className="divide-y divide-parade/10 dark:divide-white/10">
                                {[
                                    { label: 'Address', value: selected.address },
                                    { label: 'Phone', value: selected.phone },
                                    { label: 'Email', value: selected.email },
                                ].map(({ label, value }) => (
                                    <div key={label} className="flex justify-between gap-6 py-3">
                                        <dt className="font-label text-[11px] uppercase tracking-[0.18em] text-parade/55 dark:text-white/50">
                                            {label}
                                        </dt>
                                        <dd className="min-w-0 break-words text-right text-sm font-semibold">
                                            {value ?? (
                                                <span className="font-normal text-parade/40 dark:text-white/35">
                                                    Not provided
                                                </span>
                                            )}
                                        </dd>
                                    </div>
                                ))}
                            </dl>
                            <section>
                                <h3 className="border-b-2 border-parade pb-3 font-display text-2xl font-black uppercase leading-none dark:border-white/70">
                                    Members
                                </h3>
                                <ChurchMembersList churchId={selected.id} />
                            </section>
                        </div>
                    </aside>
                </div>
            )}
        </ProtectedRoute>
    );
}
