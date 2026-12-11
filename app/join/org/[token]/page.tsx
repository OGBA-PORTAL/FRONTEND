'use client';

import { use, useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import AuthCard, { authButton, authField } from '@/components/AuthCard';
import { useAuth } from '@/context/AuthContext';
import api from '@/lib/api';

type ApiError = { response?: { data?: { message?: string; errors?: { message: string }[] } } };
const messageOf = (err: unknown, fallback: string) => {
    const r = (err as ApiError).response?.data;
    return r?.errors?.[0]?.message ?? r?.message ?? fallback;
};

/** Public page opened from an organisation's invite link: outsiders sign up, RAs sign in and join. */
export default function JoinOrganisationPage({ params }: { params: Promise<{ token: string }> }) {
    const { token } = use(params);
    const { user, isAuthenticated } = useAuth();
    const [firstName, setFirst] = useState('');
    const [lastName, setLast] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);
    const [raNumber, setRaNumber] = useState<string | null>(null);
    const [joined, setJoined] = useState(false);

    const org = useQuery<string>({
        queryKey: ['org-invite', token],
        queryFn: async () => (await api.get(`/org-invites/${token}`)).data.data.organisationName,
        retry: false,
    });

    const register = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        setBusy(true);
        try {
            const res = await api.post(`/org-invites/${token}/register`, { firstName, lastName, password });
            setRaNumber(res.data.data.raNumber);
        } catch (err) {
            setError(messageOf(err, 'Sign-up failed. Please try again.'));
        } finally {
            setBusy(false);
        }
    };
    const join = async () => {
        setError(null);
        setBusy(true);
        try {
            await api.post(`/org-invites/${token}/join`);
            setJoined(true);
        } catch (err) {
            setError(messageOf(err, 'Could not join. Please try again.'));
        } finally {
            setBusy(false);
        }
    };

    if (org.isLoading)
        return (
            <AuthCard eyebrow="One moment" title="Checking link">
                <Loader2 className="mx-auto h-6 w-6 animate-spin text-braid" />
            </AuthCard>
        );
    if (org.isError)
        return (
            <AuthCard eyebrow="Invite link" title="Link not valid">
                <p className="text-sm leading-relaxed text-parade/65">
                    This link has expired or been turned off. Ask the organiser for a new one.
                </p>
            </AuthCard>
        );
    if (raNumber)
        return (
            <AuthCard
                eyebrow="Sign-up complete"
                title={
                    <>
                        You&apos;re <span className="text-braid">in.</span>
                    </>
                }
            >
                <div className="space-y-4 text-center">
                    <p className="text-sm leading-relaxed text-parade/65">
                        Write down your login number. You will need it, with your password, every time you sign in.
                    </p>
                    <div className="rounded-xl border-2 border-dashed border-braid bg-braid/10 py-5 font-label text-lg font-bold tracking-wider select-all">
                        {raNumber}
                    </div>
                    <Link href="/login" className={`${authButton} no-underline`}>
                        Sign in
                    </Link>
                </div>
            </AuthCard>
        );
    if (joined)
        return (
            <AuthCard
                eyebrow="Joined"
                title={
                    <>
                        You&apos;re <span className="text-braid">in.</span>
                    </>
                }
            >
                <div className="space-y-4 text-center">
                    <p className="text-sm leading-relaxed text-parade/65">
                        {org.data}&apos;s exams now show in your exam list.
                    </p>
                    <Link href="/dashboard/student/exams" className={`${authButton} no-underline`}>
                        Go to my exams
                    </Link>
                </div>
            </AuthCard>
        );

    // Signed in as an association member or another organisation's candidate: join with the account they have.
    if (isAuthenticated && user && user.role !== 'ORG_ADMIN')
        return (
            <AuthCard
                eyebrow={org.data ?? 'Invite'}
                title={
                    <>
                        Join <span className="text-braid">{org.data}.</span>
                    </>
                }
            >
                <div className="space-y-4">
                    {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
                    <p className="text-sm leading-relaxed text-parade/65">
                        You are signed in as {user.firstName} {user.lastName}. Join to see this organisation&apos;s
                        exams alongside your own.
                    </p>
                    <button onClick={join} disabled={busy} className={authButton}>
                        {busy && <Loader2 className="h-5 w-5 animate-spin" />} Join as {user.firstName}
                    </button>
                </div>
            </AuthCard>
        );

    return (
        <AuthCard
            eyebrow={org.data ?? 'Invite'}
            title={
                <>
                    Take the <span className="text-braid">exam.</span>
                </>
            }
        >
            <form onSubmit={register} className="space-y-4">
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
                    {busy && <Loader2 className="h-5 w-5 animate-spin" />} Create my account
                </button>
                <p className="text-center text-xs text-parade/50">
                    Already a Royal Ambassador?{' '}
                    <Link href="/login" className="font-semibold underline">
                        Sign in
                    </Link>
                    , then open this link again to join.
                </p>
            </form>
        </AuthCard>
    );
}
