'use client';

import Loader from '@/components/Loader';
import ProtectedRoute from '@/components/ProtectedRoute';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { ExamAttempt, DetailedResult } from '@/lib/types';
import { useState } from 'react';
import { CheckCircle, XCircle, Clock, Trophy, Loader2, Eye, X, ShieldAlert } from 'lucide-react';
import { PageHead } from '@/components/dashboard/ui';

import { attemptPassed, attemptPending } from '@/lib/results';
export default function StudentResultsPage() {
    const { data: attempts = [], isLoading } = useQuery<ExamAttempt[]>({
        queryKey: ['my-attempts'],
        queryFn: async () => {
            const res = await api.get('/results/my');
            return res.data.data.results;
        },
    });

    const [reviewModalOpen, setReviewModalOpen] = useState(false);
    const [selectedAttemptId, setSelectedAttemptId] = useState<string | null>(null);

    const { data: detailedResult, isLoading: isReviewLoading } = useQuery<DetailedResult | null>({
        queryKey: ['student-result-detail', selectedAttemptId],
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

    const completed = attempts.filter((a) => a.submittedAt || a.completedAt);
    const pendingReview = completed.filter((a) => !a.exams?.resultsReleased);

    return (
        <ProtectedRoute allowedRoles={['RA', 'EXTERNAL']}>
            <div className="mx-auto max-w-4xl space-y-8">
                <PageHead
                    eyebrow="Your exam history"
                    title={
                        <>
                            My <span className="text-braid">results.</span>
                        </>
                    }
                />

                <div className="grid grid-cols-3 overflow-hidden rounded-2xl bg-parade text-white">
                    {[
                        { label: 'Exams taken', value: completed.length },
                        { label: 'Pending review', value: pendingReview.length },
                        { label: 'Withheld', value: completed.filter((a) => a.isWithheld).length },
                    ].map((c) => (
                        <div key={c.label} className="border-r border-white/10 p-4 last:border-r-0 sm:p-6">
                            <p className="font-label text-[9px] uppercase tracking-[0.18em] text-white/55 sm:text-[10px]">
                                {c.label}
                            </p>
                            <p className="mt-2 font-display text-5xl font-black leading-none text-braid-bright sm:text-6xl">
                                {c.value}
                            </p>
                        </div>
                    ))}
                </div>

                <section>
                    <h3 className="border-b-2 border-parade pb-3 font-display text-3xl font-black uppercase leading-none dark:border-white/70">
                        Exam history
                    </h3>
                    {isLoading ? (
                        <div className="py-16 text-center">
                            <Loader />
                        </div>
                    ) : completed.length === 0 ? (
                        <div className="py-16 text-center">
                            <p className="font-display text-4xl font-black uppercase">No exams sat yet</p>
                            <p className="mt-2 text-sm text-parade/60 dark:text-white/50">
                                Finish an exam and your result will appear here.
                            </p>
                        </div>
                    ) : (
                        <ul className="divide-y divide-parade/10 dark:divide-white/10">
                            {completed.map((attempt) => {
                                const showScore =
                                    !attempt.isWithheld && attempt.exams?.resultsReleased && !attemptPending(attempt);
                                const passed = attemptPassed(attempt);
                                const when = attempt.submittedAt ?? attempt.completedAt;
                                return (
                                    <li key={attempt.id} className="flex items-center gap-4 py-5 sm:gap-6">
                                        <span
                                            className={`w-24 shrink-0 text-right font-display text-5xl font-black leading-none sm:w-28 sm:text-6xl ${
                                                showScore
                                                    ? passed
                                                        ? 'text-emerald-600 dark:text-emerald-400'
                                                        : 'text-red-600 dark:text-red-400'
                                                    : 'text-parade/25 dark:text-white/25'
                                            }`}
                                        >
                                            {showScore ? `${attempt.score}%` : '–'}
                                        </span>
                                        <div className="min-w-0 flex-1">
                                            <p className="truncate text-base font-bold">
                                                {attempt.exams?.title ?? 'Exam'}
                                            </p>
                                            <p className="mt-0.5 font-label text-[10px] uppercase tracking-[0.14em] text-parade/55 dark:text-white/45">
                                                {when &&
                                                    new Date(when).toLocaleDateString('en-GB', {
                                                        day: 'numeric',
                                                        month: 'short',
                                                        year: 'numeric',
                                                    })}
                                                {showScore && ` · pass mark ${attempt.exams?.passMark}%`}
                                            </p>
                                            <div className="mt-2 flex flex-wrap items-center gap-3">
                                                {attempt.isWithheld ? (
                                                    <span className="inline-flex items-center gap-1 rounded-full bg-braid/20 px-2.5 py-1 font-label text-[10px] uppercase tracking-[0.12em]">
                                                        <ShieldAlert className="h-3 w-3" /> Withheld
                                                    </span>
                                                ) : attempt.exams?.resultsReleased && attemptPending(attempt) ? (
                                                    <span className="inline-flex items-center gap-1 rounded-full bg-parade/10 px-2.5 py-1 font-label text-[10px] uppercase tracking-[0.12em] dark:bg-white/10">
                                                        <Clock className="h-3 w-3" /> Pending assessment
                                                    </span>
                                                ) : showScore ? (
                                                    <span
                                                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-label text-[10px] uppercase tracking-[0.12em] ${
                                                            passed
                                                                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                                                                : 'bg-red-500/15 text-red-700 dark:text-red-400'
                                                        }`}
                                                    >
                                                        {passed ? (
                                                            <Trophy className="h-3 w-3" />
                                                        ) : (
                                                            <XCircle className="h-3 w-3" />
                                                        )}
                                                        {passed ? 'Passed' : 'Failed'}
                                                    </span>
                                                ) : (
                                                    <span className="inline-flex items-center gap-1 rounded-full bg-parade/10 px-2.5 py-1 font-label text-[10px] uppercase tracking-[0.12em] dark:bg-white/10">
                                                        <Clock className="h-3 w-3" /> Awaiting result
                                                    </span>
                                                )}
                                                {showScore && (
                                                    <button
                                                        onClick={() => handleReview(attempt.id)}
                                                        className="inline-flex items-center gap-1 text-xs font-bold underline decoration-braid decoration-2 underline-offset-4"
                                                    >
                                                        <Eye className="h-3.5 w-3.5" /> View breakdown
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                </section>

                {/* Detailed Review Modal Side-over */}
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
                                        <p className="text-slate-500 text-sm">Loading your answers...</p>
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
