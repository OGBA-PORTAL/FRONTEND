'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Crown, Loader2, Pencil, Trash2, UsersRound, Wallet, X } from 'lucide-react';
import api from '@/lib/api';
import { usePayOnline } from '@/lib/payments';
import { useToast } from '@/context/ToastContext';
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

const input =
    'w-full px-3.5 py-2.5 rounded-xl text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-400/70 focus:border-amber-400';

/** Team entries for events like the Parade Competition: church admins enter teams, everyone sees them. */
export default function TeamsPanel({ programme, scope }: { programme: Programme; scope: 'association' | 'church' }) {
    const qc = useQueryClient();
    const toast = useToast();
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
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <h2 className="font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                    <UsersRound className="w-5 h-5 text-amber-500" />{' '}
                    {scope === 'church' ? 'Our team' : `Churches marching (${list.length})`}
                </h2>
                {scope === 'church' && list.length === 0 && !teams.isLoading && (
                    <button
                        onClick={() => setEditing('new')}
                        className="px-3 py-2 rounded-lg bg-blue-600 text-white text-sm flex items-center gap-2"
                    >
                        <UsersRound className="w-4 h-4" /> Enter our team
                    </button>
                )}
            </div>
            {teams.isLoading ? (
                <Loader2 className="w-5 h-5 animate-spin" />
            ) : list.length === 0 ? (
                <p className="text-sm text-slate-500">
                    Your church has not entered yet. A team has {min} to {max} members.
                </p>
            ) : (
                <ul className="grid gap-3 md:grid-cols-2">
                    {list.map((t) => {
                        const locked = t.members.some((m) => m.checkedIn);
                        return (
                            <li key={t.id} className="rounded-xl border border-slate-200 dark:border-slate-700 p-4">
                                <div className="flex items-start justify-between gap-2">
                                    <div>
                                        <p className="font-bold text-slate-900 dark:text-slate-100">{t.name}</p>
                                        {scope === 'association' && (
                                            <p className="text-xs text-slate-500">{t.churchName}</p>
                                        )}
                                    </div>
                                    {scope === 'church' && (
                                        <div className="flex gap-1">
                                            {!locked && (
                                                <button
                                                    onClick={() => setEditing(t)}
                                                    aria-label={`Edit ${t.name}`}
                                                    className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                                                >
                                                    <Pencil className="w-4 h-4" />
                                                </button>
                                            )}
                                            {!locked && Number(t.amountPaid) === 0 && (
                                                <button
                                                    onClick={() =>
                                                        window.confirm(`Withdraw ${t.name} from this event?`) &&
                                                        withdraw.mutate(t.id)
                                                    }
                                                    aria-label={`Withdraw ${t.name}`}
                                                    className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            )}
                                        </div>
                                    )}
                                </div>
                                <ul className="mt-2 text-sm text-slate-700 dark:text-slate-300 space-y-0.5">
                                    {t.members.map((m) => (
                                        <li key={m.id} className="flex items-center gap-1.5">
                                            {m.id === t.captainId && (
                                                <Crown className="w-3.5 h-3.5 text-amber-500" aria-label="Captain" />
                                            )}
                                            <span>{m.name}</span>
                                            <span className="text-xs font-mono text-slate-400 ml-auto">
                                                {m.checkedIn ? 'Arrived' : m.raNumber}
                                            </span>
                                        </li>
                                    ))}
                                </ul>
                                {fields.length > 0 && (
                                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">
                                        {fields
                                            .map((q) => [q.label, answerText(q, t.responses?.[q.id])])
                                            .filter(([, a]) => a)
                                            .map(([l, a]) => `${l}: ${a}`)
                                            .join(' · ')}
                                    </p>
                                )}
                                {paid && (
                                    <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 text-sm">
                                        <span
                                            className={
                                                t.paymentStatus === 'PAID' ? 'text-emerald-600' : 'text-amber-600'
                                            }
                                        >
                                            {t.paymentStatus === 'PAID' ? 'Paid' : 'Pending'}
                                        </span>
                                        <span className="text-xs text-slate-400 ml-2">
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
                                                        className="w-24 px-2 py-1 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 rounded text-sm"
                                                    />
                                                    <button className="px-2 py-1 rounded bg-emerald-600 text-white text-xs">
                                                        {pay.isPending ? '…' : 'Save'}
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => setPayFor(null)}
                                                        className="text-xs text-slate-500"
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
                                                    className="text-xs text-blue-600 flex items-center gap-1 mt-1"
                                                >
                                                    <Wallet className="w-3 h-3" /> Record team payment
                                                </button>
                                            ))}
                                        {t.paymentStatus !== 'PAID' && payFor !== t.id && (
                                            <button
                                                onClick={() => payOnline.mutate({ kind: 'teams', id: t.id })}
                                                disabled={payOnline.isPending}
                                                className="text-xs text-blue-600 font-semibold flex items-center gap-1 mt-1"
                                            >
                                                <Wallet className="w-3 h-3" /> Pay team fee online
                                            </button>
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
        </div>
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
            className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-8"
            onMouseDown={(e) => e.target === e.currentTarget && !save.isPending && onClose()}
            role="dialog"
            aria-modal="true"
            aria-label={team ? 'Edit team' : 'Enter our team'}
        >
            <form
                onSubmit={submit}
                className="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-2xl max-h-[calc(100dvh-2rem)] flex flex-col overflow-hidden shadow-2xl"
            >
                <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-start justify-between gap-4">
                    <div>
                        <p className="text-[0.68rem] font-semibold tracking-[0.18em] uppercase text-amber-600 dark:text-amber-400">
                            {team ? 'Edit our team' : 'Enter our team'}
                        </p>
                        <h2 className="text-lg font-extrabold text-slate-900 dark:text-slate-100 leading-tight">
                            {programme.title}
                        </h2>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close"
                        className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                        <X className="w-5 h-5 text-slate-500" />
                    </button>
                </div>
                <div className="p-6 overflow-y-auto space-y-5">
                    <div>
                        <div className="flex items-center justify-between mb-1.5">
                            <span className="text-sm font-medium text-slate-800 dark:text-slate-100">
                                Members{' '}
                                <span className="text-xs font-normal text-slate-400">
                                    ({picked.length} picked, {min} to {max})
                                </span>
                            </span>
                            <input
                                aria-label="Search members"
                                className="w-44 px-3 py-1.5 rounded-lg text-sm border border-slate-200 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                                placeholder="Search"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                            />
                        </div>
                        <div className="max-h-56 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-700 divide-y divide-slate-100 dark:divide-slate-800">
                            {members.isLoading ? (
                                <div className="p-4">
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                </div>
                            ) : candidates.length === 0 ? (
                                <p className="p-4 text-sm text-slate-500">No members available.</p>
                            ) : (
                                candidates.map((m) => (
                                    <label
                                        key={m.id}
                                        className="flex items-center gap-3 px-3 py-2 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800 dark:text-slate-200"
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
                                        <span className="text-xs text-slate-400 font-mono ml-auto">{m.raNumber}</span>
                                    </label>
                                ))
                            )}
                        </div>
                        {sizeProblem && (
                            <p className="text-xs text-amber-700 dark:text-amber-400 mt-1">{sizeProblem}</p>
                        )}
                    </div>
                    <div>
                        <label
                            htmlFor="team-captain"
                            className="block text-sm font-medium text-slate-800 dark:text-slate-100 mb-1.5"
                        >
                            Captain <span className="text-xs font-normal text-slate-400">(optional)</span>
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
                <div className="px-6 py-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
                    <p className="text-xs text-slate-500">
                        {isPaidProgramme(programme) ? `Team fee: ${money(programme.fee!)}` : 'Free to enter'}
                    </p>
                    <div className="flex gap-2">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={save.isPending}
                            className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm text-slate-700 dark:text-slate-200"
                        >
                            Cancel
                        </button>
                        <button
                            disabled={save.isPending}
                            className="px-5 py-2.5 rounded-xl text-sm font-bold bg-[#0e1a45] text-white dark:bg-amber-400 dark:text-[#0e1a45] flex items-center gap-2 disabled:opacity-60"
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
