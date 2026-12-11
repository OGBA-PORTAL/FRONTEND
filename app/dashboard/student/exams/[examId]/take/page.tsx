'use client';

import { useState, useEffect, useCallback, use, useRef } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { useRouter } from 'next/navigation';
import {
    Loader2,
    Timer,
    CheckCircle,
    Save,
    AlertTriangle,
    ChevronRight,
    ChevronLeft,
    LayoutGrid,
    PauseCircle,
} from 'lucide-react';
import { StudentQuestion, ExamAttemptResponse } from '@/lib/types';
import { useToast } from '@/context/ToastContext';
import ProctorGate from '@/components/exam/ProctorGate';
import ProctorHud from '@/components/exam/ProctorHud';
import { CameraResult, useProctor } from '@/lib/proctor/useProctor';
import { apiMessage } from '@/lib/errors';

// Timer Component
const ExamTimer = ({ initialSeconds, onExpire }: { initialSeconds: number | null; onExpire: () => void }) => {
    const [timeLeft, setTimeLeft] = useState<number | null>(initialSeconds);
    const [seenInitial, setSeenInitial] = useState<number | null>(initialSeconds);

    // Adopt a new starting value when the prop changes (render-time sync, not an effect)
    if (initialSeconds !== seenInitial) {
        setSeenInitial(initialSeconds);
        if (initialSeconds !== null) setTimeLeft(initialSeconds);
    }

    useEffect(() => {
        if (timeLeft === null) return;

        const interval = setInterval(() => {
            setTimeLeft((prev) => {
                if (prev === null) return null;
                const next = prev - 1;
                if (next <= 0) {
                    clearInterval(interval);
                    onExpire();
                    return 0;
                }
                return next;
            });
        }, 1000);

        return () => clearInterval(interval);
    }, [timeLeft !== null, onExpire]); // Re-bind only if active

    if (timeLeft === null) return <span>--:--</span>;

    const hours = Math.floor(timeLeft / 3600);
    const minutes = Math.floor((timeLeft % 3600) / 60);
    const seconds = timeLeft % 60;

    const isLow = timeLeft < 300; // 5 minutes

    return (
        <div
            className={`flex items-center gap-2 font-label text-xl font-bold tabular-nums ${isLow ? 'animate-pulse text-red-400' : 'text-braid-bright'}`}
        >
            <Timer className="h-5 w-5" />
            {hours > 0 && <span>{hours.toString().padStart(2, '0')}:</span>}
            <span>
                {minutes.toString().padStart(2, '0')}:{seconds.toString().padStart(2, '0')}
            </span>
        </div>
    );
};

