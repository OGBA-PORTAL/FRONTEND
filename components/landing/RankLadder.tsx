'use client';

import { useRef, useState } from 'react';
import { AnimatePresence, motion, useMotionValueEvent, useScroll, useTransform } from 'motion/react';
import { Eyebrow } from './ui';

const RANKS = [
    'Assistant Intern',
    'Intern',
    'Senior Intern',
    'Envoy',
    'Special Envoy',
    'Senior Envoy',
    'Dean',
    'Ambassador',
    'Ambassador Extraordinary',
    'Ambassador Plenipotentiary',
];

const tier = (level: number) => (level <= 3 ? 'Junior' : level <= 7 ? 'Intermediate' : 'Senior');

/**
 * The path of a Royal Ambassador, drawn as a staircase. Scrolling climbs it one rank at a time. The ten ranks are the
 * real ones the portal examines for.
 */
export const RankLadder = () => {
    const ref = useRef<HTMLElement>(null);
    const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });
    const [level, setLevel] = useState(1);
    const braid = useTransform(scrollYProgress, [0, 1], [0, 1]);

    useMotionValueEvent(scrollYProgress, 'change', (p) => {
        const t = Math.min(Math.max((p - 0.03) / 0.92, 0), 0.9999);
        setLevel(1 + Math.floor(t * 10));
    });

    return (
        <section ref={ref} id="ranks" className="relative bg-ink text-white h-[420vh]">
            <div className="sticky top-0 h-[100svh] overflow-hidden">
                <div className="absolute inset-0 bg-[radial-gradient(60%_50%_at_75%_80%,rgba(212,169,60,0.14),transparent_70%)]" />
                <div className="relative mx-auto max-w-7xl h-full px-6 md:px-10 pt-24 md:pt-28 pb-10 grid lg:grid-cols-12 gap-6 lg:gap-10 grid-rows-[auto_1fr] lg:grid-rows-1">
                    <div className="lg:col-span-5 flex flex-col justify-between">
                        <div>
                            <Eyebrow tone="light">The path</Eyebrow>
                            <h2 className="mt-4 font-display font-black uppercase text-[clamp(1.9rem,4vw,3.4rem)] leading-[0.95]">
                                Ten ranks. <span className="text-braid-bright">Each one earned.</span>
                            </h2>
                        </div>

                        <div className="relative my-2 lg:my-0">
                            <div className="flex items-end gap-4 lg:block">
                                <div className="relative shrink-0 overflow-hidden h-[clamp(5rem,27vw,8.5rem)] lg:h-[clamp(6rem,20vw,17rem)]">
                                    <AnimatePresence mode="popLayout" initial={false}>
                                        <motion.span
                                            key={level}
                                            initial={{ y: '100%', opacity: 0 }}
                                            animate={{ y: 0, opacity: 1 }}
                                            exit={{ y: '-100%', opacity: 0 }}
                                            transition={{ duration: 0.55, ease: [0.76, 0, 0.24, 1] }}
                                            className="block font-display font-black leading-[0.84] text-[clamp(5rem,27vw,8.5rem)] lg:text-[clamp(6rem,20vw,17rem)] text-braid-bright tabular-nums"
                                        >
                                            {String(level).padStart(2, '0')}
                                        </motion.span>
                                    </AnimatePresence>
                                </div>
                                <div className="pb-2 lg:pb-0 lg:mt-4 min-w-0">
                                    <div className="relative h-[4.4rem] md:h-[5.8rem] overflow-hidden">
                                        <AnimatePresence mode="popLayout" initial={false}>
                                            <motion.p
                                                key={level}
                                                initial={{ y: '100%' }}
                                                animate={{ y: 0 }}
                                                exit={{ y: '-100%' }}
                                                transition={{ duration: 0.5, ease: [0.76, 0, 0.24, 1], delay: 0.05 }}
                                                className="font-display font-extrabold uppercase text-[clamp(1.5rem,3.1vw,2.7rem)] leading-[0.95]"
                                            >
                                                {RANKS[level - 1]}
                                            </motion.p>
                                        </AnimatePresence>
                                    </div>
                                    <p className="mt-2 font-label text-[11px] uppercase tracking-[0.25em] text-white/55">
                                        {tier(level)} · rank {level} of 10
                                    </p>
                                </div>
                            </div>
                        </div>

                        <p className="hidden lg:block max-w-sm font-body text-white/65 leading-relaxed">
                            A Royal Ambassador moves up by examination. Every step is sat and recorded in the portal, so
                            a rank always means something.
                        </p>
                    </div>

                    <div className="lg:col-span-7 relative flex items-end">
                        <div
                            className="flex items-end gap-1.5 md:gap-3 w-full h-full max-h-[44svh] lg:max-h-[68svh]"
                            role="img"
                            aria-label={`A staircase of ten ranks. Currently showing rank ${level}, ${RANKS[level - 1]}.`}
                        >
                            {RANKS.map((name, i) => {
                                const reached = i < level;
                                const current = i === level - 1;
                                return (
                                    <div key={name} className="relative flex-1 h-full flex flex-col justify-end">
                                        <motion.div
                                            animate={{ y: current ? -14 : 0 }}
                                            transition={{ type: 'spring', stiffness: 260, damping: 22 }}
                                            style={{ height: `${24 + i * 7.6}%` }}
                                            className={`relative rounded-t-xl border transition-colors duration-500 flex flex-col items-center gap-[3px] pt-2.5 overflow-hidden ${
                                                reached
                                                    ? 'bg-gradient-to-b from-braid-bright to-braid border-braid-bright'
                                                    : 'bg-white/[0.03] border-white/10'
                                            }`}
                                        >
                                            {Array.from({ length: i + 1 }).map((_, k) => (
                                                <span
                                                    key={k}
                                                    className={`h-[2px] md:h-[3px] w-1/2 rounded-full transition-colors duration-500 ${reached ? 'bg-ink/80' : 'bg-white/15'}`}
                                                />
                                            ))}
                                        </motion.div>
                                        <span
                                            className={`mt-2 text-center font-label text-[10px] md:text-xs transition-colors duration-500 ${current ? 'text-braid-bright' : reached ? 'text-white/70' : 'text-white/25'}`}
                                        >
                                            {String(i + 1).padStart(2, '0')}
                                        </span>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>

                {/* braid: how far up the path you have scrolled */}
                <div className="absolute bottom-0 inset-x-0 h-1 bg-white/10">
                    <motion.div style={{ scaleX: braid }} className="h-full origin-left bg-braid-bright" />
                </div>
            </div>
        </section>
    );
};
