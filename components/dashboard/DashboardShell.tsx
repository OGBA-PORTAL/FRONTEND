'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion } from 'motion/react';
import { ChevronDown, Home, LogOut, Menu, PanelLeftClose, PanelLeftOpen, Settings, UserCircle, X } from 'lucide-react';
import '@/components/landing/fonts';
import { useAuth } from '@/context/AuthContext';
import { ThemeToggle } from '@/components/ThemeToggle';
import { NotificationsMenu } from '@/components/NotificationsMenu';
import PaymentBanner from '@/components/PaymentBanner';
import logo from '@/app/assets/ralogo.png';

export interface NavItem {
    href: string;
    label: string;
    icon: React.ElementType;
    exact?: boolean;
}
export interface NavSection {
    title?: string;
    items: NavItem[];
}

interface Props {
    /** Shown under the portal name, e.g. "Admin console". */
    portal: string;
    /** First crumb in the top bar. */
    crumb: string;
    sections: NavSection[];
    profileHref: string;
    settingsHref?: string;
    /** Show the payment-received banner above the page. */
    paymentBanner?: boolean;
    children: React.ReactNode;
}

export default function DashboardShell({
    portal,
    crumb,
    sections,
    profileHref,
    settingsHref,
    paymentBanner,
    children,
}: Props) {
    const { user, logout } = useAuth();
    const pathname = usePathname();
    const [mobileOpen, setMobileOpen] = useState(false);
    const [collapsed, setCollapsed] = useState(false);
    const [menuOpen, setMenuOpen] = useState(false);
    const [touch, setTouch] = useState<{ start: number | null; end: number | null }>({ start: null, end: null });

    const isActive = (href: string, exact?: boolean) => (exact ? pathname === href : pathname.startsWith(href));
    const all = sections.flatMap((s) => s.items);
    // The longest matching href wins, so "/exams" doesn't light up while on "/exams/new" siblings.
    const current = [...all].sort((a, b) => b.href.length - a.href.length).find((n) => isActive(n.href, n.exact));
    const initials = `${user?.firstName?.[0] ?? ''}${user?.lastName?.[0] ?? ''}`.toUpperCase();
    const fullName = `${user?.firstName ?? ''} ${user?.lastName ?? ''}`.trim();
    const church = user?.churches?.name;
    const rank = user?.ranks;
    const orgRole = user?.role === 'ORG_ADMIN' ? 'Organisation admin' : user?.role === 'EXTERNAL' ? 'Candidate' : null;
    const orgs = user?.organisations ?? [];

    const swipeEnd = () => {
        if (touch.start == null || touch.end == null) return;
        const d = touch.start - touch.end;
        if (d < -50 && !mobileOpen) setMobileOpen(true);
        if (d > 50 && mobileOpen) setMobileOpen(false);
    };

    const rowBase = `group relative flex items-center gap-3 rounded-lg text-sm transition-colors duration-200 ${
        collapsed ? 'lg:justify-center lg:px-0 lg:py-3 px-3 py-2.5' : 'px-3 py-2.5'
    }`;

    return (
        <div
            className="dash-theme font-body fixed inset-0 flex overflow-hidden bg-chalk dark:bg-[#050a1c] text-parade dark:text-slate-200"
            onTouchStart={(e) => setTouch({ start: e.targetTouches[0].clientX, end: null })}
            onTouchMove={(e) => setTouch((t) => ({ ...t, end: e.targetTouches[0].clientX }))}
            onTouchEnd={swipeEnd}
        >
            {mobileOpen && (
                <div
                    className="fixed inset-0 z-20 bg-ink/70 backdrop-blur-sm lg:hidden"
                    onClick={() => setMobileOpen(false)}
                    aria-hidden
                />
            )}

            {/* Sidebar */}
            <aside
                className={`fixed inset-y-0 left-0 z-30 flex w-72 flex-col bg-ink text-white transition-[transform,width] duration-500 ease-[cubic-bezier(0.76,0,0.24,1)] lg:relative lg:translate-x-0 ${
                    mobileOpen ? 'translate-x-0' : '-translate-x-full'
                } ${collapsed ? 'lg:w-[76px]' : 'lg:w-72'}`}
            >
                <div className="flex items-center gap-3 px-4 h-[72px] shrink-0 border-b border-white/10">
                    <span className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full ring-1 ring-braid/70">
                        <Image src={logo} alt="Royal Ambassadors" fill sizes="40px" className="object-cover" />
                    </span>
                    {!collapsed && (
                        <div className="min-w-0 flex-1 leading-none">
                            <p className="font-display text-xl font-extrabold uppercase tracking-wide">
                                RA <span className="text-braid-bright">OGBA</span>
                            </p>
                            <p className="mt-1 font-label text-[10px] uppercase tracking-[0.22em] text-white/45">
                                {portal}
                            </p>
                        </div>
                    )}
                    <button
                        onClick={() => setCollapsed(!collapsed)}
                        className="hidden lg:flex h-8 w-8 items-center justify-center rounded-lg text-white/40 hover:bg-white/10 hover:text-white transition-colors"
                        aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                    >
                        {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
                    </button>
                    <button
                        onClick={() => setMobileOpen(false)}
                        className="lg:hidden ml-auto h-8 w-8 flex items-center justify-center rounded-lg text-white/60 hover:bg-white/10"
                        aria-label="Close menu"
                    >
                        <X className="h-4 w-4" />
                    </button>
                </div>

                {!collapsed && (
                    <div className="px-4 pt-5">
                        <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3">
                            <div className="flex items-center gap-3">
                                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-braid font-display text-lg font-extrabold text-ink">
                                    {initials || 'RA'}
                                </span>
                                <div className="min-w-0">
                                    <p className="truncate text-sm font-semibold">{fullName}</p>
                                    <p className="truncate font-label text-[10px] uppercase tracking-[0.12em] text-white/45">
                                        {user?.raNumber ?? user?.role?.replace(/_/g, ' ')}
                                    </p>
                                </div>
                            </div>
                            {(rank || church || orgRole) && (
                                <div className="mt-3 flex flex-wrap gap-1.5 border-t border-white/10 pt-3">
                                    {orgRole && (
                                        <span className="rounded-full bg-braid px-2.5 py-1 font-label text-[10px] font-bold uppercase tracking-wider text-ink">
                                            {orgRole}
                                        </span>
                                    )}
                                    {orgs.map((o) => (
                                        <span
                                            key={o.id}
                                            className="max-w-full truncate rounded-full bg-white/8 px-2.5 py-1 font-label text-[10px] uppercase tracking-wider text-white/70"
                                        >
                                            {o.name}
                                        </span>
                                    ))}
                                    {rank && (
                                        <span className="rounded-full bg-braid/15 px-2.5 py-1 font-label text-[10px] uppercase tracking-wider text-braid-bright">
                                            {rank.name}
                                        </span>
                                    )}
                                    {church && (
                                        <span className="max-w-full truncate rounded-full bg-white/8 px-2.5 py-1 font-label text-[10px] uppercase tracking-wider text-white/60">
                                            {church}
                                        </span>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                )}

                <nav className="mt-4 flex-1 space-y-5 overflow-y-auto px-3 pb-4 [scrollbar-width:thin] [scrollbar-color:rgba(255,255,255,0.15)_transparent]">
                    {sections.map((s, i) => (
                        <div key={s.title ?? i}>
                            {s.title && !collapsed && (
                                <p className="px-3 pb-2 font-label text-[10px] uppercase tracking-[0.26em] text-white/35">
                                    {s.title}
                                </p>
                            )}
                            <div className="space-y-0.5">
                                {s.items.map((item) => {
                                    const active = current?.href === item.href;
                                    return (
                                        <Link
                                            key={item.href}
                                            href={item.href}
                                            onClick={() => setMobileOpen(false)}
                                            title={collapsed ? item.label : undefined}
                                            aria-current={active ? 'page' : undefined}
                                            className={`${rowBase} ${
                                                active
                                                    ? 'text-white'
                                                    : 'text-white/55 hover:text-white hover:bg-white/5'
                                            }`}
                                        >
                                            {active && (
                                                <motion.span
                                                    layoutId="nav-active"
                                                    transition={{ type: 'spring', stiffness: 500, damping: 40 }}
                                                    className="absolute inset-0 rounded-lg bg-white/[0.08]"
                                                >
                                                    <span className="absolute left-0 top-2 bottom-2 w-[3px] rounded-full bg-braid-bright" />
                                                </motion.span>
                                            )}
                                            <item.icon
                                                className={`relative h-[18px] w-[18px] shrink-0 ${
                                                    active ? 'text-braid-bright' : ''
                                                }`}
                                            />
                                            {!collapsed && <span className="relative truncate">{item.label}</span>}
                                        </Link>
                                    );
                                })}
                            </div>
                        </div>
                    ))}
                </nav>

                <div className="shrink-0 space-y-0.5 border-t border-white/10 p-3">
                    <Link href="/" className={`${rowBase} text-white/55 hover:bg-white/5 hover:text-white`}>
                        <Home className="h-[18px] w-[18px] shrink-0" />
                        {!collapsed && <span>Homepage</span>}
                    </Link>
                    {settingsHref && (
                        <Link
                            href={settingsHref}
                            className={`${rowBase} text-white/55 hover:bg-white/5 hover:text-white`}
                        >
                            <Settings className="h-[18px] w-[18px] shrink-0" />
                            {!collapsed && <span>Settings</span>}
                        </Link>
                    )}
                    <button
                        onClick={logout}
                        className={`${rowBase} w-full text-white/55 hover:bg-red-500/15 hover:text-red-300`}
                    >
                        <LogOut className="h-[18px] w-[18px] shrink-0" />
                        {!collapsed && <span>Sign out</span>}
                    </button>
                </div>
            </aside>

            {/* Main */}
            <div className="flex min-w-0 flex-1 flex-col">
                <header className="relative z-40 flex h-[72px] shrink-0 items-center gap-3 border-b border-parade/10 dark:border-white/10 bg-chalk/85 dark:bg-[#050a1c]/85 px-4 backdrop-blur-md sm:px-8">
                    <button
                        onClick={() => setMobileOpen(true)}
                        className="lg:hidden flex h-10 w-10 items-center justify-center rounded-lg border border-parade/15 dark:border-white/15 bg-white dark:bg-white/5"
                        aria-label="Open menu"
                    >
                        <Menu className="h-5 w-5" />
                    </button>

                    <div className="min-w-0">
                        <p className="font-label text-[10px] uppercase tracking-[0.24em] text-parade/45 dark:text-white/40">
                            {crumb}
                        </p>
                        <h1 className="truncate font-display text-2xl font-extrabold uppercase leading-none tracking-wide">
                            {current?.label ?? 'Dashboard'}
                        </h1>
                    </div>

                    <div className="ml-auto flex items-center gap-2 sm:gap-3">
                        <ThemeToggle />
                        <NotificationsMenu />
                        <div className="relative">
                            <button
                                onClick={() => setMenuOpen(!menuOpen)}
                                className="flex items-center gap-2.5 rounded-lg py-1 pl-1 pr-2 hover:bg-parade/5 dark:hover:bg-white/5 transition-colors"
                                aria-expanded={menuOpen}
                            >
                                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-parade font-display text-base font-extrabold text-braid-bright">
                                    {initials || 'RA'}
                                </span>
                                <span className="hidden text-left sm:block leading-tight">
                                    <span className="block text-sm font-semibold">{fullName}</span>
                                    <span className="block font-label text-[10px] uppercase tracking-wider text-parade/45 dark:text-white/40">
                                        {user?.role?.replace(/_/g, ' ')}
                                    </span>
                                </span>
                                <ChevronDown className="h-3.5 w-3.5 opacity-40" />
                            </button>
                            {menuOpen && (
                                <>
                                    <div className="fixed inset-0 z-40" onClick={() => setMenuOpen(false)} />
                                    <div className="absolute right-0 top-full z-50 mt-2 w-56 overflow-hidden rounded-xl border border-parade/10 dark:border-white/10 bg-white dark:bg-[#0b1230] py-1.5 shadow-2xl shadow-ink/20">
                                        <div className="border-b border-parade/10 dark:border-white/10 px-4 py-2.5">
                                            <p className="font-label text-[10px] uppercase tracking-wider text-parade/45 dark:text-white/40">
                                                Signed in as
                                            </p>
                                            <p className="truncate text-sm font-semibold">{user?.raNumber}</p>
                                        </div>
                                        <Link
                                            href={profileHref}
                                            onClick={() => setMenuOpen(false)}
                                            className="flex items-center gap-2.5 px-4 py-2.5 text-sm hover:bg-parade/5 dark:hover:bg-white/5"
                                        >
                                            <UserCircle className="h-4 w-4 opacity-50" /> My profile
                                        </Link>
                                        <button
                                            onClick={() => {
                                                setMenuOpen(false);
                                                logout();
                                            }}
                                            className="flex w-full items-center gap-2.5 px-4 py-2.5 text-sm text-red-600 dark:text-red-400 hover:bg-red-500/10"
                                        >
                                            <LogOut className="h-4 w-4" /> Sign out
                                        </button>
                                    </div>
                                </>
                            )}
                        </div>
                    </div>
                </header>

                <main className="flex-1 overflow-y-auto px-4 py-6 sm:px-8 sm:py-8">
                    {paymentBanner && <PaymentBanner />}
                    {children}
                </main>
            </div>
        </div>
    );
}
