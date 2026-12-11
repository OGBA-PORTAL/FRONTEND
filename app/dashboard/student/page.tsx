'use client';

import ProtectedRoute from '@/components/ProtectedRoute';
import { useAuth } from '@/context/AuthContext';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { ExamAttempt } from '@/lib/types';
import { ArrowRight, BookOpen, CheckCircle, Clock, AlertCircle } from 'lucide-react';
import Link from 'next/link';
import { Panel, RankStairs, Stat } from '@/components/dashboard/ui';

import { attemptFinal, attemptPassed } from '@/lib/results';
export default function StudentDashboardPage() {
    const { user } = useAuth();

    const { data: attemptsData, isLoading } = useQuery({
        queryKey: ['my-results'],
        queryFn: async () => {
            const res = await api.get('/results/me');
            return res.data.data.results as ExamAttempt[];
        },
    });

    const attempts = attemptsData ?? [];
    const submitted = attempts.filter((a) => a.status !== 'STARTED');
    const released = submitted.filter((a) => a.exams?.resultsReleased);

    // Calculate pass rate purely from released scores
    const passedAttempts = released.filter((a) => attemptPassed(a));
    const passed = passedAttempts.length;

    const assessedCount = released.filter(attemptFinal).length; // pending assessment is neither pass nor fail
    const passRate = assessedCount > 0 ? Math.round((passed / assessedCount) * 100) : 0;

    const statusIcon = (status: string) => {
        if (status === 'GRADED') return <CheckCircle className="w-4 h-4 text-emerald-500" />;
        if (status === 'SUBMITTED') return <Clock className="w-4 h-4 text-amber-500" />;
        return <AlertCircle className="w-4 h-4 text-blue-500" />;
    };

    const statusLabel = (status: string) => {
        if (status === 'GRADED') return 'Graded';
        if (status === 'SUBMITTED') return 'Awaiting Results';
        return 'In Progress';
    };

    const level = user?.ranks?.level ?? 0;
    const outsider = user?.role === 'EXTERNAL';
    const orgName = user?.organisations?.[0]?.name;

    return (
        <ProtectedRoute>
            <div className="mx-auto max-w-5xl space-y-6">
                {/* Hero: who you are, and where you stand on the ten ranks */}
                <section className="relative isolate overflow-hidden rounded-3xl bg-parade text-white">
                    <div className="grid gap-8 p-8 sm:p-10 md:grid-cols-[1.2fr_1fr] md:items-end">
                        <div>
                            <p className="font-label text-[11px] uppercase tracking-[0.26em] text-braid-bright">
                                Welcome back
                            </p>
                            <h2 className="mt-3 font-display text-5xl sm:text-6xl font-black uppercase leading-[0.9]">
                                {user?.firstName} <span className="text-braid-bright">{user?.lastName}</span>
                            </h2>
                            <p className="mt-3 font-label text-xs tracking-wider text-white/55">{user?.raNumber}</p>

                            <div className="mt-6 inline-flex items-baseline gap-3 rounded-xl border border-white/15 bg-white/5 px-4 py-3">
                                <span className="font-label text-[10px] uppercase tracking-[0.2em] text-white/50">
                                    {outsider ? 'Candidate of' : 'Current rank'}
                                </span>
                                <span className="font-display text-2xl font-extrabold uppercase">
                                    {outsider ? (orgName ?? 'your organisation') : (user?.ranks?.name ?? 'None yet')}
                                </span>
                            </div>

                            {attempts.length === 0 && !isLoading && (
                                <div className="mt-6">
                                    <Link
                                        href="/dashboard/student/exams"
                                        className="group inline-flex items-center gap-2 rounded-lg bg-braid px-5 py-3 text-sm font-bold text-ink transition-transform hover:-translate-y-0.5 active:scale-[0.97]"
                                    >
                                        See your next exam
                                        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                                    </Link>
                                </div>
                            )}
                        </div>

                        <div className={outsider && level === 0 ? 'hidden' : undefined}>
                            <RankStairs level={level} className="h-36" />
                            <p className="mt-3 flex justify-between font-label text-[10px] uppercase tracking-[0.2em] text-white/45">
                                <span>Assistant Intern</span>
                                <span>{level > 0 ? `Rank ${level} of 10` : 'Not ranked yet'}</span>
                            </p>
                        </div>
                    </div>
                </section>

                <div className="grid grid-cols-2 gap-4">
                    <Stat label="Exams taken" value={submitted.length} note="Attempts submitted" icon={BookOpen} />
                    <Stat
                        label="Passed"
                        value={passed}
                        note={assessedCount > 0 ? `${passRate}% of graded exams` : 'Nothing graded yet'}
                        icon={CheckCircle}
                    />
                </div>

                <Panel
                    eyebrow="Recent"
                    title="Exam history"
                    action={
                        <Link
                            href="/dashboard/student/exams"
                            className="group inline-flex items-center gap-1.5 text-sm font-semibold hover:text-braid transition-colors"
                        >
                            All exams
                            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                        </Link>
                    }
                >
                    {isLoading ? (
                        <div className="space-y-3">
                            {[...Array(3)].map((_, i) => (
                                <div key={i} className="h-16 animate-pulse rounded-xl bg-parade/8 dark:bg-white/5" />
                            ))}
                        </div>
                    ) : attempts.length === 0 ? (
                        <div className="mx-auto max-w-sm py-8 text-center">
                            <p className="font-display text-2xl font-extrabold uppercase">No exams yet</p>
                            <p className="mt-2 text-sm text-parade/60 dark:text-white/50">
                                When you sit an exam, your attempts and results appear here.
                            </p>
                            <Link
                                href="/dashboard/student/exams"
                                className="mt-5 inline-flex items-center gap-2 rounded-lg bg-parade dark:bg-braid px-5 py-3 text-sm font-bold text-white dark:text-ink"
                            >
                                Browse exams <ArrowRight className="h-4 w-4" />
                            </Link>
                        </div>
                    ) : (
                        <ul className="-my-2 divide-y divide-parade/10 dark:divide-white/10">
                            {attempts.slice(0, 5).map((attempt) => (
                                <li key={attempt.id} className="flex flex-wrap items-center gap-4 py-4">
                                    <div className="min-w-0 flex-1">
                                        <p className="truncate font-semibold">{attempt.exams?.title ?? 'Exam'}</p>
                                        <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-parade/55 dark:text-white/45">
                                            <span className="inline-flex items-center gap-1.5">
                                                {attempt.exams?.resultsReleased ? (
                                                    <CheckCircle className="h-3.5 w-3.5 text-emerald-500" />
                                                ) : (
                                                    statusIcon(attempt.status)
                                                )}
                                                {attempt.exams?.resultsReleased
                                                    ? 'Graded'
                                                    : statusLabel(attempt.status)}
                                            </span>
                                            <span>
                                                {new Date(attempt.startedAt).toLocaleString('en-NG', {
                                                    day: 'numeric',
                                                    month: 'short',
                                                    year: 'numeric',
                                                    hour: '2-digit',
                                                    minute: '2-digit',
                                                })}
                                            </span>
                                        </p>
                                    </div>

                                    {attempt.status === 'STARTED' && (
                                        <Link
                                            href={`/dashboard/student/exams/${attempt.examId}/take`}
                                            className="rounded-lg bg-braid px-4 py-2 text-sm font-bold text-ink"
                                        >
                                            Resume
                                        </Link>
                                    )}

                                    {attempt.score !== null && attempt.exams?.resultsReleased && (
                                        <span
                                            className={`rounded-lg px-3 py-1.5 font-display text-xl font-black tabular-nums ${
                                                attempt.passed
                                                    ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                                                    : 'bg-red-500/10 text-red-700 dark:text-red-400'
                                            }`}
                                        >
                                            {attempt.score}%
                                        </span>
                                    )}
                                </li>
                            ))}
                        </ul>
                    )}
                </Panel>
            </div>
        </ProtectedRoute>
    );
}
