'use client';

import Loader from '@/components/Loader';
import { useState } from 'react';
import Link from 'next/link';
import ProtectedRoute from '@/components/ProtectedRoute';
import ProgrammeCard from '@/components/ProgrammeCard';
import ProgrammeFormModal from '@/components/ProgrammeFormModal';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import api from '@/lib/api';
import { useToast } from '@/context/ToastContext';
import { useConfirm } from '@/context/ConfirmContext';
import { Programme, apiMessage } from '@/lib/programmes';
import { PageHead } from '@/components/dashboard/ui';

export default function AdminProgrammesPage() {
    const qc = useQueryClient();
    const toast = useToast();
    const confirm = useConfirm();
    const [editing, setEditing] = useState<Programme | 'new' | null>(null);
    const { data: programmes = [], isLoading } = useQuery<Programme[]>({
        queryKey: ['programmes'],
        queryFn: async () => (await api.get('/programmes')).data.data.programmes,
    });
    const del = useMutation({
        mutationFn: (id: string) => api.delete(`/programmes/${id}`),
        onSuccess: () => qc.invalidateQueries({ queryKey: ['programmes'] }),
        onError: (e) => toast.error('Could not delete', apiMessage(e, 'Cancel it instead.')),
    });

    return (
        <ProtectedRoute allowedRoles={['SYSTEM_ADMIN', 'ASSOCIATION_OFFICER']}>
            <div className="space-y-8">
                <PageHead
                    eyebrow="Events, registration and check-in"
                    title={
                        <>
                            Programmes<span className="text-braid">.</span>
                        </>
                    }
                    action={
                        <button
                            onClick={() => setEditing('new')}
                            className="inline-flex items-center gap-2 rounded-lg bg-parade px-5 py-3 text-sm font-bold text-white active:scale-[0.97] dark:bg-braid dark:text-ink"
                        >
                            <Plus className="h-4 w-4" /> New programme
                        </button>
                    }
                />
                <div className="h-0.5 bg-parade dark:bg-white/70" />
                {isLoading ? (
                    <Loader />
                ) : programmes.length === 0 ? (
                    <div className="py-16 text-center">
                        <p className="font-display text-4xl font-black uppercase">No programmes yet</p>
                        <p className="mt-2 text-sm text-parade/60 dark:text-white/50">
                            Create the first one to open registration.
                        </p>
                    </div>
                ) : (
                    <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                        {programmes.map((p) => (
                            <ProgrammeCard
                                key={p.id}
                                p={p}
                                actions={
                                    <>
                                        <Link
                                            href={`/dashboard/admin/programmes/${p.id}`}
                                            className="rounded-lg bg-parade px-5 py-2.5 text-sm font-bold text-white dark:bg-braid dark:text-ink"
                                        >
                                            Open
                                        </Link>
                                        <button
                                            onClick={() => setEditing(p)}
                                            className="rounded-lg border border-parade/20 px-4 py-2.5 text-sm font-bold hover:bg-parade/5 dark:border-white/20 dark:hover:bg-white/5"
                                        >
                                            Edit
                                        </button>
                                        {!p.registeredCount && (
                                            <button
                                                onClick={async () => {
                                                    if (
                                                        await confirm({
                                                            title: 'Delete this programme?',
                                                            message: `"${p.title}" will be removed for good.`,
                                                            tone: 'danger',
                                                        })
                                                    )
                                                        del.mutate(p.id);
                                                }}
                                                className="rounded-lg px-3 py-2.5 text-sm font-bold text-red-600 hover:bg-red-500/10"
                                            >
                                                Delete
                                            </button>
                                        )}
                                    </>
                                }
                            />
                        ))}
                    </div>
                )}
            </div>
            {editing && (
                <ProgrammeFormModal
                    programme={editing === 'new' ? null : editing}
                    onClose={() => setEditing(null)}
                    onSaved={() => qc.invalidateQueries({ queryKey: ['programmes'] })}
                />
            )}
        </ProtectedRoute>
    );
}
