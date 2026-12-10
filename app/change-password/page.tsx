'use client';

import { useState } from 'react';
import { Loader2, KeyRound } from 'lucide-react';
import api from '@/lib/api';
import { useAuth } from '@/context/AuthContext';

/** First sign-in with a temporary password: the member must choose their own before using the portal. */
export default function ChangePasswordPage() {
    const { logout } = useAuth();
    const [current, setCurrent] = useState('');
    const [next, setNext] = useState('');
    const [confirm, setConfirm] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);

    const submit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        if (next !== confirm) return setError("The new passwords don't match.");
        if (next === current) return setError('Choose a password different from the temporary one.');
        setBusy(true);
        try {
            const res = await api.patch('/users/me/password', { currentPassword: current, newPassword: next });
            if (res.data?.token) localStorage.setItem('token', res.data.token);
            window.location.href = '/dashboard'; // full reload so the session picks up the cleared flag
        } catch (err: unknown) {
            const r = (err as { response?: { data?: { message?: string; errors?: { message: string }[] } } }).response
                ?.data;
            setError(r?.errors?.[0]?.message ?? r?.message ?? 'Could not change the password.');
            setBusy(false);
        }
    };

    const field =
        'w-full px-4 py-3 border-2 border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-500';

    return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
            <form onSubmit={submit} className="w-full max-w-md bg-white rounded-3xl shadow-xl p-8 space-y-5">
                <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-blue-600 flex items-center justify-center">
                        <KeyRound className="w-6 h-6 text-white" />
                    </div>
                    <div>
                        <h1 className="text-xl font-bold text-slate-800">Choose your password</h1>
                        <p className="text-sm text-slate-500">You signed in with a temporary password.</p>
                    </div>
                </div>
                {error && <p className="text-sm text-red-600 bg-red-50 rounded-xl p-3">{error}</p>}
                <input
                    className={field}
                    type="password"
                    autoComplete="current-password"
                    placeholder="Temporary password"
                    value={current}
                    onChange={(e) => setCurrent(e.target.value)}
                    required
                />
                <input
                    className={field}
                    type="password"
                    autoComplete="new-password"
                    placeholder="New password"
                    value={next}
                    onChange={(e) => setNext(e.target.value)}
                    required
                    minLength={6}
                />
                <input
                    className={field}
                    type="password"
                    autoComplete="new-password"
                    placeholder="Confirm new password"
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                    required
                />
                <button
                    disabled={busy}
                    className="w-full py-3.5 rounded-xl text-white font-semibold flex items-center justify-center gap-2 disabled:opacity-60"
                    style={{ background: 'linear-gradient(135deg, #0b1b4a, #1f3a8a)' }}
                >
                    {busy && <Loader2 className="w-5 h-5 animate-spin" />} Save and continue
                </button>
                <button
                    type="button"
                    onClick={() => logout()}
                    className="w-full text-sm text-slate-500 hover:underline"
                >
                    Sign out
                </button>
            </form>
        </div>
    );
}
