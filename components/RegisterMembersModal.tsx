'use client';

import { useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import * as XLSX from 'xlsx';
import { AlertCircle, CheckCircle, Download, FileSpreadsheet, Loader2, Plus, Printer, Trash2, X } from 'lucide-react';
import api from '@/lib/api';
import { Rank } from '@/lib/types';
import { Credential, credentialsCsv, printSlips } from '@/lib/slips';
import { usePayExamFees } from '@/lib/examFees';
import { money } from '@/lib/programmes';
import { useToast } from '@/context/ToastContext';

interface Row {
    firstName: string;
    lastName: string;
    rank: string;
    password: string;
    /** Pay this member's exam fee right after registering. Unticked members can be paid for later. */
    payFee: boolean;
}
interface RowResult {
    row: number;
    firstName: string;
    lastName: string;
    rankName: string | null;
    status: 'valid' | 'created' | 'duplicate' | 'invalid';
    error?: string;
    raNumber?: string;
    userId?: string;
    /** What their next exam costs, from the server. */
    examFee?: number | null;
    tempPassword?: string;
    chosenPassword?: boolean;
}
interface Outcome {
    summary: { total: number; ok: number; problems: number };
    rows: RowResult[];
}

const MAX_ROWS = 300;
const emptyRow = (): Row => ({ firstName: '', lastName: '', rank: '', password: '', payFee: false });
const yes = (v: string) => /^(y|yes|true|1|pay|paid)$/i.test(v.trim());

const cell = (v: unknown) => String(v ?? '').trim();
const pick = (rec: Record<string, unknown>, ...names: string[]) => {
    const key = Object.keys(rec).find((k) =>
        names.includes(
            k
                .trim()
                .toLowerCase()
                .replace(/[\s_]+/g, ''),
        ),
    );
    return key ? cell(rec[key]) : '';
};

export default function RegisterMembersModal({
    churchName,
    onClose,
    onRegistered,
}: {
    churchName: string;
    onClose: () => void;
    onRegistered: () => void;
}) {
    const toast = useToast();
    const fileRef = useRef<HTMLInputElement>(null);
    const [rows, setRows] = useState<Row[]>([emptyRow(), emptyRow(), emptyRow()]);
    const [preview, setPreview] = useState<Outcome | null>(null);
    const [done, setDone] = useState<Outcome | null>(null);
    const [busy, setBusy] = useState(false);

    const { data: ranks = [] } = useQuery<Rank[]>({
        queryKey: ['ranks'],
        queryFn: async () => (await api.get('/ranks')).data.data.ranks,
    });

    const filled = rows.filter((r) => r.firstName.trim() || r.lastName.trim());
    const incomplete = filled.some((r) => !r.firstName.trim() || !r.lastName.trim());

    const update = (i: number, patch: Partial<Row>) => {
        setPreview(null);
        setRows((rs) => rs.map((r, idx) => (idx === i ? { ...r, ...patch } : r)));
    };

    const submit = async (dryRun: boolean) => {
        setBusy(true);
        try {
            const short = filled.find((r) => r.password.trim() !== '' && r.password.trim().length < 6);
            if (short) {
                toast.error(
                    'Password too short',
                    `${short.firstName} ${short.lastName}: use at least 6 characters, or leave it empty to get a temporary one.`,
                );
                return;
            }
            const members = filled.map((r) => ({
                firstName: r.firstName.trim(),
                lastName: r.lastName.trim(),
                rank: r.rank || null,
                password: r.password.trim() || undefined,
            }));
            const res = await api.post('/users/members', { members, dryRun });
            if (dryRun) {
                setPreview(res.data.data);
            } else {
                setDone(res.data.data);
                onRegistered();
            }
        } catch (err: unknown) {
            const e = err as { response?: { data?: { message?: string; errors?: { message: string }[] } } };
            toast.error(
                'Could not register',
                e.response?.data?.errors?.[0]?.message ?? e.response?.data?.message ?? 'Please try again.',
            );
        } finally {
            setBusy(false);
        }
    };

    const onFile = async (file: File) => {
        try {
            const wb = XLSX.read(await file.arrayBuffer());
            const records = XLSX.utils.sheet_to_json<Record<string, unknown>>(wb.Sheets[wb.SheetNames[0]], {
                defval: '',
            });
            const parsed = records
                .map((r) => ({
                    firstName: pick(r, 'firstname', 'first'),
                    lastName: pick(r, 'lastname', 'surname', 'last'),
                    rank: pick(r, 'rank', 'currentrank'),
                    password: pick(r, 'password'),
                    payFee: yes(pick(r, 'payexamfee', 'payfee', 'examfee', 'pay')),
                }))
                .filter((r) => r.firstName || r.lastName);
            if (parsed.length === 0)
                return toast.error(
                    'Nothing found',
                    'Use the template: columns First Name, Last Name, Rank, Password (optional), Pay Exam Fee (Yes/No).',
                );
            if (parsed.length > MAX_ROWS)
                return toast.error('Too many rows', `Import at most ${MAX_ROWS} members at a time.`);
            setPreview(null);
            setRows(parsed);
        } catch {
            toast.error('Could not read file', 'Upload an .xlsx or .csv file.');
        }
    };

    const downloadTemplate = () => {
        const ws = XLSX.utils.aoa_to_sheet([
            ['First Name', 'Last Name', 'Rank', 'Password', 'Pay Exam Fee'],
            ['Samuel', 'Adebayo', ranks[0]?.name ?? '', 'leave empty for a temporary one', 'No'],
        ]);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'Members');
        XLSX.writeFile(wb, 'ra-members-template.xlsx');
    };

    const payFees = usePayExamFees();
    const payNow = (done?.rows ?? []).filter(
        (r) => r.status === 'created' && r.userId && filled[r.row - 1]?.payFee && (r.examFee ?? 0) > 0,
    );
    const payTotal = payNow.reduce((s, r) => s + (r.examFee ?? 0), 0);

    const created: Credential[] = (done?.rows ?? [])
        .filter((r) => r.status === 'created' && r.raNumber && r.tempPassword)
        .map((r) => ({
            firstName: r.firstName,
            lastName: r.lastName,
            raNumber: r.raNumber!,
            tempPassword: r.tempPassword!,
            chosen: !!r.chosenPassword,
        }));

    const download = () => {
        const url = URL.createObjectURL(new Blob([credentialsCsv(created)], { type: 'text/csv' }));
        const a = Object.assign(document.createElement('a'), { href: url, download: 'ra-credentials.csv' });
        a.click();
        URL.revokeObjectURL(url);
    };

    const lab = 'mb-1.5 block font-label text-[10px] uppercase tracking-[0.18em] text-parade/55 dark:text-white/50';
    const ghost =
        'inline-flex items-center gap-2 rounded-lg border border-parade/20 px-4 py-2.5 text-sm font-bold hover:bg-parade/5 disabled:opacity-50 dark:border-white/20 dark:hover:bg-white/5';
    const solid =
        'inline-flex items-center justify-center gap-2 rounded-lg bg-parade px-5 py-3 text-sm font-bold text-white disabled:opacity-60 dark:bg-braid dark:text-ink';

    return (
        <div className="dash-theme font-body fixed inset-0 z-50 flex justify-end bg-ink/70 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="absolute inset-0" onClick={onClose} />
            <aside className="relative flex h-full w-full max-w-3xl flex-col bg-chalk text-parade shadow-2xl animate-in slide-in-from-right duration-300 dark:bg-[#07102b] dark:text-slate-200">
                <div className="flex items-start justify-between bg-parade px-6 py-5 text-white">
                    <div>
                        <p className="font-label text-[11px] uppercase tracking-[0.24em] text-braid">{churchName}</p>
                        <h2 className="mt-1 font-display text-4xl font-black uppercase leading-[0.9]">
                            {done ? 'Members registered' : 'Register members'}
                        </h2>
                    </div>
                    <button onClick={onClose} aria-label="Close" className="rounded-lg p-2 hover:bg-white/10">
                        <X className="h-5 w-5" />
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto px-6 py-6">
                    {done ? (
                        <>
                            <div className="mb-5 flex gap-3 rounded-xl border border-braid/50 bg-braid/12 p-4 text-sm">
                                <AlertCircle className="h-5 w-5 shrink-0 text-braid" />
                                <span>
                                    Temporary passwords are shown <b>only now</b>. Print the slips or download the list
                                    before closing. Each member must choose their own password at first sign-in.
                                </span>
                            </div>
                            {payNow.length > 0 && (
                                <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-parade p-4 text-white">
                                    <div className="text-sm">
                                        <b>
                                            {payNow.length} member{payNow.length === 1 ? '' : 's'}
                                        </b>{' '}
                                        marked to pay the exam fee
                                        {payTotal > 0 && (
                                            <>
                                                {' '}
                                                ·{' '}
                                                <span className="font-display text-xl font-extrabold text-braid-bright">
                                                    {money(payTotal)}
                                                </span>
                                            </>
                                        )}
                                        . Print the slips first; you leave this screen to pay.
                                    </div>
                                    <button
                                        onClick={() =>
                                            payFees.mutate({ userIds: payNow.map((r) => r.userId!), amount: payTotal })
                                        }
                                        disabled={payFees.isPending}
                                        className="inline-flex items-center gap-2 rounded-lg bg-braid px-4 py-2.5 text-sm font-bold text-ink disabled:opacity-60"
                                    >
                                        {payFees.isPending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
                                        Pay exam fees now
                                    </button>
                                </div>
                            )}
                            {created.length > payNow.length && (
                                <p className="mb-4 text-xs text-parade/60 dark:text-white/50">
                                    Members not marked to pay can be paid for later from <b>Exam fees</b>.
                                </p>
                            )}
                            <p className="mb-3 font-label text-[11px] uppercase tracking-[0.18em] text-parade/60 dark:text-white/55">
                                {created.length} registered
                                {done.summary.problems > 0 && ` · ${done.summary.problems} skipped`}
                            </p>
                            <ul className="divide-y divide-parade/10 border-y-2 border-parade dark:divide-white/10 dark:border-white/70">
                                {done.rows.map((r) => (
                                    <li
                                        key={r.row}
                                        className="grid gap-x-4 gap-y-1 py-3 sm:grid-cols-[1.2fr_1.4fr_1fr] sm:items-center"
                                    >
                                        <span className="text-sm font-semibold">
                                            {r.firstName} {r.lastName}
                                        </span>
                                        {r.status === 'created' ? (
                                            <>
                                                <span className="font-label text-xs">{r.raNumber}</span>
                                                <span className="font-label text-sm font-bold text-braid">
                                                    {r.tempPassword}
                                                </span>
                                            </>
                                        ) : (
                                            <span className="text-xs text-red-600 sm:col-span-2">{r.error}</span>
                                        )}
                                    </li>
                                ))}
                            </ul>
                        </>
                    ) : (
                        <>
                            <div className="mb-5 flex flex-wrap items-center gap-2">
                                <button onClick={() => fileRef.current?.click()} className={ghost}>
                                    <FileSpreadsheet className="h-4 w-4" /> Import Excel / CSV
                                </button>
                                <button
                                    onClick={downloadTemplate}
                                    className="inline-flex items-center gap-2 px-2 py-2.5 text-sm font-bold text-parade underline decoration-braid decoration-2 underline-offset-4 dark:text-braid-bright"
                                >
                                    <Download className="h-4 w-4" /> Download template
                                </button>
                                <input
                                    ref={fileRef}
                                    type="file"
                                    accept=".xlsx,.xls,.csv"
                                    hidden
                                    onChange={(e) => {
                                        const f = e.target.files?.[0];
                                        if (f) void onFile(f);
                                        e.target.value = '';
                                    }}
                                />
                            </div>

                            <label className="mb-4 flex items-center gap-2.5 text-sm font-semibold">
                                <input
                                    type="checkbox"
                                    className="h-4 w-4 accent-[#d4a93c]"
                                    checked={filled.length > 0 && filled.every((r) => r.payFee)}
                                    onChange={(e) => {
                                        setPreview(null);
                                        setRows((rs) =>
                                            rs.map((r) =>
                                                r.firstName.trim() || r.lastName.trim()
                                                    ? { ...r, payFee: e.target.checked }
                                                    : r,
                                            ),
                                        );
                                    }}
                                />
                                Pay everyone&apos;s exam fee after registering
                            </label>

                            <ol className="space-y-3">
                                {rows.map((r, i) => {
                                    const res = preview?.rows.find(
                                        (p) => p.row === filled.indexOf(r) + 1 && filled.includes(r),
                                    );
                                    const bad = res && res.status !== 'valid';
                                    return (
                                        <li
                                            key={i}
                                            className={`rounded-xl border p-4 ${
                                                bad
                                                    ? 'border-red-500/50 bg-red-500/5'
                                                    : 'border-parade/12 dark:border-white/12'
                                            }`}
                                        >
                                            <div className="flex items-start gap-3">
                                                <span className="w-8 pt-6 font-display text-2xl font-black leading-none text-braid">
                                                    {String(i + 1).padStart(2, '0')}
                                                </span>
                                                <div className="grid flex-1 gap-3 sm:grid-cols-2">
                                                    <div>
                                                        <label className={lab}>First name</label>
                                                        <input
                                                            className="h-11 w-full px-3 text-sm"
                                                            placeholder="Samuel"
                                                            value={r.firstName}
                                                            onChange={(e) => update(i, { firstName: e.target.value })}
                                                        />
                                                    </div>
                                                    <div>
                                                        <label className={lab}>Last name</label>
                                                        <input
                                                            className="h-11 w-full px-3 text-sm"
                                                            placeholder="Adebayo"
                                                            value={r.lastName}
                                                            onChange={(e) => update(i, { lastName: e.target.value })}
                                                        />
                                                    </div>
                                                    <div>
                                                        <label className={lab}>Current rank</label>
                                                        <select
                                                            className="h-11 w-full px-3 text-sm"
                                                            value={
                                                                ranks.some((k) => k.name === r.rank)
                                                                    ? r.rank
                                                                    : r.rank
                                                                      ? '__other'
                                                                      : ''
                                                            }
                                                            onChange={(e) => update(i, { rank: e.target.value })}
                                                        >
                                                            <option value="">None yet (new member)</option>
                                                            {r.rank && !ranks.some((k) => k.name === r.rank) && (
                                                                <option value="__other">
                                                                    {r.rank} (not recognised)
                                                                </option>
                                                            )}
                                                            {ranks.map((k) => (
                                                                <option key={k.id} value={k.name}>
                                                                    {k.name}
                                                                </option>
                                                            ))}
                                                        </select>
                                                    </div>
                                                    <div>
                                                        <label className={lab}>Password (optional)</label>
                                                        <input
                                                            className="h-11 w-full px-3 text-sm"
                                                            placeholder="We make one if empty"
                                                            autoComplete="off"
                                                            value={r.password}
                                                            onChange={(e) => update(i, { password: e.target.value })}
                                                        />
                                                    </div>
                                                    <div className="flex items-center justify-between sm:col-span-2">
                                                        <label
                                                            className="flex items-center gap-2 text-sm font-semibold"
                                                            title="Pay this member's exam fee right after registering"
                                                        >
                                                            <input
                                                                type="checkbox"
                                                                className="h-4 w-4 accent-[#d4a93c]"
                                                                checked={r.payFee}
                                                                onChange={(e) =>
                                                                    update(i, { payFee: e.target.checked })
                                                                }
                                                            />
                                                            Pay exam fee
                                                        </label>
                                                        <button
                                                            onClick={() =>
                                                                setRows((rs) =>
                                                                    rs.length > 1
                                                                        ? rs.filter((_, idx) => idx !== i)
                                                                        : rs,
                                                                )
                                                            }
                                                            aria-label={`Remove member ${i + 1}`}
                                                            className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-bold text-parade/50 hover:bg-red-500/10 hover:text-red-600 dark:text-white/45"
                                                        >
                                                            <Trash2 className="h-3.5 w-3.5" /> Remove
                                                        </button>
                                                    </div>
                                                </div>
                                            </div>
                                            {res && res.status !== 'valid' && (
                                                <p className="mt-3 flex items-center gap-1.5 text-sm text-red-600">
                                                    <AlertCircle className="h-4 w-4" />
                                                    {res.error}
                                                </p>
                                            )}
                                            {res && res.status === 'valid' && (
                                                <p className="mt-3 text-sm text-emerald-700 dark:text-emerald-400">
                                                    Ready ·{' '}
                                                    {res.rankName
                                                        ? `current rank ${res.rankName}, next exam is the rank after it`
                                                        : 'no current rank, starts with the first exam'}
                                                    {res.examFee ? ` · exam fee ${money(res.examFee)}` : ''}
                                                </p>
                                            )}
                                        </li>
                                    );
                                })}
                            </ol>
                            {rows.length < MAX_ROWS && (
                                <button
                                    onClick={() => setRows((rs) => [...rs, emptyRow(), emptyRow(), emptyRow()])}
                                    className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-parade underline decoration-braid decoration-2 underline-offset-4 dark:text-braid-bright"
                                >
                                    <Plus className="h-4 w-4" /> Add three more rows
                                </button>
                            )}
                            <p className="mt-5 text-xs leading-relaxed text-parade/60 dark:text-white/50">
                                Choose each member&apos;s <b>current rank</b>; their next exam is the next rank up.
                                Leave it empty for new members. Type a <b>password</b> (at least 6 characters) to choose
                                it yourself, or leave it empty and the system makes a temporary one the member must
                                change at first login.
                            </p>
                            {preview && (
                                <div
                                    className={`mt-5 flex items-center gap-2 rounded-xl p-4 text-sm font-semibold ${
                                        preview.summary.problems
                                            ? 'bg-braid/15'
                                            : 'bg-emerald-500/12 text-emerald-800 dark:text-emerald-300'
                                    }`}
                                >
                                    {preview.summary.problems ? (
                                        <AlertCircle className="h-4 w-4" />
                                    ) : (
                                        <CheckCircle className="h-4 w-4" />
                                    )}
                                    {preview.summary.ok} ready to register
                                    {preview.summary.problems > 0 &&
                                        `, ${preview.summary.problems} will be skipped (see the highlighted rows)`}
                                    .
                                </div>
                            )}
                        </>
                    )}
                </div>

                <div className="flex flex-wrap justify-end gap-3 border-t border-parade/10 bg-chalk px-6 py-4 dark:border-white/10 dark:bg-[#07102b]">
                    {done ? (
                        <>
                            <button onClick={download} disabled={!created.length} className={ghost}>
                                <Download className="h-4 w-4" /> Download list
                            </button>
                            <button
                                onClick={async () => {
                                    if (!(await printSlips(churchName, created)))
                                        toast.error('Pop-up blocked', 'Allow pop-ups to print slips.');
                                }}
                                disabled={!created.length}
                                className={solid}
                            >
                                <Printer className="h-4 w-4" /> Print slips
                            </button>
                            <button onClick={onClose} className={ghost}>
                                Done
                            </button>
                        </>
                    ) : (
                        <>
                            <button onClick={onClose} className={ghost}>
                                Cancel
                            </button>
                            {preview && preview.summary.ok > 0 ? (
                                <button
                                    onClick={() => submit(false)}
                                    disabled={busy}
                                    className={`${solid} flex-1 sm:flex-none`}
                                >
                                    {busy && <Loader2 className="h-4 w-4 animate-spin" />} Register {preview.summary.ok}
                                </button>
                            ) : (
                                <button
                                    onClick={() => submit(true)}
                                    disabled={busy || filled.length === 0 || incomplete}
                                    className={`${solid} flex-1 sm:flex-none`}
                                >
                                    {busy && <Loader2 className="h-4 w-4 animate-spin" />} Check {filled.length || ''}{' '}
                                    {filled.length === 1 ? 'member' : 'members'}
                                </button>
                            )}
                        </>
                    )}
                </div>
            </aside>
        </div>
    );
}
