'use client';

import Loader from '@/components/Loader';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ChevronDown, Plus, X } from 'lucide-react';
import ProtectedRoute from '@/components/ProtectedRoute';
import api from '@/lib/api';
import { useToast } from '@/context/ToastContext';
import DuesAmounts from '@/components/DuesAmounts';
import { ChurchDuesRow, DuesYear, formatDate, formatDateTime, isOverdue, paidEnoughForExams } from '@/lib/dues';
import { apiMessage, money } from '@/lib/programmes';
import { PageHead } from '@/components/dashboard/ui';

type Edit = { id: string; mode: 'pay' | 'amount' };

function StatusTag({ tone, children }: { tone: 'paid' | 'overdue' | 'pending' | 'unset'; children: React.ReactNode }) {
    const styles = {
        paid: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400',
        overdue: 'bg-red-500/15 text-red-700 dark:text-red-400',
        pending: 'bg-braid/20 text-parade dark:text-braid-bright',
        unset: 'bg-parade/8 text-parade/60 dark:bg-white/10 dark:text-white/55',
    }[tone];
    return (
        <span
            className={`inline-flex rounded-full px-2.5 py-1 font-label text-[10px] uppercase tracking-[0.14em] ${styles}`}
        >
            {children}
        </span>
    );
}

function YearDetail({ y }: { y: DuesYear }) {
    const qc = useQueryClient();
    const toast = useToast();
    const detail = useQuery<{ totals: NonNullable<DuesYear['totals']>; churches: ChurchDuesRow[] }>({
        queryKey: ['dues', y.id],
        queryFn: async () => (await api.get(`/dues/${y.id}`)).data.data,
    });
    const [edit, setEdit] = useState<Edit | null>(null);
    const [amount, setAmount] = useState('');
    const [note, setNote] = useState('');
    const refresh = () => qc.invalidateQueries({ queryKey: ['dues'] });
    const done = () => {
        setEdit(null);
        setAmount('');
        setNote('');
        refresh();
    };
    const pay = useMutation({
        mutationFn: (v: { rowId: string; amount: number; note: string }) =>
            api.post(`/dues/rows/${v.rowId}/payments`, { amount: v.amount, note: v.note || null }),
        onSuccess: () => {
            done();
            toast.success('Payment recorded', 'The church balance is updated.');
        },
        onError: (e) => toast.error('Could not record the payment', apiMessage(e, 'Please try again.')),
    });
    const adjust = useMutation({
        mutationFn: (v: { rowId: string; amountDue: number }) =>
            api.patch(`/dues/rows/${v.rowId}`, { amountDue: v.amountDue }),
        onSuccess: () => {
            done();
            toast.success('Amount changed', 'The amount for this church is updated.');
        },
        onError: (e) => toast.error('Could not change the amount', apiMessage(e, 'Please try again.')),
    });
    const allow = useMutation({
        mutationFn: (v: { rowId: string; allow: boolean }) =>
            api.patch(`/dues/rows/${v.rowId}/allow-exams`, { allow: v.allow }),
        onSuccess: (_d, v) => {
            refresh();
            toast.success(
                v.allow ? 'Exams allowed' : 'Permission withdrawn',
                v.allow
                    ? 'Members of this church can sit exams this year.'
                    : 'Exams are locked again until the dues are paid.',
            );
        },
        onError: (e) => toast.error('Could not change the permission', apiMessage(e, 'Please try again.')),
    });
    const giveAmount = useMutation({
        mutationFn: (v: { churchId: string; amount: number }) => api.put(`/dues/${y.id}/amounts`, { amounts: [v] }),
        onSuccess: () => {
            done();
            toast.success('Amount set', 'The church can now pay it.');
        },
        onError: (e) => toast.error('Could not set the amount', apiMessage(e, 'Please try again.')),
    });

    if (detail.isLoading || !detail.data)
        return (
            <div className="p-6">
                <Loader />
            </div>
        );

    const link =
        'text-sm font-bold text-parade underline decoration-braid decoration-2 underline-offset-4 dark:text-braid-bright';

    return (
        <ul className="divide-y divide-parade/10 border-t border-parade/10 dark:divide-white/10 dark:border-white/10">
            {detail.data.churches.map((c) => {
                const key = c.id ?? c.churchId;
                const unset = c.id === null || c.amountDue === null;
                const owed = c.amountDue ?? 0;
                const paidAmt = Number(c.amountPaid);
                const paid = c.paymentStatus === 'PAID';
                const overdue = !paid && isOverdue(y, paid);
                const editing = edit?.id === key ? edit.mode : null;
                const startEdit = (mode: Edit['mode']) => {
                    setEdit({ id: key, mode });
                    setNote('');
                    setAmount(mode === 'pay' ? String(Math.max(owed - paidAmt, 0)) : unset ? '' : String(owed));
                };
                return (
                    <li key={key} className="px-4 py-4 sm:px-6">
                        <div className="grid gap-x-6 gap-y-3 sm:grid-cols-[minmax(0,1.5fr)_8rem_8rem_minmax(15rem,auto)] sm:items-center">
                            <div className="flex items-center justify-between gap-3 sm:block">
                                <div>
                                    <p className="font-semibold">{c.churchName}</p>
                                    {c.lastPaymentAt && (
                                        <p className="font-label text-[10px] tracking-wide text-parade/50 dark:text-white/45">
                                            Last paid {formatDateTime(c.lastPaymentAt)}
                                        </p>
                                    )}
                                </div>
                                <span className="sm:hidden">
                                    {unset ? (
                                        <StatusTag tone="unset">No amount</StatusTag>
                                    ) : (
                                        <StatusTag tone={paid ? 'paid' : overdue ? 'overdue' : 'pending'}>
                                            {paid ? 'Paid' : overdue ? 'Overdue' : 'Pending'}
                                        </StatusTag>
                                    )}
                                </span>
                            </div>
                            {unset ? (
                                <p className="text-sm text-parade/55 sm:col-span-2 dark:text-white/45">
                                    Amount not set yet
                                </p>
                            ) : (
                                <div className="grid grid-cols-2 gap-4 sm:contents">
                                    <div>
                                        <p className="font-label text-[10px] uppercase tracking-[0.18em] text-parade/50 dark:text-white/45">
                                            Owes
                                        </p>
                                        <p className="font-display text-2xl font-extrabold leading-tight">
                                            {money(owed)}
                                        </p>
                                    </div>
                                    <div>
                                        <p className="font-label text-[10px] uppercase tracking-[0.18em] text-parade/50 dark:text-white/45">
                                            {paidAmt > 0 && !paid ? 'Part paid' : 'Paid'}
                                        </p>
                                        <p
                                            className={`font-display text-2xl font-extrabold leading-tight ${paid ? 'text-emerald-600 dark:text-emerald-400' : ''}`}
                                        >
                                            {money(paidAmt)}
                                        </p>
                                    </div>
                                </div>
                            )}
                            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 sm:justify-end">
                                {!unset && (
                                    <span className="hidden sm:inline-flex">
                                        <StatusTag tone={paid ? 'paid' : overdue ? 'overdue' : 'pending'}>
                                            {paid ? 'Paid' : overdue ? 'Overdue' : 'Pending'}
                                        </StatusTag>
                                    </span>
                                )}
                                {unset ? (
                                    <button onClick={() => startEdit('amount')} className={link}>
                                        Set amount
                                    </button>
                                ) : (
                                    <>
                                        {!paid && (
                                            <button onClick={() => startEdit('pay')} className={link}>
                                                Record payment
                                            </button>
                                        )}
                                        {paidAmt > 0 && !paid && c.id && !paidEnoughForExams(owed, paidAmt) && (
                                            <button
                                                onClick={() => allow.mutate({ rowId: c.id!, allow: !c.examsAllowedAt })}
                                                disabled={allow.isPending}
                                                className={`${link} disabled:opacity-60`}
                                            >
                                                {c.examsAllowedAt ? 'Withdraw exam permission' : 'Allow exams'}
                                            </button>
                                        )}
                                        <button
                                            onClick={() => startEdit('amount')}
                                            className="text-sm font-semibold text-parade/60 hover:text-parade dark:text-white/55 dark:hover:text-white"
                                        >
                                            Change amount
                                        </button>
                                    </>
                                )}
                            </div>
                        </div>

                        {editing && (
                            <form
                                className="mt-4 grid gap-3 rounded-xl bg-parade/[0.05] p-4 dark:bg-white/[0.05] sm:grid-cols-[10rem_1fr_auto]"
                                onSubmit={(e) => {
                                    e.preventDefault();
                                    const v = Number(amount);
                                    if (editing === 'pay') {
                                        if (v > 0 && c.id) pay.mutate({ rowId: c.id, amount: v, note });
                                    } else if (amount.trim() !== '' && v >= 0) {
                                        if (c.id) adjust.mutate({ rowId: c.id, amountDue: v });
                                        else giveAmount.mutate({ churchId: c.churchId, amount: v });
                                    }
                                }}
                            >
                                <div>
                                    <label className="mb-1.5 block font-label text-[10px] uppercase tracking-[0.18em] text-parade/55 dark:text-white/50">
                                        {editing === 'pay' ? 'Amount received (₦)' : `${y.year} amount (₦)`}
                                    </label>
                                    <input
                                        autoFocus
                                        type="number"
                                        min={editing === 'pay' ? 1 : 0}
                                        inputMode="numeric"
                                        value={amount}
                                        onChange={(e) => setAmount(e.target.value)}
                                        className="h-11 w-full px-3 text-sm"
                                    />
                                </div>
                                {editing === 'pay' ? (
                                    <div>
                                        <label className="mb-1.5 block font-label text-[10px] uppercase tracking-[0.18em] text-parade/55 dark:text-white/50">
                                            Note (optional)
                                        </label>
                                        <input
                                            value={note}
                                            onChange={(e) => setNote(e.target.value)}
                                            maxLength={200}
                                            className="h-11 w-full px-3 text-sm"
                                            placeholder="Cash, transfer reference…"
                                        />
                                    </div>
                                ) : (
                                    <p className="self-end pb-2.5 text-sm text-parade/55 dark:text-white/45">
                                        Changes what {c.churchName} owes for {y.year}.
                                    </p>
                                )}
                                <div className="flex items-end gap-2">
                                    <button
                                        disabled={pay.isPending || adjust.isPending || giveAmount.isPending}
                                        className="h-11 flex-1 rounded-lg bg-parade px-5 text-sm font-bold text-white disabled:opacity-60 sm:flex-none dark:bg-braid dark:text-ink"
                                    >
                                        {pay.isPending || adjust.isPending || giveAmount.isPending ? 'Saving…' : 'Save'}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setEdit(null)}
                                        className="h-11 rounded-lg border border-parade/20 px-4 text-sm font-bold dark:border-white/20"
                                    >
                                        Cancel
                                    </button>
                                </div>
                            </form>
                        )}
                    </li>
                );
            })}
        </ul>
    );
}

