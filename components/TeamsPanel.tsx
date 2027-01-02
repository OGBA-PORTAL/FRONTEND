'use client';

import Loader from '@/components/Loader';
import PayChoice from '@/components/PayChoice';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Crown, Loader2, Pencil, Trash2, UsersRound, Wallet, X } from 'lucide-react';
import api from '@/lib/api';
import { usePayOnline } from '@/lib/payments';
import { useToast } from '@/context/ToastContext';
import { useConfirm } from '@/context/ConfirmContext';
import RegistrationFields from '@/components/RegistrationFields';
import {
    Programme,
    Responses,
    Team,
    answerText,
    apiMessage,
    isPaidProgramme,
    missingAnswers,
    money,
} from '@/lib/programmes';
import { User } from '@/lib/types';

const input = 'w-full px-3.5 py-2.5 text-sm';

/** Team entries for events like the Parade Competition: church admins enter teams, everyone sees them. */
export default function TeamsPanel({ programme, scope }: { programme: Programme; scope: 'association' | 'church' }) {
    const qc = useQueryClient();
    const toast = useToast();
    const confirm = useConfirm();
    const id = programme.id;
    const refresh = () => {
        qc.invalidateQueries({ queryKey: ['programme', id] });
    };
    const fail = (e: unknown) => toast.error('Failed', apiMessage(e, 'Please try again.'));
    const fields = programme.formFields ?? [];
    const paid = isPaidProgramme(programme);
    const min = programme.teamMin ?? 2;
    const max = programme.teamMax ?? 30;

    const teams = useQuery<Team[]>({
        queryKey: ['programme', id, 'teams'],
        queryFn: async () => (await api.get(`/programmes/${id}/teams`)).data.data.teams,
    });

    const [editing, setEditing] = useState<Team | 'new' | null>(null);
    const [payFor, setPayFor] = useState<string | null>(null);
    const [amount, setAmount] = useState('');

    const payOnline = usePayOnline();
    const pay = useMutation({
        mutationFn: ({ teamId, value }: { teamId: string; value: number }) =>
            api.patch(`/programmes/${id}/teams/${teamId}/payment`, { amount: value }),
        onSuccess: () => {
            setPayFor(null);
            setAmount('');
            refresh();
            toast.success('Payment recorded', "The team's balance is updated.");
        },
        onError: fail,
    });
    const withdraw = useMutation({
        mutationFn: (teamId: string) => api.delete(`/programmes/${id}/teams/${teamId}`),
        onSuccess: () => {
            refresh();
            toast.success('Team withdrawn', 'Its members are free to join another team.');
        },
        onError: fail,
    });

    const list = teams.data ?? [];
    return (
        <section>
            <div className="mb-5 flex flex-wrap items-end justify-between gap-2 border-b-2 border-parade pb-3 dark:border-white/70">
                <h2 className="flex items-center gap-2 font-display text-3xl font-black uppercase leading-none">
                    <UsersRound className="h-6 w-6 text-braid" />{' '}
                    {scope === 'church' ? 'Our team' : `Churches marching (${list.length})`}
                </h2>
                {scope === 'church' && list.length === 0 && !teams.isLoading && (
                    <button
                        onClick={() => setEditing('new')}
                        className="flex items-center gap-2 rounded-lg bg-parade px-4 py-2.5 text-sm font-bold text-white dark:bg-braid dark:text-ink"
                    >
                        <UsersRound className="w-4 h-4" /> Enter our team
                    </button>
                )}
            </div>
            {teams.isLoading ? (
                <Loader />
            ) : list.length === 0 ? (
                <p className="text-sm text-parade/60 dark:text-white/50">
                    Your church has not entered yet. A team has {min} to {max} members.
                </p>
            ) : (
                <ul className="grid gap-3 md:grid-cols-2">
                    {list.map((t) => {
                        const locked = t.members.some((m) => m.checkedIn);
                        return (
                            <li
                                key={t.id}
                                className="rounded-2xl border border-parade/12 bg-white p-5 dark:border-white/10 dark:bg-white/[0.04]"
                            >
                                <div className="flex items-start justify-between gap-2">
                                    <div>
                                        <p className="font-display text-3xl font-extrabold uppercase leading-none">
                                            {t.name}
                                        </p>
                                        {scope === 'association' && (
                                            <p className="mt-1 font-label text-[10px] uppercase tracking-[0.14em] opacity-55">
                                                {t.churchName}
                                            </p>
                                        )}
                                    </div>
                                    {scope === 'church' && (
                                        <div className="flex gap-1">
                                            {!locked && (
                                                <button
                                                    onClick={() => setEditing(t)}
                                                    aria-label={`Edit ${t.name}`}
                                                    className="rounded-lg p-1.5 opacity-60 hover:bg-parade/10 hover:opacity-100 dark:hover:bg-white/10"
                                                >
                                                    <Pencil className="w-4 h-4" />
                                                </button>
                                            )}
                                            {!locked && Number(t.amountPaid) === 0 && (
                                                <button
                                                    onClick={async () => {
                                                        if (
                                                            await confirm({
                                                                title: `Withdraw ${t.name}?`,
                                                                message: 'The team will be taken out of this event.',
                                                                confirmLabel: 'Withdraw',
                                                                tone: 'danger',
                                                            })
                                                        )
                                                            withdraw.mutate(t.id);
                                                    }}
                                                    aria-label={`Withdraw ${t.name}`}
                                                    className="rounded-lg p-1.5 opacity-60 hover:bg-red-500/10 hover:text-red-600 hover:opacity-100"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            )}
                                        </div>
                                    )}
                                </div>
                                <ul className="mt-3 space-y-1 text-sm">
                                    {t.members.map((m) => (
                                        <li key={m.id} className="flex items-center gap-1.5">
                                            {m.id === t.captainId && (
                                                <Crown className="h-3.5 w-3.5 text-braid" aria-label="Captain" />
                                            )}
                                            <span>{m.name}</span>
                                            <span className="ml-auto font-label text-[10px] tracking-wider opacity-55">
                                                {m.checkedIn ? 'Arrived' : m.raNumber}
                                            </span>
                                        </li>
                                    ))}
                                </ul>
                                {fields.length > 0 && (
                                    <p className="mt-2 text-xs text-parade/65 dark:text-white/55">
                                        {fields
                                            .map((q) => [q.label, answerText(q, t.responses?.[q.id])])
                                            .filter(([, a]) => a)
                                            .map(([l, a]) => `${l}: ${a}`)
                                            .join(' · ')}
                                    </p>
                                )}
                                {paid && (
                                    <div className="mt-4 border-t border-parade/10 pt-3 text-sm dark:border-white/10">
                                        <span
                                            className={`inline-flex rounded-full px-2.5 py-1 font-label text-[10px] uppercase tracking-[0.12em] ${
                                                t.paymentStatus === 'PAID'
                                                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                                                    : 'bg-braid/20'
                                            }`}
                                        >
                                            {t.paymentStatus === 'PAID' ? 'Paid' : 'Pending'}
                                        </span>
                                        <span className="ml-2 text-xs opacity-55">
                                            {money(Number(t.amountPaid))} of {money(Number(programme.fee))}
                                        </span>
                                        {t.paymentStatus !== 'PAID' &&
                                            scope === 'association' &&
                                            (payFor === t.id ? (
                                                <form
                                                    className="flex gap-1 mt-1"
                                                    onSubmit={(e) => {
                                                        e.preventDefault();
                                                        const v = Number(amount);
                                                        if (v > 0) pay.mutate({ teamId: t.id, value: v });
                                                    }}
                                                >
                                                    <input
                                                        autoFocus
                                                        type="number"
                                                        min="1"
                                                        value={amount}
                                                        onChange={(e) => setAmount(e.target.value)}
                                                        placeholder="₦"
                                                        className="w-24 px-2 py-1 text-sm"
                                                    />
                                                    <button className="rounded-lg bg-parade px-3 text-xs font-bold text-white dark:bg-braid dark:text-ink">
                                                        {pay.isPending ? '…' : 'Save'}
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => setPayFor(null)}
                                                        className="text-xs opacity-60"
                                                    >
                                                        Cancel
                                                    </button>
                                                </form>
                                            ) : (
                                                <button
                                                    onClick={() => {
                                                        setPayFor(t.id);
                                                        setAmount(
                                                            String(
                                                                Math.max(
                                                                    Number(programme.fee) - Number(t.amountPaid),
                                                                    0,
                                                                ),
                                                            ),
                                                        );
                                                    }}
                                                    className="mt-1 flex items-center gap-1 text-xs font-bold underline decoration-braid decoration-2 underline-offset-4"
                                                >
                                                    <Wallet className="w-3 h-3" /> Record team payment
                                                </button>
                                            ))}
                                        {t.paymentStatus !== 'PAID' && payFor !== t.id && (
                                            <PayChoice
                                                due={Number(programme.fee)}
                                                paid={Number(t.amountPaid)}
                                                busy={payOnline.isPending}
                                                onPay={(instalment, amount) =>
                                                    payOnline.mutate({ kind: 'teams', id: t.id, instalment, amount })
                                                }
                                                className="mt-1 flex items-center gap-1 text-xs font-bold underline decoration-braid decoration-2 underline-offset-4"
                                            >
                                                <Wallet className="w-3 h-3" /> Pay team fee online
                                            </PayChoice>
                                        )}
                                    </div>
                                )}
                            </li>
                        );
                    })}
                </ul>
            )}
            {editing && (
                <TeamDialog
                    programme={programme}
                    team={editing === 'new' ? null : editing}
                    onClose={() => setEditing(null)}
                    onSaved={() => {
                        setEditing(null);
                        refresh();
                    }}
                />
            )}
        </section>
    );
}

