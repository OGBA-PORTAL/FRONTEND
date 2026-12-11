'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Check, Copy, Link2, Loader2, RefreshCw, UserCheck, X } from 'lucide-react';
import api from '@/lib/api';
import { useToast } from '@/context/ToastContext';
import { User } from '@/lib/types';

/** Invite link for adults to self-register, plus the queue of people waiting for approval. */
export default function InviteAndApprovals({ pending }: { pending: User[] }) {
    const qc = useQueryClient();
    const toast = useToast();

    const { data: token, isLoading } = useQuery<string | null>({
        queryKey: ['church-invite'],
        queryFn: async () => (await api.get('/invites/mine')).data.data.token,
    });
    const link = token ? `${typeof window !== 'undefined' ? window.location.origin : ''}/join/${token}` : null;

    const rotate = useMutation({
        mutationFn: () => api.post('/invites/mine'),
        onSuccess: () => qc.invalidateQueries({ queryKey: ['church-invite'] }),
        onError: () => toast.error('Failed', 'Could not create the link.'),
    });
    const revoke = useMutation({
        mutationFn: () => api.delete('/invites/mine'),
        onSuccess: () => qc.invalidateQueries({ queryKey: ['church-invite'] }),
    });
    const decide = useMutation({
        mutationFn: ({ id, status }: { id: string; status: 'ACTIVE' | 'SUSPENDED' }) =>
            api.patch('/users/bulk-status', { userIds: [id], status }),
        onSuccess: (_, v) => {
            qc.invalidateQueries({ queryKey: ['members'] });
            qc.invalidateQueries({ queryKey: ['members-stats'] });
            toast.success(
                v.status === 'ACTIVE' ? 'Approved' : 'Declined',
                v.status === 'ACTIVE' ? 'The member can now sign in.' : 'The registration was declined.',
            );
        },
        onError: () => toast.error('Failed', 'Could not update this member.'),
    });

    const copy = async () => {
        if (!link) return;
        await navigator.clipboard.writeText(link);
        toast.success('Copied', 'Share this link with adult members of your church.');
    };

    return (
        <div className="space-y-6">
            <section className="rounded-2xl bg-parade p-5 text-white sm:p-6">
                <p className="flex items-center gap-2 font-label text-[11px] uppercase tracking-[0.24em] text-braid">
                    <Link2 className="h-3.5 w-3.5" /> Self-registration link
                </p>
                <p className="mt-2 max-w-xl text-sm text-white/70">
                    Adult members can register themselves with this link. You approve each one before they can sign in.
                </p>
                <div className="mt-4">
                    {isLoading ? (
                        <Loader2 className="h-5 w-5 animate-spin text-braid" />
                    ) : link ? (
                        <div className="flex flex-col gap-2 lg:flex-row">
                            <input
                                readOnly
                                value={link}
                                aria-label="Registration link"
                                onFocus={(e) => e.target.select()}
                                className="h-11 min-w-0 px-3 font-label text-xs lg:flex-1"
                            />
                            <div className="flex flex-wrap gap-2">
                                <button
                                    onClick={copy}
                                    className="inline-flex h-11 items-center gap-2 rounded-lg bg-braid px-4 text-sm font-bold text-ink"
                                >
                                    <Copy className="h-4 w-4" /> Copy
                                </button>
                                <button
                                    onClick={() => rotate.mutate()}
                                    disabled={rotate.isPending}
                                    title="The old link stops working"
                                    className="inline-flex h-11 items-center gap-2 rounded-lg border border-white/25 px-4 text-sm font-bold hover:bg-white/10"
                                >
                                    <RefreshCw className="h-4 w-4" /> New link
                                </button>
                                <button
                                    onClick={() => revoke.mutate()}
                                    disabled={revoke.isPending}
                                    className="h-11 rounded-lg px-3 text-sm font-semibold text-red-300 hover:bg-white/10"
                                >
                                    Turn off
                                </button>
                            </div>
                        </div>
                    ) : (
                        <button
                            onClick={() => rotate.mutate()}
                            disabled={rotate.isPending}
                            className="inline-flex h-11 items-center gap-2 rounded-lg bg-braid px-5 text-sm font-bold text-ink disabled:opacity-60"
                        >
                            {rotate.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                            Create the link
                        </button>
                    )}
                </div>
            </section>

            {pending.length > 0 && (
                <section className="rounded-2xl border-2 border-braid p-5">
                    <h3 className="font-display text-2xl font-black uppercase leading-none">
                        Waiting for approval <span className="text-braid">({pending.length})</span>
                    </h3>
                    <ul className="mt-3 divide-y divide-parade/10 dark:divide-white/10">
                        {pending.map((u) => (
                            <li key={u.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                                <div>
                                    <p className="text-sm font-semibold">
                                        {u.firstName} {u.lastName}
                                    </p>
                                    <p className="font-label text-[10px] uppercase tracking-[0.14em] text-parade/55 dark:text-white/45">
                                        {u.raNumber}
                                    </p>
                                </div>
                                <div className="flex gap-2">
                                    <button
                                        onClick={() => decide.mutate({ id: u.id, status: 'ACTIVE' })}
                                        disabled={decide.isPending}
                                        className="inline-flex items-center gap-1.5 rounded-lg bg-parade px-4 py-2 text-sm font-bold text-white dark:bg-braid dark:text-ink"
                                    >
                                        <UserCheck className="h-4 w-4" /> Approve
                                    </button>
                                    <button
                                        onClick={() => decide.mutate({ id: u.id, status: 'SUSPENDED' })}
                                        disabled={decide.isPending}
                                        className="inline-flex items-center gap-1.5 rounded-lg border border-parade/20 px-4 py-2 text-sm font-bold dark:border-white/20"
                                    >
                                        <X className="h-4 w-4" /> Decline
                                    </button>
                                </div>
                            </li>
                        ))}
                    </ul>
                    <p className="mt-3 flex items-center gap-1.5 text-xs text-parade/60 dark:text-white/50">
                        <Check className="h-3.5 w-3.5" /> After approving, set their current rank from the member&apos;s
                        details if they already hold one.
                    </p>
                </section>
            )}
        </div>
    );
}
