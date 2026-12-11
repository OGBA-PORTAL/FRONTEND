'use client';

import { useState } from 'react';
import { Loader2, X } from 'lucide-react';
import RegistrationFields from '@/components/RegistrationFields';
import { Programme, Responses, isPaidProgramme, missingAnswers, money } from '@/lib/programmes';

/** The member's registration form for an event that asks questions (also used to edit answers later). */
export default function RegisterDialog({
    programme,
    initial,
    mode,
    busy,
    onSubmit,
    onClose,
}: {
    programme: Programme;
    initial?: Responses;
    mode: 'register' | 'edit';
    busy: boolean;
    onSubmit: (responses: Responses) => void;
    onClose: () => void;
}) {
    const fields = programme.formFields ?? [];
    const [values, setValues] = useState<Responses>(initial ?? {});
    const [errors, setErrors] = useState<Record<string, string>>({});

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        const missing = missingAnswers(fields, values);
        setErrors(missing);
        if (Object.keys(missing).length === 0) onSubmit(values);
    };

    return (
        <div
            className="dash-theme font-body fixed inset-0 z-50 flex justify-end bg-ink/70 backdrop-blur-sm animate-in fade-in duration-200"
            onMouseDown={(e) => e.target === e.currentTarget && !busy && onClose()}
            role="dialog"
            aria-modal="true"
            aria-label={`Register for ${programme.title}`}
        >
            <form
                onSubmit={submit}
                className="flex h-full w-full max-w-lg flex-col bg-chalk text-parade shadow-2xl animate-in slide-in-from-right duration-300 dark:bg-[#07102b] dark:text-slate-200"
            >
                <div className="relative flex items-start justify-between gap-4 bg-parade px-6 py-5 text-white">
                    <div>
                        <p className="font-label text-[11px] uppercase tracking-[0.24em] text-braid">
                            {mode === 'edit' ? 'Your details' : 'Register'}
                        </p>
                        <h2 className="mt-1 font-display text-4xl font-black uppercase leading-[0.9]">
                            {programme.title}
                        </h2>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close"
                        className="rounded-lg p-2 hover:bg-white/10"
                    >
                        <X className="h-5 w-5" />
                    </button>
                    <div className="absolute inset-x-0 bottom-0 h-1 bg-braid" />
                </div>
                <div className="custom-scrollbar flex-1 overflow-y-auto p-6">
                    <RegistrationFields
                        fields={fields}
                        values={values}
                        errors={errors}
                        idPrefix="reg"
                        onChange={(id, v) => {
                            setValues((s) => ({ ...s, [id]: v as Responses[string] }));
                            setErrors((s) => ({ ...s, [id]: '' }));
                        }}
                    />
                </div>
                <div className="flex items-center justify-between gap-3 border-t border-parade/10 px-6 py-4 dark:border-white/10">
                    <p className="text-xs font-bold opacity-65">
                        {mode === 'register' && isPaidProgramme(programme)
                            ? `Fee: ${money(programme.fee!)}, paid to your church admin.`
                            : ''}
                    </p>
                    <div className="flex gap-2">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={busy}
                            className="rounded-lg border border-parade/20 px-4 py-2.5 text-sm font-bold dark:border-white/20"
                        >
                            Cancel
                        </button>
                        <button
                            disabled={busy}
                            className="flex items-center gap-2 rounded-lg bg-parade px-5 py-2.5 text-sm font-bold text-white disabled:opacity-60 dark:bg-braid dark:text-ink"
                        >
                            {busy && <Loader2 className="w-4 h-4 animate-spin" />}{' '}
                            {mode === 'edit' ? 'Save details' : 'Register'}
                        </button>
                    </div>
                </div>
            </form>
        </div>
    );
}
