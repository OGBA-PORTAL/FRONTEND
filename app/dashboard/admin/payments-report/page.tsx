'use client';

import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { AlertTriangle, Download, Loader2, Printer } from 'lucide-react';
import Loader from '@/components/Loader';
import ProtectedRoute from '@/components/ProtectedRoute';
import { PageHead } from '@/components/dashboard/ui';
import raLogo from '@/app/assets/ralogo.png';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import api from '@/lib/api';
import { formatDateTime } from '@/lib/dues';
import { apiMessage } from '@/lib/errors';
import { Church } from '@/lib/types';
import Withdrawals from './Withdrawals';
import { exportWorkbook, FEE_LABEL, monthLabel, naira, PaymentReport, STREAM_LABEL } from '@/lib/paymentReport';

type Preset = 'month' | 'year' | 'all' | 'custom';
const day = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);

function range(preset: Preset, from: string, to: string) {
    const now = new Date();
    if (preset === 'month') return { from: day(new Date(now.getFullYear(), now.getMonth(), 1)), to: day(now) };
    if (preset === 'year') return { from: `${now.getFullYear()}-01-01`, to: day(now) };
    if (preset === 'custom') return { from: from || undefined, to: to || undefined };
    return { from: undefined, to: undefined };
}

const label = 'font-label text-[10px] uppercase tracking-[0.18em] text-parade/55 dark:text-white/50';
const card = 'rounded-2xl border border-parade/12 bg-white p-5 dark:border-white/10 dark:bg-white/[0.04]';
const th =
    'px-3 py-2 text-left font-label text-[10px] font-normal uppercase tracking-[0.14em] text-parade/55 dark:text-white/50';
const td = 'px-3 py-2.5 align-top';

function Figure({ name, value, note, tone }: { name: string; value: string; note?: string; tone?: 'braid' }) {
    return (
        <div className={`${card} ${tone === 'braid' ? 'border-braid/50 bg-braid/10' : ''}`}>
            <p className={label}>{name}</p>
            <p className="mt-1 font-display text-3xl font-extrabold leading-none">{value}</p>
            {note && <p className="mt-1.5 text-xs text-parade/55 dark:text-white/45">{note}</p>}
        </div>
    );
}

/** Gateway charge settings, shown to the system admin: the estimate rule used until Bachs's real figures are entered. */
function RuleEditor({ rule }: { rule: PaymentReport['rule'] }) {
    const qc = useQueryClient();
    const toast = useToast();
    const [open, setOpen] = useState(false);
    const [percent, setPercent] = useState(rule.percent?.toString() ?? '');
    const [flat, setFlat] = useState(rule.flat?.toString() ?? '');
    const [cap, setCap] = useState(rule.cap?.toString() ?? '');
    const save = useMutation({
        mutationFn: () => {
            const n = (v: string) => (v.trim() === '' ? null : Number(v));
            return api.put('/reports/payments/rule', { percent: n(percent), flat: n(flat), cap: n(cap) });
        },
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: ['payments-report'] });
            toast.success('Rate saved', 'Estimated gateway charges now use it.');
            setOpen(false);
        },
        onError: (e) => toast.error('Could not save', apiMessage(e, 'Check the numbers and try again.')),
    });
    const unset = rule.percent === null && rule.flat === null;
    return (
        <div className="no-print">
            <button
                onClick={() => setOpen((o) => !o)}
                className="text-sm font-bold underline decoration-braid decoration-2 underline-offset-4"
            >
                {unset ? 'Set the Bachs rate' : 'Change the Bachs rate'}
            </button>
            {open && (
                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        save.mutate();
                    }}
                    className="mt-3 grid gap-3 rounded-xl bg-parade/[0.05] p-4 dark:bg-white/[0.05] sm:grid-cols-[1fr_1fr_1fr_auto] sm:items-end"
                >
                    {[
                        ['Percentage (%)', percent, setPercent, '1.5'],
                        ['Flat amount (₦)', flat, setFlat, '100'],
                        ['Cap per payment (₦, optional)', cap, setCap, '2000'],
                    ].map(([name, val, set, ph]) => (
                        <div key={String(name)}>
                            <label className={`${label} mb-1.5 block`}>{String(name)}</label>
                            <input
                                type="number"
                                min={0}
                                step="any"
                                value={String(val)}
                                onChange={(e) => (set as (v: string) => void)(e.target.value)}
                                placeholder={String(ph)}
                                className="h-11 w-full px-3 text-sm"
                            />
                        </div>
                    ))}
                    <button
                        disabled={save.isPending}
                        className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-parade px-5 text-sm font-bold text-white disabled:opacity-60 dark:bg-braid dark:text-ink"
                    >
                        {save.isPending && <Loader2 className="h-4 w-4 animate-spin" />} Save
                    </button>
                    <p className="text-xs text-parade/55 dark:text-white/45 sm:col-span-4">
                        Use the figures from Bachs&apos;s pricing. Every online payment without a real charge is
                        estimated with this, past ones included, and marked &ldquo;Estimated&rdquo;. Leave all empty to
                        show charges as not set.
                    </p>
                </form>
            )}
        </div>
    );
}

