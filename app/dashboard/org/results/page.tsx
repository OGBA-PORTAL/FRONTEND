'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Download, Loader2, Search } from 'lucide-react';
import ProtectedRoute from '@/components/ProtectedRoute';
import { PageHead } from '@/components/dashboard/ui';
import { useToast } from '@/context/ToastContext';
import api from '@/lib/api';
import { downloadCsv } from '@/lib/csvDownload';
import { apiMessage } from '@/lib/errors';

interface Row {
    id: string;
    score: number | null;
    passed: boolean | null;
    isWithheld: boolean;
    submittedAt: string | null;
    outcome: string;
    users?: { firstName: string; lastName: string; raNumber: string };
    exams?: { title: string };
}

/** Results of one organisation's exams. Grading is the exam alone, so every submitted result is final. */
export default function OrgResultsPage() {
    const qc = useQueryClient();
    const toast = useToast();
    const [search, setSearch] = useState('');
    const results = useQuery<Row[]>({
        queryKey: ['org-results'],
        queryFn: async () => (await api.get('/results')).data.data.results,
    });
    const withhold = useMutation({
        mutationFn: (v: { id: string; isWithheld: boolean }) =>
            api.patch(`/results/${v.id}/withhold`, { isWithheld: v.isWithheld }),
        onSuccess: (_d, v) => {
            qc.invalidateQueries({ queryKey: ['org-results'] });
            toast.success(v.isWithheld ? 'Result withheld' : 'Result shown');
        },
        onError: (e) => toast.error('Could not change this result', apiMessage(e, 'Please try again.')),
    });
    const q = search.trim().toLowerCase();
    const rows = (results.data ?? []).filter(
        (r) =>
            !q ||
            `${r.users?.firstName} ${r.users?.lastName} ${r.users?.raNumber} ${r.exams?.title}`
                .toLowerCase()
                .includes(q),
    );
    return (
        <ProtectedRoute allowedRoles={['ORG_ADMIN']}>
            <div className="mx-auto max-w-5xl space-y-6">
                <PageHead
                    eyebrow={`${rows.length} sittings`}
                    title="Results"
                    action={
                        rows.length > 0 && (
                            <button
                                onClick={() =>
                                    downloadCsv('results.csv', [
                                        ['Candidate', 'Login number', 'Exam', 'Score (%)', 'Result', 'Submitted'],
                                        ...rows.map((r) => [
                                            `${r.users?.firstName ?? ''} ${r.users?.lastName ?? ''}`.trim(),
                                            r.users?.raNumber ?? '',
                                            r.exams?.title ?? '',
                                            r.score ?? '',
                                            r.passed ? 'Passed' : 'Failed',
                                            r.submittedAt ? new Date(r.submittedAt).toLocaleString('en-GB') : '',
                                        ]),
                                    ])
                                }
                                className="inline-flex h-12 items-center gap-2 rounded-lg border border-parade/20 px-5 text-sm font-bold hover:bg-parade/5 dark:border-white/20 dark:hover:bg-white/5"
                            >
                                <Download className="h-4 w-4" /> Download CSV
                            </button>
                        )
                    }
                />
                <div className="relative sm:w-80">
                    <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-parade/40 dark:text-white/40" />
                    <input
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Find a candidate or exam"
                        aria-label="Search results"
                        className="h-12 w-full pl-11 pr-4 text-sm"
                    />
                </div>
                {results.isLoading ? (
                    <Loader2 className="h-5 w-5 animate-spin text-braid" />
                ) : rows.length === 0 ? (
                    <p className="rounded-2xl border border-dashed border-parade/20 p-10 text-center text-sm text-parade/60 dark:border-white/15 dark:text-white/50">
                        No one has submitted an exam yet.
                    </p>
                ) : (
                    <ul className="divide-y divide-parade/10 overflow-hidden rounded-2xl border border-parade/12 bg-white dark:divide-white/10 dark:border-white/10 dark:bg-white/[0.04]">
                        {rows.map((r) => (
                            <li key={r.id} className="flex flex-wrap items-center gap-x-6 gap-y-2 px-5 py-4">
                                <div className="min-w-0 flex-1">
                                    <p className="font-semibold">
                                        {r.users?.firstName} {r.users?.lastName}
                                    </p>
                                    <p className="font-label text-[11px] tracking-wide text-parade/50 dark:text-white/45">
                                        {r.users?.raNumber} · {r.exams?.title}
                                    </p>
                                </div>
                                <p className="font-display text-3xl font-extrabold tabular-nums">
                                    {r.score ?? '—'}
                                    <span className="text-base text-parade/40 dark:text-white/40">%</span>
                                </p>
                                <span
                                    className={`rounded-full px-3 py-1 font-label text-[10px] uppercase tracking-wider ${
                                        r.passed
                                            ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-400'
                                            : 'bg-red-500/12 text-red-700 dark:text-red-400'
                                    }`}
                                >
                                    {r.passed ? 'Passed' : 'Failed'}
                                </span>
                                <button
                                    onClick={() => withhold.mutate({ id: r.id, isWithheld: !r.isWithheld })}
                                    disabled={withhold.isPending}
                                    className="text-sm font-bold underline decoration-braid decoration-2 underline-offset-4 disabled:opacity-60"
                                >
                                    {r.isWithheld ? 'Show to candidate' : 'Withhold'}
                                </button>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </ProtectedRoute>
    );
}
