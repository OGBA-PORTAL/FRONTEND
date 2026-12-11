'use client';

import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useTheme } from 'next-themes';
import { Eye, EyeOff, Loader2, Monitor, Moon, Sun } from 'lucide-react';
import api from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { apiMessage } from '@/lib/errors';

const profileSchema = z.object({
    firstName: z.string().trim().min(1, 'Required'),
    lastName: z.string().trim().min(1, 'Required'),
});
const passwordSchema = z
    .object({
        currentPassword: z.string().min(1, 'Required'),
        newPassword: z.string().min(6, 'At least 6 characters'),
        confirmPassword: z.string().min(1, 'Required'),
    })
    .refine((d) => d.newPassword === d.confirmPassword, {
        message: "Passwords don't match",
        path: ['confirmPassword'],
    });
type ProfileForm = z.infer<typeof profileSchema>;
type PasswordForm = z.infer<typeof passwordSchema>;

const label = 'mb-2 block font-label text-[11px] uppercase tracking-[0.18em] text-parade/60 dark:text-white/55';
const roleName: Record<string, string> = {
    SYSTEM_ADMIN: 'System admin',
    ASSOCIATION_OFFICER: 'Association officer',
    CHURCH_ADMIN: 'Church admin',
    RA: 'Royal Ambassador',
};

function Section({
    id,
    title,
    hint,
    children,
}: {
    id?: string;
    title: string;
    hint?: string;
    children: React.ReactNode;
}) {
    return (
        <section
            id={id}
            className="grid gap-6 border-t-2 border-parade pt-6 dark:border-white/70 lg:grid-cols-[14rem_1fr] lg:gap-10"
        >
            <div>
                <h3 className="font-display text-3xl font-black uppercase leading-none">{title}</h3>
                {hint && <p className="mt-2 text-sm text-parade/60 dark:text-white/50">{hint}</p>}
            </div>
            <div>{children}</div>
        </section>
    );
}

