'use client';

import { use, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import AuthCard, { authButton, authField } from '@/components/AuthCard';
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

    if (church.isLoading)
        return (
            <AuthCard eyebrow="One moment" title="Checking link">
                <Loader2 className="mx-auto h-6 w-6 animate-spin text-braid" />
            </AuthCard>
        );
    if (church.isError)
        return (
            <AuthCard eyebrow="Registration link" title="Link not valid">
                <p className="text-sm leading-relaxed text-parade/65">
                    This registration link has expired or been turned off. Ask your church admin for a new one.
                </p>
            </AuthCard>
        );
    if (raNumber)
        return (
            <AuthCard
                eyebrow="Registration complete"
                title={
                    <>
                        You&apos;re <span className="text-braid">in.</span>
                    </>
                }
            >
                <div className="space-y-4 text-center">
                    <p className="text-sm leading-relaxed text-parade/65">
                        Write down your RA number. You can sign in once your church admin approves you.
                    </p>
                    <div className="rounded-xl border-2 border-dashed border-braid bg-braid/10 py-5 font-label text-lg font-bold tracking-wider select-all">
                        {raNumber}
                    </div>
                </div>
            </AuthCard>
        );

    return (
        <AuthCard
            eyebrow={church.data ?? 'Royal Ambassadors'}
            title={
                <>
                    Join the <span className="text-braid">portal.</span>
                </>
            }
        >
            <form onSubmit={submit} className="space-y-4">
                {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
                <div className="grid grid-cols-2 gap-3">
                    <input
                        className={authField}
                        placeholder="First name"
                        value={firstName}
                        onChange={(e) => setFirst(e.target.value)}
                        required
                    />
                    <input
                        className={authField}
                        placeholder="Last name"
                        value={lastName}
                        onChange={(e) => setLast(e.target.value)}
                        required
                    />
                </div>
                <input
                    className={authField}
                    type="password"
                    autoComplete="new-password"
                    placeholder="Choose a password (min. 6 characters)"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    minLength={6}
                />
                <button disabled={busy} className={authButton}>
                    {busy && <Loader2 className="h-5 w-5 animate-spin" />} Register
                </button>
                <p className="text-center text-xs text-parade/50">
                    Your church admin will approve your registration. We only store your name and church.
                </p>
            </form>
        </AuthCard>
    );
}
