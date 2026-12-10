'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ChevronDown, Loader2, Plus, Wallet } from 'lucide-react';
import ProtectedRoute from '@/components/ProtectedRoute';
import api from '@/lib/api';
import { useToast } from '@/context/ToastContext';
import DuesAmounts from '@/components/DuesAmounts';
import { ChurchDuesRow, DuesYear, formatDate, isOverdue } from '@/lib/dues';
import { apiMessage, money } from '@/lib/programmes';

const input =
    'px-3 py-2 rounded-lg text-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 dark:text-slate-100';

function YearDetail({ y }: { y: DuesYear }) {
    const qc = useQueryClient();
    const toast = useToast();
    const detail = useQuery<{ totals: NonNullable<DuesYear['totals']>; churches: ChurchDuesRow[] }>({
        queryKey: ['dues', y.id],
        queryFn: async () => (await api.get(`/dues/${y.id}`)).data.data,
    });
    const [payFor, setPayFor] = useState<string | null>(null);
    const [amount, setAmount] = useState('');
    const [note, setNote] = useState('');
    const refresh = () => {
        qc.invalidateQueries({ queryKey: ['dues'] });
    };
    const pay = useMutation({
        mutationFn: (v: { rowId: string; amount: number; note: string }) =>
            api.post(`/dues/rows/${v.rowId}/payments`, { amount: v.amount, note: v.note || null }),
        onSuccess: () => {
            setPayFor(null);
            setAmount('');
            setNote('');
            refresh();
            toast.success('Payment recorded', 'The church balance is updated.');
        },
        onError: (e) => toast.error('Failed', apiMessage(e, 'Please try again.')),
    });
    const adjust = useMutation({
        mutationFn: (v: { rowId: string; amountDue: number }) =>
            api.patch(`/dues/rows/${v.rowId}`, { amountDue: v.amountDue }),
        onSuccess: () => {
            refresh();
            toast.success('Updated', 'The amount for this church is changed.');
        },
        onError: (e) => toast.error('Failed', apiMessage(e, 'Please try again.')),
    });

    const giveAmount = useMutation({
        mutationFn: (v: { churchId: string; amount: number }) => api.put(`/dues/${y.id}/amounts`, { amounts: [v] }),
        onSuccess: () => {
            refresh();
            toast.success('Amount set', 'The church can now pay it.');
        },
        onError: (e) => toast.error('Failed', apiMessage(e, 'Please try again.')),
    });

    if (detail.isLoading || !detail.data)
        return (
            <div className="p-4">
                <Loader2 className="w-5 h-5 animate-spin text-slate-400" />
            </div>
        );
    return (
        <div className="overflow-x-auto">
            <table className="w-full text-sm">
                <thead>
                    <tr className="text-left text-xs text-slate-500">
                        <th className="py-2">Church</th>
                        <th>Owes</th>
                        <th>Paid</th>
                        <th>Status</th>
                        <th />
                    </tr>
                </thead>
                <tbody>
                    {detail.data.churches.map((c) => {
                        if (c.id === null || c.amountDue === null)
                            return (
                                <tr key={c.churchId} className="border-t border-slate-100 dark:border-slate-800">
                                    <td className="py-2 dark:text-slate-200">{c.churchName}</td>
                                    <td colSpan={3} className="text-slate-400">
                                        Amount not set
                                    </td>
                                    <td className="text-right">
                                        <button
                                            onClick={() => {
                                                const v = window.prompt(
                                                    `Amount ${c.churchName} owes for ${y.year} (₦)`,
                                                );
                                                if (v !== null && v.trim() !== '' && Number(v) >= 0)
                                                    giveAmount.mutate({ churchId: c.churchId, amount: Number(v) });
                                            }}
                                            className="text-xs text-blue-600 font-semibold"
                                        >
                                            Set amount
                                        </button>
                                    </td>
                                </tr>
                            );
                        const rowId = c.id;
                        const owed = c.amountDue;
                        const paid = c.paymentStatus === 'PAID';
                        return (
                            <tr key={rowId} className="border-t border-slate-100 dark:border-slate-800 align-top">
                                <td className="py-2 dark:text-slate-200">{c.churchName}</td>
                                <td className="dark:text-slate-300">{money(owed)}</td>
                                <td className="dark:text-slate-300">{money(Number(c.amountPaid))}</td>
                                <td>
                                    <span
                                        className={
                                            paid
                                                ? 'text-emerald-600'
                                                : isOverdue(y, paid)
                                                  ? 'text-red-600'
                                                  : 'text-amber-600'
                                        }
                                    >
                                        {paid ? 'Paid' : isOverdue(y, paid) ? 'Overdue' : 'Pending'}
                                    </span>
                                </td>
                                <td className="text-right">
                                    {payFor === rowId ? (
                                        <form
                                            className="flex flex-wrap gap-1 justify-end"
                                            onSubmit={(e) => {
                                                e.preventDefault();
                                                const v = Number(amount);
                                                if (v > 0) pay.mutate({ rowId: rowId, amount: v, note });
                                            }}
                                        >
                                            <input
                                                autoFocus
                                                type="number"
                                                min="1"
                                                aria-label="Amount"
                                                value={amount}
                                                onChange={(e) => setAmount(e.target.value)}
                                                placeholder="₦"
                                                className={`${input} w-28`}
                                            />
                                            <input
                                                aria-label="Note"
                                                value={note}
                                                onChange={(e) => setNote(e.target.value)}
                                                placeholder="Note (optional)"
                                                className={`${input} w-36`}
                                                maxLength={200}
                                            />
                                            <button className="px-3 py-2 rounded-lg bg-emerald-600 text-white text-xs">
                                                {pay.isPending ? '…' : 'Save'}
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setPayFor(null)}
                                                className="text-xs text-slate-500 px-1"
                                            >
                                                Cancel
                                            </button>
                                        </form>
                                    ) : (
                                        <div className="flex gap-3 justify-end">
                                            {!paid && (
                                                <button
                                                    onClick={() => {
                                                        setPayFor(rowId);
                                                        setAmount(String(Math.max(owed - Number(c.amountPaid), 0)));
                                                    }}
                                                    className="text-xs text-blue-600 flex items-center gap-1"
                                                >
                                                    <Wallet className="w-3 h-3" /> Record payment
                                                </button>
                                            )}
                                            <button
                                                onClick={() => {
                                                    const v = window.prompt(
                                                        `Amount ${c.churchName} owes for ${y.year} (₦)`,
                                                        String(owed),
                                                    );
                                                    if (v !== null && v.trim() !== '' && Number(v) >= 0)
                                                        adjust.mutate({ rowId: rowId, amountDue: Number(v) });
                                                }}
                                                className="text-xs text-slate-500 hover:underline"
                                            >
                                                Change amount
                                            </button>
                                        </div>
                                    )}
                                </td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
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

    return (
        <ProtectedRoute allowedRoles={['SYSTEM_ADMIN', 'ASSOCIATION_OFFICER']}>
            <div className="space-y-6">
                <div className="flex flex-wrap items-end justify-between gap-3">
                    <div>
                        <h1 className="text-3xl font-extrabold text-slate-900 dark:text-slate-100">Annual dues</h1>
                        <p className="text-slate-500 text-sm mt-1">
                            One payment per church per year. Record what each church pays.
                        </p>
                    </div>
                    <button
                        onClick={() => setCreating(true)}
                        className="px-4 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold flex items-center gap-2"
                    >
                        <Plus className="w-4 h-4" /> Set up a year
                    </button>
                </div>

                {creating && (
                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            if (canCreate) create.mutate();
                        }}
                        className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 grid gap-3 sm:grid-cols-3 items-end"
                    >
                        <label className="text-sm dark:text-slate-200">
                            Year
                            <input
                                type="number"
                                className={`${input} w-full mt-1`}
                                value={form.year}
                                onChange={(e) => setForm({ ...form, year: e.target.value })}
                            />
                        </label>
                        <label className="text-sm dark:text-slate-200">
                            Due date (optional)
                            <input
                                type="date"
                                className={`${input} w-full mt-1`}
                                value={form.dueDate}
                                onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                            />
                        </label>
                        <div className="sm:col-span-3">
                            <p className="text-sm font-semibold dark:text-slate-200 mb-2">What each church pays</p>
                            <DuesAmounts previousYearId={years[0]?.id} value={amounts} onChange={setAmounts} />
                        </div>
                        <div className="flex gap-2">
                            <button
                                disabled={!canCreate || create.isPending}
                                className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm disabled:opacity-60"
                            >
                                {create.isPending ? 'Saving…' : 'Set up'}
                            </button>
                            <button
                                type="button"
                                onClick={() => setCreating(false)}
                                className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-sm dark:text-slate-200"
                            >
                                Cancel
                            </button>
                        </div>
                    </form>
                )}

                {isLoading ? (
                    <Loader2 className="w-6 h-6 animate-spin text-slate-400" />
                ) : years.length === 0 ? (
                    <p className="text-slate-500 text-sm">
                        No year set up yet. Use &quot;Set up a year&quot; to give each church the amount it pays for
                        that year.
                    </p>
                ) : (
                    years.map((y) => (
                        <div
                            key={y.id}
                            className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800"
                        >
                            <button
                                onClick={() => setOpen(open === y.id ? null : y.id)}
                                aria-expanded={open === y.id}
                                className="w-full p-5 flex flex-wrap items-center gap-x-8 gap-y-2 text-left"
                            >
                                <div>
                                    <p className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">
                                        {y.year}
                                    </p>
                                    <p className="text-xs text-slate-500">
                                        {y.dueDate ? `Due ${formatDate(y.dueDate)}` : 'Amount set per church'}
                                        {y.totals && y.totals.notSet > 0 ? ` · ${y.totals.notSet} not set` : ''}
                                    </p>
                                </div>
                                {y.totals && (
                                    <div className="flex gap-6 text-sm ml-auto">
                                        <div>
                                            <p className="text-slate-500 text-xs">Paid</p>
                                            <p className="font-bold dark:text-slate-100">
                                                {y.totals.paid} of {y.totals.churches} churches
                                            </p>
                                        </div>
                                        <div>
                                            <p className="text-slate-500 text-xs">Collected</p>
                                            <p className="font-bold text-emerald-600">{money(y.totals.collected)}</p>
                                        </div>
                                        <div>
                                            <p className="text-slate-500 text-xs">Outstanding</p>
                                            <p className="font-bold text-amber-600">{money(y.totals.outstanding)}</p>
                                        </div>
                                    </div>
                                )}
                                <ChevronDown
                                    className={`w-5 h-5 text-slate-400 transition ${open === y.id ? 'rotate-180' : ''}`}
                                />
                            </button>
                            {open === y.id && (
                                <div className="px-5 pb-5">
                                    <YearDetail y={y} />
                                </div>
                            )}
                        </div>
                    ))
                )}
            </div>
        </ProtectedRoute>
    );
}
