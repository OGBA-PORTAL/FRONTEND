'use client';

import Link from 'next/link';
import ProtectedRoute from '@/components/ProtectedRoute';
import ProgrammeCard from '@/components/ProgrammeCard';
import { useQuery } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import api from '@/lib/api';
import { Programme } from '@/lib/programmes';
import { PageHead } from '@/components/dashboard/ui';

export default function ChurchProgrammesPage() {
    const { data: programmes = [], isLoading } = useQuery<Programme[]>({
        queryKey: ['programmes'],
        queryFn: async () => (await api.get('/programmes')).data.data.programmes,
    });
    return (
        <ProtectedRoute allowedRoles={['CHURCH_ADMIN']}>
            <div className="space-y-8">
                <PageHead
                    eyebrow="Register members, record payments, check in"
                    title={
                        <>
                            Programmes<span className="text-braid">.</span>
                        </>
                    }
                />
                <div className="h-0.5 bg-parade dark:bg-white/70" />
                {isLoading ? (
                    <Loader2 className="h-6 w-6 animate-spin text-braid" />
                ) : programmes.length === 0 ? (
                    <div className="py-16 text-center">
                        <p className="font-display text-4xl font-black uppercase">Nothing scheduled</p>
                        <p className="mt-2 text-sm text-parade/60 dark:text-white/50">
                            New programmes appear here when the association publishes them.
                        </p>
                    </div>
                ) : (
                    <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                        {programmes.map((p) => (
                            <ProgrammeCard
                                key={p.id}
                                p={p}
                                actions={
                                    <Link
                                        href={`/dashboard/church-admin/programmes/${p.id}`}
                                        className="rounded-lg bg-parade px-5 py-2.5 text-sm font-bold text-white dark:bg-braid dark:text-ink"
                                    >
                                        Manage
                                    </Link>
                                }
                            />
                        ))}
                    </div>
                )}
            </div>
        </ProtectedRoute>
    );
}
