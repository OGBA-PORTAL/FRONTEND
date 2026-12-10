'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import ProtectedRoute from '@/components/ProtectedRoute';
import ExamFeesTable from '@/components/ExamFeesTable';
import api from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { useFeeRates, useUpdateRate } from '@/lib/examFees';
import { PageHead } from '@/components/dashboard/ui';

/** The three prices, set out like a board. The system admin edits an amount in place. */
function PriceBoard({ canEdit }: { canEdit: boolean }) {
    const rates = useFeeRates();
    const update = useUpdateRate();
    const [draft, setDraft] = useState<Record<string, string>>({});
    return (
        <div className="grid gap-px overflow-hidden rounded-2xl border border-parade/10 bg-parade/10 dark:border-white/10 dark:bg-white/10 sm:grid-cols-3">
            {(rates.data ?? []).map((r) => {
                const value = draft[r.id] ?? String(r.amount);
                const dirty = Number(value) !== Number(r.amount);
                return (
                    <div key={r.id} className="bg-parade p-6 text-white first:bg-[#0b1b4a]">
                        <p className="font-label text-[10px] uppercase tracking-[0.22em] text-braid-bright">
                            {r.label}
                        </p>
                        {canEdit ? (
                            <form
                                className="mt-3 flex items-end gap-3"
                                onSubmit={(e) => {
                                    e.preventDefault();
                                    const v = Number(value);
                                    if (v >= 0) update.mutate({ id: r.id, amount: v });
                                }}
                            >
                                <span className="font-display text-3xl font-black text-white/60">₦</span>
                                <input
                                    type="number"
                                    min="0"
                                    value={value}
                                    onChange={(e) => setDraft((d) => ({ ...d, [r.id]: e.target.value }))}
                                    aria-label={`${r.label} fee`}
                                    className="!h-auto !w-full !rounded-none !border-0 !border-b-2 !border-white/30 !bg-transparent !px-0 !py-0 font-display !text-6xl font-black leading-none tabular-nums !text-braid-bright !shadow-none focus:!border-braid-bright"
                                />
                                {dirty && (
                                    <button
                                        disabled={update.isPending}
                                        className="mb-1 rounded-lg bg-braid px-3 py-2 text-xs font-bold text-ink disabled:opacity-50"
                                    >
                                        Save
                                    </button>
                                )}
                            </form>
                        ) : (
                            <p className="mt-3 font-display text-6xl font-black leading-none tabular-nums text-braid-bright">
                                ₦{Number(r.amount).toLocaleString('en-NG')}
                            </p>
                        )}
                        <p className="mt-4 text-sm text-white/60">
                            Ranks {String(r.minLevel).padStart(2, '0')} to{' '}
                            {r.maxLevel >= 999 ? 'the last rank' : String(r.maxLevel).padStart(2, '0')}
                        </p>
                    </div>
                );
            })}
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
    const chosen = (churches.data ?? []).find((c) => c.id === churchId);

    return (
        <ProtectedRoute allowedRoles={['SYSTEM_ADMIN', 'ASSOCIATION_OFFICER']}>
            <div className="mx-auto max-w-6xl space-y-8">
                <PageHead
                    eyebrow="Fee follows the rank being sat"
                    title={
                        <>
                            Exam <span className="text-braid">fees.</span>
                        </>
                    }
                />

                <div className="space-y-3">
                    <PriceBoard canEdit={user?.role === 'SYSTEM_ADMIN'} />
                    <p className="text-sm text-parade/55 dark:text-white/45">
                        {user?.role === 'SYSTEM_ADMIN'
                            ? 'Click an amount to change it, then press Save. New prices apply to fees not yet paid; paid fees keep the amount they were paid at.'
                            : 'Only the system admin can change these prices.'}
                    </p>
                </div>

                <section>
                    <label
                        htmlFor="church"
                        className="font-label text-[11px] uppercase tracking-[0.22em] text-parade/55 dark:text-white/50"
                    >
                        Church
                    </label>
                    <select
                        id="church"
                        value={churchId}
                        onChange={(e) => setChurchId(e.target.value)}
                        className="mt-2 block h-14 w-full max-w-xl px-4 font-display text-2xl font-extrabold uppercase"
                    >
                        <option value="">Choose a church</option>
                        {(churches.data ?? []).map((c) => (
                            <option key={c.id} value={c.id}>
                                {c.name}
                            </option>
                        ))}
                    </select>
                    {!churchId && (
                        <p className="mt-3 text-sm text-parade/55 dark:text-white/45">
                            Pick a church to see who has paid, who still owes, and to record payments made outside the
                            app.
                        </p>
                    )}
                </section>

                {churchId && <ExamFeesTable key={churchId} churchId={churchId} canRecord />}
                {chosen && <span className="sr-only">Showing {chosen.name}</span>}
            </div>
        </ProtectedRoute>
    );
}
