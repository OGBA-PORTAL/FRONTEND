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
            className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-8"
            onMouseDown={(e) => e.target === e.currentTarget && !busy && onClose()}
            role="dialog"
            aria-modal="true"
            aria-label={`Register for ${programme.title}`}
        >
            <form
                onSubmit={submit}
                className="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-lg max-h-[calc(100dvh-2rem)] flex flex-col overflow-hidden shadow-2xl"
            >
                <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-start justify-between gap-4">
                    <div>
                        <p className="text-[0.68rem] font-semibold tracking-[0.18em] uppercase text-amber-600 dark:text-amber-400">
                            {mode === 'edit' ? 'Your details' : 'Register'}
                        </p>
                        <h2 className="text-lg font-extrabold text-slate-900 dark:text-slate-100 leading-tight">
                            {programme.title}
                        </h2>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close"
                        className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                        <X className="w-5 h-5 text-slate-500" />
                    </button>
                </div>
                <div className="p-6 overflow-y-auto">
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
                <div className="px-6 py-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
                    <p className="text-xs text-slate-500">
                        {mode === 'register' && isPaidProgramme(programme)
                            ? `Fee: ${money(programme.fee!)}, paid to your church admin.`
                            : ''}
                    </p>
                    <div className="flex gap-2">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={busy}
                            className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm text-slate-700 dark:text-slate-200"
                        >
                            Cancel
                        </button>
                        <button
                            disabled={busy}
                            className="px-5 py-2.5 rounded-xl text-sm font-bold bg-[#0e1a45] text-white dark:bg-amber-400 dark:text-[#0e1a45] flex items-center gap-2 disabled:opacity-60"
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
