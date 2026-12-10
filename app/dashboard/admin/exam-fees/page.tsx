'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import ProtectedRoute from '@/components/ProtectedRoute';
import ExamFeesTable from '@/components/ExamFeesTable';
import api from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { useFeeRates, useUpdateRate } from '@/lib/examFees';

function Rates({ canEdit }: { canEdit: boolean }) {
    const rates = useFeeRates();
    const update = useUpdateRate();
    const [draft, setDraft] = useState<Record<string, string>>({});
    return (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5">
            <h2 className="font-bold text-slate-900 dark:text-slate-100">Exam fee by category</h2>
            <p className="text-sm text-slate-500 mt-0.5">The fee follows the rank being sat.</p>
            <ul className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
                {(rates.data ?? []).map((r) => (
                    <li key={r.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <p className="font-semibold text-slate-800 dark:text-slate-200">{r.label}</p>
                            <p className="text-xs text-slate-400">
                                Levels {r.minLevel}–{r.maxLevel >= 999 ? 'last rank' : r.maxLevel}
                            </p>
                        </div>
                        {canEdit ? (
                            <form
                                className="flex items-center gap-2"
                                onSubmit={(e) => {
                                    e.preventDefault();
                                    const v = Number(draft[r.id] ?? r.amount);
                                    if (v >= 0) update.mutate({ id: r.id, amount: v });
                                }}
                            >
                                <span className="text-slate-500">₦</span>
                                <input
                                    type="number"
                                    min="0"
                                    value={draft[r.id] ?? r.amount}
                                    onChange={(e) => setDraft((d) => ({ ...d, [r.id]: e.target.value }))}
                                    aria-label={`${r.category} fee`}
                                    className="w-28 px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 text-sm"
                                />
                                <button
                                    disabled={update.isPending || Number(draft[r.id] ?? r.amount) === Number(r.amount)}
                                    className="px-3 py-1.5 rounded-lg bg-blue-600 text-white text-sm font-semibold disabled:opacity-40"
                                >
                                    Save
                                </button>
                            </form>
                        ) : (
                            <span className="font-bold">₦{Number(r.amount).toLocaleString('en-NG')}</span>
                        )}
                    </li>
                ))}
            </ul>
        </div>
    );
}

export default function AdminExamFeesPage() {
    const { user } = useAuth();
    const [churchId, setChurchId] = useState('');
    const churches = useQuery<{ id: string; name: string }[]>({
        queryKey: ['churches-list'],
        queryFn: async () => (await api.get('/churches')).data.data.churches,
    });
    return (
        <ProtectedRoute allowedRoles={['SYSTEM_ADMIN', 'ASSOCIATION_OFFICER']}>
            <div className="max-w-5xl space-y-6">
                <header>
                    <h1 className="text-3xl font-extrabold text-slate-900 dark:text-slate-100">Exam fees</h1>
                    <p className="text-slate-500 mt-1">
                        See who has paid for their next exam, church by church, and record payments made outside the
                        app.
                    </p>
                </header>
                <Rates canEdit={user?.role === 'SYSTEM_ADMIN'} />
                <div>
                    <label className="text-sm font-semibold text-slate-700 dark:text-slate-300" htmlFor="church">
                        Church
                    </label>
                    <select
                        id="church"
                        value={churchId}
                        onChange={(e) => setChurchId(e.target.value)}
                        className="block mt-1 w-full max-w-sm px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 text-sm"
                    >
                        <option value="">Choose a church…</option>
                        {(churches.data ?? []).map((c) => (
                            <option key={c.id} value={c.id}>
                                {c.name}
                            </option>
                        ))}
                    </select>
                </div>
                {churchId && <ExamFeesTable key={churchId} churchId={churchId} canRecord />}
            </div>
        </ProtectedRoute>
    );
}
