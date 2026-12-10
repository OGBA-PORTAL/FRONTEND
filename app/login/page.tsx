'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AlertCircle, ArrowLeft, Eye, EyeOff, Loader2 } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import '@/components/landing/fonts';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { apiMessage } from '@/lib/errors';
import logo from '../assets/ralogo.png';
import hall from '../assets/background.png';

const loginSchema = z.object({
    raNumber: z.string().min(1, 'Enter your RA number'),
    password: z.string().min(1, 'Enter your password'),
});

type LoginFormData = z.infer<typeof loginSchema>;

const EASE = [0.76, 0, 0.24, 1] as const;
const LINES = ['Welcome back,', 'Ambassador.'];

const input =
    'w-full h-14 px-5 rounded-xl bg-white border text-parade font-body font-medium placeholder:font-normal placeholder:text-parade/35 outline-none transition-[border-color,box-shadow] duration-200';
const ok = 'border-parade/15 hover:border-parade/30 focus:border-parade focus:ring-4 focus:ring-parade/10';
const bad = 'border-red-400 focus:border-red-500 focus:ring-4 focus:ring-red-500/10';

export default function LoginPage() {
    const [showPassword, setShowPassword] = useState(false);
    const [apiError, setApiError] = useState<string | null>(null);
    const { login } = useAuth();
    const toast = useToast();

    const {
        register,
        handleSubmit,
        formState: { errors, isSubmitting },
    } = useForm<LoginFormData>({ resolver: zodResolver(loginSchema) });

    const onSubmit = async (data: LoginFormData) => {
        setApiError(null);
        try {
            await login(data.raNumber, data.password);
        } catch (err: unknown) {
            const msg = apiMessage(err, 'Login failed. Please check your credentials.');
            setApiError(msg);
            toast.error('Login Failed', msg);
        }
    };

    return (
        <div className="font-body min-h-[100svh] w-full flex bg-chalk text-parade">
            {/* Left: the uniform, the hall, and the staircase of ranks */}
            <aside className="hidden lg:flex lg:w-[52%] relative isolate overflow-hidden bg-ink text-white flex-col justify-between p-12 xl:p-16">
                <div className="absolute inset-0 -z-10">
                    <motion.div
                        initial={{ scale: 1.15 }}
                        animate={{ scale: 1.02 }}
                        transition={{ duration: 2.4, ease: [0.16, 1, 0.3, 1] }}
                        className="absolute inset-0"
                    >
                        <Image
                            src={hall}
                            alt=""
                            fill
                            priority
                            sizes="52vw"
                            className="object-cover grayscale contrast-110"
                        />
                    </motion.div>
                    <div className="absolute inset-0 bg-parade mix-blend-multiply opacity-80" />
                    <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/55 to-ink/30" />
                </div>

                <div className="flex items-center justify-between">
                    <Link
                        href="/"
                        className="group inline-flex items-center gap-2 rounded-full border border-white/20 hover:border-white/50 bg-white/5 backdrop-blur-sm px-5 py-2.5 text-sm font-semibold transition-colors"
                    >
                        <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-1" aria-hidden />
                        Back to website
                    </Link>
                    <span className="relative w-12 h-12 rounded-full overflow-hidden ring-1 ring-braid/60">
                        <Image src={logo} alt="Royal Ambassadors" fill sizes="48px" className="object-cover" />
                    </span>
                </div>

                <div>
                    <motion.p
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.3, duration: 0.8, ease: EASE }}
                        className="font-label text-[11px] uppercase tracking-[0.3em] text-braid-bright flex items-center gap-3"
                    >
                        <span className="h-px w-8 bg-braid-bright/70" aria-hidden />
                        Member portal
                    </motion.p>
                    <h1 className="mt-5 font-display font-black uppercase text-[clamp(3.4rem,6.6vw,6.6rem)] leading-[0.88]">
                        {LINES.map((l, i) => (
                            <span key={l} className="block overflow-hidden pb-[0.05em] -mb-[0.05em]">
                                <motion.span
                                    initial={{ y: '115%' }}
                                    animate={{ y: 0 }}
                                    transition={{ delay: 0.35 + i * 0.12, duration: 1.1, ease: EASE }}
                                    className={`block ${i === 1 ? 'text-braid-bright' : ''}`}
                                >
                                    {l}
                                </motion.span>
                            </span>
                        ))}
                    </h1>
                    <motion.p
                        initial={{ opacity: 0, y: 16 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.8, duration: 0.8, ease: EASE }}
                        className="mt-6 max-w-md text-lg text-white/70 leading-relaxed"
                    >
                        Sit your rank exams, follow your results and join programmes, all in one place.
                    </motion.p>

                    {/* ten ranks, rising */}
                    <div className="mt-10 flex items-end gap-1.5 h-16" aria-hidden>
                        {Array.from({ length: 10 }).map((_, i) => (
                            <motion.span
                                key={i}
                                initial={{ height: 0 }}
                                animate={{ height: `${24 + i * 8}%` }}
                                transition={{ delay: 1 + i * 0.07, duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
                                className="w-6 rounded-t-md bg-gradient-to-b from-braid-bright to-braid"
                            />
                        ))}
                    </div>
                </div>
            </aside>

            {/* Right: sign in */}
            <main className="flex-1 relative flex items-center justify-center px-6 py-16 sm:px-12">
                <Link
                    href="/"
                    className="lg:hidden absolute top-5 left-5 inline-flex items-center gap-2 rounded-full bg-white border border-parade/10 px-4 py-2 text-sm font-semibold"
                >
                    <ArrowLeft className="w-4 h-4" aria-hidden /> Home
                </Link>

                <motion.div
                    initial={{ opacity: 0, y: 24 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.8, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
                    className="w-full max-w-[26rem]"
                >
                    <div className="lg:hidden flex justify-center mb-8">
                        <span className="relative w-20 h-20 rounded-full overflow-hidden ring-2 ring-braid shadow-xl">
                            <Image src={logo} alt="Royal Ambassadors" fill sizes="80px" className="object-cover" />
                        </span>
                    </div>

                    <p className="font-label text-[11px] uppercase tracking-[0.28em] text-braid">Sign in</p>
                    <h2 className="mt-3 font-display font-black uppercase text-5xl leading-[0.92]">Report for duty</h2>
                    <p className="mt-3 text-parade/65">Use your RA number and password to continue.</p>

                    <AnimatePresence>
                        {apiError && (
                            <motion.div
                                role="alert"
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: 'auto' }}
                                exit={{ opacity: 0, height: 0 }}
                                className="overflow-hidden"
                            >
                                <div className="mt-6 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700">
                                    <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" aria-hidden />
                                    <p>{apiError}</p>
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>

                    <form onSubmit={handleSubmit(onSubmit)} className="mt-8 space-y-5" noValidate>
                        <div>
                            <label
                                htmlFor="raNumber"
                                className="font-label text-[11px] uppercase tracking-[0.22em] text-parade/60"
                            >
                                RA number
                            </label>
                            <input
                                id="raNumber"
                                type="text"
                                autoComplete="username"
                                autoCapitalize="characters"
                                spellCheck={false}
                                aria-invalid={!!errors.raNumber}
                                aria-describedby={errors.raNumber ? 'raNumber-err' : undefined}
                                {...register('raNumber')}
                                placeholder="RA/OGBA/GBC/2026/0001"
                                className={`${input} mt-2 ${errors.raNumber ? bad : ok}`}
                            />
                            {errors.raNumber && (
                                <p id="raNumber-err" className="mt-1.5 text-sm text-red-600 font-medium">
                                    {errors.raNumber.message}
                                </p>
                            )}
                        </div>

                        <div>
                            <label
                                htmlFor="password"
                                className="font-label text-[11px] uppercase tracking-[0.22em] text-parade/60"
                            >
                                Password
                            </label>
                            <div className="relative mt-2">
                                <input
                                    id="password"
                                    type={showPassword ? 'text' : 'password'}
                                    autoComplete="current-password"
                                    aria-invalid={!!errors.password}
                                    aria-describedby={errors.password ? 'password-err' : undefined}
                                    {...register('password')}
                                    placeholder="Enter your password"
                                    className={`${input} pr-14 ${errors.password ? bad : ok}`}
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="absolute right-2 top-1/2 -translate-y-1/2 p-2.5 rounded-lg text-parade/45 hover:text-parade hover:bg-parade/5 transition-colors"
                                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                                >
                                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                                </button>
                            </div>
                            {errors.password && (
                                <p id="password-err" className="mt-1.5 text-sm text-red-600 font-medium">
                                    {errors.password.message}
                                </p>
                            )}
                        </div>

                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="group relative w-full h-14 mt-2 overflow-hidden rounded-xl bg-parade text-white font-bold disabled:opacity-70 disabled:pointer-events-none"
                        >
                            <span className="absolute inset-0 bg-braid translate-y-full group-hover:translate-y-0 transition-transform duration-500 ease-out" />
                            <span className="relative flex items-center justify-center gap-2 group-hover:text-ink transition-colors duration-300">
                                {isSubmitting ? (
                                    <>
                                        <Loader2 className="w-5 h-5 animate-spin" aria-hidden />
                                        Signing in…
                                    </>
                                ) : (
                                    <>
                                        Sign in
                                        <span
                                            className="transition-transform duration-300 group-hover:translate-x-1"
                                            aria-hidden
                                        >
                                            →
                                        </span>
                                    </>
                                )}
                            </span>
                        </button>
                    </form>

                    <p className="mt-10 text-sm text-parade/60">
                        Not registered yet? Your church admin registers new members.{' '}
                        <Link
                            href="/#contact"
                            className="font-bold text-parade underline underline-offset-4 decoration-braid decoration-2 hover:decoration-parade"
                        >
                            Contact the association
                        </Link>
                    </p>
                </motion.div>
            </main>
        </div>
    );
}
