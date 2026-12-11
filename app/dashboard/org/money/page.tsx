'use client';

import { useQuery } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import ProtectedRoute from '@/components/ProtectedRoute';
import { PageHead } from '@/components/dashboard/ui';
import api from '@/lib/api';
import { OrgStatement } from '@/lib/orgMoney';
import { money } from '@/lib/programmes';

const lbl = 'font-label text-[10px] uppercase tracking-[0.18em] text-parade/55 dark:text-white/50';
const when = (d: string | null) =>
    d ? new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '';

/** What candidates paid, what the portal kept per head, and what the association still owes the organisation. */
export function OrgMoneyView({ data }: { data: OrgStatement }) {
    const s = data.summary;
    return (
        <div className="space-y-8">
            <section className="overflow-hidden rounded-2xl border border-parade/12 bg-white dark:border-white/10 dark:bg-white/[0.04]">
                <div className="bg-parade px-5 py-5 text-white sm:px-7">
                    <p className="font-label text-[10px] uppercase tracking-[0.2em] text-braid-bright">
                        Owed to you now
                    </p>
                    <p className="font-display text-5xl font-extrabold leading-none sm:text-6xl">{money(s.balance)}</p>
                </div>
                <div className="h-1 bg-braid" />
                <dl className="grid grid-cols-2 divide-x divide-parade/10 dark:divide-white/10 sm:grid-cols-4">
                    {[
                        ['Candidates paid', String(s.candidatesPaid)],
                        ['Collected', money(s.gross)],
                        [`Portal fee (${money(s.feePerHead)} each)`, money(s.platformFees)],
                        ['Paid out so far', money(s.paidOut)],
                    ].map(([l, v]) => (
                        <div key={l} className="px-5 py-4">
                            <dt className={lbl}>{l}</dt>
                            <dd className="mt-1 font-display text-2xl font-extrabold leading-none">{v}</dd>
                        </div>
                    ))}
                </dl>
            </section>

            <section>
                <h2 className="mb-3 font-display text-2xl font-extrabold uppercase">Payouts</h2>
                {data.payouts.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-parade/20 p-6 text-sm text-parade/60 dark:border-white/15 dark:text-white/50">
                        Nothing has been paid out yet. The association pays out what is owed and records it here.
                    </p>
                ) : (
                    <ul className="divide-y divide-parade/10 rounded-xl border border-parade/12 bg-white dark:divide-white/10 dark:border-white/10 dark:bg-white/[0.04]">
                        {data.payouts.map((p) => (
                            <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3">
                                <span className="text-sm">
                                    <span className="font-bold">{money(p.amount)}</span>
                                    <span className="text-parade/60 dark:text-white/55">
                                        {' '}
                                        · {p.reference}
                                        {p.note ? ` · ${p.note}` : ''}
                                    </span>
                                </span>
                                <span className={lbl}>{when(p.createdAt)}</span>
                            </li>
                        ))}
                    </ul>
                )}
            </section>

            <section>
                <h2 className="mb-3 font-display text-2xl font-extrabold uppercase">Payments received</h2>
                {data.payments.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-parade/20 p-6 text-sm text-parade/60 dark:border-white/15 dark:text-white/50">
                        No candidate has paid yet.
                    </p>
                ) : (
                    <div className="overflow-x-auto rounded-xl border border-parade/12 bg-white dark:border-white/10 dark:bg-white/[0.04]">
                        <table className="w-full min-w-[34rem] text-left text-sm">
                            <thead className={lbl}>
                                <tr>
                                    {['Candidate', 'Exam', 'Paid', 'Portal fee', 'To you', 'Date'].map((h) => (
                                        <th key={h} className="px-4 py-3 font-normal">
                                            {h}
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-parade/10 dark:divide-white/10">
                                {data.payments.map((p) => (
                                    <tr key={p.id}>
                                        <td className="px-4 py-3">
                                            <span className="font-semibold">{p.candidate}</span>
                                            <span className="block font-label text-[10px] text-parade/50 dark:text-white/45">
                                                {p.raNumber}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3">{p.exam}</td>
                                        <td className="px-4 py-3">{money(p.amount)}</td>
                                        <td className="px-4 py-3">{money(p.platformFee)}</td>
                                        <td className="px-4 py-3 font-bold">{money(p.orgAmount)}</td>
                                        <td className="px-4 py-3">{when(p.paidAt)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>
        </div>
    );
}

export default function OrgMoneyPage() {
    const mine = useQuery<{ id: string }[]>({
        queryKey: ['org-mine'],
        queryFn: async () => (await api.get('/organisations/mine')).data.data.organisations,
    });
    const orgId = mine.data?.[0]?.id;
    const money$ = useQuery<OrgStatement>({
        queryKey: ['org-money', orgId],
        queryFn: async () => (await api.get(`/organisations/${orgId}/money`)).data.data,
        enabled: !!orgId,
    });
    return (
        <ProtectedRoute allowedRoles={['ORG_ADMIN']}>
            <div className="mx-auto max-w-5xl space-y-6">
                <PageHead eyebrow="Organisation portal" title="Money" />
                {money$.data ? (
                    <OrgMoneyView data={money$.data} />
                ) : (
                    <Loader2 className="h-5 w-5 animate-spin text-braid" />
                )}
            </div>
        </ProtectedRoute>
    );
}
