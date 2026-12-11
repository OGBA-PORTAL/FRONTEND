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
import { PageHead } from '@/components/dashboard/ui';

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
                    <h2 className="font-display text-3xl font-black uppercase leading-none">{title}</h2>
                    <span className="font-label text-[10px] uppercase tracking-[0.16em] text-parade/55 dark:text-white/45">
                        {hint}
                    </span>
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
                            onPayOnline={(instalment) =>
                                p.myRegistration &&
                                payOnline.mutate({ kind: 'registrations', id: p.myRegistration.id, instalment })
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
                <PageHead
                    eyebrow="Your pass carries your RA number for the gate"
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
                    <div className="py-12 text-center">
                        <p className="font-display text-4xl font-black uppercase">Nothing yet</p>
                        <p className="mt-2 text-sm text-parade/60 dark:text-white/50">
                            When a programme opens, it will show up here.
                        </p>
                    </div>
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
