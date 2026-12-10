'use client';

import ProtectedRoute from '@/components/ProtectedRoute';
import ProgrammeCard from '@/components/ProgrammeCard';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle, Loader2 } from 'lucide-react';
import api from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { Programme, apiMessage, isPaidProgramme, money } from '@/lib/programmes';

export default function MemberProgrammesPage() {
    const { user } = useAuth();
    const qc = useQueryClient();
    const toast = useToast();
    const { data: programmes = [], isLoading } = useQuery<Programme[]>({
        queryKey: ['programmes'],
        queryFn: async () => (await api.get('/programmes')).data.data.programmes,
    });
    const register = useMutation({
        mutationFn: (id: string) => api.post(`/programmes/${id}/register`, {}),
        onSuccess: (res) => {
            qc.invalidateQueries({ queryKey: ['programmes'] });
            const due = res.data.data.feeDue;
            toast.success('Registered', due ? `Pay ${money(due)} to your church admin to confirm your place.` : 'You are registered.');
        },
        onError: (e) => toast.error('Could not register', apiMessage(e, 'Please try again.')),
    });
    const cancel = useMutation({
        mutationFn: ({ id, userId }: { id: string; userId: string }) => api.delete(`/programmes/${id}/registrations/${userId}`),
        onSuccess: () => qc.invalidateQueries({ queryKey: ['programmes'] }),
        onError: (e) => toast.error('Could not cancel', apiMessage(e, 'Please try again.')),
    });
    const meId = user?.id ?? '';

    return (
        <ProtectedRoute allowedRoles={['RA', 'CHURCH_ADMIN']}>
            <div className="space-y-6">
                <div>
                    <h1 className="text-3xl font-extrabold text-slate-900 dark:text-slate-100">Programmes</h1>
                    <p className="text-slate-500 text-sm mt-1">Camps, hiking, dues and other association events.</p>
                </div>
                {isLoading ? (
                    <Loader2 className="w-6 h-6 animate-spin text-slate-400" />
                ) : programmes.length === 0 ? (
                    <p className="text-slate-500">No programmes yet. Check back soon.</p>
                ) : (
                    <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                        {programmes.map((p) => (
                            <ProgrammeCard
                                key={p.id}
                                p={p}
                                actions={
                                    p.myRegistration ? (
                                        <div className="flex items-center gap-2 text-sm">
                                            <span className="flex items-center gap-1 text-emerald-600 font-semibold"><CheckCircle className="w-4 h-4" /> Registered</span>
                                            {isPaidProgramme(p) && <span className={p.myRegistration.paymentStatus === 'PAID' ? 'text-emerald-600' : 'text-amber-600'}>{p.myRegistration.paymentStatus === 'PAID' ? 'Paid' : 'Payment pending'}</span>}
                                            {p.myRegistration.checkedIn && <span className="text-blue-600">Attended</span>}
                                            {!p.myRegistration.checkedIn && p.myRegistration.paymentStatus !== 'PAID' && meId && (
                                                <button onClick={() => cancel.mutate({ id: p.id, userId: meId })} className="text-red-600 hover:underline ml-2">Cancel</button>
                                            )}
                                        </div>
                                    ) : p.status === 'PUBLISHED' ? (
                                        <button onClick={() => register.mutate(p.id)} disabled={register.isPending} className="px-4 py-2 rounded-xl text-white text-sm font-semibold disabled:opacity-60" style={{ background: 'linear-gradient(135deg, #1e3a8a, #3b82f6)' }}>
                                            Register{isPaidProgramme(p) ? ` · ${money(p.fee!)}` : ''}
                                        </button>
                                    ) : null
                                }
                            />
                        ))}
                    </div>
                )}
            </div>
        </ProtectedRoute>
    );
}