export default function AdminDuesPage() {
    const qc = useQueryClient();
    const toast = useToast();
    const { data: years = [], isLoading } = useQuery<DuesYear[]>({
        queryKey: ['dues'],
        queryFn: async () => (await api.get('/dues')).data.data.years,
    });
    const [open, setOpen] = useState<string | null>(null);
    const [creating, setCreating] = useState(false);
    const [form, setForm] = useState({ year: String(new Date().getFullYear() + 1), dueDate: '', note: '' });
    const [amounts, setAmounts] = useState<Record<string, string>>({});
    const create = useMutation({
        mutationFn: () =>
            api.post('/dues', {
                year: Number(form.year),
                amounts: Object.entries(amounts)
                    .filter(([, v]) => v !== '' && Number(v) >= 0)
                    .map(([churchId, v]) => ({ churchId, amount: Number(v) })),
                dueDate: form.dueDate || null,
                note: form.note || null,
            }),
        onSuccess: (res) => {
            setCreating(false);
            qc.invalidateQueries({ queryKey: ['dues'] });
            setOpen(res.data.data.year.id);
            setAmounts({});
            toast.success('Dues set up', `${form.year} amounts are saved. Churches with no amount owe nothing yet.`);
        },
        onError: (e) => toast.error('Could not set up the dues', apiMessage(e, 'Please try again.')),
    });
    const canCreate = Number(form.year) >= 2000;
    const fieldLabel =
        'mb-2 block font-label text-[11px] uppercase tracking-[0.18em] text-parade/60 dark:text-white/55';

    return (
        <ProtectedRoute allowedRoles={['SYSTEM_ADMIN', 'ASSOCIATION_OFFICER']}>
            <div className="space-y-8">
                <PageHead
                    eyebrow="One payment per church per year"
                    title={
                        <>
                            Annual <span className="text-braid">dues.</span>
                        </>
                    }
                    action={
                        <button
                            onClick={() => setCreating(true)}
                            className="inline-flex items-center gap-2 rounded-lg bg-parade px-5 py-3 text-sm font-bold text-white active:scale-[0.97] dark:bg-braid dark:text-ink"
                        >
                            <Plus className="h-4 w-4" />
                            Set up a year
                        </button>
                    }
                />
                <div className="h-0.5 bg-parade dark:bg-white/70" />

                {isLoading ? (
                    <Loader />
                ) : years.length === 0 ? (
                    <div className="py-16 text-center">
                        <p className="font-display text-4xl font-black uppercase">No year yet</p>
                        <p className="mx-auto mt-2 max-w-sm text-sm text-parade/60 dark:text-white/50">
                            Set up a year to give each church the amount it pays.
                        </p>
                    </div>
                ) : (
                    <div className="space-y-5">
                        {years.map((y) => {
                            const t = y.totals;
                            const share = t && t.expected > 0 ? Math.round((t.collected / t.expected) * 100) : 0;
                            return (
                                <section
                                    key={y.id}
                                    className="overflow-hidden rounded-2xl border border-parade/12 bg-white dark:border-white/10 dark:bg-white/[0.03]"
                                >
                                    <button
                                        onClick={() => setOpen(open === y.id ? null : y.id)}
                                        aria-expanded={open === y.id}
                                        className="w-full bg-parade p-5 text-left text-white sm:p-6"
                                    >
                                        <div className="flex items-start justify-between gap-4">
                                            <div>
                                                <p className="font-display text-6xl font-black leading-none text-braid-bright sm:text-7xl">
                                                    {y.year}
                                                </p>
                                                <p className="mt-2 font-label text-[11px] uppercase tracking-[0.16em] text-white/60">
                                                    {y.dueDate
                                                        ? `Due ${formatDate(y.dueDate)}`
                                                        : 'Amount set per church'}
                                                    {t && t.notSet > 0 ? ` · ${t.notSet} not set` : ''}
                                                </p>
                                            </div>
                                            <ChevronDown
                                                className={`mt-2 h-6 w-6 shrink-0 text-white/60 transition-transform ${open === y.id ? 'rotate-180' : ''}`}
                                            />
                                        </div>
                                        {t && (
                                            <>
                                                <div className="mt-5 h-1.5 overflow-hidden rounded-full bg-white/15">
                                                    <div
                                                        className="h-full rounded-full bg-braid-bright"
                                                        style={{ width: `${share}%` }}
                                                    />
                                                </div>
                                                <dl className="mt-4 grid grid-cols-3 gap-3">
                                                    <div>
                                                        <dt className="font-label text-[10px] uppercase tracking-[0.18em] text-white/55">
                                                            Paid
                                                        </dt>
                                                        <dd className="mt-1 font-display text-2xl font-extrabold leading-none sm:text-3xl">
                                                            {t.paid}
                                                            <span className="text-base text-white/50">
                                                                {' '}
                                                                / {t.churches}
                                                            </span>
                                                        </dd>
                                                    </div>
                                                    <div>
                                                        <dt className="font-label text-[10px] uppercase tracking-[0.18em] text-white/55">
                                                            Collected
                                                        </dt>
                                                        <dd className="mt-1 font-display text-2xl font-extrabold leading-none text-emerald-400 sm:text-3xl">
                                                            {money(t.collected)}
                                                        </dd>
                                                    </div>
                                                    <div>
                                                        <dt className="font-label text-[10px] uppercase tracking-[0.18em] text-white/55">
                                                            Outstanding
                                                        </dt>
                                                        <dd className="mt-1 font-display text-2xl font-extrabold leading-none text-braid-bright sm:text-3xl">
                                                            {money(t.outstanding)}
                                                        </dd>
                                                    </div>
                                                </dl>
                                            </>
                                        )}
                                    </button>
                                    {open === y.id && <YearDetail y={y} />}
                                </section>
                            );
                        })}
                    </div>
                )}
            </div>

            {creating && (
                <div className="dash-theme font-body fixed inset-0 z-50 flex justify-end bg-ink/70 backdrop-blur-sm animate-in fade-in duration-200">
                    <div className="absolute inset-0" onClick={() => setCreating(false)} />
                    <aside className="relative flex h-full w-full max-w-xl flex-col bg-chalk text-parade shadow-2xl animate-in slide-in-from-right duration-300 dark:bg-[#07102b] dark:text-slate-200">
                        <div className="flex items-start justify-between bg-parade px-6 py-5 text-white">
                            <div>
                                <p className="font-label text-[11px] uppercase tracking-[0.24em] text-braid">
                                    New year
                                </p>
                                <h2 className="mt-1 font-display text-4xl font-black uppercase leading-[0.9]">
                                    Set up dues
                                </h2>
                            </div>
                            <button
                                onClick={() => setCreating(false)}
                                aria-label="Close"
                                className="rounded-lg p-2 hover:bg-white/10"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>
                        <form
                            onSubmit={(e) => {
                                e.preventDefault();
                                if (canCreate) create.mutate();
                            }}
                            className="flex min-h-0 flex-1 flex-col"
                        >
                            <div className="flex-1 space-y-7 overflow-y-auto px-6 py-7">
                                <div className="grid gap-5 sm:grid-cols-2">
                                    <div>
                                        <label htmlFor="d-year" className={fieldLabel}>
                                            Year
                                        </label>
                                        <input
                                            id="d-year"
                                            type="number"
                                            className="h-12 w-full px-4 text-sm"
                                            value={form.year}
                                            onChange={(e) => setForm({ ...form, year: e.target.value })}
                                        />
                                    </div>
                                    <div>
                                        <label htmlFor="d-due" className={fieldLabel}>
                                            Due date (optional)
                                        </label>
                                        <input
                                            id="d-due"
                                            type="date"
                                            className="h-12 w-full px-4 text-sm"
                                            value={form.dueDate}
                                            onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                                        />
                                    </div>
                                </div>
                                <div>
                                    <p className={fieldLabel}>What each church pays</p>
                                    <DuesAmounts previousYearId={years[0]?.id} value={amounts} onChange={setAmounts} />
                                </div>
                            </div>
                            <div className="flex gap-3 border-t border-parade/10 bg-chalk px-6 py-4 dark:border-white/10 dark:bg-[#07102b]">
                                <button
                                    type="button"
                                    onClick={() => setCreating(false)}
                                    className="rounded-lg border border-parade/20 px-6 py-3 text-sm font-bold hover:bg-parade/5 dark:border-white/20 dark:hover:bg-white/5"
                                >
                                    Cancel
                                </button>
                                <button
                                    disabled={!canCreate || create.isPending}
                                    className="flex-1 rounded-lg bg-parade py-3 text-sm font-bold text-white disabled:opacity-60 dark:bg-braid dark:text-ink"
                                >
                                    {create.isPending ? 'Saving…' : 'Set up the year'}
                                </button>
                            </div>
                        </form>
                    </aside>
                </div>
            )}
        </ProtectedRoute>
    );
}
