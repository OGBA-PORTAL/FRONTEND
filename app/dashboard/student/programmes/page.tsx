'use client';

import ProtectedRoute from '@/components/ProtectedRoute';
import ProgrammeTicket from '@/components/ProgrammeTicket';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import api from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import RegisterDialog from '@/components/RegisterDialog';
import { usePayOnline } from '@/lib/payments';
import { Programme, Responses, apiMessage, money } from '@/lib/programmes';
import { useState } from 'react';

const isOver = (p: Programme) =>
    !!(p.endsAt ?? p.startsAt) && new Date((p.endsAt ?? p.startsAt)!).getTime() < Date.now();

export default function MemberProgrammesPage() {
    const { user } = useAuth();
    const qc = useQueryClient();
    const toast = useToast();
    const { data: programmes = [], isLoading } = useQuery<Programme[]>({
        queryKey: ['programmes'],
        queryFn: async () => (await api.get('/programmes')).data.data.programmes,
    });
    const [dialog, setDialog] = useState<{ p: Programme; mode: 'register' | 'edit' } | null>(null);
    const register = useMutation({
        mutationFn: ({ id, responses }: { id: string; responses?: Responses }) =>
            api.post(`/programmes/${id}/register`, { responses: responses ?? {} }),
        onSuccess: (res) => {
            setDialog(null);
            qc.invalidateQueries({ queryKey: ['programmes'] });
            const due = res.data.data.feeDue;
            toast.success(
                'Registered',
                due ? `Pay ${money(due)} to your church admin to confirm your place.` : 'Your pass is ready.',
            );
        },
        onError: (e) => toast.error('Could not register', apiMessage(e, 'Please try again.')),
    });
    const payOnline = usePayOnline();
    const saveDetails = useMutation({
        mutationFn: ({ id, responses }: { id: string; responses: Responses }) =>
            api.patch(`/programmes/${id}/registrations/${user?.id}/responses`, { responses }),
        onSuccess: () => {
            setDialog(null);
            qc.invalidateQueries({ queryKey: ['programmes'] });
            toast.success('Saved', 'Your details are updated.');
        },
        onError: (e) => toast.error('Could not save', apiMessage(e, 'Please try again.')),
    });
    const cancel = useMutation({
        mutationFn: (id: string) => api.delete(`/programmes/${id}/registrations/${user?.id}`),
        onSuccess: () => qc.invalidateQueries({ queryKey: ['programmes'] }),
        onError: (e) => toast.error('Could not cancel', apiMessage(e, 'Please try again.')),
    });

    const passes = programmes.filter((p) => p.myRegistration && !isOver(p));
    const open = programmes.filter((p) => !p.myRegistration && p.status === 'PUBLISHED' && !isOver(p));
    const rest = programmes.filter((p) => !passes.includes(p) && !open.includes(p));

    const section = (title: string, hint: string, list: Programme[]) =>
        list.length === 0 ? null : (
            <section className="space-y-4">
                <div className="flex items-baseline gap-3">
                    <h2 className="text-xs font-semibold tracking-[0.18em] uppercase text-slate-500 dark:text-slate-400">
                        {title}
                    </h2>
                    <span className="text-xs text-slate-400">{hint}</span>
                </div>
                <div className="space-y-5">
                    {list.map((p) => (
                        <ProgrammeTicket
                            key={p.id}
                            p={p}
                            raNumber={user?.raNumber ?? ''}
                            busy={
                                (register.isPending && register.variables?.id === p.id) ||
                                (cancel.isPending && cancel.variables === p.id) ||
                                (payOnline.isPending && payOnline.variables?.id === p.myRegistration?.id)
                            }
                            onPayOnline={() =>
                                p.myRegistration && payOnline.mutate({ kind: 'registrations', id: p.myRegistration.id })
                            }
                            onRegister={() =>
                                (p.formFields?.length ?? 0) > 0
                                    ? setDialog({ p, mode: 'register' })
                                    : register.mutate({ id: p.id })
                            }
                            onEditDetails={() => setDialog({ p, mode: 'edit' })}
                            onCancel={() => cancel.mutate(p.id)}
                        />
                    ))}
                </div>
            </section>
        );

    return (
        <ProtectedRoute allowedRoles={['RA', 'CHURCH_ADMIN']}>
            <div className="max-w-4xl space-y-10">
                <header>
                    <p className="text-xs font-semibold tracking-[0.18em] uppercase text-amber-600 dark:text-amber-400">
                        OGBA Royal Ambassadors
                    </p>
                    <h1 className="text-3xl font-extrabold text-slate-900 dark:text-slate-100 mt-1">Programmes</h1>
                    <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">
                        Register once. Your pass carries your RA number for the gate.
                    </p>
                </header>
                {isLoading ? (
                    <Loader2 className="w-6 h-6 animate-spin text-slate-400" />
                ) : programmes.length === 0 ? (
                    <p className="text-slate-500">No programmes yet. When one opens, it will show up here.</p>
                ) : (
                    <>
                        {section('Your passes', `${passes.length} upcoming`, passes)}
                        {section('Open for registration', `${open.length} available`, open)}
                        {section('Past and closed', '', rest)}
                    </>
                )}
            </div>
            {dialog && (
                <RegisterDialog
                    programme={dialog.p}
                    mode={dialog.mode}
                    initial={dialog.p.myRegistration?.responses}
                    busy={register.isPending || saveDetails.isPending}
                    onClose={() => setDialog(null)}
                    onSubmit={(responses) =>
                        dialog.mode === 'edit'
                            ? saveDetails.mutate({ id: dialog.p.id, responses })
                            : register.mutate({ id: dialog.p.id, responses })
                    }
                />
            )}
        </ProtectedRoute>
    );
}
