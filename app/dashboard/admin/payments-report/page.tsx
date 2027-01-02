'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Download, Printer, SlidersHorizontal } from 'lucide-react';
import Loader from '@/components/Loader';
import ProtectedRoute from '@/components/ProtectedRoute';
import { PageHead } from '@/components/dashboard/ui';
import raLogo from '@/app/assets/ralogo.png';
import { useAuth } from '@/context/AuthContext';
import api from '@/lib/api';
import { formatDateTime } from '@/lib/dues';
import { Church } from '@/lib/types';
import { exportWorkbook, naira, PaymentReport, STREAM_LABEL } from '@/lib/paymentReport';
import Bank from './Bank';
import Churches from './Churches';
import Feed from './Feed';
import Organisations from './Organisations';
import Overview from './Overview';
import OwingPanel from './Owing';
import { label } from './ui';

type Preset = 'month' | 'year' | 'all' | 'custom';
const day = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);

function range(preset: Preset, from: string, to: string) {
    const now = new Date();
    if (preset === 'month') return { from: day(new Date(now.getFullYear(), now.getMonth(), 1)), to: day(now) };
    if (preset === 'year') return { from: `${now.getFullYear()}-01-01`, to: day(now) };
    if (preset === 'custom') return { from: from || undefined, to: to || undefined };
    return { from: undefined, to: undefined };
}

const PRESETS: [Preset, string][] = [
    ['month', 'This month'],
    ['year', 'This year'],
    ['all', 'All time'],
    ['custom', 'Custom dates'],
];