export default function TakeExamPage({ params }: { params: Promise<{ examId: string }> }) {
    const { examId } = use(params); // Next.js 15: params is a Promise, must unwrap
    const router = useRouter();
    const qc = useQueryClient();
    const toast = useToast();
    const [isLoading, setIsLoading] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [attemptData, setAttemptData] = useState<ExamAttemptResponse | null>(null);
    const [questions, setQuestions] = useState<StudentQuestion[]>([]);
    const [answers, setAnswers] = useState<Record<string, number>>({});
    const [currentQIndex, setCurrentQIndex] = useState(0);
    const [error, setError] = useState<string | null>(null);
    const [isSaving, setIsSaving] = useState(false);
    const [initialSeconds, setInitialSeconds] = useState<number | null>(null);
    const [isPaused, setIsPaused] = useState(false);
    const [showSubmitModal, setShowSubmitModal] = useState(false);

    // Monitoring: set up on the "before you start" screen, active once the attempt exists
    const [proctorSetup, setProctorSetup] = useState<{ stream: MediaStream | null; camera: CameraResult } | null>(null);
    const videoRef = useRef<HTMLVideoElement>(null);
    const answersRef = useRef(answers);
    useEffect(() => {
        answersRef.current = answers;
    });
    const proctor = useProctor({
        attemptId: attemptData?.attemptId,
        active: !!attemptData && !isSubmitting && !isPaused,
        stream: proctorSetup?.stream ?? null,
        camera: proctorSetup?.camera ?? 'UNAVAILABLE',
        videoRef,
        getAnswers: () => answersRef.current,
        onAutoSubmitted: () => {
            setIsSubmitting(true);
            toast.error('Exam submitted', 'You reached 3 warnings, so your exam was submitted automatically.');
            router.push('/dashboard/student/results');
        },
    });

    // Release the camera and full screen when leaving the exam
    useEffect(() => {
        const stream = proctorSetup?.stream;
        return () => {
            stream?.getTracks().forEach((t) => t.stop());
            if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
        };
    }, [proctorSetup]);

    // Show the camera in the corner view once it is mounted
    useEffect(() => {
        if (videoRef.current && proctorSetup?.stream) videoRef.current.srcObject = proctorSetup.stream;
    });

    // Initial Load
    useEffect(() => {
        if (!proctorSetup) return;
        let isMounted = true;
        const startExam = async () => {
            try {
                // Call start/resume endpoint
                const res = await api.post(`/exams/${examId}/attempt`);
                if (!isMounted) return;

                const data = res.data.data as ExamAttemptResponse;
                setAttemptData(data);
                setQuestions(data.questions);

                // Load existing answers if resumed
                if (data.answers && Object.keys(data.answers).length > 0) {
                    setAnswers(data.answers);

                    // Predict and jump to the first unanswered question
                    const firstUnansweredIndex = data.questions.findIndex(
                        (q: StudentQuestion) => data.answers![q.id] === undefined,
                    );
                    if (firstUnansweredIndex !== -1) {
                        setCurrentQIndex(firstUnansweredIndex);
                    }
                }

                // Set initial seconds for the timer from the server's calculation
                // Fallback to 60 minutes if something went wrong
                const safeTimeLeft =
                    data.timeLeftSeconds !== undefined ? data.timeLeftSeconds : (data.duration || 60) * 60;
                setInitialSeconds(safeTimeLeft);

                setIsLoading(false);
            } catch (err: unknown) {
                if (!isMounted) return;
                console.error('Failed to start exam:', err);
                const msg = apiMessage(err, 'Failed to load exam');
                setError(msg);
                setIsLoading(false);
                toast.error('Could Not Load Exam', msg);
                // If attempt already submitted, redirect
                if (msg.includes('already taken') || msg.includes('submitted')) {
                    setTimeout(() => router.push('/dashboard/student/results'), 2000);
                }
            }
        };

        startExam();
        return () => {
            isMounted = false;
        };
    }, [examId, router, proctorSetup]);

    // Save Progress Mutation
    const saveMutation = useMutation({
        mutationFn: async (currentAnswers: Record<string, number>) => {
            if (!attemptData?.attemptId) return;
            setIsSaving(true);
            await api.patch('/exams/save', {
                attemptId: attemptData.attemptId,
                answers: currentAnswers,
            });
            setIsSaving(false);
        },
        onError: (err) => {
            console.error('Failed to save progress', err);
            setIsSaving(false);
        },
    });

    // Auto-save debouncer
    useEffect(() => {
        const timeout = setTimeout(() => {
            if (Object.keys(answers).length > 0 && attemptData?.attemptId && !isSubmitting && !isPaused) {
                saveMutation.mutate(answers);
            }
        }, 2000); // Save 2s after last change

        return () => clearTimeout(timeout);
    }, [answers, attemptData?.attemptId, isSubmitting, isPaused]); // Missing saveMutation in deps, but handled by reference

    // Real-time Pause Polling
    useEffect(() => {
        if (!examId || isSubmitting) return;

        const intervalId = setInterval(async () => {
            try {
                const res = await api.get(`/exams/${examId}/status`);
                if (res.data?.data?.exam?.status === 'PAUSED') {
                    setIsPaused(true);
                } else if (res.data?.data?.exam?.status !== 'PAUSED' && isPaused) {
                    setIsPaused(false);
                }
            } catch (err) {
                console.error('Failed to poll exam status', err);
            }
        }, 5000); // Poll every 5 seconds

        return () => clearInterval(intervalId);
    }, [examId, isSubmitting, isPaused]);

    // Submit Mutation
    const submitMutation = useMutation({
        mutationFn: async () => {
            if (!attemptData?.attemptId) return;
            setIsSubmitting(true);
            await api.post('/exams/submit', {
                attemptId: attemptData.attemptId,
                answers: answers,
            });
        },
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: ['my-attempts'] });
            toast.success('Exam Submitted!', 'Your answers have been saved. Redirecting to your results...');
            router.push('/dashboard/student/results');
        },
        onError: (err: unknown) => {
            console.error('Failed to submit exam', err);
            const msg = apiMessage(err, 'Failed to submit exam. Please try again.');
            setError(msg);
            toast.error('Submission Failed', msg);
            setIsSubmitting(false);
        },
    });

    const handleAnswer = (optionId: number) => {
        if (isSubmitting) return;
        const qId = questions[currentQIndex].id;
        setAnswers((prev) => ({ ...prev, [qId]: optionId }));
    };

    const handleTimeExpire = useCallback(() => {
        if (!isSubmitting) {
            submitMutation.mutate();
        }
    }, [isSubmitting, submitMutation]);

    // Navigation
    const nextQ = () => {
        if (currentQIndex < questions.length - 1) setCurrentQIndex((prev) => prev + 1);
    };
    const prevQ = () => {
        if (currentQIndex > 0) setCurrentQIndex((prev) => prev - 1);
    };

    // Calculate progress
    const answeredCount = Object.keys(answers).length;
    const progress = questions.length > 0 ? (answeredCount / questions.length) * 100 : 0;

    if (!proctorSetup) return <ProctorGate onReady={setProctorSetup} />;

    if (isLoading) {
        return (
            <div className="flex h-[80vh] flex-col items-center justify-center">
                <Loader2 className="mb-4 h-10 w-10 animate-spin text-braid" />
                <p className="font-display text-3xl font-black uppercase">Preparing your exam</p>
            </div>
        );
    }

    if (isPaused) {
        return (
            <div className="dash-theme font-body fixed inset-0 z-[100] flex items-center justify-center bg-ink/80 p-4 backdrop-blur-sm">
                <div className="w-full max-w-md rounded-2xl bg-parade p-8 text-center text-white shadow-2xl">
                    <PauseCircle className="mx-auto mb-4 h-12 w-12 animate-pulse text-braid" />
                    <h2 className="font-display text-5xl font-black uppercase leading-none">Exam paused</h2>
                    <p className="mt-4 leading-relaxed text-white/70">
                        An administrator has temporarily paused this exam. Your timer is stopped, and you cannot submit
                        or answer questions right now. Please wait until it resumes.
                    </p>
                    <Loader2 className="mx-auto mt-6 h-6 w-6 animate-spin text-braid" />
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="flex h-[80vh] flex-col items-center justify-center p-4 text-center">
                <AlertTriangle className="mb-4 h-10 w-10 text-red-500" />
                <h2 className="font-display text-5xl font-black uppercase leading-none">Something went wrong</h2>
                <p className="mb-6 mt-3 max-w-md text-parade/70 dark:text-white/60">{error}</p>
                <button
                    onClick={() => router.back()}
                    className="rounded-lg bg-parade px-6 py-3 text-sm font-bold text-white dark:bg-braid dark:text-ink"
                >
                    Go back
                </button>
            </div>
        );
    }

    if (!questions.length || !attemptData) return null;

    const currentQ = questions[currentQIndex];

    return (
        <div className="dash-theme font-body min-h-screen pb-24 transition-colors sm:pb-8">
            {/* Header */}
            <header className="sticky top-0 z-30 bg-parade text-white shadow-lg">
                <div className="mx-auto max-w-7xl px-4 py-3 sm:px-6">
                    <div className="flex items-center justify-between gap-4">
                        <div className="min-w-0">
                            <p className="truncate font-display text-2xl font-extrabold uppercase leading-none sm:text-3xl">
                                {attemptData.examTitle}
                            </p>
                            <div className="mt-2 flex items-center gap-3">
                                <div className="h-1.5 w-28 overflow-hidden rounded-full bg-white/15">
                                    <div
                                        className="h-full bg-braid transition-all duration-500"
                                        style={{ width: `${progress}%` }}
                                    />
                                </div>
                                <span className="font-label text-[10px] uppercase tracking-[0.16em] text-white/65">
                                    {answeredCount} of {questions.length} answered
                                </span>
                            </div>
                        </div>

                        <div className="flex items-center gap-4">
                            {isSaving && (
                                <span className="hidden animate-pulse items-center gap-1.5 font-label text-[10px] uppercase tracking-[0.16em] text-white/60 sm:flex">
                                    <Save className="h-3.5 w-3.5" />
                                    Saving
                                </span>
                            )}
                            <div className="rounded-lg bg-white/10 px-3 py-1.5">
                                <ExamTimer initialSeconds={initialSeconds} onExpire={handleTimeExpire} />
                            </div>
                            <button
                                onClick={() => setShowSubmitModal(true)}
                                disabled={isSubmitting}
                                className="hidden items-center gap-2 rounded-lg bg-braid px-5 py-2.5 text-sm font-bold text-ink transition-transform active:scale-95 disabled:opacity-50 sm:flex"
                            >
                                {isSubmitting ? (
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                    <CheckCircle className="h-4 w-4" />
                                )}
                                Submit exam
                            </button>
                        </div>
                    </div>
                </div>
                <div className="h-1 bg-braid" />
            </header>

            <main className="mx-auto grid max-w-7xl items-start gap-10 px-4 py-8 sm:px-6 lg:grid-cols-[1fr_280px] lg:py-12">
                {/* Question Area */}
                <div className="space-y-8">
                    <div className="flex gap-5 sm:gap-8">
                        <span className="w-16 shrink-0 font-display text-7xl font-black leading-[0.8] text-braid sm:w-28 sm:text-9xl">
                            {String(currentQIndex + 1).padStart(2, '0')}
                        </span>
                        <div className="min-w-0 flex-1">
                            <p className="font-label text-[11px] uppercase tracking-[0.22em] text-parade/55 dark:text-white/50">
                                Question {currentQIndex + 1} of {questions.length} · {currentQ.points}{' '}
                                {currentQ.points === 1 ? 'point' : 'points'}
                            </p>
                            <h2 className="mt-3 text-xl font-semibold leading-snug sm:text-2xl">{currentQ.text}</h2>
                        </div>
                    </div>

                    <div className="space-y-3 sm:pl-36">
                        {currentQ.options.map((opt, oi) => {
                            const isSelected = answers[currentQ.id] === opt.id;
                            return (
                                <label
                                    key={opt.id}
                                    className={`group flex cursor-pointer items-center gap-4 rounded-xl border-2 p-4 transition-colors ${
                                        isSelected
                                            ? 'border-braid bg-braid/12'
                                            : 'border-parade/12 hover:border-parade/35 dark:border-white/12 dark:hover:border-white/35'
                                    }`}
                                    onClick={() => handleAnswer(opt.id)}
                                >
                                    <span
                                        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg font-display text-2xl font-black ${
                                            isSelected ? 'bg-braid text-ink' : 'bg-parade/[0.07] dark:bg-white/10'
                                        }`}
                                    >
                                        {String.fromCharCode(65 + oi)}
                                    </span>
                                    <span className={`flex-1 text-base ${isSelected ? 'font-semibold' : ''}`}>
                                        {opt.text}
                                    </span>
                                </label>
                            );
                        })}
                    </div>

                    <div className="flex items-center justify-between sm:pl-36">
                        <button
                            onClick={prevQ}
                            disabled={currentQIndex === 0}
                            className="inline-flex items-center gap-2 rounded-lg border border-parade/20 px-5 py-3 text-sm font-bold hover:bg-parade/5 disabled:cursor-not-allowed disabled:opacity-40 dark:border-white/20 dark:hover:bg-white/5"
                        >
                            <ChevronLeft className="h-5 w-5" />
                            Previous
                        </button>

                        {currentQIndex === questions.length - 1 ? (
                            <button
                                onClick={() => setShowSubmitModal(true)}
                                disabled={isSubmitting}
                                className="inline-flex items-center gap-2 rounded-lg bg-parade px-6 py-3 text-sm font-bold text-white active:scale-95 disabled:opacity-50 dark:bg-braid dark:text-ink"
                            >
                                {isSubmitting ? (
                                    <Loader2 className="h-5 w-5 animate-spin" />
                                ) : (
                                    <CheckCircle className="h-5 w-5" />
                                )}
                                Submit
                            </button>
                        ) : (
                            <button
                                onClick={nextQ}
                                className="inline-flex items-center gap-2 rounded-lg bg-parade px-6 py-3 text-sm font-bold text-white dark:bg-braid dark:text-ink"
                            >
                                Next
                                <ChevronRight className="h-5 w-5" />
                            </button>
                        )}
                    </div>
                </div>

                {/* Navigator Sidebar (Desktop) */}
                <aside className="sticky top-28 hidden lg:block">
                    <h3 className="flex items-center gap-2 border-b-2 border-parade pb-3 font-display text-2xl font-black uppercase leading-none dark:border-white/70">
                        <LayoutGrid className="h-5 w-5 text-braid" />
                        Questions
                    </h3>
                    <div className="custom-scrollbar mt-4 grid max-h-[55vh] grid-cols-5 gap-2 overflow-y-auto pr-1">
                        {questions.map((q, idx) => {
                            const isAnswered = answers[q.id] !== undefined;
                            const isCurrent = currentQIndex === idx;
                            return (
                                <button
                                    key={q.id}
                                    onClick={() => setCurrentQIndex(idx)}
                                    aria-label={`Question ${idx + 1}${isAnswered ? ', answered' : ''}`}
                                    className={`flex h-10 items-center justify-center rounded-lg font-display text-lg font-extrabold transition-colors ${
                                        isCurrent
                                            ? 'bg-parade text-white ring-2 ring-braid ring-offset-2 ring-offset-transparent dark:bg-white dark:text-ink'
                                            : isAnswered
                                              ? 'bg-braid text-ink'
                                              : 'bg-parade/[0.07] hover:bg-parade/15 dark:bg-white/10 dark:hover:bg-white/20'
                                    }`}
                                >
                                    {idx + 1}
                                </button>
                            );
                        })}
                    </div>
                    <div className="mt-5 space-y-2 font-label text-[10px] uppercase tracking-[0.16em] text-parade/60 dark:text-white/50">
                        <p className="flex items-center gap-2">
                            <span className="h-3 w-3 rounded bg-braid" /> Answered
                        </p>
                        <p className="flex items-center gap-2">
                            <span className="h-3 w-3 rounded bg-parade/[0.15] dark:bg-white/20" /> Not answered
                        </p>
                    </div>
                </aside>
            </main>

            {/* Mobile Footer for Submit */}
            <div className="fixed inset-x-0 bottom-0 z-20 flex items-center justify-between gap-4 border-t border-parade/10 bg-chalk p-4 dark:border-white/10 dark:bg-[#07102b] sm:hidden">
                <p className="font-label text-[10px] uppercase tracking-[0.16em] text-parade/60 dark:text-white/55">
                    {answeredCount} of {questions.length} done
                </p>
                <button
                    onClick={() => setShowSubmitModal(true)}
                    disabled={isSubmitting}
                    className="inline-flex items-center gap-2 rounded-lg bg-parade px-5 py-3 text-sm font-bold text-white active:scale-95 disabled:opacity-50 dark:bg-braid dark:text-ink"
                >
                    {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle className="h-4 w-4" />}
                    Submit exam
                </button>
            </div>
            <ProctorHud
                videoRef={videoRef}
                hasCamera={!!proctorSetup.stream}
                violations={proctor.violations}
                max={proctor.max}
                warning={proctor.warning}
                onDismiss={proctor.dismissWarning}
            />
            {/* Submit Confirmation Modal */}
            {showSubmitModal && (
                <div className="dash-theme font-body fixed inset-0 z-[100] flex items-center justify-center bg-ink/80 p-4 backdrop-blur-sm">
                    <div className="w-full max-w-sm rounded-2xl bg-chalk p-7 text-center text-parade shadow-2xl dark:bg-[#07102b] dark:text-slate-200">
                        <p className="font-label text-[11px] uppercase tracking-[0.24em] text-braid">Before you go</p>
                        <h2 className="mt-1 font-display text-5xl font-black uppercase leading-[0.9]">Submit exam?</h2>
                        <p className="mt-4 text-sm leading-relaxed text-parade/70 dark:text-white/60">
                            You have answered {answeredCount} out of {questions.length} questions. You cannot change
                            your answers after submitting.
                        </p>
                        <div className="mt-6 flex gap-3">
                            <button
                                onClick={() => setShowSubmitModal(false)}
                                disabled={isSubmitting}
                                className="flex-1 rounded-lg border border-parade/20 py-3 text-sm font-bold hover:bg-parade/5 disabled:opacity-50 dark:border-white/20 dark:hover:bg-white/5"
                            >
                                Go back
                            </button>
                            <button
                                onClick={() => {
                                    setShowSubmitModal(false);
                                    submitMutation.mutate();
                                }}
                                disabled={isSubmitting}
                                className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-parade py-3 text-sm font-bold text-white disabled:opacity-50 dark:bg-braid dark:text-ink"
                            >
                                {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Yes, submit'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