function TeamDialog({
    programme,
    team,
    onClose,
    onSaved,
}: {
    programme: Programme;
    team: Team | null;
    onClose: () => void;
    onSaved: () => void;
}) {
    const toast = useToast();
    const fields = programme.formFields ?? [];
    const min = programme.teamMin ?? 2;
    const max = programme.teamMax ?? 30;
    const [picked, setPicked] = useState<string[]>(team?.members.map((m) => m.id) ?? []);
    const [captain, setCaptain] = useState<string>(team?.captainId ?? '');
    const [values, setValues] = useState<Responses>(team?.responses ?? {});
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [search, setSearch] = useState('');

    const members = useQuery<User[]>({
        queryKey: ['members-picker'],
        queryFn: async () =>
            (await api.get('/users', { params: { page: 1, pageSize: 500, status: 'ACTIVE' } })).data.data.users.filter(
                (u: User) => u.role === 'RA' || u.role === 'CHURCH_ADMIN',
            ),
    });
    // Members already in the event on another team or alone cannot be picked; a team's own members stay selectable.
    const taken = useQuery<Set<string>>({
        queryKey: ['programme', programme.id, 'regs'],
        queryFn: async () =>
            new Set<string>(
                (await api.get(`/programmes/${programme.id}/registrations`)).data.data.registrations
                    .filter((r: { teamId?: string | null }) => r.teamId !== team?.id)
                    .map((r: { userId: string }) => r.userId),
            ),
    });
    const candidates = (members.data ?? []).filter(
        (m) =>
            m.status === 'ACTIVE' &&
            !taken.data?.has(m.id) &&
            `${m.firstName} ${m.lastName}`.toLowerCase().includes(search.toLowerCase()),
    );

    const save = useMutation({
        mutationFn: (body: Record<string, unknown>) =>
            team
                ? api.patch(`/programmes/${programme.id}/teams/${team.id}`, body)
                : api.post(`/programmes/${programme.id}/teams`, body),
        onSuccess: () => {
            toast.success(
                team ? 'Team updated' : 'Team entered',
                team ? 'The changes are saved.' : 'Your church is entered.',
            );
            onSaved();
        },
        onError: (e) => toast.error('Could not save the team', apiMessage(e, 'Please try again.')),
    });

    const sizeProblem =
        picked.length < min ? `Pick at least ${min} members.` : picked.length > max ? `At most ${max} members.` : null;
    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        if (sizeProblem) return toast.error('Check the members', sizeProblem);
        const missing = missingAnswers(fields, values);
        setErrors(missing);
        if (Object.keys(missing).length) return;
        save.mutate({
            memberIds: picked,
            captainId: captain && picked.includes(captain) ? captain : null,
            responses: values,
        });
    };

    return (
        <div
            className="dash-theme font-body fixed inset-0 z-50 flex justify-end bg-ink/70 backdrop-blur-sm animate-in fade-in duration-200"
            onMouseDown={(e) => e.target === e.currentTarget && !save.isPending && onClose()}
            role="dialog"
            aria-modal="true"
            aria-label={team ? 'Edit team' : 'Enter our team'}
        >
            <form
                onSubmit={submit}
                className="flex h-full w-full max-w-xl flex-col bg-chalk text-parade shadow-2xl animate-in slide-in-from-right duration-300 dark:bg-[#07102b] dark:text-slate-200"
            >
                <div className="relative flex items-start justify-between gap-4 bg-parade px-6 py-5 text-white">
                    <div>
                        <p className="font-label text-[11px] uppercase tracking-[0.24em] text-braid">
                            {team ? 'Edit our team' : 'Enter our team'}
                        </p>
                        <h2 className="mt-1 font-display text-4xl font-black uppercase leading-[0.9]">
                            {programme.title}
                        </h2>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close"
                        className="rounded-lg p-2 hover:bg-white/10"
                    >
                        <X className="h-5 w-5" />
                    </button>
                    <div className="absolute inset-x-0 bottom-0 h-1 bg-braid" />
                </div>
                <div className="custom-scrollbar flex-1 space-y-5 overflow-y-auto p-6">
                    <div>
                        <div className="flex items-center justify-between mb-1.5">
                            <span className="text-sm font-bold">
                                Members{' '}
                                <span className="text-xs font-normal opacity-55">
                                    ({picked.length} picked, {min} to {max})
                                </span>
                            </span>
                            <input
                                aria-label="Search members"
                                className="w-44 px-3 py-1.5 text-sm"
                                placeholder="Search"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                            />
                        </div>
                        <div className="custom-scrollbar max-h-64 divide-y divide-parade/10 overflow-y-auto rounded-xl border border-parade/15 bg-white dark:divide-white/10 dark:border-white/15 dark:bg-white/[0.04]">
                            {members.isLoading ? (
                                <div className="p-4">
                                    <Loader2 className="h-4 w-4 animate-spin text-braid" />
                                </div>
                            ) : candidates.length === 0 ? (
                                <p className="p-4 text-sm opacity-60">No members available.</p>
                            ) : (
                                candidates.map((m) => (
                                    <label
                                        key={m.id}
                                        className="flex cursor-pointer items-center gap-3 px-3 py-2.5 hover:bg-braid/10"
                                    >
                                        <input
                                            type="checkbox"
                                            checked={picked.includes(m.id)}
                                            onChange={(e) =>
                                                setPicked((p) =>
                                                    e.target.checked ? [...p, m.id] : p.filter((x) => x !== m.id),
                                                )
                                            }
                                        />
                                        <span className="text-sm">
                                            {m.firstName} {m.lastName}
                                        </span>
                                        <span className="ml-auto font-label text-[10px] tracking-wider opacity-55">
                                            {m.raNumber}
                                        </span>
                                    </label>
                                ))
                            )}
                        </div>
                        {sizeProblem && (
                            <p className="mt-1 text-xs font-semibold text-amber-700 dark:text-braid-bright">
                                {sizeProblem}
                            </p>
                        )}
                    </div>
                    <div>
                        <label htmlFor="team-captain" className="mb-1.5 block text-sm font-bold">
                            Captain <span className="text-xs font-normal opacity-55">(optional)</span>
                        </label>
                        <select
                            id="team-captain"
                            className={input}
                            value={captain}
                            onChange={(e) => setCaptain(e.target.value)}
                        >
                            <option value="">No captain</option>
                            {(members.data ?? [])
                                .filter((m) => picked.includes(m.id))
                                .map((m) => (
                                    <option key={m.id} value={m.id}>
                                        {m.firstName} {m.lastName}
                                    </option>
                                ))}
                        </select>
                    </div>
                    {fields.length > 0 && (
                        <RegistrationFields
                            fields={fields}
                            values={values}
                            errors={errors}
                            idPrefix="team"
                            onChange={(fid, v) => {
                                setValues((s) => ({ ...s, [fid]: v as Responses[string] }));
                                setErrors((s) => ({ ...s, [fid]: '' }));
                            }}
                        />
                    )}
                </div>
                <div className="flex items-center justify-between gap-3 border-t border-parade/10 px-6 py-4 dark:border-white/10">
                    <p className="text-xs font-bold opacity-65">
                        {isPaidProgramme(programme) ? `Team fee: ${money(programme.fee!)}` : 'Free to enter'}
                    </p>
                    <div className="flex gap-2">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={save.isPending}
                            className="rounded-lg border border-parade/20 px-4 py-2.5 text-sm font-bold dark:border-white/20"
                        >
                            Cancel
                        </button>
                        <button
                            disabled={save.isPending}
                            className="flex items-center gap-2 rounded-lg bg-parade px-5 py-2.5 text-sm font-bold text-white disabled:opacity-60 dark:bg-braid dark:text-ink"
                        >
                            {save.isPending && <Loader2 className="w-4 h-4 animate-spin" />}{' '}
                            {team ? 'Save team' : 'Enter our team'}
                        </button>
                    </div>
                </div>
            </form>
        </div>
    );
}
