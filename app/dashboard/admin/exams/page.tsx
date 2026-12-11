'use client';

import Loader from '@/components/Loader';
import ProtectedRoute from '@/components/ProtectedRoute';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { Exam, Rank } from '@/lib/types';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AnimatePresence, motion } from 'motion/react';
import { CheckCircle, FileText, Loader2, PauseCircle, Plus, Search, Send, X } from 'lucide-react';
import { ExamCard } from '@/components/admin/ExamCard';
import { useToast } from '@/context/ToastContext';
import { apiMessage } from '@/lib/errors';
import { useAuth } from '@/context/AuthContext';

const createExamSchema = z.object({
    title: z.string().min(3, 'Title must be at least 3 characters'),
    description: z.string().optional(),
    rankId: z.string().optional(), // required for association exams (checked on submit), none for an organisation's
    fee: z.number().min(0, 'Cannot be negative').optional(),
    duration: z.number().min(5, 'At least 5 minutes').max(300, 'At most 300 minutes'),
    passMark: z.number().min(1).max(100),
    questionCount: z.number().min(1, 'At least 1'),
    examDate: z.string().optional(),
});
type CreateExamForm = z.infer<typeof createExamSchema>;

const statusConfig: Record<string, { label: string; color: string; icon: React.ElementType }> = {
    DRAFT: { label: 'Draft', color: 'bg-white/15 text-white', icon: FileText },
    PUBLISHED: { label: 'Live', color: 'bg-braid text-ink', icon: Send },
    PAUSED: { label: 'Paused', color: 'bg-orange-400 text-ink', icon: PauseCircle },
    COMPLETED: { label: 'Done', color: 'bg-emerald-400 text-ink', icon: CheckCircle },
};

const lanes: { key: Exam['status']; title: string; hint: string }[] = [
    { key: 'DRAFT', title: 'Drafting', hint: 'Not visible to members' },
    { key: 'PUBLISHED', title: 'Live', hint: 'Members can sit these' },
    { key: 'PAUSED', title: 'Paused', hint: 'Temporarily closed' },
    { key: 'COMPLETED', title: 'Done', hint: 'Finished and marked' },
];

const label = 'mb-2 block font-label text-[11px] uppercase tracking-[0.18em] text-parade/60 dark:text-white/55';

