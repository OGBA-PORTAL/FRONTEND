'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from 'motion/react';
import logo from '@/app/assets/ralogo.png';
import { goTo } from './LenisProvider';
import { EASE } from './ui';

const links = [
    { id: 'vision', label: 'Vision' },
    { id: 'programs', label: 'Programmes' },
    { id: 'ranks', label: 'Ranks' },
    { id: 'officers', label: 'Leadership' },
    { id: 'heritage', label: 'Heritage' },
    { id: 'contact', label: 'Contact' },
];

export const Navbar = () => {
    const [open, setOpen] = useState(false);
    const [hidden, setHidden] = useState(false);
    const [solid, setSolid] = useState(false);
    const [active, setActive] = useState('');
    const { scrollY } = useScroll();

    useMotionValueEvent(scrollY, 'change', (y) => {
        const prev = scrollY.getPrevious() ?? 0;
        setSolid(y > 40);
        setHidden(y > 240 && y > prev && !open);
    });

    useEffect(() => {
        const io = new IntersectionObserver(
            (entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id)),
            { rootMargin: '-45% 0px -50% 0px' },
        );
        links.forEach((l) => {
            const el = document.getElementById(l.id);
            if (el) io.observe(el);
        });
        return () => io.disconnect();
    }, []);

    useEffect(() => {
        document.documentElement.style.overflow = open ? 'hidden' : '';
        return () => {
            document.documentElement.style.overflow = '';
        };
    }, [open]);

    const go = (id: string) => {
        setOpen(false);
        setTimeout(() => goTo(id), open ? 350 : 0);
    };

    return (
        <>
            <motion.header
                animate={{ y: hidden ? '-180%' : 0 }}
                transition={{ duration: 0.5, ease: EASE }}
                className="fixed top-4 inset-x-0 z-50 px-4"
            >
                <div
                    className={`mx-auto max-w-6xl flex items-center justify-between gap-4 rounded-full pl-3 pr-2 py-2 border transition-all duration-500 ${
                        solid
                            ? 'bg-ink/75 backdrop-blur-xl border-white/10 shadow-[0_10px_40px_-12px_rgba(0,0,0,0.6)]'
                            : 'bg-transparent border-transparent'
                    }`}
                >
                    <button
                        onClick={() => go('top')}
                        className="flex items-center gap-3 group"
                        aria-label="Back to top"
                    >
                        <span className="relative w-10 h-10 rounded-full overflow-hidden ring-1 ring-braid/60 group-hover:ring-braid-bright transition">
                            <Image src={logo} alt="" fill sizes="40px" className="object-cover" />
                        </span>
                        <span className="font-display font-extrabold text-xl tracking-wide text-white uppercase leading-none">
                            RA <span className="text-braid-bright">OGBA</span>
                        </span>
                    </button>

                    <nav className="hidden lg:flex items-center gap-1" aria-label="Sections">
                        {links.map((l) => (
                            <button
                                key={l.id}
                                onClick={() => go(l.id)}
                                className="relative px-4 py-2 text-sm font-body font-medium text-white/75 hover:text-white transition-colors"
                            >
                                {active === l.id && (
                                    <motion.span
                                        layoutId="nav-active"
                                        className="absolute inset-0 rounded-full bg-white/10 border border-white/10"
                                        transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                                    />
                                )}
                                <span className="relative">{l.label}</span>
                            </button>
                        ))}
                    </nav>

                    <div className="flex items-center gap-2">
                        <Link
                            href="/login"
                            className="group relative overflow-hidden rounded-full bg-braid text-ink px-5 py-2.5 text-sm font-body font-bold"
                        >
                            <span className="absolute inset-0 bg-braid-bright translate-y-full group-hover:translate-y-0 transition-transform duration-500 ease-out" />
                            <span className="relative flex items-center gap-2">
                                Portal
                                <span className="transition-transform duration-300 group-hover:translate-x-1">→</span>
                            </span>
                        </Link>
                        <button
                            onClick={() => setOpen(!open)}
                            aria-expanded={open}
                            aria-label={open ? 'Close menu' : 'Open menu'}
                            className="lg:hidden w-11 h-11 rounded-full bg-white/10 border border-white/10 flex flex-col items-center justify-center gap-1.5"
                        >
                            <span
                                className={`h-0.5 w-5 bg-white transition-transform ${open ? 'translate-y-1 rotate-45' : ''}`}
                            />
                            <span
                                className={`h-0.5 w-5 bg-white transition-transform ${open ? '-translate-y-1 -rotate-45' : ''}`}
                            />
                        </button>
                    </div>
                </div>
            </motion.header>

            <AnimatePresence>
                {open && (
                    <motion.div
                        initial={{ clipPath: 'circle(0% at 92% 6%)' }}
                        animate={{ clipPath: 'circle(150% at 92% 6%)' }}
                        exit={{ clipPath: 'circle(0% at 92% 6%)' }}
                        transition={{ duration: 0.7, ease: EASE }}
                        className="fixed inset-0 z-40 bg-ink flex flex-col justify-center px-8"
                    >
                        <nav className="flex flex-col gap-1" aria-label="Sections">
                            {links.map((l, i) => (
                                <motion.button
                                    key={l.id}
                                    initial={{ y: 40, opacity: 0 }}
                                    animate={{
                                        y: 0,
                                        opacity: 1,
                                        transition: { delay: 0.25 + i * 0.06, duration: 0.6 },
                                    }}
                                    onClick={() => go(l.id)}
                                    className="text-left font-display font-black uppercase text-6xl text-white py-1 hover:text-braid-bright transition-colors"
                                >
                                    {l.label}
                                </motion.button>
                            ))}
                        </nav>
                    </motion.div>
                )}
            </AnimatePresence>
        </>
    );
};
