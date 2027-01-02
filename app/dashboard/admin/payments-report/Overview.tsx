'use client';

import { useMemo } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { AlertTriangle, Info } from 'lucide-react';
import { monthLabel, naira, PaymentReport, STREAM_LABEL } from '@/lib/paymentReport';
import { Block, Legend, muted, pct, Segment, StackBar, STREAM_COLOR } from './ui';

/** The first thing on the page: how much payers paid and exactly who ended up with it. */
export default function Overview({
    d,
    periodText,
    go,
}: {
    d: PaymentReport;
    periodText: string;
    go: (t: string) => void;
}) {
    const t = d.summary.totals;
    const paid = Math.round((t.gross + t.payerFee) * 100) / 100;
    const orgs = t.owedToOrganisations;
    const net = t.net;
    const gateway = Math.max(Math.round((paid - net - orgs) * 100) / 100, 0);
    const flow: Segment[] = [
        { name: 'Kept by the association', value: net, color: '#d4a93c' },
        { name: 'Owed to organisations', value: orgs, color: '#fb7185' },
        { name: 'Taken by the gateway', value: gateway, color: '#94a3b8' },
    ];
    const gap = Math.round((gateway - t.payerFee) * 100) / 100;
    const chart = useMemo(
        () => d.summary.byMonth.map((m) => ({ month: monthLabel(m.month), Received: m.totals.gross })),
        [d],
    );
    const streams = Object.entries(d.summary.byStream).sort(([, a], [, b]) => b.gross - a.gross);
    const biggest = Math.max(...streams.map(([, v]) => v.gross), 1);
    const online = d.summary.byMethod.ONLINE?.gross ?? 0;
    const byHand = d.summary.byMethod.MANUAL?.gross ?? 0;
    const unapplied = d.reconciliation.unapplied;
    const heldOpen = d.held.review.filter((h) => !h.resolved);
    const alerts: { key: string; text: React.ReactNode; action?: [string, string] }[] = [];
    if (unapplied.length > 0)
        alerts.push({
            key: 'unapplied',
            text: (
                <>
                    <b>{unapplied.length} paid online</b> {unapplied.length === 1 ? 'payment has' : 'payments have'} no
                    matching record ({naira(unapplied.reduce((s, u) => s + u.amount, 0))}). Check before relying on the
                    totals.
                </>
            ),
            action: ['See the bank tab', 'bank'],
        });
    if (heldOpen.length > 0)
        alerts.push({
            key: 'held',
            text: (
                <>
                    <b>{naira(d.held.reviewTotal)}</b> is held for review and is not counted as received (
                    {heldOpen.length} payment{heldOpen.length === 1 ? '' : 's'}).
                </>
            ),
            action: ['Review them', 'bank'],
        });
    if (d.summary.gatewayFee.notSetCount > 0)
        alerts.push({
            key: 'notset',
            text: (
                <>
                    <b>
                        {d.summary.gatewayFee.notSetCount} online payment
                        {d.summary.gatewayFee.notSetCount === 1 ? '' : 's'}
                    </b>{' '}
                    {d.summary.gatewayFee.notSetCount === 1 ? 'has' : 'have'} no gateway charge yet, so the gateway
                    figure is understated.
                </>
            ),
            action: ['Set the rate', 'bank'],
        });

    return (
        <div className="space-y-4 sm:space-y-5">
            {alerts.length > 0 && (
                <div className="no-print space-y-2">
                    {alerts.map((a) => (
                        <div
                            key={a.key}
                            className="flex items-start gap-3 rounded-xl border border-braid/50 bg-braid/10 p-3.5 text-sm"
                        >
                            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-braid" aria-hidden />
                            <p className="flex-1">{a.text}</p>
                            {a.action && (
                                <button
                                    onClick={() => go(a.action![1])}
                                    className="shrink-0 font-bold underline decoration-braid decoration-2 underline-offset-4"
                                >
                                    {a.action[0]}
                                </button>
                            )}
                        </div>
                    ))}
                </div>
            )}

            {/* The signature block: one number, then where it went. */}
            <section className="rpt-card rpt-hero overflow-hidden rounded-2xl bg-parade text-white">
                <div className="p-5 sm:p-7">
                    <p className="font-label text-[10px] uppercase tracking-[0.24em] text-braid-bright">
                        Kept by the association · {periodText}
                    </p>
                    <p className="mt-2 font-display text-5xl font-black leading-none text-braid-bright sm:text-6xl">
                        {naira(net)}
                    </p>
                    <p className="mt-2 text-sm text-white/70">
                        From {t.count} payment{t.count === 1 ? '' : 's'}. Payers paid {naira(paid)} in all.
                    </p>
                    <div className="mt-6">
                        <StackBar segments={flow} height={16} />
                    </div>
                    <div className="mt-5">
                        <Legend items={flow} total={paid} dark />
                    </div>
                </div>
                <div className="flex items-start gap-2.5 border-t border-white/15 bg-black/20 px-5 py-3.5 text-sm text-white/80 sm:px-7">
                    <Info className="mt-0.5 h-4 w-4 shrink-0 text-braid-bright" aria-hidden />
                    {t.payerFee > 0 ? (
                        gap > 0.5 ? (
                            <p>
                                Payers added <b>{naira(t.payerFee)}</b> for the gateway, which took{' '}
                                <b>{naira(gateway)}</b>. The association absorbed the <b>{naira(gap)}</b> difference,
                                mostly on earlier payments made before payers covered the charge.
                            </p>
                        ) : (
                            <p>
                                Payers added <b>{naira(t.payerFee)}</b> on top of their prices and it covered the
                                gateway in full. The association received every price in full.
                            </p>
                        )
                    ) : (
                        <p>
                            The gateway took <b>{naira(gateway)}</b>. These payments were made before payers covered the
                            charge, so the association paid it.
                        </p>
                    )}
                </div>
            </section>

            <div className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-1 scroll-pl-4 sm:mx-0 sm:grid sm:grid-cols-4 sm:overflow-visible sm:px-0">
                {[
                    ['Prices received', naira(t.gross), `${t.count} payments`],
                    ['Charges paid by payers', naira(t.payerFee), 'On top of the price'],
                    ['Portal fees', naira(t.portalFee), 'Our fee on organisation exams'],
                    [
                        'Held for review',
                        naira(d.held.reviewTotal),
                        `${d.held.pendingCount} unfinished · ${d.held.expiredCount} expired`,
                    ],
                ].map(([name, value, note]) => (
                    <div
                        key={name}
                        className="rpt-card min-w-[11.5rem] shrink-0 snap-start rounded-2xl border border-parade/12 bg-white p-4 dark:border-white/10 dark:bg-white/[0.04] sm:min-w-0"
                    >
                        <p className="font-label text-[10px] uppercase tracking-[0.16em] text-parade/55 dark:text-white/50">
                            {name}
                        </p>
                        <p className="mt-1 font-display text-2xl font-extrabold leading-none">{value}</p>
                        <p className={`mt-1.5 text-xs ${muted}`}>{note}</p>
                    </div>
                ))}
            </div>

            <div className="grid gap-4 sm:gap-5 lg:grid-cols-2">
                <Block title="By type of payment" hint="What each kind of payment brought in.">
                    {streams.length === 0 ? (
                        <p className={`text-sm ${muted}`}>No payments in this period.</p>
                    ) : (
                        <ul className="space-y-4">
                            {streams.map(([k, v]) => (
                                <li key={k}>
                                    <div className="flex items-baseline justify-between gap-3">
                                        <span className="flex items-center gap-2 text-sm font-semibold">
                                            <span
                                                className="h-2.5 w-2.5 rounded-full"
                                                style={{ background: STREAM_COLOR[k] }}
                                            />
                                            {STREAM_LABEL[k] ?? k}
                                        </span>
                                        <span className="font-display text-lg font-extrabold">{naira(v.gross)}</span>
                                    </div>
                                    <div className="mt-1.5 h-2 rounded-full bg-parade/10 dark:bg-white/10">
                                        <div
                                            className="h-full rounded-full"
                                            style={{
                                                width: `${(v.gross / biggest) * 100}%`,
                                                background: STREAM_COLOR[k],
                                            }}
                                        />
                                    </div>
                                    <p className={`mt-1 text-xs ${muted}`}>
                                        {v.count} payment{v.count === 1 ? '' : 's'} · {pct(v.gross, t.gross)}% of all
                                    </p>
                                </li>
                            ))}
                        </ul>
                    )}
                </Block>

                <div className="space-y-4 sm:space-y-5">
                    <Block title="Online or by hand" hint="How the money reached the association.">
                        <StackBar
                            segments={[
                                { name: 'Online', value: online, color: '#0b1b4a' },
                                { name: 'Recorded by hand', value: byHand, color: '#d4a93c' },
                            ]}
                        />
                        <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
                            <p>
                                <span className="mr-2 inline-block h-2.5 w-2.5 rounded-full bg-parade dark:bg-white" />
                                Online
                                <b className="block font-display text-lg">{naira(online)}</b>
                            </p>
                            <p>
                                <span className="mr-2 inline-block h-2.5 w-2.5 rounded-full bg-braid" />
                                By hand
                                <b className="block font-display text-lg">{naira(byHand)}</b>
                            </p>
                        </div>
                    </Block>
                    <Block title="Month by month">
                        {chart.length === 0 ? (
                            <p className={`text-sm ${muted}`}>Nothing to chart yet.</p>
                        ) : (
                            <div className="h-44">
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={chart}>
                                        <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                        <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                                        <YAxis
                                            tick={{ fontSize: 10 }}
                                            tickFormatter={(v) => `${Math.round(Number(v) / 1000)}k`}
                                            width={36}
                                        />
                                        <Tooltip formatter={(v) => naira(Number(v))} />
                                        <Bar
                                            dataKey="Received"
                                            fill="#d4a93c"
                                            radius={[4, 4, 0, 0]}
                                            isAnimationActive={false}
                                        />
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        )}
                    </Block>
                </div>
            </div>
        </div>
    );
}