export default function PaymentsReportPage() {
    const { user } = useAuth();
    const canEdit = user?.role === 'SYSTEM_ADMIN';
    const [preset, setPreset] = useState<Preset>('month');
    const [from, setFrom] = useState('');
    const [to, setTo] = useState('');
    const [stream, setStream] = useState('');
    const [method, setMethod] = useState('');
    const [churchId, setChurchId] = useState('');
    const [filtersOpen, setFiltersOpen] = useState(false);
    const [tab, setTab] = useState('overview');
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
    const nice = (iso?: string) =>
        iso
            ? new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-GB', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
              })
            : null;
    const periodText = `${nice(r.from) ?? 'the beginning'} to ${nice(r.to) ?? 'today'}`;
    const activeFilters = [stream, method, churchId].filter(Boolean).length;
    const owedTotal = d?.outstanding.reduce((s, o) => s + o.total, 0) ?? 0;

    const tabs: { id: string; name: string; badge?: string; show: boolean }[] = [
        { id: 'overview', name: 'Overview', show: true },
        { id: 'payments', name: 'Payments', badge: d ? String(d.lines.length) : undefined, show: true },
        {
            id: 'owing',
            name: 'Who owes',
            badge: owedTotal > 0 ? naira(owedTotal).replace(/\.00$/, '') : undefined,
            show: true,
        },
        { id: 'churches', name: 'Churches', show: true },
        {
            id: 'orgs',
            name: 'Organisations',
            badge: d ? String(d.organisations.length) : undefined,
            show: !!d && d.organisations.length > 0,
        },
        { id: 'bank', name: 'Bank & checks', show: true },
    ];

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
                    .rpt-tab {
                        display: block !important;
                        margin-bottom: 14px;
                    }
                    .rpt-tab-title {
                        display: block !important;
                        font-size: 13px;
                        font-weight: 800;
                        text-transform: uppercase;
                        letter-spacing: 0.08em;
                        color: #1e3a8a;
                        margin: 10px 0 6px;
                    }
                    .rpt-owing-body,
                    .rpt-pay-detail {
                        display: block !important;
                    }
                    .rpt-pay,
                    .rpt-day {
                        break-inside: avoid;
                    }
                    .rpt-pay-detail {
                        background: #f8fafc !important;
                    }
                    .rpt-hero {
                        background: #f1f5f9 !important;
                    }
                    .rpt-hero,
                    .rpt-hero * {
                        color: #1e293b !important;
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

            <div className="mx-auto max-w-5xl space-y-5 pb-16">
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
                                        <Download className="h-4 w-4" aria-hidden /> Excel
                                    </button>
                                    <button
                                        onClick={() => window.print()}
                                        className="inline-flex h-12 items-center gap-2 rounded-lg bg-parade px-5 text-sm font-bold text-white dark:bg-braid dark:text-ink"
                                    >
                                        <Printer className="h-4 w-4" aria-hidden /> Print
                                    </button>
                                </div>
                            )
                        }
                    />
                </div>

                <div className="no-print space-y-3">
                    <div className="-mx-4 flex items-center gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
                        {PRESETS.map(([p, text]) => (
                            <button
                                key={p}
                                onClick={() => setPreset(p)}
                                aria-pressed={preset === p}
                                className={`h-10 shrink-0 rounded-lg px-3.5 text-sm font-semibold ${preset === p ? 'bg-parade text-white dark:bg-braid dark:text-ink' : 'bg-parade/[0.06] dark:bg-white/[0.06]'}`}
                            >
                                {text}
                            </button>
                        ))}
                        <button
                            onClick={() => setFiltersOpen((o) => !o)}
                            aria-expanded={filtersOpen}
                            className="ml-auto inline-flex h-10 shrink-0 items-center gap-2 rounded-lg border border-parade/20 px-3.5 text-sm font-semibold dark:border-white/20"
                        >
                            <SlidersHorizontal className="h-4 w-4" aria-hidden />
                            Filters{activeFilters > 0 ? ` · ${activeFilters}` : ''}
                        </button>
                    </div>
                    {preset === 'custom' && (
                        <div className="grid grid-cols-2 gap-3">
                            <label className="block">
                                <span className={`${label} mb-1 block`}>From</span>
                                <input
                                    type="date"
                                    value={from}
                                    onChange={(e) => setFrom(e.target.value)}
                                    className="h-11 w-full px-3 text-sm"
                                />
                            </label>
                            <label className="block">
                                <span className={`${label} mb-1 block`}>To</span>
                                <input
                                    type="date"
                                    value={to}
                                    onChange={(e) => setTo(e.target.value)}
                                    className="h-11 w-full px-3 text-sm"
                                />
                            </label>
                        </div>
                    )}
                    {filtersOpen && (
                        <div className="grid gap-3 rounded-2xl bg-parade/[0.04] p-3 dark:bg-white/[0.05] sm:grid-cols-3">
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
                    )}
                </div>

                {report.isLoading || !d ? (
                    <Loader />
                ) : (
                    <>
                        <nav
                            aria-label="Report sections"
                            className="no-print sticky top-0 z-20 -mx-4 border-b border-parade/10 bg-chalk/95 px-4 backdrop-blur dark:border-white/10 dark:bg-ink/95 sm:mx-0 sm:rounded-xl sm:border sm:px-2"
                        >
                            <div role="tablist" className="flex gap-1 overflow-x-auto py-1.5">
                                {tabs
                                    .filter((t) => t.show)
                                    .map((t) => (
                                        <button
                                            key={t.id}
                                            role="tab"
                                            aria-selected={tab === t.id}
                                            onClick={() => setTab(t.id)}
                                            className={`flex h-10 shrink-0 items-center gap-2 rounded-lg px-3.5 text-sm font-bold transition-colors ${tab === t.id ? 'bg-parade text-white dark:bg-braid dark:text-ink' : 'text-parade/70 hover:bg-parade/[0.06] dark:text-white/65 dark:hover:bg-white/[0.06]'}`}
                                        >
                                            {t.name}
                                            {t.badge && (
                                                <span
                                                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${tab === t.id ? 'bg-white/20' : 'bg-parade/10 dark:bg-white/10'}`}
                                                >
                                                    {t.badge}
                                                </span>
                                            )}
                                        </button>
                                    ))}
                            </div>
                        </nav>

                        <div role="tabpanel" hidden={tab !== 'overview'} className="rpt-tab">
                            <h2 className="rpt-tab-title hidden">Overview</h2>
                            <Overview d={d} periodText={periodText} go={setTab} />
                        </div>
                        <div role="tabpanel" hidden={tab !== 'payments'} className="rpt-tab">
                            <h2 className="rpt-tab-title hidden">Every payment</h2>
                            <Feed lines={d.lines} canEdit={canEdit} />
                        </div>
                        <div role="tabpanel" hidden={tab !== 'owing'} className="rpt-tab">
                            <h2 className="rpt-tab-title hidden">Who still owes money</h2>
                            <OwingPanel rows={d.outstanding} />
                        </div>
                        <div role="tabpanel" hidden={tab !== 'churches'} className="rpt-tab">
                            <h2 className="rpt-tab-title hidden">By church</h2>
                            <Churches d={d} />
                        </div>
                        {d.organisations.length > 0 && (
                            <div role="tabpanel" hidden={tab !== 'orgs'} className="rpt-tab">
                                <h2 className="rpt-tab-title hidden">Organisations</h2>
                                <Organisations rows={d.organisations} />
                            </div>
                        )}
                        <div role="tabpanel" hidden={tab !== 'bank'} className="rpt-tab">
                            <h2 className="rpt-tab-title hidden">Bank and checks</h2>
                            <Bank d={d} canEdit={canEdit} />
                        </div>
                    </>
                )}
            </div>
        </ProtectedRoute>
    );
}
