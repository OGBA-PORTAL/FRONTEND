'use client';

import { ArrowDown, ArrowUp, Plus, Sparkles, Trash2 } from 'lucide-react';
import {
    FIELD_TYPE_LABELS,
    FieldType,
    FormField,
    ProgrammeType,
    SUGGESTED_QUESTIONS,
    TYPE_LABELS,
    newFieldId,
} from '@/lib/programmes';

const MAX_FIELDS = 20;
const input =
    'w-full px-3 py-2 rounded-lg text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-400/70 focus:border-amber-400';

/** Lets the admin decide what each registrant must tell us for this event. */
export default function QuestionBuilder({
    fields,
    onChange,
    kind,
}: {
    fields: FormField[];
    onChange: (f: FormField[]) => void;
    kind: ProgrammeType;
}) {
    const update = (id: string, patch: Partial<FormField>) =>
        onChange(fields.map((f) => (f.id === id ? { ...f, ...patch } : f)));
    const move = (i: number, d: -1 | 1) => {
        const next = [...fields];
        [next[i], next[i + d]] = [next[i + d], next[i]];
        onChange(next);
    };
    const suggestions = SUGGESTED_QUESTIONS[kind].filter(
        (s) => !fields.some((f) => f.label.toLowerCase() === s.label.toLowerCase()),
    );

    return (
        <div className="space-y-3">
            {fields.length === 0 && (
                <p className="text-sm text-slate-500 dark:text-slate-400">
                    No questions. Members will just press Register.
                </p>
            )}
            {fields.map((f, i) => (
                <div key={f.id} className="rounded-xl border border-slate-200 dark:border-slate-700 p-3 space-y-2.5">
                    <div className="flex gap-2">
                        <input
                            aria-label="Question"
                            className={input}
                            value={f.label}
                            onChange={(e) => update(f.id, { label: e.target.value })}
                            placeholder="Question, e.g. Shirt size"
                            maxLength={100}
                        />
                        <select
                            aria-label="Answer type"
                            className={`${input} w-40 flex-none`}
                            value={f.type}
                            onChange={(e) => {
                                const type = e.target.value as FieldType;
                                update(f.id, {
                                    type,
                                    options: type === 'CHOICE' ? (f.options?.length ? f.options : ['', '']) : undefined,
                                });
                            }}
                        >
                            {Object.entries(FIELD_TYPE_LABELS).map(([k, v]) => (
                                <option key={k} value={k}>
                                    {v}
                                </option>
                            ))}
                        </select>
                    </div>
                    {f.type === 'CHOICE' && (
                        <textarea
                            aria-label="Options, one per line"
                            rows={3}
                            className={input}
                            placeholder={'One option per line\nS\nM\nL'}
                            value={(f.options ?? []).join('\n')}
                            onChange={(e) => update(f.id, { options: e.target.value.split('\n') })}
                        />
                    )}
                    <div className="flex items-center justify-between gap-3">
                        <label className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300 cursor-pointer">
                            <input
                                type="checkbox"
                                className="accent-[#0e1a45]"
                                checked={f.required}
                                onChange={(e) => update(f.id, { required: e.target.checked })}
                            />{' '}
                            Required
                        </label>
                        <div className="flex items-center gap-1">
                            <button
                                type="button"
                                aria-label="Move up"
                                disabled={i === 0}
                                onClick={() => move(i, -1)}
                                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30"
                            >
                                <ArrowUp className="w-4 h-4" />
                            </button>
                            <button
                                type="button"
                                aria-label="Move down"
                                disabled={i === fields.length - 1}
                                onClick={() => move(i, 1)}
                                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30"
                            >
                                <ArrowDown className="w-4 h-4" />
                            </button>
                            <button
                                type="button"
                                aria-label="Delete question"
                                onClick={() => onChange(fields.filter((x) => x.id !== f.id))}
                                className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20"
                            >
                                <Trash2 className="w-4 h-4" />
                            </button>
                        </div>
                    </div>
                </div>
            ))}
            <div className="flex flex-wrap gap-2">
                <button
                    type="button"
                    disabled={fields.length >= MAX_FIELDS}
                    onClick={() =>
                        onChange([...fields, { id: newFieldId(), label: '', type: 'TEXT', required: false }])
                    }
                    className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm flex items-center gap-1.5 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50"
                >
                    <Plus className="w-4 h-4" /> Add a question
                </button>
                {suggestions.length > 0 && (
                    <button
                        type="button"
                        onClick={() =>
                            onChange(
                                [...fields, ...suggestions.map((s) => ({ ...s, id: newFieldId() }))].slice(
                                    0,
                                    MAX_FIELDS,
                                ),
                            )
                        }
                        className="px-3 py-2 rounded-xl text-sm flex items-center gap-1.5 text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/20 hover:brightness-95"
                    >
                        <Sparkles className="w-4 h-4" /> Add the usual questions for {TYPE_LABELS[kind]}
                    </button>
                )}
            </div>
        </div>
    );
}
