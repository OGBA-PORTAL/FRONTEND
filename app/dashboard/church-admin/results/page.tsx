'use client';
// Church Admin Results — same as student results but protected for CHURCH_ADMIN

import ProtectedRoute from '@/components/ProtectedRoute';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { useState } from 'react';
import { CheckCircle, XCircle, Clock, Loader2, Eye, X, Search } from 'lucide-react';
import { PageHead } from '@/components/dashboard/ui';
import { ExamAttempt, DetailedResult } from '@/lib/types';
import ProctorCell from '@/components/exam/ProctorCell';

import { attemptFailed, attemptPassed, attemptPending } from '@/lib/results';
export default function ChurchAdminResultsPage() {
    const [search, setSearch] = useState('');
    const [filter, setFilter] = useState('');
    const [reviewModalOpen, setReviewModalOpen] = useState(false);
    const [selectedAttemptId, setSelectedAttemptId] = useState<string | null>(null);

    const { data: attempts = [], isLoading } = useQuery<ExamAttempt[]>({
        queryKey: ['church-admin-results'],
        queryFn: async () => {
            const res = await api.get('/results/church');
            return res.data.data.results;
        },
    });

    const { data: detailedResult, isLoading: isReviewLoading } = useQuery<DetailedResult | null>({
        queryKey: ['church-admin-result-detail', selectedAttemptId],
        queryFn: async () => {
            if (!selectedAttemptId) return null;
            const res = await api.get(`/results/${selectedAttemptId}`);
            return res.data.data;
        },
        enabled: !!selectedAttemptId && reviewModalOpen,
    });

    const handleReview = (id: string) => {
        setSelectedAttemptId(id);
        setReviewModalOpen(true);
    };

    const filtered = attempts.filter((a) => {
        const name = `${a.users?.firstName ?? ''} ${a.users?.lastName ?? ''} ${a.exams?.title ?? ''}`.toLowerCase();
        const matchSearch = search === '' || name.includes(search.toLowerCase());

        const isPassed = attemptPassed(a);

        const matchFilter =
            filter === '' || (filter === 'PASSED' && isPassed) || (filter === 'FAILED' && attemptFailed(a));
        return matchSearch && matchFilter;
    });

    return (
        <ProtectedRoute allowedRoles={['CHURCH_ADMIN']}>
            <div className="mx-auto max-w-4xl space-y-8">
                <PageHead
                    eyebrow="Your church's exam results"
                    title={
                        <>
                            Results<span className="text-braid">.</span>
                        </>
                    }
                />

                <div className="flex flex-col gap-3 sm:flex-row">
                    <div className="relative flex-1">
                        <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-parade/40 dark:text-white/40" />
                        <input
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search by member or exam"
                            className="w-full rounded-lg border border-parade/15 bg-white py-3 pl-10 pr-4 text-sm dark:border-white/15 dark:bg-white/[0.04]"
                        />
                    </div>
                    <div className="flex rounded-xl bg-parade/[0.06] p-1 dark:bg-white/[0.06]">
                        {[
                            ['', 'All'],
                            ['PASSED', 'Passed'],
                            ['FAILED', 'Failed'],
                        ].map(([v, l]) => (
                            <button
                                key={v}
                                onClick={() => setFilter(v)}
                                className={`flex-1 rounded-lg px-4 py-2 text-sm font-bold transition-colors sm:flex-none ${
                                    filter === v ? 'bg-parade text-white dark:bg-braid dark:text-ink' : 'opacity-60'
                                }`}
                            >
                                {l}
                            </button>
                        ))}
                    </div>
                </div>

                {isLoading ? (
                    <div className="flex justify-center py-20">
                        <Loader2 className="h-8 w-8 animate-spin text-braid" />
                    </div>
                ) : filtered.length === 0 ? (
                    <div className="py-16 text-center">
                        <p className="font-display text-5xl font-black uppercase">No results</p>
                        <p className="mt-2 text-sm text-parade/60 dark:text-white/50">
                            Nothing matches. Clear the search or filter, or wait for members to sit an exam.
                        </p>
                    </div>
                ) : (
                    <ul className="divide-y divide-parade/10 border-t-2 border-parade dark:divide-white/10 dark:border-white/70">
                        {filtered.map((result) => {
                            const isPassed = attemptPassed(result);
                            const pending = attemptPending(result);
                            return (
                                <li key={result.id} className="flex items-center gap-4 py-5 sm:gap-6">
                                    <span
                                        className={`w-24 shrink-0 text-right font-display text-5xl font-black leading-none sm:w-28 sm:text-6xl ${
                                            pending
                                                ? 'text-parade/25 dark:text-white/25'
                                                : isPassed
                                                  ? 'text-emerald-600 dark:text-emerald-400'
                                                  : 'text-red-600 dark:text-red-400'
                                        }`}
                                    >
                                        {pending ? '–' : `${result.score ?? 0}%`}
                                    </span>
                                    <div className="min-w-0 flex-1">
                                        <p className="truncate text-base font-bold">
                                            {result.users?.firstName} {result.users?.lastName}
                                        </p>
                                        <p className="mt-0.5 truncate font-label text-[10px] uppercase tracking-[0.14em] text-parade/55 dark:text-white/45">
                                            {result.users?.raNumber} · {result.exams?.title ?? 'Exam'}
                                            {result.submittedAt &&
                                                ` · ${new Date(result.submittedAt).toLocaleDateString('en-GB', {
                                                    day: 'numeric',
                                                    month: 'short',
                                                    year: 'numeric',
                                                })}`}
                                        </p>
                                        <div className="mt-2 flex flex-wrap items-center gap-3">
                                            <span
                                                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-label text-[10px] uppercase tracking-[0.12em] ${
                                                    pending
                                                        ? 'bg-parade/10 dark:bg-white/10'
                                                        : isPassed
                                                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                                                          : 'bg-red-500/15 text-red-700 dark:text-red-400'
                                                }`}
                                            >
                                                {pending ? (
                                                    <Clock className="h-3 w-3" />
                                                ) : isPassed ? (
                                                    <CheckCircle className="h-3 w-3" />
                                                ) : (
                                                    <XCircle className="h-3 w-3" />
                                                )}
                                                {pending ? 'Pending assessment' : isPassed ? 'Passed' : 'Failed'}
                                            </span>
                                            <ProctorCell attempt={result} />
                                            <button
                                                onClick={() => handleReview(result.id)}
                                                className="inline-flex items-center gap-1 text-xs font-bold underline decoration-braid decoration-2 underline-offset-4"
                                            >
                                                <Eye className="h-3.5 w-3.5" /> Review
                                            </button>
                                        </div>
                                    </div>
                                </li>
                            );
                        })}
                    </ul>
                )}

                {/* Detailed Review Modal Side-over (Same as global admin) */}
                {reviewModalOpen && (
                    <div className="dash-theme font-body fixed inset-0 z-50 flex justify-end bg-ink/70 backdrop-blur-sm animate-in fade-in duration-200">
                        <div className="absolute inset-0" onClick={() => setReviewModalOpen(false)} />
                        <div className="relative flex h-full w-full max-w-2xl flex-col bg-chalk text-parade shadow-2xl animate-in slide-in-from-right duration-300 dark:bg-[#07102b] dark:text-slate-200">
                            {/* Header */}
                            <div className="flex items-start justify-between bg-parade px-6 py-5 text-white">
                                <div>
                                    <p className="font-label text-[11px] uppercase tracking-[0.24em] text-braid">
                                        Question by question
                                    </p>
                                    <h2 className="mt-1 font-display text-4xl font-black uppercase leading-[0.9]">
                                        Result review
                                    </h2>
                                </div>
                                <button
                                    onClick={() => setReviewModalOpen(false)}
                                    aria-label="Close"
                                    className="rounded-lg p-2 hover:bg-white/10"
                                >
                                    <X className="w-5 h-5" />
                                </button>
                            </div>

                            {/* Content */}
                            <div className="flex-1 overflow-y-auto p-6 space-y-6">
                                {isReviewLoading ? (
                                    <div className="flex flex-col items-center justify-center h-40">
                                        <Loader2 className="w-8 h-8 animate-spin text-blue-500 mb-4" />
                                        <p className="text-slate-500 text-sm">Loading detailed answers...</p>
                                    </div>
                                ) : detailedResult ? (
                                    <>
                                        {/* Review Header Stats */}
                                        {(() => {
                                            const isPassed = attemptPassed(detailedResult.attempt);

                                            return (
                                                <div className="bg-slate-50 dark:bg-slate-800/50 rounded-xl p-5 border border-slate-100 dark:border-slate-800">
                                                    <div className="flex flex-col sm:flex-row justify-between gap-4">
                                                        <div>
                                                            <p className="text-sm font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-2">
                                                                <span>
                                                                    {detailedResult.attempt.users?.firstName}{' '}
                                                                    {detailedResult.attempt.users?.lastName}
                                                                </span>
                                                                <span className="px-2 py-0.5 rounded-md bg-blue-50 dark:bg-blue-900/30 text-[10px] font-bold tracking-wider text-blue-600 dark:text-blue-400 uppercase">
                                                                    {detailedResult.attempt.users?.ranks?.name ||
                                                                        'CANDIDATE (N/A)'}
                                                                </span>
                                                            </p>
                                                            <div className="flex items-center gap-2 mt-1">
                                                                <p className="text-xs text-slate-500 font-medium">
                                                                    {detailedResult.attempt.exams?.title}
                                                                </p>
                                                                {detailedResult.attempt.exams?.ranks?.name && (
                                                                    <span className="px-1.5 py-0.5 rounded text-[9px] font-bold tracking-wider bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 uppercase">
                                                                        FOR {detailedResult.attempt.exams.ranks.name}
                                                                    </span>
                                                                )}
                                                            </div>
                                                        </div>
                                                        <div className="flex gap-4">
                                                            <div className="text-right">
                                                                <p className="text-xs text-slate-500">Score</p>
                                                                <p
                                                                    className={`text-lg font-bold ${isPassed ? 'text-emerald-500' : 'text-red-500'}`}
                                                                >
                                                                    {detailedResult.attempt.score}%
                                                                </p>
                                                            </div>
                                                            <div className="text-right">
                                                                <p className="text-xs text-slate-500">Result</p>
                                                                <p
                                                                    className={`text-lg font-bold ${isPassed ? 'text-emerald-500' : 'text-red-500'}`}
                                                                >
                                                                    {isPassed ? 'PASSED' : 'FAILED'}
                                                                </p>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            );
                                        })()}

                                        {/* Questions Breakdown */}
                                        <div className="space-y-4">
                                            <h3 className="font-bold text-slate-800 dark:text-slate-200 text-sm px-1">
                                                Questions & Answers
                                            </h3>
                                            {detailedResult.questions.map((q, i) => (
                                                <div
                                                    key={q.id}
                                                    className={`p-5 rounded-xl border ${q.isCorrect ? 'bg-emerald-50 dark:bg-emerald-900/10 border-emerald-100 dark:border-emerald-900/30' : 'bg-red-50 dark:bg-red-900/10 border-red-100 dark:border-red-900/30'}`}
                                                >
                                                    <div className="flex justify-between gap-4 mb-3">
                                                        <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                                                            <span className="font-bold text-slate-500 dark:text-slate-400 mr-2">
                                                                {i + 1}.
                                                            </span>
                                                            {q.text}
                                                        </p>
                                                        <span
                                                            className={`text-xs font-bold whitespace-nowrap ${q.isCorrect ? 'text-emerald-600' : 'text-red-500'}`}
                                                        >
                                                            {q.pointsText} pts
                                                        </span>
                                                    </div>

                                                    <div className="space-y-2 pl-6">
                                                        {q.options.map((opt) => {
                                                            const isCorrectOption = opt.id === q.correctOptionId;
                                                            const isStudentOption = opt.id === q.studentAnswerId;

                                                            let optClass =
                                                                'p-3 rounded-lg text-sm border transition-colors ';
                                                            let icon = null;

                                                            if (isCorrectOption) {
                                                                optClass +=
                                                                    'bg-emerald-100/50 dark:bg-emerald-900/30 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 font-medium';
                                                                icon = (
                                                                    <CheckCircle className="w-4 h-4 text-emerald-500" />
                                                                );
                                                            } else if (isStudentOption && !isCorrectOption) {
                                                                optClass +=
                                                                    'bg-red-100/50 dark:bg-red-900/30 border-red-200 dark:border-red-800 text-red-800 dark:text-red-300';
                                                                icon = <XCircle className="w-4 h-4 text-red-500" />;
                                                            } else {
                                                                optClass +=
                                                                    'bg-white dark:bg-slate-900 border-slate-100 dark:border-slate-800 text-slate-600 dark:text-slate-400';
                                                            }

                                                            return (
                                                                <div
                                                                    key={opt.id}
                                                                    className={`flex items-center gap-3 ${optClass}`}
                                                                >
                                                                    <div className="w-5 flex justify-center">
                                                                        {icon}
                                                                    </div>
                                                                    <span className="flex-1">{opt.text}</span>
                                                                    {isStudentOption && (
                                                                        <span className="text-[10px] uppercase font-bold tracking-wider opacity-60">
                                                                            Selected
                                                                        </span>
                                                                    )}
                                                                </div>
                                                            );
                                                        })}
                                                    </div>
                                                </div>
                                            ))}

                                            {detailedResult.questions.length === 0 && (
                                                <p className="text-slate-500 text-center py-4">
                                                    No answers found for this attempt.
                                                </p>
                                            )}
                                        </div>
                                    </>
                                ) : (
                                    <div className="flex flex-col items-center justify-center h-40">
                                        <p className="text-slate-500 text-sm">Failed to load detailed answers.</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </ProtectedRoute>
    );
}
