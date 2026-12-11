'use client';

import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import ProtectedRoute from '@/components/ProtectedRoute';
import { PageHead } from '@/components/dashboard/ui';
import { useAuth } from '@/context/AuthContext';

export default function AdminSettingsPage() {
    const { user } = useAuth();

    return (
        <ProtectedRoute allowedRoles={['SYSTEM_ADMIN', 'ASSOCIATION_OFFICER']}>
            <div className="mx-auto max-w-4xl space-y-10">
                <PageHead
                    eyebrow="Portal and account"
                    title={
                        <>
                            Settings<span className="text-braid">.</span>
                        </>
                    }
                />

                <section className="grid gap-6 border-t-2 border-parade pt-6 dark:border-white/70 lg:grid-cols-[14rem_1fr] lg:gap-10">
                    <h3 className="font-display text-3xl font-black uppercase leading-none">This portal</h3>
                    <dl className="divide-y divide-parade/10 dark:divide-white/10">
                        {[
                            { label: 'Portal', value: 'OGBA Royal Ambassadors Portal' },
                            { label: 'Your role', value: user?.role?.replace(/_/g, ' ').toLowerCase() ?? '—' },
                            { label: 'Your RA number', value: user?.raNumber ?? '—' },
                        ].map(({ label, value }) => (
                            <div
                                key={label}
                                className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 py-3.5"
                            >
                                <dt className="font-label text-[11px] uppercase tracking-[0.18em] text-parade/55 dark:text-white/50">
                                    {label}
                                </dt>
                                <dd className="break-all text-sm font-semibold capitalize">{value}</dd>
                            </div>
                        ))}
                    </dl>
                </section>

                <section className="grid gap-6 border-t-2 border-parade pt-6 dark:border-white/70 lg:grid-cols-[14rem_1fr] lg:gap-10">
                    <h3 className="font-display text-3xl font-black uppercase leading-none">Your account</h3>
                    <ul className="divide-y divide-parade/10 dark:divide-white/10">
                        {[
                            {
                                href: '/dashboard/admin/profile',
                                title: 'Name and appearance',
                                text: 'Change how your name shows and pick light or dark.',
                            },
                            {
                                href: '/dashboard/admin/profile#password',
                                title: 'Password',
                                text: 'Choose a new password for signing in.',
                            },
                        ].map((l) => (
                            <li key={l.title}>
                                <Link href={l.href} className="group flex items-center justify-between gap-4 py-4">
                                    <span>
                                        <span className="block font-display text-2xl font-extrabold uppercase leading-tight">
                                            {l.title}
                                        </span>
                                        <span className="mt-0.5 block text-sm text-parade/60 dark:text-white/50">
                                            {l.text}
                                        </span>
                                    </span>
                                    <ArrowUpRight className="h-5 w-5 shrink-0 text-parade/30 transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-braid dark:text-white/30" />
                                </Link>
                            </li>
                        ))}
                    </ul>
                </section>
            </div>
        </ProtectedRoute>
    );
}
