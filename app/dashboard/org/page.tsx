'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, BarChart3, BookOpen, Loader2, Users } from 'lucide-react';
import ProtectedRoute from '@/components/ProtectedRoute';
import { PageHead } from '@/components/dashboard/ui';
import { useAuth } from '@/context/AuthContext';
import api from '@/lib/api';
import { Exam } from '@/lib/types';

/** An organisation admin's landing page: what is live and where the results are. */
export default function OrgOverviewPage() {
    const { user } = useAuth();
    const exams = useQuery<Exam[]>({
        queryKey: ['admin-exams'],
        queryFn: async () => (await api.get('/exams')).data.data.exams,
    });
    const results = useQuery<unknown[]>({
        queryKey: ['org-results'],
        queryFn: async () => (await api.get('/results')).data.data.results,
    });
    const list = exams.data ?? [];
    const tiles = [
        { label: 'Exams', value: list.length },
        { label: 'Live now', value: list.filter((e) => e.status === 'PUBLISHED').length },
        { label: 'Sittings marked', value: results.data?.length ?? 0 },
    ];
    return (
        <ProtectedRoute allowedRoles={['ORG_ADMIN']}>
            <div className="mx-auto max-w-5xl space-y-8">
                <PageHead eyebrow="Organisation portal" title={<>Welcome, {user?.firstName}.</>} />
                {exams.isLoading ? (
                    <Loader2 className="h-5 w-5 animate-spin text-braid" />
                ) : (
                    <dl className="grid grid-cols-3 divide-x divide-parade/10 overflow-hidden rounded-2xl border border-parade/12 bg-white dark:divide-white/10 dark:border-white/10 dark:bg-white/[0.04]">
                        {tiles.map((t) => (
                            <div key={t.label} className="px-4 py-5 sm:px-6">
                                <dt className="font-label text-[10px] uppercase tracking-[0.18em] text-parade/50 dark:text-white/45">
                                    {t.label}
                                </dt>
                                <dd className="mt-1 font-display text-4xl font-extrabold leading-none sm:text-5xl">
                                    {t.value}
                                </dd>
                            </div>
                        ))}
                    </dl>
                )}
                <div className="grid gap-4 sm:grid-cols-2">
                    {[
                        {
                            href: '/dashboard/org/exams',
                            icon: BookOpen,
                            title: 'Exams',
                            hint: 'Build, publish and pause your exams',
                        },
                        {
                            href: '/dashboard/org/results',
                            icon: BarChart3,
                            title: 'Results',
                            hint: 'See how your candidates did',
                        },
                    ].map((c) => (
                        <Link
                            key={c.href}
                            href={c.href}
                            className="group flex items-center gap-4 rounded-2xl border border-parade/12 bg-white p-5 transition-colors hover:border-braid dark:border-white/10 dark:bg-white/[0.04]"
                        >
                            <c.icon className="h-6 w-6 text-braid" aria-hidden />
                            <span className="flex-1">
                                <span className="block font-display text-2xl font-extrabold uppercase leading-none">
                                    {c.title}
                                </span>
                                <span className="mt-1 block text-sm text-parade/60 dark:text-white/50">{c.hint}</span>
                            </span>
                            <ArrowRight className="h-5 w-5 text-parade/30 transition-transform group-hover:translate-x-1 dark:text-white/30" />
                        </Link>
                    ))}
                </div>
            </div>
        </ProtectedRoute>
    );
}