/** Where the system admin types in what Bachs really charged on one payment. */
function FeeCell({ line, canEdit }: { line: PaymentReport['lines'][number]; canEdit: boolean }) {
    const qc = useQueryClient();
    const toast = useToast();
    const [editing, setEditing] = useState(false);
    const [value, setValue] = useState(line.gatewayFee?.toString() ?? '');
    const save = useMutation({
        mutationFn: () => api.patch(`/reports/payments/${line.id}/gateway-fee`, { gatewayFee: Number(value) }),
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: ['payments-report'] });
            toast.success('Charge saved');
            setEditing(false);
        },
        onError: (e) => toast.error('Could not save', apiMessage(e, 'Enter a number of naira.')),
    });
    if (line.method === 'MANUAL') return <span className="text-parade/40 dark:text-white/35">—</span>;
    if (editing)
        return (
            <form
                onSubmit={(e) => {
                    e.preventDefault();
                    save.mutate();
                }}
                className="flex items-center gap-1.5"
            >
                <input
                    type="number"
                    min={0}
                    step="any"
                    value={value}
                    onChange={(e) => setValue(e.target.value)}
                    className="h-8 w-24 px-2 text-xs"
                    autoFocus
                />
                <button disabled={save.isPending} className="text-xs font-bold underline">
                    Save
                </button>
            </form>
        );
    return (
        <div>
            <p>{line.gatewayFee === null ? 'Not set' : naira(line.gatewayFee)}</p>
            <p className="text-[10px] text-parade/50 dark:text-white/45">
                {FEE_LABEL[line.gatewayFeeSource]}
                {canEdit && (
                    <button onClick={() => setEditing(true)} className="no-print ml-2 font-bold underline">
                        Enter actual
                    </button>
                )}
            </p>
        </div>
    );
}

