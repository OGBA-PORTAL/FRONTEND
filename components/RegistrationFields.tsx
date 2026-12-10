'use client';

import { FormField, Responses } from '@/lib/programmes';

const input =
    'w-full px-3.5 py-2.5 rounded-xl text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-400/70 focus:border-amber-400 transition';

/** Renders an event's registration questions. Used by members, church admins and the admin's live preview. */
export default function RegistrationFields({
    fields,
    values,
    onChange,
    errors = {},
    idPrefix = 'f',
}: {
    fields: FormField[];
    values: Responses;
    onChange: (id: string, value: Responses[string] | '') => void;
    errors?: Record<string, string>;
    idPrefix?: string;
}) {
    return (
        <div className="space-y-4">
            {fields.map((f) => {
                const id = `${idPrefix}-${f.id}`;
                const v = values[f.id];
                const err = errors[f.id];
                return (
                    <div key={f.id}>
                        <label
                            htmlFor={id}
                            className="block text-sm font-medium text-slate-800 dark:text-slate-100 mb-1.5"
                        >
                            {f.label}{' '}
                            {f.required ? (
                                <span className="text-red-500" aria-label="required">
                                    *
                                </span>
                            ) : (
                                <span className="text-xs font-normal text-slate-400">(optional)</span>
                            )}
                        </label>
                        {f.help && <p className="text-xs text-slate-500 dark:text-slate-400 -mt-1 mb-1.5">{f.help}</p>}
                        {f.type === 'LONG_TEXT' ? (
                            <textarea
                                id={id}
                                rows={3}
                                className={input}
                                value={String(v ?? '')}
                                onChange={(e) => onChange(f.id, e.target.value)}
                            />
                        ) : f.type === 'CHOICE' ? (
                            <select
                                id={id}
                                className={input}
                                value={String(v ?? '')}
                                onChange={(e) => onChange(f.id, e.target.value)}
                            >
                                <option value="">Choose…</option>
                                {(f.options ?? []).map((o) => (
                                    <option key={o} value={o}>
                                        {o}
                                    </option>
                                ))}
                            </select>
                        ) : f.type === 'YES_NO' ? (
                            <div
                                role="radiogroup"
                                aria-labelledby={id}
                                className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-slate-800 gap-1"
                            >
                                {[
                                    { k: true, t: 'Yes' },
                                    { k: false, t: 'No' },
                                ].map((o) => (
                                    <button
                                        key={o.t}
                                        type="button"
                                        role="radio"
                                        aria-checked={v === o.k}
                                        onClick={() => onChange(f.id, o.k)}
                                        className={`px-5 py-1.5 rounded-lg text-sm font-medium transition ${v === o.k ? 'bg-[#0e1a45] text-white dark:bg-amber-400 dark:text-[#0e1a45]' : 'text-slate-600 dark:text-slate-300'}`}
                                    >
                                        {o.t}
                                    </button>
                                ))}
                            </div>
                        ) : (
                            <input
                                id={id}
                                className={input}
                                type={f.type === 'NUMBER' ? 'number' : f.type === 'DATE' ? 'date' : 'text'}
                                inputMode={f.type === 'NUMBER' ? 'numeric' : undefined}
                                value={String(v ?? '')}
                                onChange={(e) =>
                                    onChange(
                                        f.id,
                                        f.type === 'NUMBER' && e.target.value !== ''
                                            ? Number(e.target.value)
                                            : e.target.value,
                                    )
                                }
                            />
                        )}
                        {err && <p className="text-xs text-red-600 mt-1">{err}</p>}
                    </div>
                );
            })}
        </div>
    );
}
