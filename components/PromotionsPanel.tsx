'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowRight, Award, Loader2 } from 'lucide-react';
import api from '@/lib/api';
import { useToast } from '@/context/ToastContext';
import { apiMessage } from '@/lib/programmes';

interface Line {
    userId: string;
    name: string;
    raNumber: string;
    fromRank: string;
    toRank: string;
}
interface Preview {
    promotions: Line[];
    skipped: { alreadyPromoted: number; notFinal: number; withheldOrUnreleased: number };
}
interface Done {
    userId: string;
    name: string;
    raNumber: string;
    fromRank: string;
    toRank: string;
}

/** RA Week: promote everyone who passed the exam for their next rank. Preview first, then confirm. */
export default function PromotionsPanel({ programmeId }: { programmeId: string }) {
    const qc = useQueryClient();
    const toast = useToast();
    const [open, setOpen] = useState(false);

    const history = useQuery<Done[]>({
        queryKey: ['programme', programmeId, 'promotions'],
        queryFn: async () => (await api.get(`/programmes/${programmeId}/promotions`)).data.data.promotions,
    });
    const preview = useQuery<Preview>({
        queryKey: ['programme', programmeId, 'promotions-preview'],
        queryFn: async () => (await api.get(`/programmes/${programmeId}/promotions/preview`)).data.data,
        enabled: open,
        gcTime: 0,
    });
    const run = useMutation({
        mutationFn: () => api.post(`/programmes/${programmeId}/promotions`),
        onSuccess: (res) => {
            setOpen(false);
            qc.invalidateQueries({ queryKey: ['programme', programmeId] });
            qc.invalidateQueries({ queryKey: ['users'] });
            toast.success('Promotions done', `${res.data.data.promoted} member(s) promoted. They have been notified.`);
        },
        onError: (e) => toast.error('Could not promote', apiMessage(e, 'Please try again.')),
    });

    const list = preview.data?.promotions ?? [];
    return (
        <section>
            <div className="mb-4 flex flex-wrap items-end justify-between gap-3 border-b-2 border-parade pb-3 dark:border-white/70">
                <div>
                    <h2 className="flex items-center gap-2 font-display text-3xl font-black uppercase leading-none">
                        <Award className="h-6 w-6 text-braid" /> Promotions
                    </h2>
                    <p className="mt-1.5 text-sm text-parade/60 dark:text-white/50">
                        Everyone who passed the exam for their next rank moves up one rank.
                    </p>
                </div>
                {!open && (
                    <button
                        onClick={() => setOpen(true)}
                        className="rounded-lg bg-parade px-4 py-2.5 text-sm font-bold text-white dark:bg-braid dark:text-ink"
                    >
                        Promote qualified members
                    </button>
                )}
            </div>

            {open && (
                <div className="mb-4 rounded-xl border-2 border-braid/60 bg-braid/10 p-4">
                    {preview.isLoading ? (
                        <Loader2 className="h-5 w-5 animate-spin text-braid" />
                    ) : (
                        <>
                            <p className="text-sm font-bold">
                                {list.length === 0
                                    ? 'Nobody qualifies right now.'
                                    : `${list.length} member${list.length === 1 ? '' : 's'} will be promoted.`}
                            </p>
                            {preview.data && (
                                <p className="mt-1 text-xs text-parade/60 dark:text-white/50">
                                    Not included: {preview.data.skipped.alreadyPromoted} already at their rank,{' '}
                                    {preview.data.skipped.notFinal} awaiting assessment,{' '}
                                    {preview.data.skipped.withheldOrUnreleased} withheld or not released.
                                </p>
                            )}
                            {list.length > 0 && (
                                <ul className="mt-3 max-h-64 overflow-y-auto divide-y divide-parade/10 dark:divide-white/10 text-sm">
                                    {list.map((l) => (
                                        <li
                                            key={l.userId}
                                            className="py-1.5 flex items-center gap-2 dark:text-slate-200"
                                        >
                                            <span className="font-medium">{l.name}</span>
                                            <span className="font-label text-[10px] tracking-wider opacity-55">
                                                {l.raNumber}
                                            </span>
                                            <span className="ml-auto flex items-center gap-1.5 text-xs">
                                                {l.fromRank} <ArrowRight className="w-3 h-3" /> <b>{l.toRank}</b>
                                            </span>
                                        </li>
                                    ))}
                                </ul>
                            )}
                            <div className="flex gap-2 mt-4">
                                <button
                                    disabled={list.length === 0 || run.isPending}
                                    onClick={() => run.mutate()}
                                    className="flex items-center gap-2 rounded-lg bg-parade px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50 dark:bg-braid dark:text-ink"
                                >
                                    {run.isPending && <Loader2 className="w-4 h-4 animate-spin" />} Promote{' '}
                                    {list.length || ''}
                                </button>
                                <button
                                    onClick={() => setOpen(false)}
                                    disabled={run.isPending}
                                    className="rounded-lg border border-parade/20 px-4 py-2.5 text-sm font-bold dark:border-white/20"
                                >
                                    Cancel
                                </button>
                            </div>
                        </>
                    )}
                </div>
            )}

            {(history.data?.length ?? 0) > 0 && (
                <details>
                    <summary className="text-sm cursor-pointer font-bold">
                        Promoted at this RA Week ({history.data!.length})
                    </summary>
                    <ul className="mt-2 text-sm divide-y divide-parade/10 dark:divide-white/10">
                        {history.data!.map((h) => (
                            <li key={h.userId} className="py-1.5 flex items-center gap-2 dark:text-slate-200">
                                <span>{h.name}</span>
                                <span className="font-label text-[10px] tracking-wider opacity-55">{h.raNumber}</span>
                                <span className="ml-auto text-xs opacity-60">
                                    {h.fromRank} → <b>{h.toRank}</b>
                                </span>
                            </li>
                        ))}
                    </ul>
                </details>
            )}
        </section>
    );
}
