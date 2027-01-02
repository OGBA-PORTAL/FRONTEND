'use client';

import Loader from '@/components/Loader';
import PayChoice from '@/components/PayChoice';
import { useQuery } from '@tanstack/react-query';
import ProtectedRoute from '@/components/ProtectedRoute';
import api from '@/lib/api';
import {
    DuesPayment,
    DuesYear,
    duesNeededForExams,
    formatDate,
    formatDateTime,
    isOverdue,
    paidEnoughForExams,
} from '@/lib/dues';
import { usePayOnline } from '@/lib/payments';
import { money } from '@/lib/programmes';
import { PageHead } from '@/components/dashboard/ui';

function YearCard({ y }: { y: DuesYear }) {
    const mine = y.myDues;
    const payOnline = usePayOnline();
    const payments = useQuery<DuesPayment[]>({
        queryKey: ['dues', y.id, 'mine'],
        queryFn: async () => (await api.get(`/dues/${y.id}`)).data.data.payments,
        enabled: !!mine && Number(mine.amountPaid) > 0,
    });
    const shell =
        'overflow-hidden rounded-2xl border border-parade/12 bg-white dark:border-white/10 dark:bg-white/[0.04]';
    if (!mine)
        return (
            <div className={shell}>
                <div className="bg-parade p-5 text-white">
                    <p className="font-label text-[10px] uppercase tracking-[0.22em] text-braid">Annual dues</p>
                    <p className="mt-2 font-display text-7xl font-black leading-[0.85] text-braid-bright">{y.year}</p>
                </div>
                <p className="p-5 text-sm text-parade/65 dark:text-white/55">
                    The association has not set your church&apos;s amount for {y.year} yet. Nothing is owed until it is.
                </p>
            </div>
        );
    const paid = mine.paymentStatus === 'PAID';
    const owing = Math.max(Number(mine.amountDue) - Number(mine.amountPaid), 0);
    const paidEnough = paidEnoughForExams(Number(mine.amountDue), Number(mine.amountPaid));
    const overdue = isOverdue(y, paid);
    return (
        <div className={shell}>
            <div className="relative bg-parade p-5 text-white">
                <div className="flex items-start justify-between gap-3">
                    <div>
                        <p className="font-label text-[10px] uppercase tracking-[0.22em] text-braid">Annual dues</p>
                        <p className="mt-2 font-display text-7xl font-black leading-[0.85] text-braid-bright">
                            {y.year}
                        </p>
                        {y.dueDate && (
                            <p className="mt-2 font-label text-[10px] uppercase tracking-[0.14em] text-white/65">
                                {overdue ? 'Was due' : 'Due'} {formatDate(y.dueDate)}
                            </p>
                        )}
                    </div>
                    <span
                        className={`rounded-full px-3 py-1 font-label text-[10px] uppercase tracking-[0.14em] ${paid ? 'bg-emerald-400 text-ink' : overdue ? 'bg-red-500 text-white' : 'bg-braid text-ink'}`}
                    >
                        {paid ? 'Paid' : overdue ? 'Overdue' : 'Pending'}
                    </span>
                </div>
                <div className="absolute inset-x-0 bottom-0 h-1.5 bg-braid" />
            </div>
            <dl className="grid grid-cols-3 divide-x divide-parade/10 border-b border-parade/10 dark:divide-white/10 dark:border-white/10">
                {[
                    ['Amount', money(Number(mine.amountDue)), ''],
                    ['Paid', money(Number(mine.amountPaid)), 'text-emerald-600 dark:text-emerald-400'],
                    ['Balance', money(owing), owing ? 'text-amber-600 dark:text-braid-bright' : 'opacity-40'],
                ].map(([l, v, c]) => (
                    <div key={l} className="px-4 py-3.5">
                        <dt className="font-label text-[9px] uppercase tracking-[0.18em] text-parade/50 dark:text-white/45">
                            {l}
                        </dt>
                        <dd className={`mt-0.5 font-display text-2xl font-extrabold leading-none ${c}`}>{v}</dd>
                    </div>
                ))}
            </dl>
            {!paid && (
                <p
                    className={`border-b px-5 py-3 text-sm ${mine.examsAllowedAt || paidEnough ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300' : 'border-braid/40 bg-braid/10'}`}
                >
                    {paidEnough
                        ? 'You have paid at least half of the annual dues, so your members can sit exams. The rest is still due.'
                        : mine.examsAllowedAt
                          ? 'The association has allowed your members to sit exams while the rest is outstanding.'
                          : `Your members can sit exams once at least half of the dues (${money(duesNeededForExams(Number(mine.amountDue)))}) is paid, or the association allows exams.`}
                </p>
            )}
            {!paid && (
                <div className="p-5">
                    <PayChoice
                        due={Number(mine.amountDue)}
                        paid={Number(mine.amountPaid)}
                        busy={payOnline.isPending}
                        onPay={(instalment, amount) =>
                            payOnline.mutate({ kind: 'dues', id: mine.id, instalment, amount })
                        }
                        className="flex w-full items-center justify-center gap-2 rounded-lg bg-parade py-3 text-sm font-bold text-white transition-transform active:scale-[0.98] disabled:opacity-60 dark:bg-braid dark:text-ink"
                    >
                        Pay {money(owing)} online
                    </PayChoice>
                    <p className="mt-2 text-center text-xs text-parade/55 dark:text-white/45">
                        Or pay the association directly and ask them to record it.
                    </p>
                </div>
            )}
            {(payments.data?.length ?? 0) > 0 && (
                <ul className="space-y-1 border-t border-parade/10 px-5 py-4 text-sm dark:border-white/10">
                    {payments.data!.map((p) => (
                        <li key={p.id} className="flex justify-between">
                            <span className="text-parade/65 dark:text-white/55">
                                {formatDateTime(p.createdAt)}
                                {p.note ? `, ${p.note}` : ''}
                            </span>
                            <span className="font-bold">{money(Number(p.amount))}</span>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}

export default function ChurchDuesPage() {
    const { data: years = [], isLoading } = useQuery<DuesYear[]>({
        queryKey: ['dues'],
        queryFn: async () => (await api.get('/dues')).data.data.years,
    });
    return (
        <ProtectedRoute allowedRoles={['CHURCH_ADMIN']}>
            <div className="space-y-8">
                <PageHead
                    eyebrow="What your church owes each year"
                    title={
                        <>
                            Annual <span className="text-braid">dues.</span>
                        </>
                    }
                />
                {isLoading ? (
                    <Loader />
                ) : years.length === 0 ? (
                    <div className="py-12 text-center">
                        <p className="font-display text-4xl font-black uppercase">No dues set</p>
                        <p className="mt-2 text-sm text-parade/60 dark:text-white/50">
                            When the association sets dues for a year, they will appear here.
                        </p>
                    </div>
                ) : (
                    <div className="grid gap-5 md:grid-cols-2">
                        {years.map((y) => (
                            <YearCard key={y.id} y={y} />
                        ))}
                    </div>
                )}
            </div>
        </ProtectedRoute>
    );
}
