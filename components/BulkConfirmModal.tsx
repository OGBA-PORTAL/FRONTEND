import React from 'react';
import { AlertCircle, X, CheckCircle, Ban } from 'lucide-react';

interface BulkConfirmModalProps {
    isOpen: boolean;
    onClose: () => void;
    onConfirm: () => void;
    title: string;
    description: string;
    actionType: 'ACTIVE' | 'SUSPENDED';
    targetCount: number;
    isLoading?: boolean;
}

export default function BulkConfirmModal({
    isOpen,
    onClose,
    onConfirm,
    title,
    description,
    actionType,
    targetCount,
    isLoading = false,
}: BulkConfirmModalProps) {
    if (!isOpen) return null;

    const isSuspension = actionType === 'SUSPENDED';
    const Icon = isSuspension ? Ban : CheckCircle;

    return (
        <div className="dash-theme font-body fixed inset-0 z-[9999] flex items-center justify-center bg-ink/70 p-4 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="w-full max-w-md overflow-hidden rounded-2xl bg-chalk text-parade shadow-2xl animate-in zoom-in-95 duration-200 dark:bg-[#07102b] dark:text-slate-200">
                <div className="relative flex items-start justify-between bg-parade px-6 py-5 text-white">
                    <div>
                        <p className="flex items-center gap-2 font-label text-[11px] uppercase tracking-[0.24em] text-braid">
                            <Icon className="h-4 w-4" /> Affects {targetCount} users
                        </p>
                        <h2 className="mt-1 font-display text-4xl font-black uppercase leading-[0.9]">{title}</h2>
                    </div>
                    <button
                        onClick={onClose}
                        disabled={isLoading}
                        aria-label="Close"
                        className="rounded-lg p-2 hover:bg-white/10 disabled:opacity-50"
                    >
                        <X className="h-5 w-5" />
                    </button>
                    <div className="absolute inset-x-0 bottom-0 h-1 bg-braid" />
                </div>

                <div className="p-6">
                    <p className="text-sm leading-relaxed text-parade/70 dark:text-white/60">{description}</p>
                    <div
                        className={`mt-5 flex items-start gap-3 rounded-xl border-2 p-4 ${isSuspension ? 'border-red-500/40 bg-red-500/10' : 'border-emerald-500/40 bg-emerald-500/10'}`}
                    >
                        <AlertCircle
                            className={`mt-0.5 h-5 w-5 flex-shrink-0 ${isSuspension ? 'text-red-600' : 'text-emerald-600'}`}
                        />
                        <p className="text-sm">
                            You are about to{' '}
                            <strong>
                                {isSuspension ? 'suspend' : 'activate'} {targetCount} users
                            </strong>
                            . Their access to the portal changes immediately.
                        </p>
                    </div>
                </div>

                <div className="flex gap-3 px-6 pb-6">
                    <button
                        onClick={onClose}
                        disabled={isLoading}
                        className="flex-1 rounded-lg border border-parade/20 py-3 text-sm font-bold hover:bg-parade/5 disabled:opacity-50 dark:border-white/20 dark:hover:bg-white/5"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={onConfirm}
                        disabled={isLoading}
                        className={`flex flex-[2] items-center justify-center rounded-lg py-3 text-sm font-bold text-white disabled:opacity-60 ${isSuspension ? 'bg-red-600' : 'bg-emerald-600'}`}
                    >
                        {isLoading ? (
                            <div className="h-5 w-5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                        ) : isSuspension ? (
                            'Yes, suspend all'
                        ) : (
                            'Yes, activate all'
                        )}
                    </button>
                </div>
            </div>
        </div>
    );
}
