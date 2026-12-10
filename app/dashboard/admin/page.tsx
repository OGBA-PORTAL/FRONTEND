'use client';

import ProtectedRoute from '@/components/ProtectedRoute';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'motion/react';
import { BarChart3, BookOpen, Church, Plus, Ticket, Users } from 'lucide-react';
import api from '@/lib/api';
import { DashboardStats } from '@/lib/types';
import { ActionRow, PageHead, Panel, PrimaryLink, Stat, StatSkeleton } from '@/components/dashboard/ui';

interface DashboardData extends DashboardStats {
    totalChurchAdmins?: number;
    totalMembers?: number;
    rankBreakdown?: { id: string; name: string; level: number; count: number }[];
}

export default function AdminDashboardPage() {
    const { data, isLoading } = useQuery<DashboardData>({
        queryKey: ['dashboard-stats'],
        queryFn: async () => {
            const res = await api.get('/results/dashboard/stats');
            return res.data.data;
        },
    });

    const max = Math.max(1, ...(data?.rankBreakdown ?? []).map((r) => r.count));
    const today = new Date().toLocaleDateString('en-NG', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    });

    return (
        <ProtectedRoute allowedRoles={['SYSTEM_ADMIN', 'ASSOCIATION_OFFICER']}>
            <div className="mx-auto max-w-7xl space-y-8">
                <PageHead
                    eyebrow={today}
                    title={
                        <>
                            The association, <span className="text-braid">at a glance.</span>
                        </>
                    }
                    action={
                        <PrimaryLink href="/dashboard/admin/exams/new">
                            <Plus className="h-4 w-4" /> New exam
                        </PrimaryLink>
                    }
                />

                {isLoading ? (
                    <StatSkeleton />
                ) : (
                    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                        <Stat
                            tone="gold"
                            label="Members"
                            value={data?.totalRAs ?? 0}
                            note="Registered ambassadors"
                            icon={Users}
                        />
                        <Stat
                            label="Churches"
                            value={data?.totalChurches ?? 0}
                            note="Active assemblies"
                            icon={Church}
                        />
                        <Stat
                            label="Active exams"
                            value={data?.activeExams ?? 0}
                            note="Published and running"
                            icon={BookOpen}
                        />
                        <Stat
                            label="Exams taken"
                            value={data?.examsTaken ?? 0}
                            note="Total attempts"
                            icon={BarChart3}
                        />
                    </div>
                )}

                <div className="grid gap-6 lg:grid-cols-5">
                    <Panel
                        className="lg:col-span-3"
                        eyebrow="Ranks"
                        title="Members by rank"
                        action={
                            <span className="font-label text-[11px] uppercase tracking-wider text-parade/45 dark:text-white/40">
                                {data?.totalMembers ?? 0} total
                            </span>
                        }
                    >
                        {isLoading ? (
                            <div className="h-56 animate-pulse rounded-xl bg-parade/8 dark:bg-white/5" />
                        ) : (data?.rankBreakdown?.length ?? 0) === 0 ? (
                            <p className="py-10 text-center text-sm text-parade/55 dark:text-white/45">
                                No members have a rank yet.
                            </p>
                        ) : (
                            <ul className="space-y-3">
                                {data!.rankBreakdown!.map((r, i) => (
                                    <li
                                        key={r.id}
                                        className="grid grid-cols-[2.25rem_minmax(0,9rem)_1fr_2rem] items-center gap-3"
                                    >
                                        <span className="font-display text-2xl font-black text-braid tabular-nums">
                                            {String(r.level).padStart(2, '0')}
                                        </span>
                                        <span className="truncate text-sm font-semibold">{r.name}</span>
                                        <span className="h-2.5 overflow-hidden rounded-full bg-parade/8 dark:bg-white/8">
                                            <motion.span
                                                className="block h-full rounded-full bg-gradient-to-r from-braid to-braid-bright"
                                                initial={{ width: 0 }}
                                                animate={{ width: `${(r.count / max) * 100}%` }}
                                                transition={{
                                                    delay: 0.1 + i * 0.05,
                                                    duration: 0.9,
                                                    ease: [0.16, 1, 0.3, 1],
                                                }}
                                            />
                                        </span>
                                        <span className="text-right text-sm font-bold tabular-nums">{r.count}</span>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </Panel>

                    <div className="space-y-6 lg:col-span-2">
                        <Panel eyebrow="People" title="Who is on the portal">
                            <dl className="divide-y divide-parade/10 dark:divide-white/10">
                                {[
                                    ['Regular ambassadors', data?.totalRAs],
                                    ['Church administrators', data?.totalChurchAdmins],
                                    ['Everyone', data?.totalMembers],
                                ].map(([k, v]) => (
                                    <div
                                        key={k as string}
                                        className="flex items-baseline justify-between py-3 first:pt-0 last:pb-0"
                                    >
                                        <dt className="text-sm text-parade/65 dark:text-white/55">{k}</dt>
                                        <dd className="font-display text-3xl font-black tabular-nums">
                                            {(v as number | undefined) ?? 0}
                                        </dd>
                                    </div>
                                ))}
                            </dl>
                        </Panel>

                        <Panel eyebrow="Shortcuts" title="Jump to">
                            <div className="space-y-3">
                                <ActionRow
                                    href="/dashboard/admin/exams/new"
                                    label="Create an exam"
                                    hint="Set questions, rank and date"
                                    icon={BookOpen}
                                />
                                <ActionRow
                                    href="/dashboard/admin/exam-fees"
                                    label="Exam fees"
                                    hint="See who has paid to sit"
                                    icon={Ticket}
                                />
                                <ActionRow
                                    href="/dashboard/admin/users"
                                    label="Manage members"
                                    hint="Register, promote, reset"
                                    icon={Users}
                                />
                            </div>
                        </Panel>
                    </div>
                </div>
            </div>
        </ProtectedRoute>
    );
}
