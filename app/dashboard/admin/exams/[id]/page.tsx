'use client';

import Loader from '@/components/Loader';
import ProtectedRoute from '@/components/ProtectedRoute';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { Exam, Question } from '@/lib/types';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useParams, usePathname } from 'next/navigation';
import { examsBase } from '@/lib/roles';
import { ArrowLeft, Plus, Trash2, Loader2, FileUp, Send, X, AlertTriangle, Download, Check } from 'lucide-react';
import Link from 'next/link';
import { useToast } from '@/context/ToastContext';
import { useConfirm } from '@/context/ConfirmContext';
import { apiMessage } from '@/lib/errors';
import { CSV_TEMPLATE, CsvResult, parseQuestionCsv } from '@/lib/questionCsv';

const questionSchema = z
    .object({
        text: z.string().min(5, 'Question text required'),
        optionA: z.string().min(1, 'Option A required'),
        optionB: z.string().min(1, 'Option B required'),
        optionC: z.string().min(1, 'Option C required'),
        optionD: z.string().optional(),
        correctAnswer: z.enum(['A', 'B', 'C', 'D']),
        points: z.number().min(1),
    })
    .refine((q) => q.correctAnswer !== 'D' || !!q.optionD?.trim(), {
        message: 'Option D is empty, so it cannot be the right answer',
        path: ['optionD'],
    });
type QuestionForm = z.infer<typeof questionSchema>;

