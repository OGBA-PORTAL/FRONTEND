'use client';

import { useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import * as XLSX from 'xlsx';
import {
    AlertCircle,
    CheckCircle,
    Download,
    FileSpreadsheet,
    Loader2,
    Plus,
    Printer,
    Trash2,
    UserPlus,
    X,
} from 'lucide-react';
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
const inputCls =
    'w-full px-3 py-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 rounded-lg text-sm focus:outline-none focus:border-blue-500 dark:text-slate-200';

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

    return (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl w-full max-w-3xl max-h-[92vh] flex flex-col overflow-hidden">
                <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <UserPlus className="w-6 h-6 text-blue-600" />
                        <div>
                            <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100">
                                {done ? 'Members registered' : 'Register members'}
                            </h2>
                            <p className="text-xs text-slate-500">{churchName}</p>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        aria-label="Close"
                        className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                        <X className="w-5 h-5 text-slate-500" />
                    </button>
                </div>

                <div className="p-5 overflow-y-auto flex-1">
                    {done ? (
                        <>
                            <div className="mb-4 p-3 rounded-xl bg-amber-50 dark:bg-amber-900/20 text-amber-800 dark:text-amber-300 text-sm flex gap-2">
                                <AlertCircle className="w-5 h-5 flex-shrink-0" />
                                <span>
                                    Temporary passwords are shown <b>only now</b>. Print the slips or download the list
                                    before closing. Each member must choose their own password at first sign-in.
                                </span>
                            </div>
                            {payNow.length > 0 && (
                                <div className="mb-4 p-4 rounded-xl border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-900/20 flex flex-wrap items-center justify-between gap-3">
                                    <div className="text-sm text-blue-900 dark:text-blue-200">
                                        <b>
                                            {payNow.length} member{payNow.length === 1 ? '' : 's'}
                                        </b>{' '}
                                        marked to pay the exam fee
                                        {payTotal > 0 && <> · {money(payTotal)}</>}. Print the slips first; you leave
                                        this screen to pay.
                                    </div>
                                    <button
                                        onClick={() => payFees.mutate(payNow.map((r) => r.userId!))}
                                        disabled={payFees.isPending}
                                        className="px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-bold flex items-center gap-2 disabled:opacity-60"
                                    >
                                        {payFees.isPending && <Loader2 className="w-4 h-4 animate-spin" aria-hidden />}
                                        Pay exam fees now
                                    </button>
                                </div>
                            )}
                            {created.length > payNow.length && (
                                <p className="text-xs text-slate-500 mb-3">
                                    Members not marked to pay can be paid for later from <b>Exam fees</b>.
                                </p>
                            )}
                            <p className="text-sm mb-3 text-slate-600 dark:text-slate-300">
                                {created.length} registered
                                {done.summary.problems > 0 && `, ${done.summary.problems} skipped`}.
                            </p>
                            <div className="overflow-x-auto">
                                <table className="w-full text-sm">
                                    <thead>
                                        <tr className="text-left text-xs text-slate-500">
                                            <th className="py-2">Name</th>
                                            <th>RA number</th>
                                            <th>Password</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {done.rows.map((r) => (
                                            <tr key={r.row} className="border-t border-slate-100 dark:border-slate-800">
                                                <td className="py-2 dark:text-slate-200">
                                                    {r.firstName} {r.lastName}
                                                </td>
                                                {r.status === 'created' ? (
                                                    <>
                                                        <td className="font-mono text-xs dark:text-slate-300">
                                                            {r.raNumber}
                                                        </td>
                                                        <td className="font-mono dark:text-slate-200">
                                                            {r.tempPassword}
                                                        </td>
                                                    </>
                                                ) : (
                                                    <td colSpan={2} className="text-red-600 text-xs">
                                                        {r.error}
                                                    </td>
                                                )}
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </>
                    ) : (
                        <>
                            <div className="flex flex-wrap gap-2 mb-4">
                                <button
                                    onClick={() => fileRef.current?.click()}
                                    className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-sm flex items-center gap-2 hover:bg-slate-50 dark:hover:bg-slate-800 dark:text-slate-200"
                                >
                                    <FileSpreadsheet className="w-4 h-4" /> Import Excel / CSV
                                </button>
                                <button
                                    onClick={downloadTemplate}
                                    className="px-3 py-2 rounded-lg text-sm flex items-center gap-2 text-blue-600 hover:bg-blue-50 dark:hover:bg-slate-800"
                                >
                                    <Download className="w-4 h-4" /> Download template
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

                            <label className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300 mb-3">
                                <input
                                    type="checkbox"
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
                            <div className="space-y-2">
                                {rows.map((r, i) => {
                                    const res = preview?.rows.find(
                                        (p) => p.row === filled.indexOf(r) + 1 && filled.includes(r),
                                    );
                                    return (
                                        <div key={i}>
                                            <div className="grid grid-cols-[1fr_1fr_1fr_1fr_auto_auto] gap-2 items-center">
                                                <input
                                                    className={inputCls}
                                                    placeholder="First name"
                                                    value={r.firstName}
                                                    onChange={(e) => update(i, { firstName: e.target.value })}
                                                />
                                                <input
                                                    className={inputCls}
                                                    placeholder="Last name"
                                                    value={r.lastName}
                                                    onChange={(e) => update(i, { lastName: e.target.value })}
                                                />
                                                <select
                                                    className={inputCls}
                                                    value={
                                                        ranks.some((k) => k.name === r.rank)
                                                            ? r.rank
                                                            : r.rank
                                                              ? '__other'
                                                              : ''
                                                    }
                                                    onChange={(e) => update(i, { rank: e.target.value })}
                                                >
                                                    <option value="">Current rank: none yet</option>
                                                    {r.rank && !ranks.some((k) => k.name === r.rank) && (
                                                        <option value="__other">{r.rank} (not recognised)</option>
                                                    )}
                                                    {ranks.map((k) => (
                                                        <option key={k.id} value={k.name}>
                                                            {k.name}
                                                        </option>
                                                    ))}
                                                </select>
                                                <input
                                                    className={inputCls}
                                                    placeholder="Password (optional)"
                                                    autoComplete="off"
                                                    value={r.password}
                                                    onChange={(e) => update(i, { password: e.target.value })}
                                                />
                                                <label
                                                    className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap"
                                                    title="Pay this member's exam fee right after registering"
                                                >
                                                    <input
                                                        type="checkbox"
                                                        checked={r.payFee}
                                                        onChange={(e) => update(i, { payFee: e.target.checked })}
                                                    />
                                                    Pay fee
                                                </label>
                                                <button
                                                    onClick={() =>
                                                        setRows((rs) =>
                                                            rs.length > 1 ? rs.filter((_, idx) => idx !== i) : rs,
                                                        )
                                                    }
                                                    aria-label="Remove row"
                                                    className="p-2 text-slate-400 hover:text-red-500"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            </div>
                                            {res && res.status !== 'valid' && (
                                                <p className="text-xs text-red-600 mt-1 flex items-center gap-1">
                                                    <AlertCircle className="w-3 h-3" />
                                                    {res.error}
                                                </p>
                                            )}
                                            {res &&
                                                res.status === 'valid' &&
                                                (res.rankName ? (
                                                    <p className="text-xs text-emerald-600 mt-1">
                                                        Ready · current rank {res.rankName}, next exam: the rank after
                                                        it{res.examFee ? ` · exam fee ${money(res.examFee)}` : ''}
                                                    </p>
                                                ) : (
                                                    <p className="text-xs text-amber-600 mt-1">
                                                        Ready · no current rank, starts as a new member (first exam)
                                                        {res.examFee ? ` · exam fee ${money(res.examFee)}` : ''}
                                                    </p>
                                                ))}
                                        </div>
                                    );
                                })}
                            </div>
                            {rows.length < MAX_ROWS && (
                                <button
                                    onClick={() => setRows((rs) => [...rs, emptyRow(), emptyRow(), emptyRow()])}
                                    className="mt-3 text-sm text-blue-600 flex items-center gap-1 hover:underline"
                                >
                                    <Plus className="w-4 h-4" /> Add more rows
                                </button>
                            )}
                            <p className="text-xs text-slate-500 mt-4">
                                Choose each member&apos;s <b>current rank</b>; their next exam will be the next rank up.
                                Leave empty for new members. Type a <b>password</b> (at least 6 characters) to choose it
                                yourself, or leave it empty and the system makes a temporary one the member must change
                                at first login.
                            </p>
                            {preview && (
                                <div
                                    className={`mt-4 p-3 rounded-xl text-sm flex items-center gap-2 ${preview.summary.problems ? 'bg-amber-50 text-amber-800 dark:bg-amber-900/20 dark:text-amber-300' : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-300'}`}
                                >
                                    {preview.summary.problems ? (
                                        <AlertCircle className="w-4 h-4" />
                                    ) : (
                                        <CheckCircle className="w-4 h-4" />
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

                <div className="p-4 border-t border-slate-100 dark:border-slate-800 flex justify-end gap-3">
                    {done ? (
                        <>
                            <button
                                onClick={download}
                                disabled={!created.length}
                                className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm flex items-center gap-2 dark:text-slate-200 disabled:opacity-50"
                            >
                                <Download className="w-4 h-4" /> Download list
                            </button>
                            <button
                                onClick={async () => {
                                    if (!(await printSlips(churchName, created)))
                                        toast.error('Pop-up blocked', 'Allow pop-ups to print slips.');
                                }}
                                disabled={!created.length}
                                className="px-4 py-2.5 rounded-xl text-white text-sm flex items-center gap-2 disabled:opacity-50"
                                style={{ background: 'linear-gradient(135deg, #1e3a8a, #3b82f6)' }}
                            >
                                <Printer className="w-4 h-4" /> Print slips
                            </button>
                            <button
                                onClick={onClose}
                                className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm dark:text-slate-200"
                            >
                                Done
                            </button>
                        </>
                    ) : (
                        <>
                            <button
                                onClick={onClose}
                                className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm dark:text-slate-200"
                            >
                                Cancel
                            </button>
                            {preview && preview.summary.ok > 0 ? (
                                <button
                                    onClick={() => submit(false)}
                                    disabled={busy}
                                    className="px-5 py-2.5 rounded-xl text-white text-sm font-semibold flex items-center gap-2 disabled:opacity-60"
                                    style={{ background: 'linear-gradient(135deg, #1e3a8a, #3b82f6)' }}
                                >
                                    {busy && <Loader2 className="w-4 h-4 animate-spin" />} Register {preview.summary.ok}
                                </button>
                            ) : (
                                <button
                                    onClick={() => submit(true)}
                                    disabled={busy || filled.length === 0 || incomplete}
                                    className="px-5 py-2.5 rounded-xl text-white text-sm font-semibold flex items-center gap-2 disabled:opacity-60"
                                    style={{ background: 'linear-gradient(135deg, #1e3a8a, #3b82f6)' }}
                                >
                                    {busy && <Loader2 className="w-4 h-4 animate-spin" />} Check {filled.length || ''}{' '}
                                    {filled.length === 1 ? 'member' : 'members'}
                                </button>
                            )}
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}
