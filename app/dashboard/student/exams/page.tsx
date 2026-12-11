'use client';

import Loader from '@/components/Loader';
import ProtectedRoute from '@/components/ProtectedRoute';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { Exam, ExamAttempt } from '@/lib/types';
import { Play, CheckCircle, Loader2, Lock, Trophy } from 'lucide-react';
import { PageHead } from '@/components/dashboard/ui';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import ExamAccessNotice, { FeePaidNote } from '@/components/ExamAccessNotice';
import { useState, useEffect } from 'react';
import { apiMessage } from '@/lib/errors';

// ── Hourglass SVG (animated sand) ──────────────────────────────────────────
function HourglassIcon({ className }: { className?: string }) {
    return (
        <svg
            viewBox="0 0 24 24"
            className={className}
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
        >
            <path d="M5 2h14" />
            <path d="M5 22h14" />
            <path d="M5 2c0 4.4 2.5 8.2 7 10C7.5 13.8 5 17.6 5 22" />
            <path d="M19 2c0 4.4-2.5 8.2-7 10 4.5 1.8 7 5.6 7 10" />
            {/* sand grains */}
            <line x1="8" y1="7" x2="16" y2="7" strokeWidth="1.5" opacity="0.5" />
            <line x1="9.5" y1="8.5" x2="14.5" y2="8.5" strokeWidth="1.5" opacity="0.35" />
            <line x1="11" y1="10" x2="13" y2="10" strokeWidth="1.5" opacity="0.2" />
        </svg>
    );
}

// ── Live countdown hook ─────────────────────────────────────────────────────
function useCountdown(targetDate: string | undefined) {
    const getTimeLeft = () => {
        if (!targetDate) return null;
        const target = new Date(targetDate);
        target.setHours(0, 0, 0, 0);
        const now = new Date();
        const diff = target.getTime() - now.getTime();
        if (diff <= 0) return null;
        return {
            days: Math.floor(diff / (1000 * 60 * 60 * 24)),
            hours: Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)),
            minutes: Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60)),
            seconds: Math.floor((diff % (1000 * 60)) / 1000),
        };
    };

    const [timeLeft, setTimeLeft] = useState(getTimeLeft);

    useEffect(() => {
        if (!targetDate) return;
        const id = setInterval(() => setTimeLeft(getTimeLeft()), 1000);
        return () => clearInterval(id);
    }, [targetDate]);

    return timeLeft;
}

// ── Countdown panel shown inside locked exam tickets ────────────────────────
function CountdownPanel({ examDate }: { examDate: string }) {
    const t = useCountdown(examDate);
    if (!t) return null;
    const units = [
        { label: 'Days', value: t.days },
        { label: 'Hrs', value: t.hours },
        { label: 'Min', value: t.minutes },
        { label: 'Sec', value: t.seconds },
    ];
    return (
        <div className="mt-4 rounded-xl bg-parade p-4 text-white">
            <p className="flex items-center gap-1.5 font-label text-[10px] uppercase tracking-[0.22em] text-braid">
                <HourglassIcon className="h-3.5 w-3.5" /> Opens in
            </p>
            <div className="mt-2 grid grid-cols-4 gap-2 text-center">
                {units.map(({ label, value }) => (
                    <div key={label}>
                        <p className="font-display text-4xl font-black leading-none tabular-nums text-braid-bright">
                            {String(value).padStart(2, '0')}
                        </p>
                        <p className="mt-1 font-label text-[9px] uppercase tracking-[0.16em] text-white/55">{label}</p>
                    </div>
                ))}
            </div>
        </div>
    );
}

