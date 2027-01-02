'use client';

import PayChoice from '@/components/PayChoice';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as XLSX from 'xlsx';
import { Download, Loader2, Trash2, UserPlus, Wallet } from 'lucide-react';
import api from '@/lib/api';
import { useToast } from '@/context/ToastContext';
import ProgrammeCard from '@/components/ProgrammeCard';
import CheckInPanel from '@/components/CheckInPanel';
import RegistrationFields from '@/components/RegistrationFields';
import PromotionsPanel from '@/components/PromotionsPanel';
import TeamsPanel from '@/components/TeamsPanel';
import { usePayOnline } from '@/lib/payments';
import {
    Programme,
    RegistrationRow,
    Responses,
    answerText,
    apiMessage,
    isPaidProgramme,
    missingAnswers,
    money,
} from '@/lib/programmes';
import { User } from '@/lib/types';

interface Report {
    programme: Programme;
    totals: { registered: number; attended: number; paid: number; collected: number; guests: number };
    byChurch: {
        churchId: string | null;
        churchName: string;
        registered: number;
        attended: number;
        paid: number;
        collected: number;
    }[];
}
interface Guest {
    id: string;
    name: string;
    organisation: string;
}

/** Everything about one programme for executives: totals, register, payments, check-in, guests, export. */
export default function ProgrammeManager({ id, scope }: { id: string; scope: 'association' | 'church' }) {
    const qc = useQueryClient();
    const toast = useToast();
    const refresh = () => qc.invalidateQueries({ queryKey: ['programme', id] });
    const fail = (e: unknown) => toast.error('Failed', apiMessage(e, 'Please try again.'));

    const report = useQuery<Report>({
        queryKey: ['programme', id, 'report'],
        queryFn: async () => (await api.get(`/programmes/${id}/report`)).data.data,
    });
    const regs = useQuery<RegistrationRow[]>({
        queryKey: ['programme', id, 'regs'],
        queryFn: async () => (await api.get(`/programmes/${id}/registrations`)).data.data.registrations,
    });
    const programme = report.data?.programme;
    const guestsQ = useQuery<Guest[]>({
        queryKey: ['programme', id, 'guests'],
        queryFn: async () => (await api.get(`/programmes/${id}/guests`)).data.data.guests,
        enabled: !!programme?.isJoint,
    });

    const [payFor, setPayFor] = useState<string | null>(null);
    const [amount, setAmount] = useState('');
    const [adding, setAdding] = useState(false);
    const [picked, setPicked] = useState<string[]>([]);
    const [step, setStep] = useState<'pick' | 'answers'>('pick');
    const [same, setSame] = useState(true);
    const [shared, setShared] = useState<Responses>({});
    const [each, setEach] = useState<Record<string, Responses>>({});
    const [formErrors, setFormErrors] = useState<Record<string, Record<string, string>>>({});
    const [guestText, setGuestText] = useState('');

    const members = useQuery<User[]>({
        queryKey: ['members-picker'],
        queryFn: async () =>
            (await api.get('/users', { params: { page: 1, pageSize: 500, status: 'ACTIVE' } })).data.data.users.filter(
                (u: User) => u.role === 'RA' || u.role === 'CHURCH_ADMIN',
            ),
        enabled: adding,
    });

    const payOnline = usePayOnline();
    const pay = useMutation({
        mutationFn: ({ userId, value }: { userId: string; value: number }) =>
            api.patch(`/programmes/${id}/registrations/${userId}/payment`, { amount: value }),
        onSuccess: () => {
            setPayFor(null);
            setAmount('');
            refresh();
            toast.success('Payment recorded', "The member's balance is updated.");
        },
        onError: fail,
    });
    const remove = useMutation({
        mutationFn: (userId: string) => api.delete(`/programmes/${id}/registrations/${userId}`),
        onSuccess: refresh,
        onError: fail,
    });
    const closeAdd = () => {
        setAdding(false);
        setPicked([]);
        setStep('pick');
        setShared({});
        setEach({});
        setFormErrors({});
        setSame(true);
    };
    const addMembers = useMutation({
        mutationFn: (body: Record<string, unknown>) => api.post(`/programmes/${id}/register`, body),
        onSuccess: (res) => {
            closeAdd();
            refresh();
            toast.success('Registered', `${res.data.data.registered} member(s) added.`);
        },
        onError: fail,
    });
    const addGuests = useMutation({
        mutationFn: () =>
            api.post(`/programmes/${id}/guests`, {
                names: guestText
                    .split('\n')
                    .map((n) => n.trim())
                    .filter(Boolean),
            }),
        onSuccess: () => {
            setGuestText('');
            refresh();
        },
        onError: fail,
    });
    const removeGuest = useMutation({
        mutationFn: (gid: string) => api.delete(`/programmes/${id}/guests/${gid}`),
        onSuccess: refresh,
        onError: fail,
    });

    if (report.isLoading || regs.isLoading) return <Loader2 className="h-6 w-6 animate-spin text-braid" />;
    if (!programme || !report.data) return <p className="text-parade/60">Programme not found.</p>;

    const rows = regs.data ?? [];
    const fields = programme.formFields ?? [];
    const isTeam = programme.entryMode === 'TEAM';
    const paid = isPaidProgramme(programme);
    const registeredIds = new Set(rows.map((r) => r.userId));
    const candidates = (members.data ?? []).filter((m) => m.status === 'ACTIVE' && !registeredIds.has(m.id));

    const exportXlsx = () => {
        const sheet = rows.map((r) => ({
            Name: r.member ? `${r.member.firstName} ${r.member.lastName}` : '',
            'RA number': r.member?.raNumber ?? '',
            Church: r.churchName,
            ...(paid ? { 'Amount paid': r.amountPaid, Payment: r.paymentStatus } : {}),
            ...Object.fromEntries(fields.map((q) => [q.label, answerText(q, r.responses?.[q.id])])),
            Attended: r.checkedInAt ? 'Yes' : 'No',
        }));
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(sheet), 'Register');
        XLSX.writeFile(wb, `${programme.title.replace(/[^\w]+/g, '-')}-register.xlsx`);
    };

    const stats: [string, string | number][] = [
        ['Registered', report.data.totals.registered],
        ['Attended', report.data.totals.attended],
        ...(paid ? ([['Fully paid', report.data.totals.paid]] as [string, number][]) : []),
        ...(programme.isJoint ? ([['Guests', report.data.totals.guests]] as [string, number][]) : []),
        ...(paid ? ([['Collected', money(report.data.totals.collected)]] as [string, string][]) : []),
    ];
    const plain = stats.filter(([l]) => l !== 'Collected');
    const lonely = plain.length % 2 === 1 ? plain[plain.length - 1][0] : null;
    const heading =
        'border-b-2 border-parade pb-3 font-display text-3xl font-black uppercase leading-none dark:border-white/70';
    const ghost =
        'inline-flex items-center gap-2 rounded-lg border border-parade/20 px-4 py-2.5 text-sm font-bold hover:bg-parade/5 disabled:opacity-50 dark:border-white/20 dark:hover:bg-white/5';
    const solid =
        'inline-flex items-center gap-2 rounded-lg bg-parade px-4 py-2.5 text-sm font-bold text-white disabled:opacity-60 dark:bg-braid dark:text-ink';

    return (
        <div className="space-y-10">
            <div className="grid gap-5 lg:grid-cols-[340px_1fr]">
                <ProgrammeCard
                    p={{
                        ...programme,
                        registeredCount: report.data.totals.registered,
                        guestCount: report.data.totals.guests,
                    }}
                />
                <div className="grid grid-cols-2 content-start self-start overflow-hidden rounded-2xl bg-parade text-white sm:grid-cols-3">
                    {stats.map(([label, value]) => (
                        <div
                            key={label}
                            className={`border-b border-r border-white/10 p-5 ${label === 'Collected' || label === lonely ? 'col-span-2' : ''} ${label === lonely ? 'sm:col-span-1' : ''}`}
                        >
                            <p className="font-label text-[10px] uppercase tracking-[0.18em] text-white/55">{label}</p>
                            <p className="mt-2 font-display text-5xl font-black leading-none text-braid-bright">
                                {value}
                            </p>
                        </div>
                    ))}
                </div>
            </div>

            <CheckInPanel programmeId={id} onChecked={refresh} />

            {scope === 'association' && programme.type === 'RA_WEEK' && <PromotionsPanel programmeId={id} />}

            {isTeam && <TeamsPanel programme={programme} scope={scope} />}

            <section>
                <div className="flex flex-wrap items-end justify-between gap-3 border-b-2 border-parade pb-3 dark:border-white/70">
                    <h2 className="font-display text-3xl font-black uppercase leading-none">
                        {isTeam ? 'Everyone entered' : 'Register'} <span className="text-braid">{rows.length}</span>
                    </h2>
                    <div className="flex gap-2">
                        {scope === 'church' && !isTeam && (
                            <button onClick={() => setAdding(true)} className={solid}>
                                <UserPlus className="h-4 w-4" /> Add members
                            </button>
                        )}
                        <button onClick={exportXlsx} disabled={!rows.length} className={ghost}>
                            <Download className="h-4 w-4" /> Excel
                        </button>
                    </div>
                </div>
                {rows.length === 0 ? (
                    <div className="py-12 text-center">
                        <p className="font-display text-4xl font-black uppercase">Nobody yet</p>
                        <p className="mt-2 text-sm text-parade/60 dark:text-white/50">
                            Registered members will appear here.
                        </p>
                    </div>
                ) : (
                    <ul className="divide-y divide-parade/10 dark:divide-white/10">
                        {rows.map((r) => (
                            <li
                                key={r.id}
                                className="flex flex-col gap-3 py-4 sm:flex-row sm:items-start sm:justify-between"
                            >
                                <div className="min-w-0">
                                    <p className="font-bold">
                                        {r.member?.firstName} {r.member?.lastName}
                                    </p>
                                    <p className="font-label text-[10px] uppercase tracking-[0.14em] text-parade/55 dark:text-white/45">
                                        {r.member?.raNumber}
                                        {scope === 'association' && ` · ${r.churchName}`}
                                    </p>
                                    {fields.length > 0 && (
                                        <p className="mt-1 text-xs text-parade/65 dark:text-white/55">
                                            {fields
                                                .map((q) => [q.label, answerText(q, r.responses?.[q.id])])
                                                .filter(([, a]) => a)
                                                .map(([l, a]) => `${l}: ${a}`)
                                                .join(' · ')}
                                        </p>
                                    )}
                                </div>
                                <div className="flex flex-wrap items-center gap-x-5 gap-y-2 sm:justify-end">
                                    {paid && !isTeam && (
                                        <div className="text-sm">
                                            <span
                                                className={`inline-flex rounded-full px-2.5 py-1 font-label text-[10px] uppercase tracking-[0.12em] ${
                                                    r.paymentStatus === 'PAID'
                                                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                                                        : 'bg-braid/20'
                                                }`}
                                            >
                                                {r.paymentStatus === 'PAID' ? 'Paid' : 'Pending'}
                                            </span>
                                            <p className="mt-1 text-xs text-parade/55 dark:text-white/45">
                                                {money(Number(r.amountPaid))} of {money(Number(programme.fee))}
                                            </p>
                                            {r.paymentStatus !== 'PAID' && scope !== 'association' && (
                                                <PayChoice
                                                    due={Number(programme.fee)}
                                                    paid={Number(r.amountPaid)}
                                                    busy={payOnline.isPending}
                                                    onPay={(instalment, amount) =>
                                                        payOnline.mutate({
                                                            kind: 'registrations',
                                                            id: r.id,
                                                            instalment,
                                                            amount,
                                                        })
                                                    }
                                                    className="mt-1 inline-flex items-center gap-1 text-xs font-bold underline decoration-braid decoration-2 underline-offset-4"
                                                >
                                                    <Wallet className="h-3 w-3" /> Pay online
                                                </PayChoice>
                                            )}
                                            {r.paymentStatus !== 'PAID' &&
                                                scope === 'association' &&
                                                (payFor === r.userId ? (
                                                    <form
                                                        className="mt-1 flex gap-1"
                                                        onSubmit={(e) => {
                                                            e.preventDefault();
                                                            const v = Number(amount);
                                                            if (v > 0) pay.mutate({ userId: r.userId, value: v });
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
                                                            setPayFor(r.userId);
                                                            setAmount(
                                                                String(
                                                                    Math.max(
                                                                        Number(programme.fee) - Number(r.amountPaid),
                                                                        0,
                                                                    ),
                                                                ),
                                                            );
                                                        }}
                                                        className="mt-1 inline-flex items-center gap-1 text-xs font-bold underline decoration-braid decoration-2 underline-offset-4"
                                                    >
                                                        <Wallet className="h-3 w-3" /> Record payment
                                                    </button>
                                                ))}
                                        </div>
                                    )}
                                    <span
                                        className={`font-label text-[10px] uppercase tracking-[0.14em] ${r.checkedInAt ? 'text-emerald-600 dark:text-emerald-400' : 'text-parade/40 dark:text-white/35'}`}
                                    >
                                        {r.checkedInAt ? 'Attended' : 'Not yet'}
                                    </span>
                                    {!isTeam && !r.checkedInAt && Number(r.amountPaid) === 0 && (
                                        <button
                                            onClick={() => remove.mutate(r.userId)}
                                            aria-label="Remove"
                                            className="rounded-lg p-1.5 text-parade/40 hover:bg-red-500/10 hover:text-red-500 dark:text-white/40"
                                        >
                                            <Trash2 className="h-4 w-4" />
                                        </button>
                                    )}
                                </div>
                            </li>
                        ))}
                    </ul>
                )}
            </section>

            {scope === 'association' && report.data.byChurch.length > 0 && (
                <section>
                    <h2 className={heading}>By church</h2>
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[420px] text-sm">
                            <thead>
                                <tr className="text-left font-label text-[10px] uppercase tracking-[0.16em] text-parade/55 dark:text-white/45">
                                    <th className="py-3 font-normal">Church</th>
                                    <th className="font-normal">Registered</th>
                                    <th className="font-normal">Attended</th>
                                    {paid && <th className="font-normal">Paid</th>}
                                    {paid && <th className="font-normal">Collected</th>}
                                </tr>
                            </thead>
                            <tbody>
                                {report.data.byChurch.map((c) => (
                                    <tr
                                        key={c.churchId ?? 'none'}
                                        className="border-t border-parade/10 dark:border-white/10"
                                    >
                                        <td className="py-3 font-bold">{c.churchName}</td>
                                        <td className="font-display text-2xl font-extrabold">{c.registered}</td>
                                        <td className="font-display text-2xl font-extrabold">{c.attended}</td>
                                        {paid && <td className="font-display text-2xl font-extrabold">{c.paid}</td>}
                                        {paid && (
                                            <td className="font-display text-2xl font-extrabold">
                                                {money(c.collected)}
                                            </td>
                                        )}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </section>
            )}

            {scope === 'association' && programme.isJoint && (
                <section>
                    <h2 className={heading}>Guests · Lydia Ambassadors</h2>
                    <p className="mt-3 text-sm text-parade/60 dark:text-white/50">
                        Guests attend this programme but are not portal members. One name per line.
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                        {(guestsQ.data ?? []).map((g) => (
                            <span
                                key={g.id}
                                className="inline-flex items-center gap-2 rounded-full bg-purple-500/12 px-3 py-1 text-sm font-semibold text-purple-700 dark:text-purple-300"
                            >
                                {g.name}
                                <button
                                    onClick={() => removeGuest.mutate(g.id)}
                                    aria-label="Remove guest"
                                    className="opacity-60 hover:text-red-500 hover:opacity-100"
                                >
                                    ×
                                </button>
                            </span>
                        ))}
                    </div>
                    <textarea
                        value={guestText}
                        onChange={(e) => setGuestText(e.target.value)}
                        rows={3}
                        placeholder={'Grace Adeyemi\nRuth Bello'}
                        className="mt-3 w-full px-3 py-2 text-sm"
                    />
                    <button
                        onClick={() => addGuests.mutate()}
                        disabled={!guestText.trim() || addGuests.isPending}
                        className={`${solid} mt-2`}
                    >
                        Add guests
                    </button>
                </section>
            )}

            {adding && (
                <div
                    className="dash-theme font-body fixed inset-0 z-50 flex justify-end bg-ink/70 backdrop-blur-sm animate-in fade-in duration-200"
                    onMouseDown={(e) => e.target === e.currentTarget && closeAdd()}
                    role="dialog"
                    aria-modal="true"
                    aria-label="Add members"
                >
                    <aside className="flex h-full w-full max-w-xl flex-col bg-chalk text-parade shadow-2xl animate-in slide-in-from-right duration-300 dark:bg-[#07102b] dark:text-slate-200">
                        <div className="relative bg-parade px-6 py-5 text-white">
                            <p className="font-label text-[11px] uppercase tracking-[0.24em] text-braid">
                                {step === 'pick' ? 'Choose members' : 'Their details'}
                            </p>
                            <h2 className="mt-1 font-display text-4xl font-black uppercase leading-[0.9]">
                                {programme.title}
                            </h2>
                            <div className="absolute inset-x-0 bottom-0 h-1 bg-braid" />
                        </div>
                        {step === 'pick' ? (
                            <div className="custom-scrollbar flex-1 space-y-1 overflow-y-auto p-5">
                                {members.isLoading ? (
                                    <Loader2 className="h-5 w-5 animate-spin text-braid" />
                                ) : candidates.length === 0 ? (
                                    <p className="text-sm text-parade/60 dark:text-white/50">
                                        Everyone is already registered.
                                    </p>
                                ) : (
                                    candidates.map((m) => (
                                        <label
                                            key={m.id}
                                            className={`flex cursor-pointer items-center gap-3 rounded-xl border-2 p-3 transition-colors ${
                                                picked.includes(m.id)
                                                    ? 'border-braid bg-braid/12'
                                                    : 'border-transparent hover:bg-parade/5 dark:hover:bg-white/5'
                                            }`}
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
                                            <span className="text-sm font-semibold">
                                                {m.firstName} {m.lastName}
                                            </span>
                                            <span className="ml-auto font-label text-[10px] tracking-wider opacity-55">
                                                {m.raNumber}
                                            </span>
                                        </label>
                                    ))
                                )}
                            </div>
                        ) : (
                            <div className="custom-scrollbar flex-1 space-y-4 overflow-y-auto p-5">
                                <div
                                    role="radiogroup"
                                    className="inline-flex gap-1 rounded-xl bg-parade/[0.06] p-1 dark:bg-white/[0.06]"
                                >
                                    {[
                                        { k: true, t: 'Same answers for everyone' },
                                        { k: false, t: 'Different for each member' },
                                    ].map((o) => (
                                        <button
                                            key={o.t}
                                            type="button"
                                            role="radio"
                                            aria-checked={same === o.k}
                                            onClick={() => setSame(o.k)}
                                            className={`rounded-lg px-3.5 py-2 text-sm font-bold transition-colors ${same === o.k ? 'bg-parade text-white dark:bg-braid dark:text-ink' : 'opacity-60'}`}
                                        >
                                            {o.t}
                                        </button>
                                    ))}
                                </div>
                                {same ? (
                                    <RegistrationFields
                                        fields={fields}
                                        values={shared}
                                        errors={formErrors.all ?? {}}
                                        idPrefix="all"
                                        onChange={(fid, v) =>
                                            setShared((x) => ({ ...x, [fid]: v as Responses[string] }))
                                        }
                                    />
                                ) : (
                                    picked.map((uid) => {
                                        const m = candidates.find((c) => c.id === uid);
                                        return (
                                            <div
                                                key={uid}
                                                className="rounded-xl border border-parade/15 bg-white p-4 dark:border-white/15 dark:bg-white/[0.04]"
                                            >
                                                <p className="mb-3 font-display text-2xl font-extrabold uppercase leading-none">
                                                    {m?.firstName} {m?.lastName}
                                                </p>
                                                <RegistrationFields
                                                    fields={fields}
                                                    values={each[uid] ?? {}}
                                                    errors={formErrors[uid] ?? {}}
                                                    idPrefix={uid}
                                                    onChange={(fid, v) =>
                                                        setEach((x) => ({
                                                            ...x,
                                                            [uid]: { ...(x[uid] ?? {}), [fid]: v as Responses[string] },
                                                        }))
                                                    }
                                                />
                                            </div>
                                        );
                                    })
                                )}
                            </div>
                        )}
                        <div className="flex items-center justify-between gap-3 border-t border-parade/10 p-4 dark:border-white/10">
                            {step === 'pick' && candidates.length > 0 ? (
                                <button
                                    onClick={() =>
                                        setPicked(
                                            picked.length === candidates.length ? [] : candidates.map((c) => c.id),
                                        )
                                    }
                                    className="text-sm font-bold underline decoration-braid decoration-2 underline-offset-4"
                                >
                                    {picked.length === candidates.length ? 'Clear' : 'Select all'}
                                </button>
                            ) : step === 'answers' ? (
                                <button
                                    onClick={() => setStep('pick')}
                                    className="text-sm font-bold underline decoration-braid decoration-2 underline-offset-4"
                                >
                                    ← Back
                                </button>
                            ) : (
                                <span />
                            )}
                            <div className="flex gap-2">
                                <button onClick={closeAdd} className={ghost}>
                                    Cancel
                                </button>
                                {step === 'pick' && fields.length > 0 ? (
                                    <button
                                        onClick={() => setStep('answers')}
                                        disabled={!picked.length}
                                        className={solid}
                                    >
                                        Next: details for {picked.length || ''}
                                    </button>
                                ) : (
                                    <button
                                        disabled={!picked.length || addMembers.isPending}
                                        onClick={() => {
                                            if (fields.length === 0) return addMembers.mutate({ userIds: picked });
                                            const errs: Record<string, Record<string, string>> = {};
                                            if (same) {
                                                const e = missingAnswers(fields, shared);
                                                if (Object.keys(e).length) errs.all = e;
                                            } else {
                                                for (const uid of picked) {
                                                    const e = missingAnswers(fields, each[uid] ?? {});
                                                    if (Object.keys(e).length) errs[uid] = e;
                                                }
                                            }
                                            setFormErrors(errs);
                                            if (Object.keys(errs).length)
                                                return toast.error(
                                                    'Some answers are missing',
                                                    'Fill in the required questions.',
                                                );
                                            addMembers.mutate(
                                                same
                                                    ? { userIds: picked, responses: shared }
                                                    : {
                                                          entries: picked.map((uid) => ({
                                                              userId: uid,
                                                              responses: each[uid] ?? {},
                                                          })),
                                                      },
                                            );
                                        }}
                                        className={solid}
                                    >
                                        Register {picked.length || ''}
                                    </button>
                                )}
                            </div>
                        </div>
                    </aside>
                </div>
            )}
        </div>
    );
}
