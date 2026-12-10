'use client';

import { useParams } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { Loader2, Printer } from 'lucide-react';
import ProtectedRoute from '@/components/ProtectedRoute';
import api from '@/lib/api';
import logo from '@/app/assets/ralogo.png';
import { Receipt } from '@/lib/payments';
import { money } from '@/lib/programmes';

const when = (d: string | null) =>
    d
        ? new Date(d).toLocaleString('en-GB', {
              day: 'numeric',
              month: 'long',
              year: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
          })
        : '';

function ReceiptView() {
    const { id } = useParams<{ id: string }>();
    const { data, isLoading, isError } = useQuery<Receipt>({
        queryKey: ['receipt', id],
        queryFn: async () => (await api.get(`/payments/${id}/receipt`)).data.data,
    });

    if (isLoading)
        return (
            <div className="flex justify-center mt-20">
                <Loader2 className="w-6 h-6 animate-spin text-slate-400" aria-hidden />
            </div>
        );
    if (isError || !data)
        return (
            <div className="max-w-md mx-auto mt-16 text-center">
                <p className="font-bold text-slate-800 dark:text-slate-100">Receipt not found</p>
                <p className="text-sm text-slate-500 mt-1">It may not be paid yet, or it belongs to someone else.</p>
                <Link href="/payment/receipts" className="inline-block mt-4 text-sm text-blue-600">
                    All receipts
                </Link>
            </div>
        );
    return (
        <div className="max-w-2xl mx-auto py-6">
            <div className="flex justify-between items-center mb-4 print:hidden">
                <Link href="/payment/receipts" className="text-sm text-blue-600">
                    ← All receipts
                </Link>
                <button
                    onClick={() => window.print()}
                    className="px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-bold flex items-center gap-2"
                >
                    <Printer className="w-4 h-4" aria-hidden /> Print or save as PDF
                </button>
            </div>
            <article className="bg-white text-slate-900 rounded-2xl border border-slate-200 p-8 print:border-0 print:p-0 print:rounded-none">
                <header className="flex items-center gap-4 pb-5 border-b-2 border-blue-900">
                    <Image src={logo} alt="" width={56} height={56} className="rounded-full" />
                    <div>
                        <p className="text-xs font-bold tracking-widest text-blue-900 uppercase">Payment receipt</p>
                        <h1 className="text-lg font-extrabold leading-tight">
                            Ogbomoso Goshen Baptist Association
                            <br />
                            Royal Ambassadors
                        </h1>
                    </div>
                </header>

                <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm mt-5">
                    <div>
                        <dt className="text-slate-500">Receipt no.</dt>
                        <dd className="font-mono font-bold">{data.receiptNo}</dd>
                    </div>
                    <div>
                        <dt className="text-slate-500">Paid on</dt>
                        <dd className="font-semibold">{when(data.paidAt)}</dd>
                    </div>
                    {data.paidBy && (
                        <div>
                            <dt className="text-slate-500">Paid by</dt>
                            <dd className="font-semibold">{data.paidBy}</dd>
                        </div>
                    )}
                    {data.church && (
                        <div>
                            <dt className="text-slate-500">Church</dt>
                            <dd className="font-semibold">{data.church}</dd>
                        </div>
                    )}
                </dl>

                <table className="w-full text-sm mt-6">
                    <thead>
                        <tr className="text-left text-xs uppercase tracking-wide text-slate-500 border-b border-slate-200">
                            <th className="py-2">{data.label}</th>
                            <th className="py-2 text-right">Amount</th>
                        </tr>
                    </thead>
                    <tbody>
                        {data.lines.map((l, i) => (
                            <tr key={i} className="border-b border-slate-100">
                                <td className="py-2 pr-4">{l.description}</td>
                                <td className="py-2 text-right whitespace-nowrap">{money(l.amount)}</td>
                            </tr>
                        ))}
                    </tbody>
                    <tfoot>
                        <tr>
                            <td className="pt-3 font-bold">Total paid</td>
                            <td className="pt-3 text-right text-lg font-extrabold">{money(data.amount)}</td>
                        </tr>
                    </tfoot>
                </table>

                <footer className="mt-8 pt-4 border-t border-slate-200 text-xs text-slate-500 space-y-0.5">
                    <p>Paid online, card or bank transfer, through Bachs.</p>
                    {data.chargeId && <p>Payment reference: {data.chargeId}</p>}
                    <p>This receipt was produced by the OGBA RA portal and needs no signature.</p>
                </footer>
            </article>
        </div>
    );
}

export default function ReceiptPage() {
    return (
        <ProtectedRoute>
            <ReceiptView />
        </ProtectedRoute>
    );
}
