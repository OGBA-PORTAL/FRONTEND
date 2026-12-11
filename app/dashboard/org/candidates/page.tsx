'use client';

import Loader from '@/components/Loader';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Copy, Link2, Loader2, RefreshCw, Search } from 'lucide-react';
import ProtectedRoute from '@/components/ProtectedRoute';
import { PageHead } from '@/components/dashboard/ui';
import { useToast } from '@/context/ToastContext';
import { useConfirm } from '@/context/ConfirmContext';
import api from '@/lib/api';
import { apiMessage } from '@/lib/errors';

interface Participant {
    userId: string;
    firstName: string;
    lastName: string;
    raNumber: string;
    memberRole: 'ADMIN' | 'PARTICIPANT';
    kind: 'OUTSIDER' | 'MEMBER';
    joinedAt: string;
    rankId: string | null;
    rankName: string | null;
}

const link = 'text-sm font-bold underline decoration-braid decoration-2 underline-offset-4 disabled:opacity-60';

/** The organisation's sign-up link and the people who have joined. */
export default function OrgCandidatesPage() {
    const qc = useQueryClient();
    const toast = useToast();
    const confirm = useConfirm();
    const [search, setSearch] = useState('');
    const [copied, setCopied] = useState(false);
    const [reset, setReset] = useState<{ name: string; password: string } | null>(null);

    const mine = useQuery<{ id: string; name: string }[]>({
        queryKey: ['org-mine'],
        queryFn: async () => (await api.get('/organisations/mine')).data.data.organisations,
    });
    const org = mine.data?.[0];
    const invite = useQuery<string | null>({
        queryKey: ['org-invite', org?.id],
        queryFn: async () => (await api.get(`/organisations/${org!.id}/invite`)).data.data.token,
        enabled: !!org,
    });
    const people = useQuery<Participant[]>({
        queryKey: ['org-participants', org?.id],
        queryFn: async () => (await api.get(`/organisations/${org!.id}/participants`)).data.data.participants,
        enabled: !!org,
    });

    const rotate = useMutation({
        mutationFn: async () => (await api.post(`/organisations/${org!.id}/invite`)).data.data.token as string,
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: ['org-invite', org?.id] });
            toast.success('New link ready', 'The old link no longer works.');
        },
        onError: (e) => toast.error('Could not make a link', apiMessage(e, 'Please try again.')),
    });
    const revoke = useMutation({
        mutationFn: async () => api.delete(`/organisations/${org!.id}/invite`),
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: ['org-invite', org?.id] });
            toast.success('Link turned off');
        },
    });
    const resetPw = useMutation({
        mutationFn: async (p: Participant) => ({
            name: `${p.firstName} ${p.lastName}`,
            password: (await api.post(`/organisations/${org!.id}/participants/${p.userId}/reset-password`)).data.data
                .tempPassword as string,
        }),
        onSuccess: setReset,
        onError: (e) => toast.error('Could not reset the password', apiMessage(e, 'Please try again.')),
    });
    const ranks = useQuery<{ id: string; name: string }[]>({
        queryKey: ['ranks'],
        queryFn: async () => (await api.get('/ranks')).data.data.ranks,
        staleTime: 10 * 60_000,
    });
    const setRank = useMutation({
        mutationFn: async (v: { p: Participant; rankId: string | null }) =>
            api.patch(`/organisations/${org!.id}/participants/${v.p.userId}`, { rankId: v.rankId }),
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: ['org-participants', org?.id] });
            toast.success('Rank changed');
        },
        onError: (e) => toast.error('Could not change the rank', apiMessage(e, 'Please try again.')),
    });
    const remove = useMutation({
        mutationFn: async (p: Participant) =>
            (await api.delete(`/organisations/${org!.id}/participants/${p.userId}`)).data.data.outcome as string,
        onSuccess: (outcome) => {
            qc.invalidateQueries({ queryKey: ['org-participants', org?.id] });
            if (outcome === 'ERASED') toast.success('Removed', 'Their login and results are deleted.');
            else if (outcome === 'LOCKED')
                toast.success('Removed', 'Their login is locked. Their payment record stays.');
            else toast.success('Removed', 'They can no longer see this organisation’s exams.');
        },
        onError: (e) => toast.error('Could not remove them', apiMessage(e, 'Please try again.')),
    });

    const url = invite.data && typeof window !== 'undefined' ? `${window.location.origin}/join/org/${invite.data}` : '';
    const q = search.trim().toLowerCase();
    const rows = (people.data ?? []).filter(
        (p) =>
            p.memberRole === 'PARTICIPANT' &&
            (!q || `${p.firstName} ${p.lastName} ${p.raNumber}`.toLowerCase().includes(q)),
    );

    return (
        <ProtectedRoute allowedRoles={['ORG_ADMIN']}>
            <div className="mx-auto max-w-5xl space-y-6">
                <PageHead eyebrow={org?.name ?? 'Your organisation'} title="Candidates" />

                <section className="rounded-2xl border border-parade/12 bg-white p-5 dark:border-white/10 dark:bg-white/[0.04]">
                    <p className="font-label text-[10px] uppercase tracking-[0.2em] text-braid">Sign-up link</p>
                    <p className="mt-1 text-sm text-parade/65 dark:text-white/55">
                        Share this link. Anyone who opens it can create an account and sit your exams.
                    </p>
                    {invite.isLoading ? (
                        <Loader />
                    ) : url ? (
                        <div className="mt-3 space-y-3">
                            <div className="flex items-center gap-2 rounded-lg bg-parade/[0.05] p-3 dark:bg-white/[0.06]">
                                <Link2 className="h-4 w-4 shrink-0 text-braid" aria-hidden />
                                <span className="min-w-0 flex-1 select-all break-all font-label text-xs">{url}</span>
                                <button
                                    onClick={() => {
                                        navigator.clipboard?.writeText(url);
                                        setCopied(true);
                                        setTimeout(() => setCopied(false), 2000);
                                    }}
                                    className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-parade px-3 py-1.5 text-xs font-bold text-white dark:bg-braid dark:text-ink"
                                >
                                    {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                                    {copied ? 'Copied' : 'Copy'}
                                </button>
                            </div>
                            <div className="flex gap-5">
                                <button
                                    onClick={() => rotate.mutate()}
                                    disabled={rotate.isPending}
                                    className={`${link} inline-flex items-center gap-1.5`}
                                >
                                    <RefreshCw className="h-3.5 w-3.5" /> New link
                                </button>
                                <button
                                    onClick={() => revoke.mutate()}
                                    disabled={revoke.isPending}
                                    className="text-sm font-semibold text-red-700 dark:text-red-400"
                                >
                                    Turn off
                                </button>
                            </div>
                        </div>
                    ) : (
                        <button
                            onClick={() => rotate.mutate()}
                            disabled={rotate.isPending || !org}
                            className="mt-3 inline-flex h-11 items-center gap-2 rounded-lg bg-parade px-5 text-sm font-bold text-white disabled:opacity-60 dark:bg-braid dark:text-ink"
                        >
                            {rotate.isPending && <Loader2 className="h-4 w-4 animate-spin" />} Make a sign-up link
                        </button>
                    )}
                </section>

                {reset && (
                    <div className="rounded-2xl border border-braid/50 bg-braid/10 p-5">
                        <p className="text-sm">
                            New temporary password for <strong>{reset.name}</strong>. Shown once; they must change it at
                            next sign-in.
                        </p>
                        <p className="mt-2 select-all font-display text-3xl font-extrabold">{reset.password}</p>
                        <button onClick={() => setReset(null)} className={`${link} mt-3`}>
                            Done
                        </button>
                    </div>
                )}

                <div className="relative sm:w-80">
                    <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-parade/40 dark:text-white/40" />
                    <input
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Find a candidate"
                        aria-label="Search candidates"
                        className="h-12 w-full pl-11 pr-4 text-sm"
                    />
                </div>
                {people.isLoading ? (
                    <Loader />
                ) : rows.length === 0 ? (
                    <p className="rounded-2xl border border-dashed border-parade/20 p-10 text-center text-sm text-parade/60 dark:border-white/15 dark:text-white/50">
                        No candidates yet. Share the link above.
                    </p>
                ) : (
                    <ul className="divide-y divide-parade/10 overflow-hidden rounded-2xl border border-parade/12 bg-white dark:divide-white/10 dark:border-white/10 dark:bg-white/[0.04]">
                        {rows.map((p) => (
                            <li key={p.userId} className="flex flex-wrap items-center gap-x-6 gap-y-2 px-5 py-4">
                                <div className="min-w-0 flex-1">
                                    <p className="font-semibold">
                                        {p.firstName} {p.lastName}
                                    </p>
                                    <p className="font-label text-[11px] tracking-wide text-parade/50 dark:text-white/45">
                                        {p.raNumber}
                                        {p.kind === 'MEMBER' && ' · Royal Ambassador'}
                                    </p>
                                </div>
                                {p.kind === 'OUTSIDER' ? (
                                    <select
                                        aria-label={`Rank of ${p.firstName}`}
                                        value={p.rankId ?? ''}
                                        disabled={setRank.isPending}
                                        onChange={(e) => setRank.mutate({ p, rankId: e.target.value || null })}
                                        className="h-9 w-48 px-2 text-xs"
                                    >
                                        <option value="">No rank yet</option>
                                        {(ranks.data ?? []).map((r) => (
                                            <option key={r.id} value={r.id}>
                                                {r.name}
                                            </option>
                                        ))}
                                    </select>
                                ) : (
                                    <span className="text-xs text-parade/50 dark:text-white/45">
                                        {p.rankName ?? 'No rank yet'}
                                    </span>
                                )}
                                {p.kind === 'OUTSIDER' && (
                                    <button
                                        onClick={() => resetPw.mutate(p)}
                                        disabled={resetPw.isPending}
                                        className={link}
                                    >
                                        Reset password
                                    </button>
                                )}
                                <button
                                    onClick={async () => {
                                        if (
                                            await confirm({
                                                title: `Remove ${p.firstName}?`,
                                                message:
                                                    p.kind === 'OUTSIDER'
                                                        ? `${p.firstName} ${p.lastName}'s login will stop working and their account is deleted, as if they never signed up. If they have paid, the account is locked and the payment record kept.`
                                                        : `${p.firstName} ${p.lastName} will lose access to this organisation's exams. Their own account is not touched.`,
                                                confirmLabel: 'Remove',
                                                tone: 'danger',
                                            })
                                        )
                                            remove.mutate(p);
                                    }}
                                    disabled={remove.isPending}
                                    className="text-sm font-semibold text-red-700 dark:text-red-400"
                                >
                                    Remove
                                </button>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </ProtectedRoute>
    );
}
