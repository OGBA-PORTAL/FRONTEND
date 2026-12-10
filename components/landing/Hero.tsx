'use client';

import { useRef } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { motion, useScroll, useTransform } from 'motion/react';
import parade from '@/app/assets/parade.png';
import logo from '@/app/assets/ralogo.png';
import { goTo } from './LenisProvider';
import { EASE, Magnetic } from './ui';

const GRAIN =
    "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .55 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")";

const LINES = ['Raising leaders.', 'Shaping futures.', 'In Christ.'];
const QUOTE = 'Touching the lives of boys… impacting the eternity of men!';

export const Hero = () => {
    const ref = useRef<HTMLElement>(null);
    const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
    const imgY = useTransform(scrollYProgress, [0, 1], ['0%', '18%']);
    const imgScale = useTransform(scrollYProgress, [0, 1], [1.04, 1.22]);
    const textY = useTransform(scrollYProgress, [0, 1], ['0%', '-14%']);
    const fade = useTransform(scrollYProgress, [0, 0.75], [1, 0]);

    return (
        <section ref={ref} id="top" className="relative isolate min-h-[100svh] overflow-hidden bg-ink text-white">
            {/* Photograph: greyscale, pulled into the uniform navy */}
            <motion.div style={{ y: imgY, scale: imgScale }} className="absolute inset-0 -z-10">
                <Image
                    src={parade}
                    alt="Royal Ambassadors on parade, led by a sword bearer and the national flag"
                    fill
                    priority
                    sizes="100vw"
                    className="object-cover object-[62%_28%] grayscale contrast-[1.15] brightness-[1.02]"
                />
                <div className="absolute inset-0 bg-parade mix-blend-multiply opacity-70" />
                <div className="absolute inset-0 bg-[linear-gradient(100deg,rgba(6,13,38,0.92)_4%,rgba(6,13,38,0.5)_42%,rgba(6,13,38,0.05)_100%)]" />
                <div className="absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-ink via-ink/60 to-transparent" />
                <div className="absolute inset-0 opacity-[0.16] mix-blend-overlay" style={{ backgroundImage: GRAIN }} />
            </motion.div>

            <motion.div
                style={{ y: textY, opacity: fade }}
                className="relative mx-auto max-w-7xl px-6 md:px-10 min-h-[100svh] flex flex-col justify-end pt-32 pb-36 md:pb-40"
            >
                <motion.p
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.15, duration: 0.8, ease: EASE }}
                    className="font-label text-[11px] md:text-xs uppercase tracking-[0.3em] text-braid-bright flex items-center gap-3 mb-6"
                >
                    <span className="relative flex h-2 w-2">
                        <span className="absolute inline-flex h-full w-full rounded-full bg-braid-bright opacity-60 animate-ping" />
                        <span className="relative inline-flex h-2 w-2 rounded-full bg-braid-bright" />
                    </span>
                    Ogbomoso Goshen Baptist Association
                </motion.p>

                <h1 className="font-display font-black uppercase text-[clamp(2.9rem,8.8vw,9rem)] leading-[0.86] tracking-[-0.005em]">
                    {LINES.map((l, i) => (
                        <span key={l} className="block overflow-hidden whitespace-nowrap pb-[0.05em] -mb-[0.05em]">
                            <motion.span
                                className={`block ${i === 2 ? 'text-braid-bright' : ''}`}
                                initial={{ y: '115%' }}
                                animate={{ y: 0 }}
                                transition={{ delay: 0.25 + i * 0.13, duration: 1.2, ease: EASE }}
                            >
                                {l}
                            </motion.span>
                        </span>
                    ))}
                </h1>

                <div className="mt-10 md:mt-12 flex flex-col md:flex-row md:items-end justify-between gap-10">
                    <motion.div
                        initial={{ opacity: 0, y: 24 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.9, duration: 0.9, ease: EASE }}
                        className="max-w-xl"
                    >
                        <p className="font-body text-base md:text-lg leading-relaxed text-white/75">
                            Promoting personal commitment shown in stewardship of life, churchmanship and denominational
                            interest, with an understanding and appreciation of Baptist beliefs and practices.
                        </p>
                        <div className="mt-8 flex flex-wrap items-center gap-4">
                            <Magnetic>
                                <button
                                    onClick={() => goTo('programs')}
                                    className="group relative overflow-hidden rounded-full bg-braid text-ink h-14 px-8 font-body font-bold text-base"
                                >
                                    <span className="absolute inset-0 bg-braid-bright translate-y-full group-hover:translate-y-0 transition-transform duration-500 ease-out" />
                                    <span className="relative">Explore programmes</span>
                                </button>
                            </Magnetic>
                            <Link
                                href="/login"
                                className="h-14 px-7 rounded-full border border-white/25 hover:border-white/60 hover:bg-white/5 backdrop-blur-sm transition flex items-center gap-2 font-body font-semibold"
                            >
                                Open the portal <span aria-hidden>→</span>
                            </Link>
                        </div>
                    </motion.div>

                    {/* Slowly turning seal */}
                    <motion.div
                        initial={{ opacity: 0, scale: 0.8, rotate: -20 }}
                        animate={{ opacity: 1, scale: 1, rotate: 0 }}
                        transition={{ delay: 1.1, duration: 1.2, ease: EASE }}
                        className="relative hidden md:block w-44 h-44 lg:w-52 lg:h-52 shrink-0"
                        aria-hidden
                    >
                        <svg
                            viewBox="0 0 200 200"
                            className="spin-slow absolute inset-0 w-full h-full"
                            style={{ animation: 'spin-slow 32s linear infinite' }}
                        >
                            <defs>
                                <path id="seal-ring" d="M100,100 m-82,0 a82,82 0 1,1 164,0 a82,82 0 1,1 -164,0" />
                            </defs>
                            <text className="font-label" fontSize="11" fill="#f1c84b" letterSpacing="3.2">
                                <textPath href="#seal-ring" textLength="510">
                                    ROYAL AMBASSADORS ✦ OGBA ✦ TOUCHING LIVES ✦ IMPACTING ETERNITY ✦
                                </textPath>
                            </text>
                        </svg>
                        <div className="absolute inset-[22%] rounded-full overflow-hidden ring-1 ring-braid/50">
                            <Image src={logo} alt="" fill sizes="120px" className="object-cover" />
                        </div>
                    </motion.div>
                </div>
            </motion.div>

            {/* The vision, running along the bottom edge */}
            <div className="absolute bottom-0 inset-x-0 border-t border-white/10 bg-ink/60 backdrop-blur-sm overflow-hidden py-4">
                <div
                    className="marquee-track flex w-max gap-12 whitespace-nowrap"
                    style={{ animation: 'marquee 38s linear infinite' }}
                >
                    {[0, 1].map((k) => (
                        <div key={k} className="flex gap-12 shrink-0" aria-hidden={k === 1}>
                            {Array.from({ length: 4 }).map((_, i) => (
                                <span
                                    key={i}
                                    className="font-display font-bold uppercase tracking-wider text-xl md:text-2xl text-white/80 flex items-center gap-12"
                                >
                                    {QUOTE}
                                    <span className="text-braid-bright">✦</span>
                                </span>
                            ))}
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
};
