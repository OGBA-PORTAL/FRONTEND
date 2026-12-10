'use client';

import { useEffect, useMemo, useState } from 'react';
import { Award, CalendarDays, Flag, ImagePlus, Landmark, Loader2, Medal, Sun, Tent, Users, X } from 'lucide-react';
import api from '@/lib/api';
import { useToast } from '@/context/ToastContext';
import ProgrammeTicket from '@/components/ProgrammeTicket';
import DateTimeField from '@/components/DateTimeField';
import QuestionBuilder from '@/components/QuestionBuilder';
import RegistrationFields from '@/components/RegistrationFields';
import {
    FormField,
    Programme,
    ProgrammeStatus,
    ProgrammeType,
    TYPE_LABELS,
    apiMessage,
    fromLocalInput,
    toLocalInput,
} from '@/lib/programmes';

const TYPE_ICONS: Record<ProgrammeType, typeof Flag> = {
    RA_WEEK: Flag,
    PARADE_COMPETITION: Medal,
    ASVC: Sun,
    CONFERENCE_IN_SESSION: Users,
    CONFERENCE_CAMP: Tent,
    CONVENTION_IN_SESSION: Landmark,
    LEADERSHIP_TRAINING_CONFERENCE: Award,
    OTHER: CalendarDays,
};

const STATUS_OPTIONS: { value: ProgrammeStatus; label: string; hint: string }[] = [
    { value: 'DRAFT', label: 'Draft', hint: 'Only you can see it. Members cannot.' },
    { value: 'PUBLISHED', label: 'Open', hint: 'Visible to members, who can register.' },
    { value: 'CLOSED', label: 'Closed', hint: 'Still visible, but registration is shut.' },
    { value: 'CANCELLED', label: 'Cancelled', hint: 'Visible as cancelled. No registration.' },
];

const field =
    'w-full px-3.5 py-2.5 rounded-xl text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-400/70 focus:border-amber-400 transition';
const label =
    'block text-[0.68rem] font-semibold tracking-[0.14em] uppercase text-slate-500 dark:text-slate-400 mb-1.5';
const sectionTitle = 'text-[0.7rem] font-semibold tracking-[0.18em] uppercase text-amber-600 dark:text-amber-400 mb-3';

/** Shrinks a poster in the browser so uploads stay small and fast on weak connections. */
async function compressImage(file: File, maxSide = 1400): Promise<Blob> {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return new Promise((resolve, reject) =>
        canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not process image'))), 'image/jpeg', 0.85),
    );
}

