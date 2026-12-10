'use client';

import { use, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { CheckCircle, Loader2, UserPlus } from 'lucide-react';
import api from '@/lib/api';

type ApiError = { response?: { status?: number; data?: { message?: string; errors?: { message: string }[] } } };

/** Public page opened from a church's invite link. */
export default function JoinPage({ params }: { params: Promise<{ token: string }> }) {
    const { token } = use(params);
    const [firstName, setFirst] = useState('');
    const [lastName, setLast] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);
    const [raNumber, setRaNumber] = useState<string | null>(null);

    const church = useQuery<string>({
        queryKey: ['invite', token],
        queryFn: async () => (await api.get(`/invites/${token}`)).data.data.churchName,
        retry: false,
    });

    const submit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        setBusy(true);
        try {
            const res = await api.post(`/invites/${token}/register`, { firstName, lastName, password });
            setRaNumber(res.data.data.raNumber);
        } catch (err: unknown) {
            const r = (err as ApiError).response?.data;
            setError(r?.errors?.[0]?.message ?? r?.message ?? 'Registration failed. Please try again.');
        } finally {
            setBusy(false);
        }
    };

    const field =
        'w-full px-4 py-3 border-2 border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-500';
    const shell = (children: React.ReactNode) => (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
            <div className="w-full max-w-md bg-white rounded-3xl shadow-xl p-8">{children}</div>
        </div>
    );

    if (church.isLoading) return shell(<Loader2 className="w-6 h-6 animate-spin mx-auto text-slate-400" />);
    if (church.isError)
        return shell(
            <div className="text-center">
                <h1 className="text-xl font-bold text-slate-800 mb-2">Link not valid</h1>
                <p className="text-sm text-slate-500">
                    This registration link has expired or been turned off. Ask your church admin for a new one.
                </p>
            </div>,
        );
    if (raNumber)
        return shell(
            <div className="text-center space-y-4">
                <CheckCircle className="w-12 h-12 text-emerald-500 mx-auto" />
                <h1 className="text-xl font-bold text-slate-800">You&apos;re registered</h1>
                <p className="text-sm text-slate-500">
                    Write down your RA number. You can sign in once your church admin approves you.
                </p>
                <div className="py-4 rounded-xl bg-slate-100 font-mono font-bold text-slate-800 select-all">
                    {raNumber}
                </div>
            </div>,
        );

    return shell(
        <form onSubmit={submit} className="space-y-4">
            <div className="flex items-center gap-3 mb-2">
                <div className="w-12 h-12 rounded-2xl bg-blue-600 flex items-center justify-center">
                    <UserPlus className="w-6 h-6 text-white" />
                </div>
                <div>
                    <h1 className="text-xl font-bold text-slate-800">Join the portal</h1>
                    <p className="text-sm text-slate-500">{church.data}</p>
                </div>
            </div>
            {error && <p className="text-sm text-red-600 bg-red-50 rounded-xl p-3">{error}</p>}
            <input
                className={field}
                placeholder="First name"
                value={firstName}
                onChange={(e) => setFirst(e.target.value)}
                required
            />
            <input
                className={field}
                placeholder="Last name"
                value={lastName}
                onChange={(e) => setLast(e.target.value)}
                required
            />
            <input
                className={field}
                type="password"
                autoComplete="new-password"
                placeholder="Choose a password (min. 6 characters)"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
            />
            <button
                disabled={busy}
                className="w-full py-3.5 rounded-xl text-white font-semibold flex items-center justify-center gap-2 disabled:opacity-60"
                style={{ background: 'linear-gradient(135deg, #1e3a8a, #3b82f6)' }}
            >
                {busy && <Loader2 className="w-5 h-5 animate-spin" />} Register
            </button>
            <p className="text-xs text-slate-400 text-center">
                Your church admin will approve your registration. We only store your name and church.
            </p>
        </form>,
    );
}