export default function ExamDetailPage() {
    const params = useParams();
    const pathname = usePathname();
    const qc = useQueryClient();
    const examId = params.id as string;
    const [showAddQ, setShowAddQ] = useState(false);
    const [apiError, setApiError] = useState<string | null>(null);
    const [csv, setCsv] = useState<{ name: string; result: CsvResult } | null>(null);
    const toast = useToast();
    const confirm = useConfirm();

    const { data: exam, isLoading } = useQuery<Exam>({
        queryKey: ['exam', examId],
        queryFn: async () => (await api.get(`/exams/${examId}`)).data.data.exam,
    });

    const { data: questions = [], isLoading: qLoading } = useQuery<Question[]>({
        queryKey: ['exam-questions', examId],
        queryFn: async () => (await api.get(`/exams/${examId}/questions`)).data.data.questions,
    });

    const {
        register,
        handleSubmit,
        reset,
        watch,
        setValue,
        formState: { errors },
    } = useForm<QuestionForm>({
        resolver: zodResolver(questionSchema),
        defaultValues: { correctAnswer: 'A', points: 1 },
    });

    const closeAdd = () => {
        setShowAddQ(false);
        reset();
        setApiError(null);
    };

    const addQuestionMutation = useMutation({
        mutationFn: (data: QuestionForm) =>
            api.post(`/exams/${examId}/questions`, {
                text: data.text,
                options: { A: data.optionA, B: data.optionB, C: data.optionC, D: data.optionD?.trim() || undefined },
                correctAnswer: data.correctAnswer,
                points: data.points,
            }),
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: ['exam-questions', examId] });
            closeAdd();
            toast.success('Question added', 'The question is saved to the exam.');
        },
        onError: (err: unknown) => {
            const msg = apiMessage(err, 'Could not add the question');
            setApiError(msg);
            toast.error('Could not add the question', msg);
        },
    });

    const batchMutation = useMutation({
        mutationFn: async (list: CsvResult['questions']) => {
            let count = 0;
            for (let i = 0; i < list.length; i += 500) {
                const res = await api.post(`/exams/${examId}/questions/batch`, { questions: list.slice(i, i + 500) });
                count += res.data.count ?? 0;
            }
            return count;
        },
        onSuccess: (count) => {
            qc.invalidateQueries({ queryKey: ['exam-questions', examId] });
            setCsv(null);
            toast.success('Questions imported', `${count} questions added to the exam.`);
        },
        onError: (err: unknown) => toast.error('Import failed', apiMessage(err, 'Could not import the questions')),
    });

    const clearQuestionsMutation = useMutation({
        mutationFn: () => api.delete(`/exams/${examId}/questions`),
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: ['exam-questions', examId] });
            toast.success('Questions removed', 'The exam is empty. Upload or write a new set.');
        },
        onError: (err: unknown) => toast.error('Could not remove the questions', apiMessage(err, 'Please try again.')),
    });

    const deleteQuestionMutation = useMutation({
        mutationFn: (qId: string) => api.delete(`/exams/${examId}/questions/${qId}`),
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: ['exam-questions', examId] });
            toast.success('Question deleted', 'The question is removed from the exam.');
        },
        onError: (err: unknown) => toast.error('Delete failed', apiMessage(err, 'Could not delete the question')),
    });

    const publishMutation = useMutation({
        mutationFn: () => api.patch(`/exams/${examId}/status`, { status: 'PUBLISHED' }),
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: ['exam', examId] });
            toast.success('Exam published', 'Eligible members can now see it.');
        },
        onError: (err: unknown) => toast.error('Publish failed', apiMessage(err, 'Could not publish the exam')),
    });

    const correctAnswer = watch('correctAnswer');
    const optionLabels = ['A', 'B', 'C', 'D'] as const;

    const readFile = (file: File) => {
        const reader = new FileReader();
        reader.onload = (evt) =>
            setCsv({ name: file.name, result: parseQuestionCsv(String(evt.target?.result ?? '')) });
        reader.readAsText(file);
    };

    const downloadTemplate = () => {
        const url = URL.createObjectURL(new Blob([CSV_TEMPLATE], { type: 'text/csv' }));
        const a = document.createElement('a');
        a.href = url;
        a.download = 'questions-template.csv';
        a.click();
        URL.revokeObjectURL(url);
    };

    if (isLoading)
        return (
            <div className="flex h-64 items-center justify-center">
                <Loader />
            </div>
        );

    if (!exam)
        return (
            <div className="py-20 text-center">
                <p className="font-display text-3xl font-black uppercase">Exam not found</p>
                <Link href={examsBase(pathname)} className="mt-3 inline-block text-sm font-semibold text-braid">
                    ← Back to the exam board
                </Link>
            </div>
        );

    const isDraft = exam.status === 'DRAFT';
    const target = exam.questionCount;
    const pct = Math.min(100, Math.round((questions.length / Math.max(target, 1)) * 100));
    const totalPoints = questions.reduce((sum, q) => sum + ((q as { points?: number }).points ?? 1), 0);
    const fieldLabel =
        'mb-2 block font-label text-[11px] uppercase tracking-[0.18em] text-parade/60 dark:text-white/55';

    return (
        <ProtectedRoute allowedRoles={['SYSTEM_ADMIN', 'ASSOCIATION_OFFICER', 'ORG_ADMIN']}>
            <div className="mx-auto max-w-5xl space-y-8">
                {/* Masthead */}
                <div className="flex flex-wrap items-start gap-4">
                    <Link
                        href={examsBase(pathname)}
                        aria-label="Back to the exam board"
                        className="mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-parade/15 hover:bg-parade/5 dark:border-white/15 dark:hover:bg-white/5"
                    >
                        <ArrowLeft className="h-4 w-4" />
                    </Link>
                    <div className="min-w-0 flex-1">
                        <p className="font-label text-[11px] uppercase tracking-[0.24em] text-braid">
                            {exam.status.toLowerCase()} · {exam.ranks?.name ?? 'Open to all ranks'}
                        </p>
                        <h2 className="mt-1.5 font-display text-4xl font-black uppercase leading-[0.92] sm:text-5xl">
                            {exam.title}
                        </h2>
                    </div>
                    {isDraft && (
                        <button
                            onClick={() => publishMutation.mutate()}
                            disabled={publishMutation.isPending || questions.length === 0}
                            title={questions.length === 0 ? 'Add questions before publishing' : ''}
                            className="inline-flex items-center gap-2 rounded-lg bg-parade px-5 py-3 text-sm font-bold text-white transition-transform active:scale-[0.97] disabled:opacity-40 dark:bg-braid dark:text-ink"
                        >
                            {publishMutation.isPending ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                                <Send className="h-4 w-4" />
                            )}
                            Publish exam
                        </button>
                    )}
                </div>

                {/* Paper spec */}
                <div className="grid grid-cols-2 overflow-hidden rounded-2xl border border-parade/12 bg-parade text-white dark:border-white/10 sm:grid-cols-4">
                    {[
                        { label: 'Time allowed', value: exam.duration, unit: 'min' },
                        { label: 'Pass mark', value: exam.passMark, unit: '%' },
                        { label: 'Questions', value: questions.length, unit: `of ${target}` },
                        { label: 'Marks on paper', value: totalPoints, unit: 'pts' },
                    ].map((c) => (
                        <div
                            key={c.label}
                            className="border-b border-r border-white/10 p-5 last:border-r-0 sm:border-b-0"
                        >
                            <p className="font-label text-[10px] uppercase tracking-[0.2em] text-white/55">{c.label}</p>
                            <p className="mt-2 flex items-baseline gap-1.5">
                                <span className="font-display text-5xl font-black leading-none text-braid-bright">
                                    {c.value}
                                </span>
                                <span className="font-label text-[11px] uppercase text-white/55">{c.unit}</span>
                            </p>
                        </div>
                    ))}
                </div>

                {/* Question paper */}
                <section>
                    <div className="flex flex-wrap items-end justify-between gap-4 border-b-2 border-parade pb-4 dark:border-white/70">
                        <div>
                            <h3 className="font-display text-3xl font-black uppercase leading-none">Question paper</h3>
                            <div className="mt-3 flex items-center gap-3">
                                <div className="h-1.5 w-40 overflow-hidden rounded-full bg-parade/10 dark:bg-white/10">
                                    <div
                                        className="h-full rounded-full bg-braid transition-all"
                                        style={{ width: `${pct}%` }}
                                    />
                                </div>
                                <span className="font-label text-[11px] uppercase tracking-[0.16em] text-parade/60 dark:text-white/55">
                                    {questions.length} of {target} written
                                </span>
                            </div>
                        </div>
                        {isDraft && (
                            <div className="flex flex-wrap gap-2">
                                <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-parade/20 px-4 py-2.5 text-sm font-bold hover:bg-parade/5 dark:border-white/20 dark:hover:bg-white/5">
                                    <FileUp className="h-4 w-4" />
                                    Import CSV
                                    <input
                                        type="file"
                                        accept=".csv,text/csv"
                                        className="sr-only"
                                        onChange={(e) => {
                                            const file = e.target.files?.[0];
                                            if (file) readFile(file);
                                            e.target.value = '';
                                        }}
                                    />
                                </label>
                                {questions.length > 0 && (
                                    <button
                                        onClick={async () => {
                                            if (
                                                await confirm({
                                                    title: 'Remove all questions?',
                                                    message: `All ${questions.length} questions will be removed from this exam. You can then upload or write a new set.`,
                                                    confirmLabel: 'Remove all',
                                                    tone: 'danger',
                                                })
                                            )
                                                clearQuestionsMutation.mutate();
                                        }}
                                        disabled={clearQuestionsMutation.isPending}
                                        className="inline-flex items-center gap-2 rounded-lg border border-red-500/40 px-4 py-2.5 text-sm font-bold text-red-700 hover:bg-red-500/10 disabled:opacity-60 dark:text-red-400"
                                    >
                                        {clearQuestionsMutation.isPending ? (
                                            <Loader2 className="h-4 w-4 animate-spin" />
                                        ) : (
                                            <Trash2 className="h-4 w-4" />
                                        )}
                                        Remove all
                                    </button>
                                )}
                                <button
                                    onClick={() => setShowAddQ(true)}
                                    className="inline-flex items-center gap-2 rounded-lg bg-parade px-4 py-2.5 text-sm font-bold text-white active:scale-[0.97] dark:bg-braid dark:text-ink"
                                >
                                    <Plus className="h-4 w-4" />
                                    Add question
                                </button>
                            </div>
                        )}
                    </div>

                    {qLoading ? (
                        <div className="py-16 text-center">
                            <Loader />
                        </div>
                    ) : questions.length === 0 ? (
                        <div className="py-20 text-center">
                            <p className="font-display text-4xl font-black uppercase">A blank paper</p>
                            <p className="mx-auto mt-2 max-w-sm text-sm text-parade/60 dark:text-white/50">
                                Write the questions one by one, or import a CSV. You need at least one before the exam
                                can be published.
                            </p>
                            {isDraft && (
                                <div className="mt-6 flex flex-wrap justify-center gap-2">
                                    <button
                                        onClick={() => setShowAddQ(true)}
                                        className="rounded-lg bg-parade px-5 py-3 text-sm font-bold text-white dark:bg-braid dark:text-ink"
                                    >
                                        Write the first question
                                    </button>
                                    <button
                                        onClick={downloadTemplate}
                                        className="inline-flex items-center gap-2 rounded-lg border border-parade/20 px-5 py-3 text-sm font-bold dark:border-white/20"
                                    >
                                        <Download className="h-4 w-4" />
                                        CSV template
                                    </button>
                                </div>
                            )}
                        </div>
                    ) : (
                        <ol className="divide-y divide-parade/10 dark:divide-white/10">
                            {questions.map((q, i) => {
                                const legacyIndex = (q as { correctOption?: number }).correctOption;
                                const correctLetter =
                                    q.correctAnswer ||
                                    (legacyIndex !== undefined ? ['A', 'B', 'C', 'D'][legacyIndex] : undefined);
                                const pts = (q as { points?: number }).points ?? 1;
                                return (
                                    <li key={q.id} className="flex gap-4 py-6 sm:gap-6">
                                        <span className="w-12 shrink-0 font-display text-5xl font-black leading-none text-braid sm:w-16 sm:text-6xl">
                                            {String(i + 1).padStart(2, '0')}
                                        </span>
                                        <div className="min-w-0 flex-1">
                                            <div className="flex items-start justify-between gap-3">
                                                <p className="text-base font-semibold leading-snug">{q.text}</p>
                                                <div className="flex shrink-0 items-center gap-2">
                                                    <span className="font-label text-[10px] uppercase tracking-[0.16em] text-parade/50 dark:text-white/45">
                                                        {pts} {pts === 1 ? 'pt' : 'pts'}
                                                    </span>
                                                    {isDraft && (
                                                        <button
                                                            onClick={async () => {
                                                                if (
                                                                    await confirm({
                                                                        title: 'Delete this question?',
                                                                        message: `Question ${i + 1} will be removed from the exam.`,
                                                                        tone: 'danger',
                                                                    })
                                                                )
                                                                    deleteQuestionMutation.mutate(q.id);
                                                            }}
                                                            aria-label={`Delete question ${i + 1}`}
                                                            className="flex h-8 w-8 items-center justify-center rounded-lg text-parade/40 hover:bg-red-500/10 hover:text-red-600 dark:text-white/40"
                                                        >
                                                            <Trash2 className="h-4 w-4" />
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                            <div className="mt-3 grid gap-2 sm:grid-cols-2">
                                                {(['A', 'B', 'C', 'D'] as const).map((opt, optIndex) => {
                                                    const right = correctLetter === opt;
                                                    const label = Array.isArray(q.options)
                                                        ? q.options[optIndex]
                                                        : (q.options as Record<string, string>)[opt];
                                                    if (!label) return null; // a three-option question has no D
                                                    return (
                                                        <div
                                                            key={opt}
                                                            className={`flex items-center gap-3 rounded-lg border px-3 py-2.5 text-sm ${
                                                                right
                                                                    ? 'border-braid bg-braid/12 font-semibold'
                                                                    : 'border-parade/12 text-parade/75 dark:border-white/12 dark:text-white/70'
                                                            }`}
                                                        >
                                                            <span
                                                                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded font-label text-[11px] font-bold ${
                                                                    right
                                                                        ? 'bg-braid text-ink'
                                                                        : 'bg-parade/8 dark:bg-white/10'
                                                                }`}
                                                            >
                                                                {opt}
                                                            </span>
                                                            <span className="min-w-0 flex-1 break-words">{label}</span>
                                                            {right && <Check className="h-4 w-4 shrink-0 text-braid" />}
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    </li>
                                );
                            })}
                        </ol>
                    )}
                </section>
            </div>

            {/* Add question drawer */}
            {showAddQ && (
                <div className="dash-theme font-body fixed inset-0 z-50 flex justify-end bg-ink/70 backdrop-blur-sm animate-in fade-in duration-200">
                    <div className="absolute inset-0" onClick={closeAdd} />
                    <aside className="relative flex h-full w-full max-w-xl flex-col bg-chalk text-parade shadow-2xl animate-in slide-in-from-right duration-300 dark:bg-[#07102b] dark:text-slate-200">
                        <div className="flex items-start justify-between bg-parade px-6 py-5 text-white">
                            <div>
                                <p className="font-label text-[11px] uppercase tracking-[0.24em] text-braid">
                                    Question {String(questions.length + 1).padStart(2, '0')}
                                </p>
                                <h2 className="mt-1 font-display text-4xl font-black uppercase leading-[0.9]">
                                    Write it
                                </h2>
                            </div>
                            <button onClick={closeAdd} aria-label="Close" className="rounded-lg p-2 hover:bg-white/10">
                                <X className="h-5 w-5" />
                            </button>
                        </div>
                        <form
                            onSubmit={handleSubmit((d) => addQuestionMutation.mutate(d))}
                            className="flex min-h-0 flex-1 flex-col"
                        >
                            <div className="flex-1 space-y-7 overflow-y-auto px-6 py-7">
                                {apiError && (
                                    <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-600 dark:text-red-400">
                                        {apiError}
                                    </div>
                                )}
                                <div>
                                    <label htmlFor="q-text" className={fieldLabel}>
                                        The question
                                    </label>
                                    <textarea
                                        id="q-text"
                                        {...register('text')}
                                        rows={4}
                                        placeholder="Type the question here"
                                        className="w-full resize-none px-4 py-3 text-sm"
                                    />
                                    {errors.text && (
                                        <p className="mt-1.5 text-sm text-red-600">{errors.text.message}</p>
                                    )}
                                </div>

                                <div>
                                    <p className={fieldLabel}>Options · tap a letter to mark the right answer</p>
                                    <div className="space-y-2.5">
                                        {optionLabels.map((opt) => (
                                            <div key={opt}>
                                                <div className="flex items-center gap-2.5">
                                                    <button
                                                        type="button"
                                                        aria-pressed={correctAnswer === opt}
                                                        aria-label={`Mark option ${opt} as correct`}
                                                        onClick={() => setValue('correctAnswer', opt)}
                                                        className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-lg font-display text-2xl font-black transition-colors ${
                                                            correctAnswer === opt
                                                                ? 'bg-braid text-ink'
                                                                : 'border border-parade/20 hover:border-braid dark:border-white/20'
                                                        }`}
                                                    >
                                                        {opt}
                                                    </button>
                                                    <input
                                                        {...register(
                                                            `option${opt}` as
                                                                'optionA' | 'optionB' | 'optionC' | 'optionD',
                                                        )}
                                                        placeholder={
                                                            opt === 'D' ? 'Option D (optional)' : `Option ${opt}`
                                                        }
                                                        aria-label={`Option ${opt}`}
                                                        className="h-12 min-w-0 flex-1 px-4 text-sm"
                                                    />
                                                </div>
                                                {errors[`option${opt}` as 'optionA']?.message && (
                                                    <p className="mt-1 pl-14 text-sm text-red-600">
                                                        {errors[`option${opt}` as 'optionA']?.message}
                                                    </p>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                    <p className="mt-3 font-label text-[11px] uppercase tracking-[0.16em] text-braid">
                                        Right answer: option {correctAnswer}
                                    </p>
                                </div>

                                <div className="w-40">
                                    <label htmlFor="q-points" className={fieldLabel}>
                                        Points
                                    </label>
                                    <input
                                        id="q-points"
                                        type="number"
                                        min={1}
                                        {...register('points', { valueAsNumber: true })}
                                        className="h-12 w-full px-4 text-sm"
                                    />
                                </div>
                            </div>
                            <div className="flex gap-3 border-t border-parade/10 bg-chalk px-6 py-4 dark:border-white/10 dark:bg-[#07102b]">
                                <button
                                    type="button"
                                    onClick={closeAdd}
                                    className="rounded-lg border border-parade/20 px-6 py-3 text-sm font-bold hover:bg-parade/5 dark:border-white/20 dark:hover:bg-white/5"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={addQuestionMutation.isPending}
                                    className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-parade py-3 text-sm font-bold text-white disabled:opacity-60 dark:bg-braid dark:text-ink"
                                >
                                    {addQuestionMutation.isPending ? (
                                        <Loader2 className="h-4 w-4 animate-spin" />
                                    ) : (
                                        <Plus className="h-4 w-4" />
                                    )}
                                    Add to the paper
                                </button>
                            </div>
                        </form>
                    </aside>
                </div>
            )}

            {/* CSV import preview */}
            {csv && (
                <div className="dash-theme font-body fixed inset-0 z-50 flex justify-end bg-ink/70 backdrop-blur-sm animate-in fade-in duration-200">
                    <div className="absolute inset-0" onClick={() => setCsv(null)} />
                    <aside className="relative flex h-full w-full max-w-xl flex-col bg-chalk text-parade shadow-2xl animate-in slide-in-from-right duration-300 dark:bg-[#07102b] dark:text-slate-200">
                        <div className="flex items-start justify-between bg-parade px-6 py-5 text-white">
                            <div className="min-w-0">
                                <p className="truncate font-label text-[11px] uppercase tracking-[0.24em] text-braid">
                                    {csv.name}
                                </p>
                                <h2 className="mt-1 font-display text-4xl font-black uppercase leading-[0.9]">
                                    Check the import
                                </h2>
                            </div>
                            <button
                                onClick={() => setCsv(null)}
                                aria-label="Close"
                                className="rounded-lg p-2 hover:bg-white/10"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>
                        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-7">
                            <div className="grid grid-cols-2 overflow-hidden rounded-xl border border-parade/12 dark:border-white/12">
                                <div className="p-4">
                                    <p className="font-label text-[10px] uppercase tracking-[0.2em] text-parade/55 dark:text-white/50">
                                        Ready to import
                                    </p>
                                    <p className="mt-1 font-display text-5xl font-black leading-none text-emerald-600 dark:text-emerald-400">
                                        {csv.result.questions.length}
                                    </p>
                                </div>
                                <div className="border-l border-parade/12 p-4 dark:border-white/12">
                                    <p className="font-label text-[10px] uppercase tracking-[0.2em] text-parade/55 dark:text-white/50">
                                        Need fixing
                                    </p>
                                    <p
                                        className={`mt-1 font-display text-5xl font-black leading-none ${csv.result.problems.length ? 'text-red-600' : ''}`}
                                    >
                                        {csv.result.problems.length}
                                    </p>
                                </div>
                            </div>

                            {csv.result.total === 0 && (
                                <p className="text-sm">
                                    No rows found in this file. Each row needs: question, options A to C (D is
                                    optional), the answer (A–D) and optionally points.
                                </p>
                            )}

                            {csv.result.problems.length > 0 && (
                                <div>
                                    <p className="mb-3 flex items-center gap-2 font-label text-[11px] uppercase tracking-[0.18em] text-red-600">
                                        <AlertTriangle className="h-4 w-4" />
                                        These rows will be skipped
                                    </p>
                                    <ul className="divide-y divide-parade/10 rounded-xl border border-parade/12 dark:divide-white/10 dark:border-white/12">
                                        {csv.result.problems.slice(0, 50).map((p) => (
                                            <li key={p.row} className="flex gap-3 px-4 py-3 text-sm">
                                                <span className="w-14 shrink-0 font-label text-[11px] uppercase tracking-[0.12em] text-parade/55 dark:text-white/50">
                                                    Row {p.row}
                                                </span>
                                                <span>{p.message}</span>
                                            </li>
                                        ))}
                                    </ul>
                                    {csv.result.problems.length > 50 && (
                                        <p className="mt-2 text-xs text-parade/55 dark:text-white/50">
                                            And {csv.result.problems.length - 50} more.
                                        </p>
                                    )}
                                </div>
                            )}

                            {csv.result.questions.length > 0 && (
                                <div>
                                    <p className="mb-3 font-label text-[11px] uppercase tracking-[0.18em] text-parade/60 dark:text-white/55">
                                        First questions
                                    </p>
                                    <ol className="space-y-2">
                                        {csv.result.questions.slice(0, 3).map((q, i) => (
                                            <li
                                                key={i}
                                                className="rounded-lg border border-parade/12 px-4 py-3 text-sm dark:border-white/12"
                                            >
                                                {q.text}
                                                <span className="ml-2 font-label text-[10px] uppercase tracking-[0.14em] text-braid">
                                                    answer {q.correctAnswer}
                                                </span>
                                            </li>
                                        ))}
                                    </ol>
                                </div>
                            )}

                            <button
                                type="button"
                                onClick={downloadTemplate}
                                className="inline-flex items-center gap-2 text-sm font-semibold text-braid"
                            >
                                <Download className="h-4 w-4" />
                                Download the CSV template
                            </button>
                        </div>
                        <div className="flex gap-3 border-t border-parade/10 bg-chalk px-6 py-4 dark:border-white/10 dark:bg-[#07102b]">
                            <button
                                type="button"
                                onClick={() => setCsv(null)}
                                className="rounded-lg border border-parade/20 px-6 py-3 text-sm font-bold hover:bg-parade/5 dark:border-white/20 dark:hover:bg-white/5"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                disabled={csv.result.questions.length === 0 || batchMutation.isPending}
                                onClick={() => batchMutation.mutate(csv.result.questions)}
                                className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-parade py-3 text-sm font-bold text-white disabled:opacity-50 dark:bg-braid dark:text-ink"
                            >
                                {batchMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                                Import {csv.result.questions.length}{' '}
                                {csv.result.questions.length === 1 ? 'question' : 'questions'}
                            </button>
                        </div>
                    </aside>
                </div>
            )}
        </ProtectedRoute>
    );
}
