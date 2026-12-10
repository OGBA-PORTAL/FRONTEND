'use client';

import Link from 'next/link';
import ProtectedRoute from '@/components/ProtectedRoute';
import ProgrammeCard from '@/components/ProgrammeCard';
import { useQuery } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import api from '@/lib/api';
import { Programme } from '@/lib/programmes';

export default function ChurchProgrammesPage() {
    const { data: programmes = [], isLoading } = useQuery<Programme[]>({
        queryKey: ['programmes'],
        queryFn: async () => (await api.get('/programmes')).data.data.programmes,
    });
    return (
        <ProtectedRoute allowedRoles={['CHURCH_ADMIN']}>
            <div className="space-y-6">
                <div>
                    <h1 className="text-3xl font-extrabold text-slate-900 dark:text-slate-100">Programmes</h1>
                    <p className="text-slate-500 text-sm mt-1">
                        Register your church&apos;s members, record payments and check people in.
                    </p>
                </div>
                {isLoading ? (
                    <Loader2 className="w-6 h-6 animate-spin text-slate-400" />
                ) : (
                    <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                        {programmes.map((p) => (
                            <ProgrammeCard
                                key={p.id}
                                p={p}
                                actions={
                                    <Link
                                        href={`/dashboard/church-admin/programmes/${p.id}`}
                                        className="px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold"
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
