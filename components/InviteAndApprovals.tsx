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
        <div className="space-y-4">
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5">
                <div className="flex items-center gap-2 mb-1 font-bold text-slate-800 dark:text-slate-100">
                    <Link2 className="w-4 h-4 text-blue-600" /> Self-registration link
                </div>
                <p className="text-xs text-slate-500 mb-3">
                    Adult members can register themselves with this link. You approve each one below before they can
                    sign in.
                </p>
                {isLoading ? (
                    <Loader2 className="w-5 h-5 animate-spin text-slate-400" />
                ) : link ? (
                    <div className="flex flex-col sm:flex-row gap-2">
                        <input
                            readOnly
                            value={link}
                            onFocus={(e) => e.target.select()}
                            className="flex-1 px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 rounded-lg font-mono"
                        />
                        <button
                            onClick={copy}
                            className="px-3 py-2 rounded-lg bg-blue-600 text-white text-sm flex items-center gap-2"
                        >
                            <Copy className="w-4 h-4" /> Copy
                        </button>
                        <button
                            onClick={() => rotate.mutate()}
                            disabled={rotate.isPending}
                            title="The old link stops working"
                            className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-sm flex items-center gap-2 dark:text-slate-200"
                        >
                            <RefreshCw className="w-4 h-4" /> New link
                        </button>
                        <button
                            onClick={() => revoke.mutate()}
                            disabled={revoke.isPending}
                            className="px-3 py-2 rounded-lg text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20"
                        >
                            Turn off
                        </button>
                    </div>
                ) : (
                    <button
                        onClick={() => rotate.mutate()}
                        disabled={rotate.isPending}
                        className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm"
                    >
                        Create link
                    </button>
                )}
            </div>

            {pending.length > 0 && (
                <div className="bg-amber-50 dark:bg-amber-900/10 rounded-2xl border border-amber-200 dark:border-amber-900/40 p-5">
                    <div className="font-bold text-amber-800 dark:text-amber-300 mb-3">
                        Waiting for approval ({pending.length})
                    </div>
                    <div className="space-y-2">
                        {pending.map((u) => (
                            <div
                                key={u.id}
                                className="flex items-center justify-between gap-3 bg-white dark:bg-slate-900 rounded-xl p-3"
                            >
                                <div>
                                    <div className="font-semibold text-sm text-slate-800 dark:text-slate-100">
                                        {u.firstName} {u.lastName}
                                    </div>
                                    <div className="text-xs text-slate-500 font-mono">{u.raNumber}</div>
                                </div>
                                <div className="flex gap-2">
                                    <button
                                        onClick={() => decide.mutate({ id: u.id, status: 'ACTIVE' })}
                                        disabled={decide.isPending}
                                        className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-sm flex items-center gap-1"
                                    >
                                        <UserCheck className="w-4 h-4" /> Approve
                                    </button>
                                    <button
                                        onClick={() => decide.mutate({ id: u.id, status: 'SUSPENDED' })}
                                        disabled={decide.isPending}
                                        className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-sm text-slate-600 dark:text-slate-300 flex items-center gap-1"
                                    >
                                        <X className="w-4 h-4" /> Decline
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                    <p className="text-xs text-amber-700 dark:text-amber-400 mt-3 flex items-center gap-1">
                        <Check className="w-3 h-3" /> After approving, set their current rank from the member&apos;s
                        details if they already hold one.
                    </p>
                </div>
            )}
        </div>
    );
}
