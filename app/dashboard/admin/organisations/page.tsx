'use client';

import Loader from '@/components/Loader';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Copy, Loader2, Plus, UserPlus } from 'lucide-react';
import ProtectedRoute from '@/components/ProtectedRoute';
import { PageHead } from '@/components/dashboard/ui';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { useConfirm } from '@/context/ConfirmContext';
import api from '@/lib/api';
import { OrgMoney } from '@/lib/orgMoney';
import { apiMessage, money } from '@/lib/programmes';

interface Organisation {
    id: string;
    name: string;
    code: string;
    status: 'ACTIVE' | 'SUSPENDED';
    feePerHead: number;
    admins: number;
    participants: number;
    exams: number;
    money: OrgMoney;
}
interface Earnings {
    totalFees: number;
    months: { month: string; candidates: number; gross: number; fees: number }[];
}
interface Credentials {
    org: string;
    raNumber: string;
    tempPassword: string;
}

interface OrgPerson {
    userId: string;
    firstName: string;
    lastName: string;
    raNumber: string;
    memberRole: 'ADMIN' | 'PARTICIPANT';
}

/** The admins of one organisation, with a way to remove one (their login stops working). */
function OrgAdmins({ org, onChanged }: { org: Organisation; onChanged: () => void }) {
    const qc = useQueryClient();
    const toast = useToast();
    const confirm = useConfirm();
    const people = useQuery<OrgPerson[]>({
        queryKey: ['org-admins', org.id],
        queryFn: async () => (await api.get(`/organisations/${org.id}/participants`)).data.data.participants,
    });
    const remove = useMutation({
        mutationFn: async (p: OrgPerson) =>
            (await api.delete(`/organisations/${org.id}/admins/${p.userId}`)).data.data.outcome as string,
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: ['org-admins', org.id] });
            onChanged();
            toast.success('Admin removed', 'Their login no longer works.');
        },
        onError: (e) => toast.error('Could not remove the admin', apiMessage(e, 'Please try again.')),
    });
    const admins = (people.data ?? []).filter((p) => p.memberRole === 'ADMIN');
    if (admins.length === 0) return null;
    return (
        <ul className="divide-y divide-parade/10 border-t border-parade/10 dark:divide-white/10 dark:border-white/10">
            {admins.map((a) => (
                <li key={a.userId} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-2.5 text-sm">
                    <span className="font-semibold">
                        {a.firstName} {a.lastName}
                    </span>
                    <span className="font-label text-[11px] tracking-wide text-parade/50 dark:text-white/45">
                        {a.raNumber}
                    </span>
                    <button
                        onClick={async () => {
                            if (
                                await confirm({
                                    title: `Remove ${a.firstName}?`,
                                    message: `${a.firstName} ${a.lastName} stops being an admin of ${org.name} and their login is deleted.`,
                                    confirmLabel: 'Remove admin',
                                    tone: 'danger',
                                })
                            )
                                remove.mutate(a);
                        }}
                        disabled={remove.isPending}
                        className="ml-auto text-sm font-semibold text-red-700 hover:underline disabled:opacity-60 dark:text-red-400"
                    >
                        Remove
                    </button>
                </li>
            ))}
        </ul>
    );
}

const field = 'h-11 w-full px-3 text-sm';
const lbl = 'mb-1.5 block font-label text-[10px] uppercase tracking-[0.18em] text-parade/55 dark:text-white/50';
const link =
    'text-sm font-bold text-parade underline decoration-braid decoration-2 underline-offset-4 disabled:opacity-60 dark:text-braid-bright';