function PasswordField({
    id,
    text,
    error,
    inputProps,
}: {
    id: string;
    text: string;
    error?: string;
    inputProps: React.InputHTMLAttributes<HTMLInputElement>;
}) {
    const [show, setShow] = useState(false);
    return (
        <div>
            <label htmlFor={id} className={label}>
                {text}
            </label>
            <div className="relative">
                <input
                    id={id}
                    type={show ? 'text' : 'password'}
                    className="h-12 w-full pl-4 pr-12 text-sm"
                    {...inputProps}
                />
                <button
                    type="button"
                    onClick={() => setShow((v) => !v)}
                    aria-label={show ? 'Hide password' : 'Show password'}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-2 text-parade/50 hover:text-parade dark:text-white/50 dark:hover:text-white"
                >
                    {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
            </div>
            {error && <p className="mt-1.5 text-sm text-red-600">{error}</p>}
        </div>
    );
}

/** One profile screen for every role: who you are, your name, your password and how the portal looks. */
export default function ProfileView() {
    const { user, refreshUser } = useAuth();
    const toast = useToast();
    const { theme, setTheme } = useTheme();

    const profile = useForm<ProfileForm>({
        resolver: zodResolver(profileSchema),
        defaultValues: { firstName: user?.firstName ?? '', lastName: user?.lastName ?? '' },
    });
    const password = useForm<PasswordForm>({ resolver: zodResolver(passwordSchema) });

    const saveProfile = useMutation({
        mutationFn: (d: ProfileForm) => api.patch('/users/me', d),
        onSuccess: async () => {
            await refreshUser();
            profile.reset(profile.getValues());
            toast.success('Name saved', 'Your profile is updated.');
        },
        onError: (e) => toast.error('Could not save your name', apiMessage(e, 'Please try again.')),
    });
    const savePassword = useMutation({
        mutationFn: (d: PasswordForm) => api.patch('/users/me/password', d),
        onSuccess: (res) => {
            // A new password signs out older sessions; keep this one alive with the fresh token.
            if (res.data?.token) localStorage.setItem('token', res.data.token);
            password.reset();
            toast.success('Password changed', 'Use the new password next time you sign in.');
        },
        onError: (e) => toast.error('Could not change your password', apiMessage(e, 'Please try again.')),
    });

    const initials = `${user?.firstName?.[0] ?? ''}${user?.lastName?.[0] ?? ''}`.toUpperCase();
    const level = user?.ranks && 'level' in user.ranks ? (user.ranks as { level?: number }).level : undefined;
    const modes = [
        { id: 'light', name: 'Light', Icon: Sun },
        { id: 'dark', name: 'Dark', Icon: Moon },
        { id: 'system', name: 'Device', Icon: Monitor },
    ];

    return (
        <div className="mx-auto max-w-4xl space-y-10">
            {/* Identity */}
            <div className="relative overflow-hidden rounded-2xl bg-parade p-6 text-white sm:p-8">
                <div className="flex items-start gap-5">
                    <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-braid font-display text-3xl font-black text-ink sm:h-20 sm:w-20 sm:text-4xl">
                        {initials}
                    </span>
                    <div className="min-w-0 flex-1">
                        <p className="font-label text-[11px] uppercase tracking-[0.24em] text-braid">
                            {user?.role ? roleName[user.role] : 'Account'}
                        </p>
                        <h2 className="mt-1 font-display text-4xl font-black uppercase leading-[0.92] sm:text-6xl">
                            {user?.firstName} <span className="text-braid-bright">{user?.lastName}</span>
                        </h2>
                        <p className="mt-2 break-all font-label text-xs tracking-wide text-white/60">
                            {user?.raNumber}
                        </p>
                    </div>
                    {level != null && (
                        <span className="hidden font-display text-[6rem] font-black leading-[0.8] text-braid-bright sm:block">
                            {String(level).padStart(2, '0')}
                        </span>
                    )}
                </div>
                <dl className="mt-6 grid gap-4 border-t border-white/15 pt-5 sm:grid-cols-3">
                    {[
                        { k: 'Church', v: user?.churches?.name },
                        { k: 'Rank', v: user?.ranks?.name },
                        { k: 'Status', v: user?.status?.toLowerCase() },
                    ].map(
                        (r) =>
                            r.v && (
                                <div key={r.k}>
                                    <dt className="font-label text-[10px] uppercase tracking-[0.2em] text-white/50">
                                        {r.k}
                                    </dt>
                                    <dd className="mt-1 text-sm font-semibold capitalize">{r.v}</dd>
                                </div>
                            ),
                    )}
                </dl>
            </div>

            <Section title="Your name" hint="Shown on your results, receipts and certificates.">
                <form onSubmit={profile.handleSubmit((d) => saveProfile.mutate(d))} className="space-y-5">
                    <div className="grid gap-5 sm:grid-cols-2">
                        <div>
                            <label htmlFor="p-first" className={label}>
                                First name
                            </label>
                            <input
                                id="p-first"
                                className="h-12 w-full px-4 text-sm"
                                {...profile.register('firstName')}
                            />
                            {profile.formState.errors.firstName && (
                                <p className="mt-1.5 text-sm text-red-600">
                                    {profile.formState.errors.firstName.message}
                                </p>
                            )}
                        </div>
                        <div>
                            <label htmlFor="p-last" className={label}>
                                Last name
                            </label>
                            <input id="p-last" className="h-12 w-full px-4 text-sm" {...profile.register('lastName')} />
                            {profile.formState.errors.lastName && (
                                <p className="mt-1.5 text-sm text-red-600">
                                    {profile.formState.errors.lastName.message}
                                </p>
                            )}
                        </div>
                    </div>
                    <button
                        disabled={saveProfile.isPending || !profile.formState.isDirty}
                        className="inline-flex items-center gap-2 rounded-lg bg-parade px-6 py-3 text-sm font-bold text-white disabled:opacity-40 dark:bg-braid dark:text-ink"
                    >
                        {saveProfile.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                        Save name
                    </button>
                </form>
            </Section>

            <Section
                id="password"
                title="Password"
                hint="Pick something only you know. Changing it signs you out on other devices."
            >
                <form onSubmit={password.handleSubmit((d) => savePassword.mutate(d))} className="space-y-5">
                    <PasswordField
                        id="pw-current"
                        text="Current password"
                        error={password.formState.errors.currentPassword?.message}
                        inputProps={{ autoComplete: 'current-password', ...password.register('currentPassword') }}
                    />
                    <div className="grid gap-5 sm:grid-cols-2">
                        <PasswordField
                            id="pw-new"
                            text="New password"
                            error={password.formState.errors.newPassword?.message}
                            inputProps={{ autoComplete: 'new-password', ...password.register('newPassword') }}
                        />
                        <PasswordField
                            id="pw-confirm"
                            text="Confirm new password"
                            error={password.formState.errors.confirmPassword?.message}
                            inputProps={{ autoComplete: 'new-password', ...password.register('confirmPassword') }}
                        />
                    </div>
                    <button
                        disabled={savePassword.isPending}
                        className="inline-flex items-center gap-2 rounded-lg bg-parade px-6 py-3 text-sm font-bold text-white disabled:opacity-40 dark:bg-braid dark:text-ink"
                    >
                        {savePassword.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                        Change password
                    </button>
                </form>
            </Section>

            <Section title="Appearance" hint="How the portal looks on this device.">
                <div
                    role="radiogroup"
                    aria-label="Theme"
                    className="inline-flex gap-1 rounded-xl bg-parade/[0.06] p-1 dark:bg-white/[0.06]"
                >
                    {modes.map(({ id, name, Icon }) => (
                        <button
                            key={id}
                            role="radio"
                            aria-checked={theme === id}
                            onClick={() => setTheme(id)}
                            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-bold transition-colors ${
                                theme === id
                                    ? 'bg-parade text-white dark:bg-braid dark:text-ink'
                                    : 'text-parade/60 hover:text-parade dark:text-white/55 dark:hover:text-white'
                            }`}
                        >
                            <Icon className="h-4 w-4" />
                            {name}
                        </button>
                    ))}
                </div>
            </Section>
        </div>
    );
}