export default function AdminExamsPage() {
    const { user } = useAuth();
    const orgMode = user?.role === 'ORG_ADMIN'; // an organisation's exams have a price and no rank
    const qc = useQueryClient();
    const toast = useToast();
    const [search, setSearch] = useState('');
    const [showCreate, setShowCreate] = useState(false);
    const [apiError, setApiError] = useState<string | null>(null);

    const { data: exams = [], isLoading } = useQuery<Exam[]>({
        queryKey: ['admin-exams'],
        queryFn: async () => (await api.get('/exams')).data.data.exams,
    });
    const { data: ranks = [] } = useQuery<Rank[]>({
        queryKey: ['ranks'],
        queryFn: async () => (await api.get('/ranks')).data.data.ranks,
    });

    const {
        register,
        handleSubmit,
        reset,
        watch,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<CreateExamForm>({
        resolver: zodResolver(createExamSchema),
        defaultValues: { duration: 60, passMark: 50, questionCount: 30 },
    });

    const close = () => {
        setShowCreate(false);
        reset();
        setApiError(null);
    };

    const createMutation = useMutation({
        mutationFn: (data: CreateExamForm) => api.post('/exams', data),
        onSuccess: (_, vars) => {
            qc.invalidateQueries({ queryKey: ['admin-exams'] });
            close();
            toast.success('Exam Created', `"${vars.title}" has been saved as a draft.`);
        },
        onError: (err: unknown) => {
            const msg = apiMessage(err, 'Failed to create exam');
            setApiError(msg);
            toast.error('Failed to Create Exam', msg);
        },
    });

    const q = search.trim().toLowerCase();
    const filtered = exams.filter((e) => !q || e.title.toLowerCase().includes(q));
    // open on the lane people use most: live exams, else the first lane that has any
    const [lane, setLane] = useState<Exam['status'] | null>(null);
    const activeLane =
        lane ??
        (['PUBLISHED', 'DRAFT', 'PAUSED', 'COMPLETED'] as const).find((k) => filtered.some((e) => e.status === k)) ??
        'DRAFT';
    const laneItems = filtered.filter((e) => e.status === activeLane);

    // live preview of the ticket being built
    const draft = watch();
    const draftRank = ranks.find((r) => r.id === draft.rankId);

    return (
        <ProtectedRoute allowedRoles={['SYSTEM_ADMIN', 'ASSOCIATION_OFFICER', 'ORG_ADMIN']}>
            <div className="mx-auto max-w-[1500px] space-y-6">
                <div className="flex flex-wrap items-end justify-between gap-4">
                    <div>
                        <p className="font-label text-[11px] uppercase tracking-[0.24em] text-braid">
                            {exams.length} {exams.length === 1 ? 'exam' : 'exams'} ·{' '}
                            {exams.filter((e) => e.status === 'PUBLISHED').length} live
                        </p>
                        <h2 className="mt-1.5 font-display text-5xl font-black uppercase leading-[0.9] sm:text-6xl">
                            Exam <span className="text-braid">board.</span>
                        </h2>
                    </div>
                    <div className="flex w-full items-center gap-3 sm:w-auto">
                        <div className="relative flex-1 sm:w-72">
                            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-parade/40 dark:text-white/40" />
                            <input
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Find an exam"
                                aria-label="Search exams"
                                className="h-12 w-full pl-11 pr-4 text-sm"
                            />
                        </div>
                        <button
                            onClick={() => setShowCreate(true)}
                            className="inline-flex h-12 shrink-0 items-center gap-2 rounded-lg bg-parade px-5 text-sm font-bold text-white transition-transform hover:-translate-y-0.5 active:scale-[0.97] dark:bg-braid dark:text-ink"
                        >
                            <Plus className="h-4 w-4" /> New exam
                        </button>
                    </div>
                </div>

                {isLoading ? (
                    <div className="flex justify-center py-24">
                        <Loader />
                    </div>
                ) : (
                    <>
                        <div
                            role="tablist"
                            className="grid grid-cols-2 gap-x-6 border-b border-parade/15 dark:border-white/15 sm:grid-cols-4"
                        >
                            {lanes.map((lane) => {
                                const n = filtered.filter((e) => e.status === lane.key).length;
                                const on = lane.key === activeLane;
                                return (
                                    <button
                                        key={lane.key}
                                        role="tab"
                                        aria-selected={on}
                                        onClick={() => setLane(lane.key)}
                                        className={`relative pb-3 pt-1 text-left transition-opacity ${on ? '' : 'opacity-45 hover:opacity-80'}`}
                                    >
                                        <span className="flex items-baseline justify-between gap-3">
                                            <span className="font-display text-3xl font-extrabold uppercase leading-none">
                                                {lane.title}
                                            </span>
                                            <span className="font-display text-4xl font-black leading-none tabular-nums text-braid">
                                                {n}
                                            </span>
                                        </span>
                                        <span className="mt-1 block font-label text-[10px] uppercase tracking-[0.16em] text-parade/55 dark:text-white/45">
                                            {lane.hint}
                                        </span>
                                        {on && (
                                            <motion.span
                                                layoutId="lane-underline"
                                                className="absolute inset-x-0 -bottom-px h-[3px] bg-braid"
                                                transition={{ type: 'spring', stiffness: 500, damping: 40 }}
                                            />
                                        )}
                                    </button>
                                );
                            })}
                        </div>

                        <motion.div
                            key={activeLane}
                            initial={{ opacity: 0, y: 12 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                            className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4"
                        >
                            {laneItems.map((exam) => (
                                <ExamCard key={exam.id} exam={exam} ranks={ranks} statusConfig={statusConfig} />
                            ))}
                            {laneItems.length === 0 && (
                                <div className="col-span-full rounded-2xl border-2 border-dashed border-parade/15 px-5 py-16 text-center dark:border-white/15">
                                    <p className="font-display text-3xl font-extrabold uppercase">
                                        {q
                                            ? 'No match'
                                            : `Nothing ${lanes.find((l) => l.key === activeLane)?.title.toLowerCase()}`}
                                    </p>
                                    {activeLane === 'DRAFT' && !q && (
                                        <button
                                            onClick={() => setShowCreate(true)}
                                            className="mt-3 text-sm font-bold underline decoration-braid decoration-2 underline-offset-4"
                                        >
                                            Start one
                                        </button>
                                    )}
                                </div>
                            )}
                        </motion.div>
                    </>
                )}
            </div>

            {/* Builder drawer: the form on the left of the screen's right edge, a live ticket beside it */}
            <AnimatePresence>
                {showCreate && (
                    <div className="dash-theme font-body fixed inset-0 z-50">
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="absolute inset-0 bg-ink/70 backdrop-blur-sm"
                            onClick={close}
                        />
                        <motion.aside
                            initial={{ x: '100%' }}
                            animate={{ x: 0 }}
                            exit={{ x: '100%' }}
                            transition={{ duration: 0.55, ease: [0.76, 0, 0.24, 1] }}
                            className="absolute inset-y-0 right-0 flex w-full max-w-5xl flex-col bg-chalk text-parade dark:bg-[#07102b] dark:text-slate-200 lg:flex-row"
                        >
                            {/* live preview */}
                            <div className="relative hidden w-[340px] shrink-0 flex-col justify-between overflow-hidden bg-ink p-8 text-white lg:flex">
                                <p className="font-label text-[10px] uppercase tracking-[0.26em] text-white/45">
                                    Live preview
                                </p>
                                <div className="overflow-hidden rounded-2xl bg-white text-parade">
                                    <div className="flex h-[120px] items-end justify-between bg-parade px-5 pb-3 text-white">
                                        <span className="font-display text-[96px] font-black leading-[0.78] text-braid-bright tabular-nums">
                                            {draftRank ? String(draftRank.level).padStart(2, '0') : orgMode ? '' : '--'}
                                        </span>
                                        <p className="max-w-[8rem] pb-1 text-right font-display text-lg font-extrabold uppercase leading-none">
                                            {orgMode
                                                ? (draftRank?.name ??
                                                  (draft.fee
                                                      ? `₦${Number(draft.fee).toLocaleString('en-NG')}`
                                                      : 'Free exam'))
                                                : (draftRank?.name ?? 'Pick a rank')}
                                        </p>
                                    </div>
                                    <div className="border-t-2 border-dashed border-parade/20 px-5 py-4">
                                        <p className="font-display text-xl font-extrabold uppercase leading-tight">
                                            {draft.title?.trim() || 'Untitled exam'}
                                        </p>
                                        <p className="mt-2 flex gap-4 font-label text-[10px] uppercase tracking-wider text-parade/55">
                                            <span>{draft.duration || 0} min</span>
                                            <span>{draft.questionCount || 0} questions</span>
                                            <span>{draft.passMark || 0}% to pass</span>
                                        </p>
                                    </div>
                                </div>
                                <p className="text-sm leading-relaxed text-white/50">
                                    New exams start as drafts. Nobody sees them until you publish.
                                </p>
                            </div>

                            <form
                                onSubmit={handleSubmit((d) => {
                                    if (!orgMode && !d.rankId) {
                                        setError('rankId', { message: 'Choose the rank this exam is for' });
                                        return;
                                    }
                                    createMutation.mutate(
                                        orgMode ? { ...d, rankId: d.rankId || undefined } : { ...d, fee: undefined },
                                    );
                                })}
                                className="flex min-h-0 flex-1 flex-col"
                            >
                                <div className="flex items-start justify-between gap-4 px-8 pb-2 pt-8">
                                    <div>
                                        <p className="font-label text-[11px] uppercase tracking-[0.24em] text-braid">
                                            New exam
                                        </p>
                                        <h2 className="mt-1 font-display text-5xl font-black uppercase leading-[0.9]">
                                            Build the exam
                                        </h2>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={close}
                                        className="flex h-10 w-10 items-center justify-center rounded-lg hover:bg-parade/8 dark:hover:bg-white/10"
                                        aria-label="Close"
                                    >
                                        <X className="h-5 w-5" />
                                    </button>
                                </div>

                                <div className="flex-1 space-y-6 overflow-y-auto px-8 py-6">
                                    {apiError && (
                                        <div className="rounded-lg border border-red-300/60 bg-red-500/10 p-3 text-sm font-medium text-red-700 dark:text-red-300">
                                            {apiError}
                                        </div>
                                    )}

                                    <div>
                                        <label htmlFor="e-title" className={label}>
                                            Title
                                        </label>
                                        <input
                                            id="e-title"
                                            {...register('title')}
                                            placeholder="Torchbearer rank exam 2026"
                                            className="h-14 w-full px-4 text-lg font-semibold"
                                        />
                                        {errors.title && (
                                            <p className="mt-1.5 text-sm text-red-600">{errors.title.message}</p>
                                        )}
                                    </div>

                                    {orgMode ? (
                                        <div>
                                            <label htmlFor="e-fee" className={label}>
                                                Price per candidate (₦)
                                            </label>
                                            <input
                                                id="e-fee"
                                                {...register('fee', { valueAsNumber: true })}
                                                type="number"
                                                min={0}
                                                placeholder="0 for a free exam"
                                                className="h-12 w-full px-4 text-sm"
                                            />
                                            <p className="mt-1.5 text-xs text-parade/50 dark:text-white/40">
                                                Candidates pay this before they can start. Leave 0 to make it free.
                                            </p>
                                            {errors.fee && (
                                                <p className="mt-1.5 text-sm text-red-600">{errors.fee.message}</p>
                                            )}
                                            <label htmlFor="e-org-rank" className={`${label} mt-5`}>
                                                Rank this exam is for (optional)
                                            </label>
                                            <select
                                                id="e-org-rank"
                                                {...register('rankId')}
                                                className="h-12 w-full px-4 text-sm"
                                            >
                                                <option value="">Open to everyone</option>
                                                {ranks.map((r) => (
                                                    <option key={r.id} value={r.id}>
                                                        {String(r.level).padStart(2, '0')} · {r.name}
                                                    </option>
                                                ))}
                                            </select>
                                            <p className="mt-1.5 text-xs text-parade/50 dark:text-white/40">
                                                With a rank, candidates see this exam only when it is their next rank.
                                            </p>
                                        </div>
                                    ) : (
                                        <div>
                                            <label htmlFor="e-rank" className={label}>
                                                Rank being examined
                                            </label>
                                            <select
                                                id="e-rank"
                                                {...register('rankId')}
                                                className="h-12 w-full px-4 text-sm"
                                            >
                                                <option value="">Choose a rank</option>
                                                {ranks.map((r) => (
                                                    <option key={r.id} value={r.id}>
                                                        {String(r.level).padStart(2, '0')} · {r.name}
                                                    </option>
                                                ))}
                                            </select>
                                            {errors.rankId && (
                                                <p className="mt-1.5 text-sm text-red-600">{errors.rankId.message}</p>
                                            )}
                                        </div>
                                    )}

                                    <div className="grid grid-cols-3 gap-4">
                                        <div>
                                            <label htmlFor="e-dur" className={label}>
                                                Minutes
                                            </label>
                                            <input
                                                id="e-dur"
                                                {...register('duration', { valueAsNumber: true })}
                                                type="number"
                                                min={5}
                                                max={300}
                                                className="h-12 w-full px-4 text-sm"
                                            />
                                            {errors.duration && (
                                                <p className="mt-1.5 text-sm text-red-600">{errors.duration.message}</p>
                                            )}
                                        </div>
                                        <div>
                                            <label htmlFor="e-pass" className={label}>
                                                Pass mark %
                                            </label>
                                            <input
                                                id="e-pass"
                                                {...register('passMark', { valueAsNumber: true })}
                                                type="number"
                                                min={1}
                                                max={100}
                                                className="h-12 w-full px-4 text-sm"
                                            />
                                        </div>
                                        <div>
                                            <label htmlFor="e-q" className={label}>
                                                Questions
                                            </label>
                                            <input
                                                id="e-q"
                                                {...register('questionCount', { valueAsNumber: true })}
                                                type="number"
                                                min={1}
                                                className="h-12 w-full px-4 text-sm"
                                            />
                                            {errors.questionCount && (
                                                <p className="mt-1.5 text-sm text-red-600">
                                                    {errors.questionCount.message}
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                    <p className="-mt-3 text-xs text-parade/50 dark:text-white/40">
                                        {orgMode
                                            ? 'Each candidate gets this many questions drawn from your pool. Write at least this many before publishing.'
                                            : 'Members get this many questions drawn from the pool, which needs at least 50.'}
                                    </p>

                                    <div className="grid gap-4 sm:grid-cols-2">
                                        <div>
                                            <label htmlFor="e-date" className={label}>
                                                Exam date (optional)
                                            </label>
                                            <input
                                                id="e-date"
                                                {...register('examDate')}
                                                type="date"
                                                className="h-12 w-full px-4 text-sm"
                                            />
                                        </div>
                                    </div>

                                    <div>
                                        <label htmlFor="e-desc" className={label}>
                                            Notes for members (optional)
                                        </label>
                                        <textarea
                                            id="e-desc"
                                            {...register('description')}
                                            rows={3}
                                            placeholder="Anything members should know before they sit"
                                            className="w-full resize-none px-4 py-3 text-sm"
                                        />
                                    </div>
                                </div>

                                <div className="flex gap-3 border-t border-parade/10 px-8 py-5 dark:border-white/10">
                                    <button
                                        type="button"
                                        onClick={close}
                                        className="rounded-lg border border-parade/20 px-6 py-3 text-sm font-bold hover:bg-parade/5 dark:border-white/20 dark:hover:bg-white/5"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={isSubmitting || createMutation.isPending}
                                        className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-parade py-3 text-sm font-bold text-white disabled:opacity-60 dark:bg-braid dark:text-ink"
                                    >
                                        {isSubmitting || createMutation.isPending ? (
                                            <Loader2 className="h-4 w-4 animate-spin" />
                                        ) : (
                                            <Plus className="h-4 w-4" />
                                        )}
                                        Save as draft
                                    </button>
                                </div>
                            </form>
                        </motion.aside>
                    </div>
                )}
            </AnimatePresence>
        </ProtectedRoute>
    );
}