/** The one place to see each outside organisation's login details, shown once, so copy them before leaving. */
function CredentialsCard({ c, onDone }: { c: Credentials; onDone: () => void }) {
    const [copied, setCopied] = useState(false);
    const text = `Login number: ${c.raNumber}\nTemporary password: ${c.tempPassword}`;
    return (
        <div className="rounded-2xl border border-braid/50 bg-braid/10 p-5">
            <p className="font-label text-[10px] uppercase tracking-[0.2em] text-braid">New admin for {c.org}</p>
            <p className="mt-2 text-sm">
                Give these to the admin now. The password is shown only once and must be changed at first sign-in.
            </p>
            <dl className="mt-3 grid gap-3 sm:grid-cols-2">
                <div>
                    <dt className={lbl}>Login number</dt>
                    <dd className="font-display text-2xl font-extrabold">{c.raNumber}</dd>
                </div>
                <div>
                    <dt className={lbl}>Temporary password</dt>
                    <dd className="font-display text-2xl font-extrabold">{c.tempPassword}</dd>
                </div>
            </dl>
            <div className="mt-4 flex gap-4">
                <button
                    onClick={() => {
                        navigator.clipboard?.writeText(text);
                        setCopied(true);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-parade px-4 py-2 text-sm font-bold text-white dark:bg-braid dark:text-ink"
                >
                    {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                    {copied ? 'Copied' : 'Copy both'}
                </button>
                <button onClick={onDone} className={link}>
                    Done
                </button>
            </div>
        </div>
    );
}

export default function OrganisationsPage() {
    const { user } = useAuth();
    const canEdit = user?.role === 'SYSTEM_ADMIN';
    const qc = useQueryClient();
    const toast = useToast();
    const confirm = useConfirm();
    const [showNew, setShowNew] = useState(false);
    const [name, setName] = useState('');
    const [code, setCode] = useState('');
    const [fee, setFee] = useState('0');
    const [adminFor, setAdminFor] = useState<string | null>(null);
    const [first, setFirst] = useState('');
    const [last, setLast] = useState('');
    const [feeFor, setFeeFor] = useState<string | null>(null);
    const [feeValue, setFeeValue] = useState('');
    const [creds, setCreds] = useState<Credentials | null>(null);
    const [payFor, setPayFor] = useState<string | null>(null);
    const [payAmount, setPayAmount] = useState('');
    const [payRef, setPayRef] = useState('');
    // One per opened payout form. With the amount and reference folded in, a retry or double-click records once,
    // while a corrected amount is a new payout.
    const [payKey, setPayKey] = useState(() => crypto.randomUUID());

    const orgs = useQuery<Organisation[]>({
        queryKey: ['organisations'],
        queryFn: async () => (await api.get('/organisations')).data.data.organisations,
    });
    const earnings = useQuery<Earnings>({
        queryKey: ['org-earnings'],
        queryFn: async () => (await api.get('/organisations/earnings')).data.data,
    });
    const refresh = () => {
        qc.invalidateQueries({ queryKey: ['organisations'] });
        qc.invalidateQueries({ queryKey: ['org-earnings'] });
    };
    const remove = useMutation({
        mutationFn: (o: Organisation) => api.delete(`/organisations/${o.id}`).then(() => o.name),
        onSuccess: (name) => {
            refresh();
            toast.success('Organisation deleted', `${name} and its unused exams are gone.`);
        },
        onError: (e) => toast.error('Could not delete the organisation', apiMessage(e, 'Please try again.')),
    });
    const payout = useMutation({
        mutationFn: (id: string) =>
            api.post(`/organisations/${id}/payouts`, {
                amount: Number(payAmount),
                reference: payRef,
                idempotencyKey: `${payKey}:${Number(payAmount)}:${payRef.trim()}`.slice(0, 100),
            }),
        onSuccess: () => {
            refresh();
            setPayFor(null);
            setPayAmount('');
            setPayRef('');
            setPayKey(crypto.randomUUID());
            toast.success('Payout recorded', 'The balance owed has gone down.');
        },
        onError: (e) => toast.error('Could not record the payout', apiMessage(e, 'Please try again.')),
    });

    const create = useMutation({
        mutationFn: () => api.post('/organisations', { name, code, feePerHead: Number(fee) || 0 }),
        onSuccess: () => {
            refresh();
            setShowNew(false);
            setName('');
            setCode('');
            setFee('0');
            toast.success('Organisation created', 'Now add its first admin.');
        },
        onError: (e) => toast.error('Could not create the organisation', apiMessage(e, 'Please try again.')),
    });
    const update = useMutation({
        mutationFn: (v: { id: string; patch: Partial<Pick<Organisation, 'status' | 'feePerHead'>> }) =>
            api.patch(`/organisations/${v.id}`, v.patch),
        onSuccess: () => {
            refresh();
            setFeeFor(null);
            toast.success('Saved');
        },
        onError: (e) => toast.error('Could not save', apiMessage(e, 'Please try again.')),
    });
    const addAdmin = useMutation({
        mutationFn: (o: Organisation) =>
            api
                .post(`/organisations/${o.id}/admins`, { firstName: first, lastName: last })
                .then((r) => ({ org: o.name, ...(r.data.data as Omit<Credentials, 'org'>) })),
        onSuccess: (c) => {
            refresh();
            setCreds(c);
            setAdminFor(null);
            setFirst('');
            setLast('');
        },
        onError: (e) => toast.error('Could not add the admin', apiMessage(e, 'Please try again.')),
    });

    return (
        <ProtectedRoute allowedRoles={['SYSTEM_ADMIN', 'ASSOCIATION_OFFICER']}>
            <div className="mx-auto max-w-5xl space-y-6">
                <PageHead
                    eyebrow="Outside bodies running exams on the portal"
                    title="Organisations"
                    action={
                        canEdit && (
                            <button
                                onClick={() => setShowNew((s) => !s)}
                                className="inline-flex h-12 items-center gap-2 rounded-lg bg-parade px-5 text-sm font-bold text-white dark:bg-braid dark:text-ink"
                            >
                                <Plus className="h-4 w-4" /> New organisation
                            </button>
                        )
                    }
                />

                {earnings.data && earnings.data.months.length > 0 && (
                    <section className="rounded-2xl border border-braid/40 bg-braid/10 p-5">
                        <p className={lbl}>Portal fees kept, all organisations</p>
                        <p className="font-display text-4xl font-extrabold leading-none">
                            {money(earnings.data.totalFees)}
                        </p>
                        <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-sm">
                            {earnings.data.months.slice(0, 6).map((m) => (
                                <li key={m.month}>
                                    <span className="font-bold">{m.month}</span> · {money(m.fees)} from {m.candidates}{' '}
                                    {m.candidates === 1 ? 'candidate' : 'candidates'}
                                </li>
                            ))}
                        </ul>
                    </section>
                )}

                {creds && <CredentialsCard c={creds} onDone={() => setCreds(null)} />}

                {showNew && (
                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            create.mutate();
                        }}
                        className="grid gap-4 rounded-2xl border border-parade/12 bg-white p-5 dark:border-white/10 dark:bg-white/[0.04] sm:grid-cols-[1fr_9rem_11rem_auto] sm:items-end"
                    >
                        <div>
                            <label htmlFor="o-name" className={lbl}>
                                Name
                            </label>
                            <input
                                id="o-name"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                className={field}
                                required
                            />
                        </div>
                        <div>
                            <label htmlFor="o-code" className={lbl}>
                                Short code
                            </label>
                            <input
                                id="o-code"
                                value={code}
                                onChange={(e) => setCode(e.target.value.toUpperCase())}
                                maxLength={10}
                                placeholder="CONF"
                                className={field}
                                required
                            />
                        </div>
                        <div>
                            <label htmlFor="o-fee" className={lbl}>
                                Our fee per head (₦)
                            </label>
                            <input
                                id="o-fee"
                                type="number"
                                min={0}
                                value={fee}
                                onChange={(e) => setFee(e.target.value)}
                                className={field}
                            />
                        </div>
                        <button
                            disabled={create.isPending}
                            className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-parade px-5 text-sm font-bold text-white disabled:opacity-60 dark:bg-braid dark:text-ink"
                        >
                            {create.isPending && <Loader2 className="h-4 w-4 animate-spin" />} Create
                        </button>
                        <p className="text-xs text-parade/55 dark:text-white/45 sm:col-span-4">
                            The code appears in every login number of that organisation, for example EXT/CONF/2026/0001.
                        </p>
                    </form>
                )}

                {orgs.isLoading ? (
                    <Loader />
                ) : (orgs.data ?? []).length === 0 ? (
                    <p className="rounded-2xl border border-dashed border-parade/20 p-10 text-center text-sm text-parade/60 dark:border-white/15 dark:text-white/50">
                        No organisations yet.{canEdit ? ' Create the first one above.' : ''}
                    </p>
                ) : (
                    <ul className="space-y-4">
                        {orgs.data!.map((o) => (
                            <li
                                key={o.id}
                                className="overflow-hidden rounded-2xl border border-parade/12 bg-white dark:border-white/10 dark:bg-white/[0.04]"
                            >
                                <div className="flex flex-wrap items-center gap-x-6 gap-y-2 bg-parade px-5 py-4 text-white">
                                    <div className="min-w-0 flex-1">
                                        <p className="font-label text-[10px] uppercase tracking-[0.2em] text-braid-bright">
                                            {o.code}
                                        </p>
                                        <h3 className="font-display text-3xl font-extrabold uppercase leading-none">
                                            {o.name}
                                        </h3>
                                    </div>
                                    <span
                                        className={`rounded-full px-3 py-1 font-label text-[10px] uppercase tracking-wider ${
                                            o.status === 'ACTIVE' ? 'bg-emerald-400 text-ink' : 'bg-white/20 text-white'
                                        }`}
                                    >
                                        {o.status === 'ACTIVE' ? 'Active' : 'Suspended'}
                                    </span>
                                </div>
                                <div className="h-1 bg-braid" />
                                <dl className="grid grid-cols-2 divide-x divide-parade/10 border-b border-parade/10 dark:divide-white/10 dark:border-white/10 sm:grid-cols-3">
                                    {[
                                        ['Our fee per head', money(o.feePerHead)],
                                        ['Admins', String(o.admins)],
                                        ['Candidates', String(o.participants)],
                                        ['Exams', String(o.exams)],
                                        ['Owed to them', money(o.money.balance)],
                                        ['Candidates paid', String(o.money.candidatesPaid)],
                                    ].map(([l, v]) => (
                                        <div key={l} className="px-5 py-3.5">
                                            <dt className={lbl}>{l}</dt>
                                            <dd className="font-display text-2xl font-extrabold leading-none">{v}</dd>
                                        </div>
                                    ))}
                                </dl>
                                {canEdit && (
                                    <div className="flex flex-wrap items-center gap-x-5 gap-y-2 px-5 py-4">
                                        <button
                                            onClick={() => {
                                                setAdminFor(adminFor === o.id ? null : o.id);
                                                setFeeFor(null);
                                            }}
                                            className={`${link} inline-flex items-center gap-1.5`}
                                        >
                                            <UserPlus className="h-4 w-4" /> Add admin
                                        </button>
                                        <button
                                            onClick={() => {
                                                setFeeFor(feeFor === o.id ? null : o.id);
                                                setFeeValue(String(o.feePerHead));
                                                setAdminFor(null);
                                            }}
                                            className={link}
                                        >
                                            Change fee
                                        </button>
                                        <button
                                            onClick={() => {
                                                setPayFor(payFor === o.id ? null : o.id);
                                                setPayAmount(String(o.money.balance));
                                                setAdminFor(null);
                                                setFeeFor(null);
                                            }}
                                            disabled={o.money.balance <= 0}
                                            className={`${link} disabled:no-underline disabled:opacity-40`}
                                        >
                                            Record payout
                                        </button>
                                        <button
                                            onClick={() =>
                                                update.mutate({
                                                    id: o.id,
                                                    patch: { status: o.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE' },
                                                })
                                            }
                                            disabled={update.isPending}
                                            className="text-sm font-semibold text-parade/60 hover:text-parade dark:text-white/55 dark:hover:text-white"
                                        >
                                            {o.status === 'ACTIVE' ? 'Suspend' : 'Reactivate'}
                                        </button>
                                        <button
                                            onClick={async () => {
                                                if (
                                                    await confirm({
                                                        title: `Delete ${o.name}?`,
                                                        message:
                                                            'Its exams, sign-up link and candidate accounts go with it. This only works if it has no payments or results; otherwise suspend it.',
                                                        confirmLabel: 'Delete organisation',
                                                        tone: 'danger',
                                                        requireText: o.code,
                                                    })
                                                )
                                                    remove.mutate(o);
                                            }}
                                            disabled={remove.isPending}
                                            className="ml-auto text-sm font-semibold text-red-700 hover:underline disabled:opacity-60 dark:text-red-400"
                                        >
                                            Delete
                                        </button>
                                    </div>
                                )}
                                {canEdit && <OrgAdmins org={o} onChanged={refresh} />}
                                {payFor === o.id && (
                                    <form
                                        onSubmit={(e) => {
                                            e.preventDefault();
                                            payout.mutate(o.id);
                                        }}
                                        className="grid gap-3 border-t border-parade/10 bg-parade/[0.04] p-5 dark:border-white/10 dark:bg-white/[0.04] sm:grid-cols-[10rem_1fr_auto] sm:items-end"
                                    >
                                        <div>
                                            <label className={lbl}>Amount paid (₦)</label>
                                            <input
                                                type="number"
                                                min={1}
                                                max={o.money.balance}
                                                value={payAmount}
                                                onChange={(e) => setPayAmount(e.target.value)}
                                                className={field}
                                                required
                                            />
                                        </div>
                                        <div>
                                            <label className={lbl}>Transfer reference</label>
                                            <input
                                                value={payRef}
                                                onChange={(e) => setPayRef(e.target.value)}
                                                placeholder="Bank transfer reference"
                                                className={field}
                                                required
                                            />
                                        </div>
                                        <button
                                            disabled={payout.isPending}
                                            className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-parade px-5 text-sm font-bold text-white disabled:opacity-60 dark:bg-braid dark:text-ink"
                                        >
                                            {payout.isPending && <Loader2 className="h-4 w-4 animate-spin" />} Record
                                            payout
                                        </button>
                                        <p className="text-xs text-parade/55 dark:text-white/45 sm:col-span-3">
                                            Record this after you have sent the money. It cannot be more than{' '}
                                            {money(o.money.balance)}, what is owed now.
                                        </p>
                                    </form>
                                )}
                                {adminFor === o.id && (
                                    <form
                                        onSubmit={(e) => {
                                            e.preventDefault();
                                            addAdmin.mutate(o);
                                        }}
                                        className="grid gap-3 border-t border-parade/10 bg-parade/[0.04] p-5 dark:border-white/10 dark:bg-white/[0.04] sm:grid-cols-[1fr_1fr_auto] sm:items-end"
                                    >
                                        <div>
                                            <label className={lbl}>First name</label>
                                            <input
                                                value={first}
                                                onChange={(e) => setFirst(e.target.value)}
                                                className={field}
                                                required
                                            />
                                        </div>
                                        <div>
                                            <label className={lbl}>Last name</label>
                                            <input
                                                value={last}
                                                onChange={(e) => setLast(e.target.value)}
                                                className={field}
                                                required
                                            />
                                        </div>
                                        <button
                                            disabled={addAdmin.isPending}
                                            className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-parade px-5 text-sm font-bold text-white disabled:opacity-60 dark:bg-braid dark:text-ink"
                                        >
                                            {addAdmin.isPending && <Loader2 className="h-4 w-4 animate-spin" />} Create
                                            admin
                                        </button>
                                    </form>
                                )}
                                {feeFor === o.id && (
                                    <form
                                        onSubmit={(e) => {
                                            e.preventDefault();
                                            update.mutate({ id: o.id, patch: { feePerHead: Number(feeValue) || 0 } });
                                        }}
                                        className="grid gap-3 border-t border-parade/10 bg-parade/[0.04] p-5 dark:border-white/10 dark:bg-white/[0.04] sm:grid-cols-[12rem_auto] sm:items-end"
                                    >
                                        <div>
                                            <label className={lbl}>Our fee per head (₦)</label>
                                            <input
                                                type="number"
                                                min={0}
                                                value={feeValue}
                                                onChange={(e) => setFeeValue(e.target.value)}
                                                className={field}
                                            />
                                        </div>
                                        <button
                                            disabled={update.isPending}
                                            className="inline-flex h-11 items-center justify-center rounded-lg bg-parade px-5 text-sm font-bold text-white disabled:opacity-60 dark:bg-braid dark:text-ink"
                                        >
                                            Save fee
                                        </button>
                                    </form>
                                )}
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </ProtectedRoute>
    );
}
