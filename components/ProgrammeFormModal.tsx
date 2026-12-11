'use client';

import { useEffect, useMemo, useState } from 'react';
import { Award, CalendarDays, Flag, ImagePlus, Landmark, Loader2, Medal, Sun, Tent, Users, X } from 'lucide-react';
import api from '@/lib/api';
import { useToast } from '@/context/ToastContext';
import { useConfirm } from '@/context/ConfirmContext';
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

const field = 'w-full px-3.5 py-2.5 text-sm';
const label = 'mb-1.5 block font-label text-[10px] uppercase tracking-[0.18em] text-parade/60 dark:text-white/50';
const sectionTitle =
    'mb-4 border-b-2 border-parade pb-2 font-display text-2xl font-black uppercase leading-none dark:border-white/70';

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
        <div role="radiogroup" className="inline-flex gap-1 rounded-xl bg-parade/[0.06] p-1 dark:bg-white/[0.06]">
            {options.map((o) => (
                <button
                    key={o.value}
                    type="button"
                    role="radio"
                    aria-checked={value === o.value}
                    onClick={() => onChange(o.value)}
                    className={`rounded-lg px-3.5 py-2 text-sm font-bold transition-colors ${
                        value === o.value
                            ? 'bg-parade text-white dark:bg-braid dark:text-ink'
                            : 'opacity-60 hover:opacity-100'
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
    const confirm = useConfirm();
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
    const requestClose = async () => {
        if (busy) return;
        if (
            dirty &&
            !(await confirm({
                title: 'Discard your changes?',
                message: 'What you changed here has not been saved.',
                confirmLabel: 'Discard',
                tone: 'danger',
            }))
        )
            return;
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
            className="dash-theme font-body fixed inset-0 z-50 flex items-center justify-center bg-ink/70 p-3 backdrop-blur-sm animate-in fade-in duration-200 sm:p-8"
            role="dialog"
            aria-modal="true"
            aria-label={programme ? 'Edit programme' : 'New programme'}
        >
            <form
                onSubmit={save}
                className="flex max-h-[calc(100dvh-1.5rem)] w-full max-w-[72rem] flex-col overflow-hidden rounded-2xl bg-chalk text-parade shadow-2xl animate-in zoom-in-95 duration-200 dark:bg-[#07102b] dark:text-slate-200 sm:max-h-[calc(100dvh-4rem)]"
            >
                <header className="relative flex items-center justify-between bg-parade px-6 py-5 text-white">
                    <div>
                        <p className="font-label text-[11px] uppercase tracking-[0.24em] text-braid">
                            {programme ? 'Edit programme' : 'New programme'}
                        </p>
                        <h2 className="mt-1 font-display text-4xl font-black uppercase leading-[0.9]">
                            {f.title.trim() || 'Untitled programme'}
                        </h2>
                    </div>
                    <button
                        type="button"
                        onClick={requestClose}
                        aria-label="Close (Esc)"
                        className="rounded-lg p-2 hover:bg-white/10"
                    >
                        <X className="h-5 w-5" />
                    </button>
                    <div className="absolute inset-x-0 bottom-0 h-1 bg-braid" />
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
                                                    className={`flex flex-col items-center gap-1.5 rounded-xl border-2 px-2 py-3 text-center text-[0.7rem] font-bold leading-tight transition-colors ${
                                                        on
                                                            ? 'border-braid bg-braid/15'
                                                            : 'border-parade/12 hover:border-parade/35 dark:border-white/12 dark:hover:border-white/35'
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
                                            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 opacity-55 text-sm">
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
                                        <p className="text-xs text-parade/60 dark:text-white/50 mt-2">
                                            Each church enters one team: the church marching, with its members and an
                                            optional captain. The fee and the places above count per church. The
                                            questions below are answered once per team.
                                        </p>
                                        {teamProblem && <p className="text-xs text-red-600 mt-1">{teamProblem}</p>}
                                    </>
                                )}
                            </div>
                            <label className="mt-5 flex items-start gap-3 rounded-xl border border-parade/15 dark:border-white/15 p-3.5 cursor-pointer has-[:checked]:border-purple-400 has-[:checked]:bg-purple-50 dark:has-[:checked]:bg-purple-900/20">
                                <input
                                    type="checkbox"
                                    className="mt-1 accent-purple-600"
                                    checked={f.isJoint}
                                    onChange={(e) => set('isJoint', e.target.checked)}
                                />
                                <span className="text-sm">
                                    <b className="font-semibold">Joint with Lydia Ambassadors</b>
                                    <span className="block text-xs text-parade/60 dark:text-white/50 mt-0.5">
                                        They attend as guests. You add their names after saving.
                                    </span>
                                </span>
                            </label>
                        </section>

                        <section>
                            <h3 className={sectionTitle}>Registration questions</h3>
                            <p className="text-xs text-parade/60 dark:text-white/50 -mt-1 mb-3">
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
                            <label className="flex items-center gap-4 rounded-xl border-2 border-dashed border-parade/25 dark:border-white/25 p-4 cursor-pointer hover:border-braid transition focus-within:border-amber-400">
                                <ImagePlus className="w-6 h-6 opacity-55" aria-hidden />
                                <span className="text-sm  flex-1 min-w-0">
                                    {file ? (
                                        <b className="font-semibold truncate block">{file.name}</b>
                                    ) : programme?.imageUrl ? (
                                        'Replace the current poster'
                                    ) : (
                                        'Add a picture or flyer'
                                    )}
                                    <span className="block text-xs opacity-55">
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
                                    className="mt-2 text-xs opacity-60 underline"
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
                            <p className="text-xs text-parade/60 dark:text-white/50 mt-2">{statusHint}</p>
                        </section>
                    </div>

                    {/* ---------- live preview ---------- */}
                    <aside
                        className="flex flex-col gap-5 border-t border-parade/10 bg-parade/[0.04] p-6 dark:border-white/10 dark:bg-black/20 lg:overflow-y-auto lg:border-l lg:border-t-0"
                        style={{
                            backgroundImage: 'radial-gradient(rgb(100 116 139 / 0.18) 1px, transparent 1px)',
                            backgroundSize: '18px 18px',
                        }}
                    >
                        <div className="flex items-center justify-between gap-3">
                            <div>
                                <p className="font-display text-2xl font-black uppercase leading-none">Live preview</p>
                                <p className="text-xs text-parade/60 dark:text-white/50">This is what members see.</p>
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
                                <div className="mx-auto max-w-lg rounded-2xl border border-parade/12 bg-white p-6 shadow-xl dark:border-white/10 dark:bg-white/[0.04]">
                                    <p className="font-label text-[11px] uppercase tracking-[0.24em] text-braid">
                                        Register
                                    </p>
                                    <h3 className="mb-4 font-display text-3xl font-black uppercase leading-none">
                                        {preview.title}
                                    </h3>
                                    {f.formFields.length === 0 ? (
                                        <p className="text-sm opacity-60">No questions: members just press Register.</p>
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
                                <p className="text-xs text-parade/60 dark:text-white/50 mt-4 text-center">
                                    Draft: members will not see this until you set it to Open.
                                </p>
                            )}
                        </div>
                    </aside>
                </div>

                <footer className="flex items-center justify-between gap-3 border-t border-parade/10 px-6 py-4 dark:border-white/10">
                    <p className="text-xs text-red-600 min-h-4">{f.title.trim().length >= 2 ? problem : ''}</p>
                    <div className="flex gap-2">
                        <button
                            type="button"
                            onClick={requestClose}
                            className="rounded-lg border border-parade/20 px-4 py-2.5 text-sm font-bold hover:bg-parade/5 dark:border-white/20 dark:hover:bg-white/5"
                        >
                            Cancel
                        </button>
                        <button
                            disabled={busy || !!problem}
                            className="flex items-center gap-2 rounded-lg bg-parade px-6 py-2.5 text-sm font-bold text-white transition hover:brightness-110 disabled:opacity-50 dark:bg-braid dark:text-ink"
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
