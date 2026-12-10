'use client';

import { useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Download, FileSpreadsheet, Loader2 } from 'lucide-react';
import * as XLSX from 'xlsx';
import api from '@/lib/api';
import { useToast } from '@/context/ToastContext';
import { ChurchDuesRow, matchAmounts } from '@/lib/dues';

interface Church {
    id: string;
    name: string;
}
const input =
    'px-3 py-2 rounded-lg text-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 dark:text-slate-100';

/**
 * One amount per church. Starts from last year's amounts so only the changes need typing; a church left blank has no
 * amount yet and owes nothing until the admin sets one. Used when setting up a year.
 */
export default function DuesAmounts({
    previousYearId,
    value,
    onChange,
}: {
    previousYearId?: string;
    value: Record<string, string>;
    onChange: (v: Record<string, string>) => void;
}) {
    const toast = useToast();
    const fileRef = useRef<HTMLInputElement>(null);
    const [prefilled, setPrefilled] = useState(false);
    const churches = useQuery<Church[]>({
        queryKey: ['churches-list'],
        queryFn: async () => (await api.get('/churches')).data.data.churches,
    });
    const previous = useQuery<ChurchDuesRow[]>({
        queryKey: ['dues', previousYearId, 'amounts'],
        queryFn: async () => (await api.get(`/dues/${previousYearId}`)).data.data.churches,
        enabled: !!previousYearId,
    });
    const list = [...(churches.data ?? [])].sort((a, b) => a.name.localeCompare(b.name));
    const last = Object.fromEntries(
        (previous.data ?? []).filter((r) => r.amountDue !== null).map((r) => [r.churchId, String(r.amountDue)]),
    );
    const filled = list.filter((c) => value[c.id] !== undefined && value[c.id] !== '').length;

    const useLastYear = () => {
        onChange({ ...last, ...value });
        setPrefilled(true);
    };
    const template = () => {
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(
            wb,
            XLSX.utils.aoa_to_sheet([
                ['Church', 'Amount'],
                ...list.map((c) => [c.name, value[c.id] ?? last[c.id] ?? '']),
            ]),
            'Dues',
        );
        XLSX.writeFile(wb, 'church-dues-amounts.xlsx');
    };
    const upload = async (file: File) => {
        try {
            const wb = XLSX.read(await file.arrayBuffer());
            const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(wb.Sheets[wb.SheetNames[0]], { defval: '' });
            const { amounts, unmatched } = matchAmounts(rows, list);
            onChange({ ...value, ...amounts });
            const n = Object.keys(amounts).length;
            if (unmatched.length > 0)
                toast.error(
                    `${n} amounts loaded, ${unmatched.length} not matched`,
                    `Check the spelling of: ${unmatched.slice(0, 4).join(', ')}${unmatched.length > 4 ? '…' : ''}`,
                );
            else toast.success('Amounts loaded', `${n} churches filled from the sheet.`);
        } catch {
            toast.error('Could not read file', 'Upload an .xlsx or .csv file with the columns Church and Amount.');
        }
    };

    if (churches.isLoading) return <Loader2 className="w-5 h-5 animate-spin text-slate-400" aria-hidden />;
    return (
        <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
                <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-sm flex items-center gap-2 dark:text-slate-200"
                >
                    <FileSpreadsheet className="w-4 h-4" aria-hidden /> Import Excel / CSV
                </button>
                <button type="button" onClick={template} className="text-sm text-blue-600 flex items-center gap-1">
                    <Download className="w-4 h-4" aria-hidden /> Download sheet
                </button>
                {previousYearId && Object.keys(last).length > 0 && !prefilled && (
                    <button type="button" onClick={useLastYear} className="text-sm text-blue-600">
                        Start from last year&apos;s amounts
                    </button>
                )}
                <span className="text-xs text-slate-500 ml-auto">
                    {filled} of {list.length} churches have an amount
                </span>
                <input
                    ref={fileRef}
                    type="file"
                    accept=".xlsx,.xls,.csv"
                    className="hidden"
                    onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) upload(f);
                        e.target.value = '';
                    }}
                />
            </div>
            <div className="max-h-80 overflow-y-auto rounded-xl border border-slate-100 dark:border-slate-800">
                <table className="w-full text-sm">
                    <tbody>
                        {list.map((c) => (
                            <tr key={c.id} className="border-b border-slate-50 dark:border-slate-800/60 last:border-0">
                                <td className="py-1.5 px-3 dark:text-slate-200">{c.name}</td>
                                <td className="py-1.5 px-3 w-44">
                                    <input
                                        type="number"
                                        min="0"
                                        aria-label={`${c.name} amount`}
                                        placeholder="Not set"
                                        value={value[c.id] ?? ''}
                                        onChange={(e) => onChange({ ...value, [c.id]: e.target.value })}
                                        className={`${input} w-full`}
                                    />
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            <p className="text-xs text-slate-500">
                A church with no amount owes nothing yet. You can set it later from the year&apos;s list.
            </p>
        </div>
    );
}