// ── Main page ───────────────────────────────────────────────────────────────
export default function StudentExamsPage() {
    const qc = useQueryClient();
    const { user } = useAuth();
    const router = useRouter();
    const toast = useToast();

    const { data: exams = [], isLoading: examsLoading } = useQuery<Exam[]>({
        queryKey: ['student-exams'],
        queryFn: async () => {
            const res = await api.get('/exams/published');
            return res.data.data.exams;
        },
    });

    const { data: myAttempts = [] } = useQuery<ExamAttempt[]>({
        queryKey: ['my-attempts'],
        queryFn: async () => {
            const res = await api.get('/results/my');
            return res.data.data.results;
        },
    });

    const startMutation = useMutation({
        mutationFn: (examId: string) => api.post(`/exams/${examId}/attempt`),
        onSuccess: (_, examId) => {
            qc.invalidateQueries({ queryKey: ['my-attempts'] });
            toast.info('Exam Started', 'Good luck! Your time starts now.');
            router.push(`/dashboard/student/exams/${examId}/take`);
        },
        onError: (err: unknown) => {
            const msg = apiMessage(err, 'Could not start the exam. You may not be eligible yet.');
            toast.error('Cannot Start Exam', msg);
        },
    });

    const getAttempt = (examId: string) => myAttempts.find((a) => a.examId === examId);
    const isCompleted = (attempt?: ExamAttempt) => !!attempt?.submittedAt;
    const isStarted = (attempt?: ExamAttempt) => !!attempt && !attempt.submittedAt;

    const handleStartClick = (exam: Exam) => {
        startMutation.mutate(exam.id);
    };

    const visible = exams.filter((exam) => exam.eligibility?.eligible);
    const solid =
        'flex w-full items-center justify-center gap-2 rounded-lg bg-parade py-3 text-sm font-bold text-white transition-transform active:scale-[0.98] disabled:opacity-60 dark:bg-braid dark:text-ink';

    return (
        <ProtectedRoute allowedRoles={['RA', 'EXTERNAL']}>
            <div className="mx-auto max-w-5xl space-y-8">
                <PageHead
                    eyebrow={user?.role === 'EXTERNAL' ? 'Open to you' : 'Open for your rank'}
                    title={
                        <>
                            My <span className="text-braid">exams.</span>
                        </>
                    }
                />
                <div className="h-0.5 bg-parade dark:bg-white/70" />

                {examsLoading ? (
                    <div className="flex justify-center py-20">
                        <Loader />
                    </div>
                ) : visible.length === 0 ? (
                    <div className="py-16 text-center">
                        <p className="font-display text-5xl font-black uppercase">No exam yet</p>
                        <p className="mx-auto mt-2 max-w-sm text-sm text-parade/60 dark:text-white/50">
                            When an exam opens for your rank it will appear here. Check back soon.
                        </p>
                    </div>
                ) : (
                    <div className="grid gap-5 md:grid-cols-2">
                        {visible.map((exam) => {
                            // server decides eligibility (A4)
                            const attempt = getAttempt(exam.id);
                            const completed = isCompleted(attempt);
                            const started = isStarted(attempt);
                            const isFuture = (() => {
                                if (!exam.examDate) return false;
                                const d = new Date(exam.examDate);
                                d.setHours(0, 0, 0, 0);
                                const today = new Date();
                                today.setHours(0, 0, 0, 0);
                                return d > today;
                            })();
                            const isPaused = exam.status === 'PAUSED';
                            const level =
                                exam.ranks && 'level' in exam.ranks
                                    ? (exam.ranks as { level?: number }).level
                                    : undefined;

                            return (
                                <article
                                    key={exam.id}
                                    className="flex flex-col overflow-hidden rounded-2xl border border-parade/12 bg-white dark:border-white/10 dark:bg-white/[0.04]"
                                >
                                    <div className="relative bg-parade p-5 text-white">
                                        <div className="flex items-start justify-between gap-4">
                                            <div className="min-w-0">
                                                <p className="font-label text-[10px] uppercase tracking-[0.22em] text-braid">
                                                    {exam.ranks?.name ?? 'Exam'}
                                                    {isPaused ? ' · paused' : isFuture ? ' · upcoming' : ''}
                                                </p>
                                                <h3 className="mt-2 font-display text-3xl font-extrabold uppercase leading-[0.95]">
                                                    {exam.title}
                                                </h3>
                                            </div>
                                            {level != null && (
                                                <span className="font-display text-7xl font-black leading-[0.8] text-braid-bright">
                                                    {String(level).padStart(2, '0')}
                                                </span>
                                            )}
                                        </div>
                                        <div className="absolute inset-x-0 bottom-0 h-1.5 bg-braid" />
                                    </div>

                                    <div className="grid grid-cols-3 divide-x divide-parade/10 border-b border-parade/10 dark:divide-white/10 dark:border-white/10">
                                        {[
                                            { label: 'Time', value: `${exam.duration} min` },
                                            { label: 'Questions', value: exam.questionCount },
                                            { label: 'Pass mark', value: `${exam.passMark}%` },
                                        ].map(({ label, value }) => (
                                            <div key={label} className="px-4 py-3.5">
                                                <p className="font-label text-[9px] uppercase tracking-[0.18em] text-parade/50 dark:text-white/45">
                                                    {label}
                                                </p>
                                                <p className="mt-0.5 font-display text-2xl font-extrabold leading-none">
                                                    {value}
                                                </p>
                                            </div>
                                        ))}
                                    </div>

                                    <div className="flex flex-1 flex-col justify-end p-5 pt-0">
                                        {isFuture && exam.examDate && <CountdownPanel examDate={exam.examDate} />}
                                        <div className="mt-4">
                                            {completed ? (
                                                exam.resultsReleased ? (
                                                    <Link href="/dashboard/student/results" className={solid}>
                                                        <Trophy className="h-4 w-4" />
                                                        View result
                                                    </Link>
                                                ) : (
                                                    <p className="flex items-center justify-center gap-2 rounded-lg bg-emerald-500/12 py-3 text-sm font-bold text-emerald-700 dark:text-emerald-400">
                                                        <CheckCircle className="h-4 w-4" />
                                                        Submitted for grading
                                                    </p>
                                                )
                                            ) : started ? (
                                                <Link
                                                    href={`/dashboard/student/exams/${exam.id}/take`}
                                                    className="flex w-full items-center justify-center gap-2 rounded-lg bg-braid py-3 text-sm font-bold text-ink transition-transform active:scale-[0.98]"
                                                >
                                                    <Play className="h-4 w-4" />
                                                    Continue exam
                                                </Link>
                                            ) : exam.access && !exam.access.ok ? (
                                                <ExamAccessNotice access={exam.access} />
                                            ) : isPaused ? (
                                                <p className="flex cursor-not-allowed select-none items-center justify-center gap-2 rounded-lg bg-braid/15 py-3 text-sm font-bold">
                                                    <Lock className="h-4 w-4" />
                                                    Paused by the association
                                                </p>
                                            ) : isFuture ? (
                                                <p className="flex cursor-not-allowed select-none items-center justify-center gap-2 rounded-lg bg-parade/[0.07] py-3 text-sm font-bold text-parade/60 dark:bg-white/[0.07] dark:text-white/55">
                                                    <HourglassIcon className="h-4 w-4" />
                                                    Coming soon
                                                </p>
                                            ) : (
                                                <>
                                                    {exam.access?.feePaid && (
                                                        <FeePaidNote amount={exam.access.amount} />
                                                    )}
                                                    <button
                                                        onClick={() => handleStartClick(exam)}
                                                        disabled={startMutation.isPending}
                                                        className={solid}
                                                    >
                                                        {startMutation.isPending ? (
                                                            <Loader2 className="h-4 w-4 animate-spin" />
                                                        ) : (
                                                            <Play className="h-4 w-4" />
                                                        )}
                                                        Start exam
                                                    </button>
                                                </>
                                            )}
                                        </div>
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                )}
            </div>
        </ProtectedRoute>
    );
}
