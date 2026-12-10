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
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                <div>
                    <h2 className="font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                        <Award className="w-5 h-5 text-amber-500" /> Promotions
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        Everyone who passed the exam for their next rank moves up one rank.
                    </p>
                </div>
                {!open && (
                    <button
                        onClick={() => setOpen(true)}
                        className="px-4 py-2.5 rounded-xl bg-[#0e1a45] text-white dark:bg-amber-400 dark:text-[#0e1a45] text-sm font-bold"
                    >
                        Promote qualified members
                    </button>
                )}
            </div>

            {open && (
                <div className="rounded-xl border border-amber-300/60 bg-amber-50/50 dark:bg-amber-900/10 p-4 mb-4">
                    {preview.isLoading ? (
                        <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                        <>
                            <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                                {list.length === 0
                                    ? 'Nobody qualifies right now.'
                                    : `${list.length} member${list.length === 1 ? '' : 's'} will be promoted.`}
                            </p>
                            {preview.data && (
                                <p className="text-xs text-slate-500 mt-1">
                                    Not included: {preview.data.skipped.alreadyPromoted} already at their rank,{' '}
                                    {preview.data.skipped.notFinal} awaiting assessment,{' '}
                                    {preview.data.skipped.withheldOrUnreleased} withheld or not released.
                                </p>
                            )}
                            {list.length > 0 && (
                                <ul className="mt-3 max-h-64 overflow-y-auto divide-y divide-amber-200/60 dark:divide-slate-700 text-sm">
                                    {list.map((l) => (
                                        <li
                                            key={l.userId}
                                            className="py-1.5 flex items-center gap-2 dark:text-slate-200"
                                        >
                                            <span className="font-medium">{l.name}</span>
                                            <span className="text-xs font-mono text-slate-400">{l.raNumber}</span>
                                            <span className="ml-auto flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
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
                                    className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold disabled:opacity-50 flex items-center gap-2"
                                >
                                    {run.isPending && <Loader2 className="w-4 h-4 animate-spin" />} Promote{' '}
                                    {list.length || ''}
                                </button>
                                <button
                                    onClick={() => setOpen(false)}
                                    disabled={run.isPending}
                                    className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm dark:text-slate-200"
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
                    <summary className="text-sm text-slate-600 dark:text-slate-300 cursor-pointer">
                        Promoted at this RA Week ({history.data!.length})
                    </summary>
                    <ul className="mt-2 text-sm divide-y divide-slate-100 dark:divide-slate-800">
                        {history.data!.map((h) => (
                            <li key={h.userId} className="py-1.5 flex items-center gap-2 dark:text-slate-200">
                                <span>{h.name}</span>
                                <span className="text-xs font-mono text-slate-400">{h.raNumber}</span>
                                <span className="ml-auto text-xs text-slate-500">
                                    {h.fromRank} → <b>{h.toRank}</b>
                                </span>
                            </li>
                        ))}
                    </ul>
                </details>
            )}
        </div>
    );
}
