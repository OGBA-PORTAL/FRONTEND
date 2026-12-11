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
const input = 'w-full px-3 py-2 text-sm';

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
                <p className="text-sm text-parade/60 dark:text-white/50">
                    No questions. Members will just press Register.
                </p>
            )}
            {fields.map((f, i) => (
                <div
                    key={f.id}
                    className="rounded-xl border border-parade/15 bg-white p-3 space-y-2.5 dark:border-white/15 dark:bg-white/[0.04]"
                >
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
                        <label className="flex items-center gap-2 cursor-pointer text-sm font-semibold">
                            <input
                                type="checkbox"
                                className="accent-[#d4a93c]"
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
                                className="rounded-lg p-1.5 opacity-60 hover:bg-parade/10 hover:opacity-100 disabled:opacity-20 dark:hover:bg-white/10"
                            >
                                <ArrowUp className="w-4 h-4" />
                            </button>
                            <button
                                type="button"
                                aria-label="Move down"
                                disabled={i === fields.length - 1}
                                onClick={() => move(i, 1)}
                                className="rounded-lg p-1.5 opacity-60 hover:bg-parade/10 hover:opacity-100 disabled:opacity-20 dark:hover:bg-white/10"
                            >
                                <ArrowDown className="w-4 h-4" />
                            </button>
                            <button
                                type="button"
                                aria-label="Delete question"
                                onClick={() => onChange(fields.filter((x) => x.id !== f.id))}
                                className="rounded-lg p-1.5 opacity-60 hover:bg-red-500/10 hover:text-red-600 hover:opacity-100"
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
                    className="flex items-center gap-1.5 rounded-lg border border-parade/20 px-3 py-2 text-sm font-bold hover:bg-parade/5 dark:border-white/20 dark:hover:bg-white/5 disabled:opacity-50"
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
                        className="flex items-center gap-1.5 rounded-lg bg-braid/20 px-3 py-2 text-sm font-bold hover:bg-braid/30"
                    >
                        <Sparkles className="w-4 h-4" /> Add the usual questions for {TYPE_LABELS[kind]}
                    </button>
                )}
            </div>
        </div>
    );
}
