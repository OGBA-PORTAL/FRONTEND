'use client';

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

    if (report.isLoading || regs.isLoading) return <Loader2 className="w-6 h-6 animate-spin text-slate-400" />;
    if (!programme || !report.data) return <p className="text-slate-500">Programme not found.</p>;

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

    const tile = (label: string, value: string | number) => (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4">
            <div className="text-xs text-slate-500">{label}</div>
            <div className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">{value}</div>
        </div>
    );

    return (
        <div className="space-y-6">
            <div className="grid gap-5 lg:grid-cols-[320px_1fr]">
                <ProgrammeCard
                    p={{
                        ...programme,
                        registeredCount: report.data.totals.registered,
                        guestCount: report.data.totals.guests,
                    }}
                />
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 content-start">
                    {tile('Registered', report.data.totals.registered)}
                    {tile('Attended', report.data.totals.attended)}
                    {paid && tile('Fully paid', report.data.totals.paid)}
                    {paid && tile('Collected', money(report.data.totals.collected))}
                    {programme.isJoint && tile('Guests', report.data.totals.guests)}
                </div>
            </div>

            <CheckInPanel programmeId={id} onChecked={refresh} />

            {scope === 'association' && programme.type === 'RA_WEEK' && <PromotionsPanel programmeId={id} />}

            {isTeam && <TeamsPanel programme={programme} scope={scope} />}

            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                    <h2 className="font-bold text-slate-800 dark:text-slate-100">
                        {isTeam ? `Everyone entered (${rows.length})` : `Register (${rows.length})`}
                    </h2>
                    <div className="flex gap-2">
                        {scope === 'church' && !isTeam && (
                            <button
                                onClick={() => setAdding(true)}
                                className="px-3 py-2 rounded-lg bg-blue-600 text-white text-sm flex items-center gap-2"
                            >
                                <UserPlus className="w-4 h-4" /> Add members
                            </button>
                        )}
                        <button
                            onClick={exportXlsx}
                            disabled={!rows.length}
                            className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-sm flex items-center gap-2 dark:text-slate-200 disabled:opacity-50"
                        >
                            <Download className="w-4 h-4" /> Excel
                        </button>
                    </div>
                </div>
                {rows.length === 0 ? (
                    <p className="text-sm text-slate-500">Nobody registered yet.</p>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="text-left text-xs text-slate-500">
                                    <th className="py-2">Member</th>
                                    {scope === 'association' && <th>Church</th>}
                                    {paid && !isTeam && <th>Payment</th>}
                                    <th>Attended</th>
                                    <th />
                                </tr>
                            </thead>
                            <tbody>
                                {rows.map((r) => (
                                    <tr
                                        key={r.id}
                                        className="border-t border-slate-100 dark:border-slate-800 align-top"
                                    >
                                        <td className="py-2 dark:text-slate-200">
                                            {r.member?.firstName} {r.member?.lastName}
                                            <div className="text-xs text-slate-400 font-mono">{r.member?.raNumber}</div>
                                            {fields.length > 0 && (
                                                <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                                    {fields
                                                        .map((q) => [q.label, answerText(q, r.responses?.[q.id])])
                                                        .filter(([, a]) => a)
                                                        .map(([l, a]) => `${l}: ${a}`)
                                                        .join(' · ')}
                                                </div>
                                            )}
                                        </td>
                                        {scope === 'association' && (
                                            <td className="dark:text-slate-300">{r.churchName}</td>
                                        )}
                                        {paid && !isTeam && (
                                            <td>
                                                <span
                                                    className={
                                                        r.paymentStatus === 'PAID'
                                                            ? 'text-emerald-600'
                                                            : 'text-amber-600'
                                                    }
                                                >
                                                    {r.paymentStatus === 'PAID' ? 'Paid' : 'Pending'}
                                                </span>
                                                <div className="text-xs text-slate-400">
                                                    {money(Number(r.amountPaid))} of {money(Number(programme.fee))}
                                                </div>
                                                {r.paymentStatus !== 'PAID' && scope !== 'association' && (
                                                    <button
                                                        onClick={() =>
                                                            payOnline.mutate({ kind: 'registrations', id: r.id })
                                                        }
                                                        disabled={payOnline.isPending}
                                                        className="text-xs text-blue-600 font-semibold flex items-center gap-1 mt-1"
                                                    >
                                                        <Wallet className="w-3 h-3" /> Pay online
                                                    </button>
                                                )}
                                                {r.paymentStatus !== 'PAID' &&
                                                    scope === 'association' &&
                                                    (payFor === r.userId ? (
                                                        <form
                                                            className="flex gap-1 mt-1"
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
                                                                setPayFor(r.userId);
                                                                setAmount(
                                                                    String(
                                                                        Math.max(
                                                                            Number(programme.fee) -
                                                                                Number(r.amountPaid),
                                                                            0,
                                                                        ),
                                                                    ),
                                                                );
                                                            }}
                                                            className="text-xs text-blue-600 flex items-center gap-1 mt-1"
                                                        >
                                                            <Wallet className="w-3 h-3" /> Record payment
                                                        </button>
                                                    ))}
                                            </td>
                                        )}
                                        <td>
                                            {r.checkedInAt ? (
                                                <span className="text-emerald-600">Yes</span>
                                            ) : (
                                                <span className="text-slate-400">No</span>
                                            )}
                                        </td>
                                        <td className="text-right">
                                            {!isTeam && !r.checkedInAt && Number(r.amountPaid) === 0 && (
                                                <button
                                                    onClick={() => remove.mutate(r.userId)}
                                                    aria-label="Remove"
                                                    className="p-1 text-slate-400 hover:text-red-500"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {scope === 'association' && report.data.byChurch.length > 0 && (
                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5">
                    <h2 className="font-bold text-slate-800 dark:text-slate-100 mb-3">By church</h2>
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="text-left text-xs text-slate-500">
                                <th className="py-2">Church</th>
                                <th>Registered</th>
                                <th>Attended</th>
                                {paid && <th>Paid</th>}
                                {paid && <th>Collected</th>}
                            </tr>
                        </thead>
                        <tbody>
                            {report.data.byChurch.map((c) => (
                                <tr
                                    key={c.churchId ?? 'none'}
                                    className="border-t border-slate-100 dark:border-slate-800 dark:text-slate-200"
                                >
                                    <td className="py-2">{c.churchName}</td>
                                    <td>{c.registered}</td>
                                    <td>{c.attended}</td>
                                    {paid && <td>{c.paid}</td>}
                                    {paid && <td>{money(c.collected)}</td>}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {scope === 'association' && programme.isJoint && (
                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5">
                    <h2 className="font-bold text-slate-800 dark:text-slate-100 mb-1">Guests (Lydia Ambassadors)</h2>
                    <p className="text-xs text-slate-500 mb-3">
                        Guests attend this programme but are not portal members. One name per line.
                    </p>
                    <div className="flex flex-wrap gap-2 mb-3">
                        {(guestsQ.data ?? []).map((g) => (
                            <span
                                key={g.id}
                                className="px-3 py-1 rounded-full bg-purple-50 text-purple-700 text-sm flex items-center gap-2"
                            >
                                {g.name}
                                <button
                                    onClick={() => removeGuest.mutate(g.id)}
                                    aria-label="Remove guest"
                                    className="text-purple-400 hover:text-red-500"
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
                        className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 rounded-lg text-sm"
                    />
                    <button
                        onClick={() => addGuests.mutate()}
                        disabled={!guestText.trim() || addGuests.isPending}
                        className="mt-2 px-4 py-2 rounded-lg bg-purple-600 text-white text-sm disabled:opacity-60"
                    >
                        Add guests
                    </button>
                </div>
            )}

            {adding && (
                <div
                    className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-8"
                    onMouseDown={(e) => e.target === e.currentTarget && closeAdd()}
                    role="dialog"
                    aria-modal="true"
                    aria-label="Add members"
                >
                    <div className="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-2xl max-h-[calc(100dvh-2rem)] flex flex-col overflow-hidden shadow-2xl">
                        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800">
                            <p className="text-[0.68rem] font-semibold tracking-[0.18em] uppercase text-amber-600 dark:text-amber-400">
                                {step === 'pick' ? 'Choose members' : 'Their details'}
                            </p>
                            <h2 className="font-extrabold text-lg text-slate-900 dark:text-slate-100">
                                {programme.title}
                            </h2>
                        </div>
                        {step === 'pick' ? (
                            <div className="p-5 overflow-y-auto flex-1 space-y-1">
                                {members.isLoading ? (
                                    <Loader2 className="w-5 h-5 animate-spin" />
                                ) : candidates.length === 0 ? (
                                    <p className="text-sm text-slate-500">Everyone is already registered.</p>
                                ) : (
                                    candidates.map((m) => (
                                        <label
                                            key={m.id}
                                            className="flex items-center gap-3 p-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer dark:text-slate-200"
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
                                            <span className="text-xs text-slate-400 font-mono ml-auto">
                                                {m.raNumber}
                                            </span>
                                        </label>
                                    ))
                                )}
                            </div>
                        ) : (
                            <div className="p-5 overflow-y-auto flex-1 space-y-4">
                                <div
                                    role="radiogroup"
                                    className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-slate-800 gap-1"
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
                                            className={`px-3.5 py-1.5 rounded-lg text-sm font-medium transition ${same === o.k ? 'bg-[#0e1a45] text-white dark:bg-amber-400 dark:text-[#0e1a45]' : 'text-slate-600 dark:text-slate-300'}`}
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
                                                className="rounded-xl border border-slate-200 dark:border-slate-700 p-4"
                                            >
                                                <p className="text-sm font-bold text-slate-800 dark:text-slate-100 mb-3">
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
                        <div className="p-4 border-t border-slate-100 dark:border-slate-800 flex justify-between items-center gap-3">
                            {step === 'pick' && candidates.length > 0 ? (
                                <button
                                    onClick={() =>
                                        setPicked(
                                            picked.length === candidates.length ? [] : candidates.map((c) => c.id),
                                        )
                                    }
                                    className="text-sm text-blue-600"
                                >
                                    {picked.length === candidates.length ? 'Clear' : 'Select all'}
                                </button>
                            ) : step === 'answers' ? (
                                <button onClick={() => setStep('pick')} className="text-sm text-blue-600">
                                    ← Back
                                </button>
                            ) : (
                                <span />
                            )}
                            <div className="flex gap-2">
                                <button
                                    onClick={closeAdd}
                                    className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm dark:text-slate-200"
                                >
                                    Cancel
                                </button>
                                {step === 'pick' && fields.length > 0 ? (
                                    <button
                                        onClick={() => setStep('answers')}
                                        disabled={!picked.length}
                                        className="px-4 py-2 rounded-xl bg-blue-600 text-white text-sm disabled:opacity-60"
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
                                        className="px-4 py-2 rounded-xl bg-blue-600 text-white text-sm disabled:opacity-60"
                                    >
                                        Register {picked.length || ''}
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
