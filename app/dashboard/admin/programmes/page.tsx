'use client';

import { useState } from 'react';
import Link from 'next/link';
import ProtectedRoute from '@/components/ProtectedRoute';
import ProgrammeCard from '@/components/ProgrammeCard';
import ProgrammeFormModal from '@/components/ProgrammeFormModal';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2, Plus } from 'lucide-react';
import api from '@/lib/api';
import { useToast } from '@/context/ToastContext';
import { Programme, apiMessage } from '@/lib/programmes';

export default function AdminProgrammesPage() {
    const qc = useQueryClient();
    const toast = useToast();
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
            <div className="space-y-6">
                <div className="flex items-end justify-between gap-4">
                    <div>
                        <h1 className="text-3xl font-extrabold text-slate-900 dark:text-slate-100">Programmes</h1>
                        <p className="text-slate-500 text-sm mt-1">
                            Create events, open registration, check people in.
                        </p>
                    </div>
                    <button
                        onClick={() => setEditing('new')}
                        className="px-5 py-2.5 rounded-xl text-white text-sm font-bold flex items-center gap-2"
                        style={{ background: 'linear-gradient(135deg, #1e3a8a, #3b82f6)' }}
                    >
                        <Plus className="w-4 h-4" /> New programme
                    </button>
                </div>
                {isLoading ? (
                    <Loader2 className="w-6 h-6 animate-spin text-slate-400" />
                ) : programmes.length === 0 ? (
                    <p className="text-slate-500">No programmes yet. Create the first one.</p>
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
                                            className="px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold"
                                        >
                                            Open
                                        </Link>
                                        <button
                                            onClick={() => setEditing(p)}
                                            className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm dark:text-slate-200"
                                        >
                                            Edit
                                        </button>
                                        {!p.registeredCount && (
                                            <button
                                                onClick={() => {
                                                    if (confirm(`Delete "${p.title}"?`)) del.mutate(p.id);
                                                }}
                                                className="px-3 py-2 rounded-xl text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20"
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
