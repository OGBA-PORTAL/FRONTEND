'use client';

import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import AuthCard, { authButton, authField } from '@/components/AuthCard';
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

    return (
        <AuthCard
            eyebrow="You signed in with a temporary password"
            title={
                <>
                    Choose your <span className="text-braid">password.</span>
                </>
            }
        >
            <form onSubmit={submit} className="space-y-4">
                {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
                <input
                    className={authField}
                    type="password"
                    autoComplete="current-password"
                    placeholder="Temporary password"
                    value={current}
                    onChange={(e) => setCurrent(e.target.value)}
                    required
                />
                <input
                    className={authField}
                    type="password"
                    autoComplete="new-password"
                    placeholder="New password (min. 6 characters)"
                    value={next}
                    onChange={(e) => setNext(e.target.value)}
                    required
                    minLength={6}
                />
                <input
                    className={authField}
                    type="password"
                    autoComplete="new-password"
                    placeholder="Confirm new password"
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                    required
                />
                <button disabled={busy} className={authButton}>
                    {busy && <Loader2 className="h-5 w-5 animate-spin" />} Save and continue
                </button>
                <button
                    type="button"
                    onClick={() => logout()}
                    className="w-full text-sm font-semibold text-parade/55 hover:underline"
                >
                    Sign out
                </button>
            </form>
        </AuthCard>
    );
}