export default function PaymentsReportPage() {
    const { user } = useAuth();
    const canEdit = user?.role === 'SYSTEM_ADMIN';
    const [preset, setPreset] = useState<Preset>('month');
    const [from, setFrom] = useState('');
    const [to, setTo] = useState('');
    const [stream, setStream] = useState('');
    const [method, setMethod] = useState('');
    const [churchId, setChurchId] = useState('');
    const [showAll, setShowAll] = useState(false);
    const r = range(preset, from, to);

    const churches = useQuery<Church[]>({
        queryKey: ['churches'],
        queryFn: async () => (await api.get('/churches')).data.data.churches,
        staleTime: 10 * 60_000,
    });
    const report = useQuery<PaymentReport>({
        queryKey: ['payments-report', r.from, r.to, stream, method, churchId],
        queryFn: async () =>
            (
                await api.get('/reports/payments', {
                    params: {
                        ...r,
                        stream: stream || undefined,
                        method: method || undefined,
                        churchId: churchId || undefined,
                    },
                })
            ).data.data,
    });
    const d = report.data;
    const chart = useMemo(
        () => (d?.summary.byMonth ?? []).map((m) => ({ month: monthLabel(m.month), Received: m.totals.gross })),
        [d],
    );
    const periodText = `${r.from ?? 'the beginning'} to ${r.to ?? 'today'}`;
    const shown = d ? (showAll ? d.lines : d.lines.slice(0, 50)) : [];

    const chip = (p: Preset, text: string) => (
        <button
            key={p}
            onClick={() => setPreset(p)}
            className={`rounded-lg px-3.5 py-2 text-sm font-semibold ${preset === p ? 'bg-parade text-white dark:bg-braid dark:text-ink' : 'bg-parade/[0.06] dark:bg-white/[0.06]'}`}
        >
            {text}
        </button>
    );

    return (
        <ProtectedRoute allowedRoles={['SYSTEM_ADMIN', 'ASSOCIATION_OFFICER']}>
            <style jsx global>{`
                .rpt-letterhead {
                    display: none;
                }
                @media print {
                    @page {
                        size: A4 landscape;
                        margin: 1cm;
                    }
                    html,
                    body {
                        height: auto !important;
                        overflow: visible !important;
                        background: white !important;
                        color: #1e293b !important;
                    }
                    body > div,
                    body > div > div,
                    [class*='flex'][class*='h-screen'],
                    [class*='overflow-hidden'],
                    [class*='overflow-y-auto'] {
                        height: auto !important;
                        overflow: visible !important;
                        max-height: none !important;
                    }
                    * {
                        -webkit-print-color-adjust: exact !important;
                        print-color-adjust: exact !important;
                    }
                    aside,
                    header,
                    nav,
                    .no-print {
                        display: none !important;
                    }
                    .rpt-letterhead {
                        display: flex !important;
                    }
                    .rpt-card {
                        border: 1px solid #cbd5e1 !important;
                        background: white !important;
                        color: #1e293b !important;
                        break-inside: avoid;
                    }
                    table {
                        font-size: 9px !important;
                    }
                    tr {
                        break-inside: avoid;
                    }
                }
            `}</style>

            <div className="rpt-letterhead items-center gap-4 border-b-4 border-[#1e3a8a] pb-3 mb-5">
                <img src={raLogo.src} alt="" style={{ width: 64, height: 64, objectFit: 'contain' }} />
                <div className="flex-1">
                    <p className="text-[15px] font-black uppercase tracking-wide text-[#1e3a8a]">
                        Royal Ambassadors, OGBA Association
                    </p>
                    <p className="text-[11px] text-slate-600">Official Payments Report · {periodText}</p>
                </div>
                <p className="text-right text-[10px] text-slate-500">
                    Printed {formatDateTime(new Date().toISOString())}
                </p>
            </div>

            <div className="mx-auto max-w-6xl space-y-6 pb-12">
                <div className="no-print">
                    <PageHead
                        eyebrow="Every naira, every stream"
                        title={
                            <>
                                Payments <span className="text-braid">report.</span>
                            </>
                        }
                        action={
                            d && (
                                <div className="flex gap-2">
                                    <button
                                        onClick={() => exportWorkbook(d, `OGBA_Payments_${day(new Date())}.xlsx`)}
                                        className="inline-flex h-12 items-center gap-2 rounded-lg border border-parade/20 px-4 text-sm font-bold dark:border-white/20"
                                    >
                                        <Download className="h-4 w-4" /> Excel
                                    </button>
                                    <button
                                        onClick={() => window.print()}
                                        className="inline-flex h-12 items-center gap-2 rounded-lg bg-parade px-5 text-sm font-bold text-white dark:bg-braid dark:text-ink"
                                    >
                                        <Printer className="h-4 w-4" /> Print report
                                    </button>
                                </div>
                            )
                        }
                    />
                </div>

                <div className="no-print space-y-3">
                    <div className="flex flex-wrap items-center gap-2">
                        {chip('month', 'This month')}
                        {chip('year', 'This year')}
                        {chip('all', 'All time')}
                        {chip('custom', 'Custom dates')}
                        {preset === 'custom' && (
                            <>
                                <input
                                    type="date"
                                    value={from}
                                    onChange={(e) => setFrom(e.target.value)}
                                    className="h-10 px-3 text-sm"
                                    aria-label="From"
                                />
                                <input
                                    type="date"
                                    value={to}
                                    onChange={(e) => setTo(e.target.value)}
                                    className="h-10 px-3 text-sm"
                                    aria-label="To"
                                />
                            </>
                        )}
                    </div>
                    <div className="grid gap-3 sm:grid-cols-3">
                        <select
                            value={stream}
                            onChange={(e) => setStream(e.target.value)}
                            className="h-11 px-3 text-sm"
                            aria-label="Type of payment"
                        >
                            <option value="">All payment types</option>
                            {Object.entries(STREAM_LABEL).map(([k, v]) => (
                                <option key={k} value={k}>
                                    {v}
                                </option>
                            ))}
                        </select>
                        <select
                            value={method}
                            onChange={(e) => setMethod(e.target.value)}
                            className="h-11 px-3 text-sm"
                            aria-label="How it was paid"
                        >
                            <option value="">Online and recorded by hand</option>
                            <option value="ONLINE">Online only</option>
                            <option value="MANUAL">Recorded by hand only</option>
                        </select>
                        <select
                            value={churchId}
                            onChange={(e) => setChurchId(e.target.value)}
                            className="h-11 px-3 text-sm"
                            aria-label="Church"
                        >
                            <option value="">All churches</option>
                            {(churches.data ?? []).map((c) => (
                                <option key={c.id} value={c.id}>
                                    {c.name}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                {report.isLoading || !d ? (
                    <Loader />
                ) : (
                    <>
                        <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
                            <Figure
                                name="Total received"
                                value={naira(d.summary.totals.gross)}
                                note={`${d.summary.totals.count} payments`}
                                tone="braid"
                            />
                            <Figure
                                name="Gateway charges"
                                value={naira(d.summary.gatewayFee.actual + d.summary.gatewayFee.estimated)}
                                note={
                                    d.summary.gatewayFee.notSetCount > 0
                                        ? `${d.summary.gatewayFee.notSetCount} online payments have no charge set`
                                        : `Actual ${naira(d.summary.gatewayFee.actual)} · estimated ${naira(d.summary.gatewayFee.estimated)}`
                                }
                            />
                            <Figure
                                name="Portal fees kept"
                                value={naira(d.summary.totals.portalFee)}
                                note="From organisation exams"
                            />
                            <Figure
                                name="Owed to organisations"
                                value={naira(d.summary.totals.owedToOrganisations)}
                                note="Their share of what was paid"
                            />
                            <Figure
                                name="Net to the association"
                                value={naira(d.summary.totals.net)}
                                note="After gateway charges, without organisation money"
                            />
                            <Figure
                                name="Held for review"
                                value={naira(d.held.reviewTotal)}
                                note={`${d.held.pendingCount} unfinished checkouts, ${d.held.expiredCount} expired`}
                            />
                        </div>

                        {d.rule.percent === null && d.rule.flat === null && (
                            <p className="no-print rounded-xl border border-braid/50 bg-braid/10 p-4 text-sm">
                                Gateway charges are <strong>not set</strong>. Totals above leave them out until the
                                Bachs rate is entered.
                            </p>
                        )}
                        {canEdit && <RuleEditor rule={d.rule} />}

                        {d.reconciliation.unapplied.length > 0 && (
                            <div className="flex gap-3 rounded-2xl border border-red-300 bg-red-50 p-4 text-sm text-red-800 dark:border-red-500/40 dark:bg-red-500/10 dark:text-red-200">
                                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
                                <p>
                                    <strong>{d.reconciliation.unapplied.length} paid online</strong>{' '}
                                    {d.reconciliation.unapplied.length === 1 ? 'payment has' : 'payments have'} no
                                    matching record on its screen (
                                    {naira(d.reconciliation.unapplied.reduce((s, u) => s + u.amount, 0))}). Check them
                                    before relying on the totals.
                                </p>
                            </div>
                        )}

                        <section className={`${card} rpt-card`}>
                            <p className={label}>Received, by month</p>
                            <div className="mt-3 h-56">
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={chart}>
                                        <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                        <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                                        <YAxis
                                            tick={{ fontSize: 11 }}
                                            tickFormatter={(v) => `₦${Number(v).toLocaleString('en-NG')}`}
                                            width={80}
                                        />
                                        <Tooltip formatter={(v) => naira(Number(v))} />
                                        <Bar dataKey="Received" fill="#d4a93c" radius={[4, 4, 0, 0]} />
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        </section>

                        <section className={`${card} rpt-card overflow-x-auto`}>
                            <p className={label}>By type of payment</p>
                            <table className="mt-3 w-full text-sm">
                                <thead>
                                    <tr>
                                        <th className={th}>Type</th>
                                        <th className={th}>Payments</th>
                                        <th className={th}>Received</th>
                                        <th className={th}>Gateway charges</th>
                                        <th className={th}>Net</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-parade/10 dark:divide-white/10">
                                    {Object.entries(d.summary.byStream).map(([k, v]) => (
                                        <tr key={k}>
                                            <td className={`${td} font-semibold`}>{STREAM_LABEL[k] ?? k}</td>
                                            <td className={td}>{v.count}</td>
                                            <td className={td}>{naira(v.gross)}</td>
                                            <td className={td}>{naira(v.gatewayFee)}</td>
                                            <td className={td}>{naira(v.net)}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </section>

                        <section className={`${card} rpt-card overflow-x-auto`}>
                            <p className={label}>By church</p>
                            <table className="mt-3 w-full text-sm">
                                <thead>
                                    <tr>
                                        <th className={th}>Church</th>
                                        <th className={th}>Received</th>
                                        <th className={th}>Annual dues</th>
                                        <th className={th}>Exam fees</th>
                                        <th className={th}>Programmes</th>
                                        <th className={th}>Still owed today</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-parade/10 dark:divide-white/10">
                                    {d.summary.byChurch.map((c) => {
                                        const owed = d.outstanding.find((o) => o.church === c.church)?.total ?? 0;
                                        return (
                                            <tr key={c.churchId ?? c.church}>
                                                <td className={`${td} font-semibold`}>{c.church}</td>
                                                <td className={td}>{naira(c.totals.gross)}</td>
                                                <td className={td}>{naira(c.byStream.DUES ?? 0)}</td>
                                                <td className={td}>{naira(c.byStream.EXAM_FEES ?? 0)}</td>
                                                <td className={td}>
                                                    {naira((c.byStream.PROGRAMME ?? 0) + (c.byStream.TEAM ?? 0))}
                                                </td>
                                                <td className={td}>{naira(owed)}</td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </section>

                        {d.organisations.length > 0 && (
                            <section className={`${card} rpt-card overflow-x-auto`}>
                                <p className={label}>Organisations</p>
                                <table className="mt-3 w-full text-sm">
                                    <thead>
                                        <tr>
                                            <th className={th}>Organisation</th>
                                            <th className={th}>Payments</th>
                                            <th className={th}>Paid in</th>
                                            <th className={th}>Portal fee kept</th>
                                            <th className={th}>Owed to them</th>
                                            <th className={th}>Paid out so far</th>
                                            <th className={th}>Balance now</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-parade/10 dark:divide-white/10">
                                        {d.organisations.map((o) => (
                                            <tr key={o.id}>
                                                <td className={`${td} font-semibold`}>{o.name}</td>
                                                <td className={td}>{o.payments}</td>
                                                <td className={td}>{naira(o.paidIn)}</td>
                                                <td className={td}>{naira(o.portalFee)}</td>
                                                <td className={td}>{naira(o.owed)}</td>
                                                <td className={td}>{naira(o.paidOut)}</td>
                                                <td className={`${td} font-bold`}>{naira(o.balance)}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </section>
                        )}

                        <section className={`${card} rpt-card overflow-x-auto`}>
                            <p className={label}>Every payment · {d.lines.length}</p>
                            <table className="mt-3 w-full min-w-[56rem] text-sm">
                                <thead>
                                    <tr>
                                        <th className={th}>Date and time</th>
                                        <th className={th}>Payer</th>
                                        <th className={th}>For</th>
                                        <th className={th}>How</th>
                                        <th className={th}>Received</th>
                                        <th className={th}>Gateway charge</th>
                                        <th className={th}>Reference</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-parade/10 dark:divide-white/10">
                                    {shown.map((l) => (
                                        <tr key={l.id}>
                                            <td className={`${td} whitespace-nowrap`}>{formatDateTime(l.paidAt)}</td>
                                            <td className={td}>
                                                <p className="font-semibold">{l.payer || '—'}</p>
                                                <p className="text-[11px] text-parade/50 dark:text-white/45">
                                                    {l.church !== '—' ? l.church : ''}
                                                </p>
                                            </td>
                                            <td className={td}>
                                                {l.description}
                                                {l.stream === 'ORG_EXAM' && (
                                                    <p className="text-[11px] text-parade/50 dark:text-white/45">
                                                        Portal fee {naira(l.portalFee)} · owed{' '}
                                                        {naira(l.owedToOrganisation)}
                                                    </p>
                                                )}
                                            </td>
                                            <td className={td}>
                                                {l.method === 'ONLINE' ? 'Online' : 'By hand'}
                                                {l.recordedBy && (
                                                    <p className="text-[11px] text-parade/50 dark:text-white/45">
                                                        {l.recordedBy}
                                                    </p>
                                                )}
                                            </td>
                                            <td className={`${td} font-bold`}>{naira(l.gross)}</td>
                                            <td className={td}>
                                                <FeeCell line={l} canEdit={canEdit} />
                                            </td>
                                            <td className={`${td} max-w-[12rem] break-all font-label text-[11px]`}>
                                                {l.reference}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                            {!showAll && d.lines.length > 50 && (
                                <button
                                    onClick={() => setShowAll(true)}
                                    className="no-print mt-3 text-sm font-bold underline decoration-braid decoration-2 underline-offset-4"
                                >
                                    Show all {d.lines.length} payments
                                </button>
                            )}
                            {d.lines.length === 0 && (
                                <p className="py-6 text-center text-sm text-parade/55 dark:text-white/45">
                                    No payments in this period.
                                </p>
                            )}
                        </section>

                        <Withdrawals data={d.withdrawals} canEdit={canEdit} />

                        {d.held.review.length > 0 && (
                            <section className={`${card} rpt-card overflow-x-auto`}>
                                <p className={label}>Held for review (not counted as received)</p>
                                <table className="mt-3 w-full text-sm">
                                    <tbody className="divide-y divide-parade/10 dark:divide-white/10">
                                        {d.held.review.map((h) => (
                                            <tr key={h.id}>
                                                <td className={`${td} whitespace-nowrap`}>
                                                    {formatDateTime(h.createdAt)}
                                                </td>
                                                <td className={td}>{STREAM_LABEL[h.stream]}</td>
                                                <td className={`${td} font-bold`}>{naira(h.amount)}</td>
                                                <td className={td}>{h.reason}</td>
                                                <td className={td}>{h.resolved ? 'Resolved' : 'Held'}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </section>
                        )}
                    </>
                )}
            </div>
        </ProtectedRoute>
    );
}