function Segmented<T extends string>({
    value,
    onChange,
    options,
}: {
    value: T;
    onChange: (v: T) => void;
    options: { value: T; label: string }[];
}) {
    return (
        <div role="radiogroup" className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-slate-800 gap-1">
            {options.map((o) => (
                <button
                    key={o.value}
                    type="button"
                    role="radio"
                    aria-checked={value === o.value}
                    onClick={() => onChange(o.value)}
                    className={`px-3.5 py-1.5 rounded-lg text-sm font-medium transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-500 ${
                        value === o.value
                            ? 'bg-[#0e1a45] text-white shadow-sm dark:bg-amber-400 dark:text-[#0e1a45]'
                            : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                >
                    {o.label}
                </button>
            ))}
        </div>
    );
}

export default function ProgrammeFormModal({
    programme,
    onClose,
    onSaved,
}: {
    programme: Programme | null;
    onClose: () => void;
    onSaved: () => void;
}) {
    const toast = useToast();
    const [busy, setBusy] = useState(false);
    const [file, setFile] = useState<File | null>(null);
    const [filePreview, setFilePreview] = useState<string | null>(null);
    const [previewAs, setPreviewAs] = useState<'before' | 'after' | 'form'>('before');
    const [f, setF] = useState({
        title: programme?.title ?? '',
        type: (programme?.type ?? 'OTHER') as ProgrammeType,
        kindLabel: programme?.kindLabel ?? '',
        description: programme?.description ?? '',
        venue: programme?.venue ?? '',
        startsAt: toLocalInput(programme?.startsAt ?? null),
        endsAt: toLocalInput(programme?.endsAt ?? null),
        registrationDeadline: toLocalInput(programme?.registrationDeadline ?? null),
        paid: !!programme?.fee,
        fee: programme?.fee ? String(programme.fee) : '',
        limited: !!programme?.capacity,
        capacity: programme?.capacity ? String(programme.capacity) : '',
        isJoint: programme?.isJoint ?? false,
        teamMode: programme?.entryMode === 'TEAM',
        teamMin: programme?.teamMin ? String(programme.teamMin) : '',
        teamMax: programme?.teamMax ? String(programme.teamMax) : '',
        formFields: (programme?.formFields ?? []) as FormField[],
        status: (programme?.status ?? 'DRAFT') as ProgrammeStatus,
    });
    const [initial] = useState(f);
    const dirty = JSON.stringify(f) !== JSON.stringify(initial) || !!file;
    const requestClose = () => {
        if (busy) return;
        if (dirty && !window.confirm('Discard your changes?')) return;
        onClose();
    };
    const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((s) => ({ ...s, [k]: v }));

    useEffect(() => {
        if (!file) return setFilePreview(null);
        const url = URL.createObjectURL(file);
        setFilePreview(url);
        return () => URL.revokeObjectURL(url);
    }, [file]);

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => e.key === 'Escape' && requestClose();
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    });

    const dateProblem =
        f.startsAt && f.endsAt && new Date(f.endsAt) < new Date(f.startsAt) ? 'The end is before the start.' : null;
    const deadlineProblem =
        f.startsAt && f.registrationDeadline && new Date(f.registrationDeadline) > new Date(f.startsAt)
            ? 'Registration should close before the programme starts.'
            : null;
    const feeProblem = f.paid && !(Number(f.fee) > 0) ? 'Enter the fee, or switch to Free.' : null;
    const teamProblem =
        f.teamMode && f.teamMin && f.teamMax && Number(f.teamMax) < Number(f.teamMin)
            ? 'The largest team cannot be smaller than the smallest.'
            : null;
    const capProblem =
        f.limited && !(Number(f.capacity) >= 1) ? 'Enter the number of places, or switch to Unlimited.' : null;
    const questionProblem = f.formFields.some((q) => !q.label.trim())
        ? 'Every question needs a wording.'
        : f.formFields.some((q) => q.type === 'CHOICE' && (q.options ?? []).filter((o) => o.trim()).length < 2)
          ? 'A "Pick one" question needs at least 2 options.'
          : null;
    const problem =
        (f.title.trim().length < 2 && 'Give the programme a title.') ||
        dateProblem ||
        feeProblem ||
        capProblem ||
        teamProblem ||
        questionProblem ||
        null;

    // What members will see — built from the form, so the preview can never drift from the real card.
    const preview: Programme = useMemo(
        () => ({
            id: 'preview',
            title: f.title.trim() || 'Untitled programme',
            type: f.type,
            kindLabel: f.type === 'OTHER' ? f.kindLabel : null,
            description: f.description || null,
            imageUrl: filePreview ?? programme?.imageUrl ?? null,
            startsAt: fromLocalInput(f.startsAt),
            endsAt: fromLocalInput(f.endsAt),
            venue: f.venue || null,
            registrationDeadline: fromLocalInput(f.registrationDeadline),
            capacity: f.limited && Number(f.capacity) > 0 ? Number(f.capacity) : null,
            fee: f.paid && Number(f.fee) > 0 ? Number(f.fee) : null,
            isJoint: f.isJoint,
            entryMode: f.teamMode ? ('TEAM' as const) : ('INDIVIDUAL' as const),
            teamMin: f.teamMode && Number(f.teamMin) > 0 ? Number(f.teamMin) : null,
            teamMax: f.teamMode && Number(f.teamMax) > 0 ? Number(f.teamMax) : null,
            formFields: f.formFields,
            status: f.status,
            registeredCount: programme?.registeredCount ?? 0,
            guestCount: programme?.guestCount ?? 0,
            myRegistration:
                previewAs === 'after'
                    ? {
                          id: 'preview',
                          paymentStatus: f.paid && Number(f.fee) > 0 ? 'PENDING' : 'NOT_REQUIRED',
                          checkedIn: false,
                      }
                    : null,
        }),
        [f, filePreview, programme, previewAs],
    );

    const save = async (e: React.FormEvent) => {
        e.preventDefault();
        if (problem) return toast.error('Check the form', problem);
        setBusy(true);
        const body = {
            title: f.title.trim(),
            type: f.type,
            kindLabel: f.type === 'OTHER' ? f.kindLabel.trim() || null : null,
            description: f.description.trim() || null,
            venue: f.venue.trim() || null,
            startsAt: fromLocalInput(f.startsAt),
            endsAt: fromLocalInput(f.endsAt),
            registrationDeadline: fromLocalInput(f.registrationDeadline),
            capacity: preview.capacity,
            fee: preview.fee,
            isJoint: f.isJoint,
            entryMode: f.teamMode ? 'TEAM' : 'INDIVIDUAL',
            teamMin: f.teamMode && Number(f.teamMin) > 0 ? Number(f.teamMin) : null,
            teamMax: f.teamMode && Number(f.teamMax) > 0 ? Number(f.teamMax) : null,
            formFields: f.formFields.map((q) => ({
                ...q,
                label: q.label.trim(),
                options: q.type === 'CHOICE' ? (q.options ?? []).map((o) => o.trim()).filter(Boolean) : undefined,
            })),
            status: f.status,
        };
        try {
            const res = programme
                ? await api.patch(`/programmes/${programme.id}`, body)
                : await api.post('/programmes', body);
            const id: string = res.data.data.programme.id;
            if (file) {
                try {
                    await api.post(`/programmes/${id}/image`, await compressImage(file), {
                        headers: { 'Content-Type': 'image/jpeg' },
                    });
                } catch (err) {
                    toast.error(
                        'Programme saved, poster failed',
                        apiMessage(err, 'Open the programme and upload the poster again.'),
                    );
                }
            }
            toast.success(
                programme ? 'Changes saved' : 'Programme created',
                f.status === 'PUBLISHED' ? 'Members can register now.' : 'It is saved as a draft.',
            );
            onSaved();
            onClose();
        } catch (err) {
            toast.error('Could not save', apiMessage(err, 'Please check the form.'));
        } finally {
            setBusy(false);
        }
    };

    const statusHint = STATUS_OPTIONS.find((o) => o.value === f.status)?.hint;

    return (
        <div
            onMouseDown={(e) => e.target === e.currentTarget && requestClose()}
            className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-10"
            role="dialog"
            aria-modal="true"
            aria-label={programme ? 'Edit programme' : 'New programme'}
        >
            <form
                onSubmit={save}
                className="bg-white dark:bg-slate-900 rounded-2xl sm:rounded-3xl w-full max-w-[72rem] max-h-[calc(100dvh-1.5rem)] sm:max-h-[calc(100dvh-5rem)] flex flex-col overflow-hidden shadow-2xl"
            >
                <header className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                    <div>
                        <p className="text-[0.68rem] font-semibold tracking-[0.18em] uppercase text-amber-600 dark:text-amber-400">
                            {programme ? 'Edit programme' : 'New programme'}
                        </p>
                        <h2 className="text-xl font-extrabold text-slate-900 dark:text-slate-100 leading-tight">
                            {f.title.trim() || 'Untitled programme'}
                        </h2>
                    </div>
                    <button
                        type="button"
                        onClick={requestClose}
                        aria-label="Close (Esc)"
                        className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </header>

                <div className="grid lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] flex-1 min-h-0 overflow-y-auto lg:overflow-hidden">
                    {/* ---------- form ---------- */}
                    <div className="p-6 space-y-8 lg:overflow-y-auto">
                        <section>
                            <h3 className={sectionTitle}>The programme</h3>
                            <div className="space-y-4">
                                <div>
                                    <label className={label} htmlFor="pg-title">
                                        Title
                                    </label>
                                    <input
                                        id="pg-title"
                                        className={field}
                                        value={f.title}
                                        onChange={(e) => set('title', e.target.value)}
                                        placeholder="e.g. Leadership Training Camp 2027"
                                        autoFocus
                                    />
                                </div>
                                <div>
                                    <span className={label}>Kind</span>
                                    <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                                        {(Object.keys(TYPE_LABELS) as ProgrammeType[]).map((t) => {
                                            const Icon = TYPE_ICONS[t];
                                            const on = f.type === t;
                                            return (
                                                <button
                                                    key={t}
                                                    type="button"
                                                    aria-pressed={on}
                                                    onClick={() => set('type', t)}
                                                    className={`flex flex-col items-center gap-1.5 rounded-xl px-2 py-3 text-[0.7rem] font-medium text-center leading-tight border transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-500 ${
                                                        on
                                                            ? 'border-[#0e1a45] bg-[#0e1a45] text-white dark:border-amber-400 dark:bg-amber-400 dark:text-[#0e1a45]'
                                                            : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-slate-400'
                                                    }`}
                                                >
                                                    <Icon className="w-5 h-5" aria-hidden />
                                                    {TYPE_LABELS[t]}
                                                </button>
                                            );
                                        })}
                                    </div>
                                    {f.type === 'OTHER' && (
                                        <div className="mt-3">
                                            <label className={label} htmlFor="pg-kind">
                                                Name this kind of event
                                            </label>
                                            <input
                                                id="pg-kind"
                                                className={field}
                                                maxLength={40}
                                                value={f.kindLabel}
                                                onChange={(e) => set('kindLabel', e.target.value)}
                                                placeholder="e.g. Quiz competition, Sports day, Thanksgiving"
                                            />
                                        </div>
                                    )}
                                </div>
                                <div>
                                    <label className={label} htmlFor="pg-desc">
                                        What members should know
                                    </label>
                                    <textarea
                                        id="pg-desc"
                                        rows={4}
                                        className={field}
                                        value={f.description}
                                        onChange={(e) => set('description', e.target.value)}
                                        placeholder="What to bring, who it is for, how to get there."
                                    />
                                </div>
                            </div>
                        </section>

                        <section>
                            <h3 className={sectionTitle}>When and where</h3>
                            <div className="grid sm:grid-cols-2 gap-4">
                                <div>
                                    <span className={label}>Starts</span>
                                    <DateTimeField
                                        label="Starts"
                                        value={f.startsAt}
                                        onChange={(v) => set('startsAt', v)}
                                    />
                                </div>
                                <div>
                                    <span className={label}>Ends</span>
                                    <DateTimeField label="Ends" value={f.endsAt} onChange={(v) => set('endsAt', v)} />
                                </div>
                                {dateProblem && (
                                    <p className="sm:col-span-2 text-xs text-red-600 -mt-2">{dateProblem}</p>
                                )}
                                <div className="sm:col-span-2">
                                    <label className={label} htmlFor="pg-venue">
                                        Venue
                                    </label>
                                    <input
                                        id="pg-venue"
                                        className={field}
                                        value={f.venue}
                                        onChange={(e) => set('venue', e.target.value)}
                                        placeholder="e.g. Baptist Conference Centre, Ogbomoso"
                                    />
                                </div>
                                <div className="sm:col-span-2">
                                    <span className={label}>
                                        Registration closes{' '}
                                        <span className="normal-case tracking-normal font-normal">(optional)</span>
                                    </span>
                                    <DateTimeField
                                        label="Registration closes"
                                        value={f.registrationDeadline}
                                        onChange={(v) => set('registrationDeadline', v)}
                                        placeholder="Open until the programme starts"
                                    />
                                    {deadlineProblem && (
                                        <p className="text-xs text-amber-600 mt-1">{deadlineProblem}</p>
                                    )}
                                </div>
                            </div>
                        </section>

                        <section>
                            <h3 className={sectionTitle}>Cost and places</h3>
                            <div className="grid sm:grid-cols-2 gap-5">
                                <div>
                                    <span className={label}>Fee</span>
                                    <Segmented
                                        value={f.paid ? 'paid' : 'free'}
                                        onChange={(v) => set('paid', v === 'paid')}
                                        options={[
                                            { value: 'free', label: 'Free' },
                                            { value: 'paid', label: 'Paid' },
                                        ]}
                                    />
                                    {f.paid && (
                                        <div className="relative mt-2">
                                            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-sm">
                                                ₦
                                            </span>
                                            <input
                                                aria-label="Fee per person in naira"
                                                type="number"
                                                min="1"
                                                className={`${field} pl-8`}
                                                value={f.fee}
                                                onChange={(e) => set('fee', e.target.value)}
                                                placeholder="Per person"
                                            />
                                        </div>
                                    )}
                                    {feeProblem && <p className="text-xs text-red-600 mt-1">{feeProblem}</p>}
                                </div>
                                <div>
                                    <span className={label}>Places</span>
                                    <Segmented
                                        value={f.limited ? 'limited' : 'open'}
                                        onChange={(v) => set('limited', v === 'limited')}
                                        options={[
                                            { value: 'open', label: 'Unlimited' },
                                            { value: 'limited', label: 'Limited' },
                                        ]}
                                    />
                                    {f.limited && (
                                        <input
                                            aria-label="Number of places"
                                            type="number"
                                            min="1"
                                            className={`${field} mt-2`}
                                            value={f.capacity}
                                            onChange={(e) => set('capacity', e.target.value)}
                                            placeholder="How many places"
                                        />
                                    )}
                                    {capProblem && <p className="text-xs text-red-600 mt-1">{capProblem}</p>}
                                </div>
                            </div>
                            <div className="mt-5">
                                <span className={label}>Who enters</span>
                                <Segmented
                                    value={f.teamMode ? 'team' : 'one'}
                                    onChange={(v) => set('teamMode', v === 'team')}
                                    options={[
                                        { value: 'one', label: 'Individual members' },
                                        { value: 'team', label: 'Church teams' },
                                    ]}
                                />
                                {f.teamMode && (
                                    <>
                                        <div className="grid grid-cols-2 gap-3 mt-2">
                                            <input
                                                aria-label="Smallest team"
                                                type="number"
                                                min="1"
                                                className={field}
                                                value={f.teamMin}
                                                onChange={(e) => set('teamMin', e.target.value)}
                                                placeholder="Smallest team (default 2)"
                                            />
                                            <input
                                                aria-label="Largest team"
                                                type="number"
                                                min="1"
                                                className={field}
                                                value={f.teamMax}
                                                onChange={(e) => set('teamMax', e.target.value)}
                                                placeholder="Largest team (default 30)"
                                            />
                                        </div>
                                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">
                                            Each church enters one team: the church marching, with its members and an
                                            optional captain. The fee and the places above count per church. The
                                            questions below are answered once per team.
                                        </p>
                                        {teamProblem && <p className="text-xs text-red-600 mt-1">{teamProblem}</p>}
                                    </>
                                )}
                            </div>
                            <label className="mt-5 flex items-start gap-3 rounded-xl border border-slate-200 dark:border-slate-700 p-3.5 cursor-pointer has-[:checked]:border-purple-400 has-[:checked]:bg-purple-50 dark:has-[:checked]:bg-purple-900/20">
                                <input
                                    type="checkbox"
                                    className="mt-1 accent-purple-600"
                                    checked={f.isJoint}
                                    onChange={(e) => set('isJoint', e.target.checked)}
                                />
                                <span className="text-sm text-slate-700 dark:text-slate-200">
                                    <b className="font-semibold">Joint with Lydia Ambassadors</b>
                                    <span className="block text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                        They attend as guests. You add their names after saving.
                                    </span>
                                </span>
                            </label>
                        </section>

                        <section>
                            <h3 className={sectionTitle}>Registration questions</h3>
                            <p className="text-xs text-slate-500 dark:text-slate-400 -mt-1 mb-3">
                                {f.teamMode
                                    ? 'What each team must tell you when it is entered (for example, the parade theme). Member names and churches are already known.'
                                    : 'What each member must tell you when they register for this event. Their name and church are already known.'}
                            </p>
                            <QuestionBuilder
                                fields={f.formFields}
                                kind={f.type}
                                onChange={(v) => set('formFields', v)}
                            />
                            {questionProblem && <p className="text-xs text-red-600 mt-2">{questionProblem}</p>}
                        </section>

                        <section>
                            <h3 className={sectionTitle}>Poster</h3>
                            <label className="flex items-center gap-4 rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-700 p-4 cursor-pointer hover:border-amber-400 transition focus-within:border-amber-400">
                                <ImagePlus className="w-6 h-6 text-slate-400" aria-hidden />
                                <span className="text-sm text-slate-600 dark:text-slate-300 flex-1 min-w-0">
                                    {file ? (
                                        <b className="font-semibold truncate block">{file.name}</b>
                                    ) : programme?.imageUrl ? (
                                        'Replace the current poster'
                                    ) : (
                                        'Add a picture or flyer'
                                    )}
                                    <span className="block text-xs text-slate-400">
                                        JPEG, PNG or WebP. It is resized for you.
                                    </span>
                                </span>
                                <input
                                    type="file"
                                    accept="image/jpeg,image/png,image/webp"
                                    className="sr-only"
                                    onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                                />
                            </label>
                            {file && (
                                <button
                                    type="button"
                                    onClick={() => setFile(null)}
                                    className="mt-2 text-xs text-slate-500 underline"
                                >
                                    Remove selected file
                                </button>
                            )}
                        </section>

                        <section>
                            <h3 className={sectionTitle}>Visibility</h3>
                            <Segmented
                                value={f.status}
                                onChange={(v) => set('status', v)}
                                options={STATUS_OPTIONS.map((o) => ({ value: o.value, label: o.label }))}
                            />
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">{statusHint}</p>
                        </section>
                    </div>

                    {/* ---------- live preview ---------- */}
                    <aside
                        className="bg-slate-100 dark:bg-slate-950 border-t lg:border-t-0 lg:border-l border-slate-200 dark:border-slate-800 p-6 flex flex-col gap-5 lg:overflow-y-auto"
                        style={{
                            backgroundImage: 'radial-gradient(rgb(100 116 139 / 0.18) 1px, transparent 1px)',
                            backgroundSize: '18px 18px',
                        }}
                    >
                        <div className="flex items-center justify-between gap-3">
                            <div>
                                <p className="text-[0.68rem] font-semibold tracking-[0.18em] uppercase text-slate-500 dark:text-slate-400">
                                    Live preview
                                </p>
                                <p className="text-xs text-slate-500 dark:text-slate-400">This is what members see.</p>
                            </div>
                            <Segmented
                                value={previewAs}
                                onChange={setPreviewAs}
                                options={[
                                    { value: 'before', label: 'Card' },
                                    { value: 'after', label: 'After registering' },
                                    { value: 'form', label: 'Form' },
                                ]}
                            />
                        </div>
                        <div className="my-auto">
                            {previewAs === 'form' ? (
                                <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 max-w-lg mx-auto shadow-xl">
                                    <p className="text-[0.68rem] font-semibold tracking-[0.18em] uppercase text-amber-600 dark:text-amber-400">
                                        Register
                                    </p>
                                    <h3 className="text-lg font-extrabold text-slate-900 dark:text-slate-100 mb-4">
                                        {preview.title}
                                    </h3>
                                    {f.formFields.length === 0 ? (
                                        <p className="text-sm text-slate-500">
                                            No questions: members just press Register.
                                        </p>
                                    ) : (
                                        <RegistrationFields
                                            fields={f.formFields.filter((q) => q.label.trim())}
                                            values={{}}
                                            onChange={() => undefined}
                                            idPrefix="preview"
                                        />
                                    )}
                                </div>
                            ) : (
                                <ProgrammeTicket
                                    p={preview}
                                    raNumber="RA/OGBA/XXX/2027/0001"
                                    busy={false}
                                    onRegister={() => undefined}
                                    onCancel={() => undefined}
                                />
                            )}
                            {preview.status === 'DRAFT' && (
                                <p className="text-xs text-slate-500 dark:text-slate-400 mt-4 text-center">
                                    Draft: members will not see this until you set it to Open.
                                </p>
                            )}
                        </div>
                    </aside>
                </div>

                <footer className="px-6 py-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
                    <p className="text-xs text-red-600 min-h-4">{f.title.trim().length >= 2 ? problem : ''}</p>
                    <div className="flex gap-2">
                        <button
                            type="button"
                            onClick={requestClose}
                            className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                        >
                            Cancel
                        </button>
                        <button
                            disabled={busy || !!problem}
                            className="px-6 py-2.5 rounded-xl text-sm font-bold flex items-center gap-2 bg-[#0e1a45] text-white dark:bg-amber-400 dark:text-[#0e1a45] disabled:opacity-50 hover:brightness-110 transition"
                        >
                            {busy && <Loader2 className="w-4 h-4 animate-spin" />}
                            {programme
                                ? 'Save changes'
                                : f.status === 'PUBLISHED'
                                  ? 'Create and open'
                                  : 'Create programme'}
                        </button>
                    </div>
                </footer>
            </form>
        </div>
    );
}
