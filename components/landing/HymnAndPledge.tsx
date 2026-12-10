'use client';

import { useRef } from 'react';
import { motion, useScroll, useTransform } from 'motion/react';
import { Eyebrow, MaskLines } from './ui';

const HYMN: { text: string; chorus?: boolean }[] = [
    { text: 'I am a stranger here, within a foreign land,' },
    { text: 'My home is far away, upon a golden strand,' },
    { text: 'Ambassadors to be of realms beyond the sea,' },
    { text: 'I’m here on business for my king.' },
    { text: 'This is the message that I bring,', chorus: true },
    { text: 'A message angels fain would sing;', chorus: true },
    { text: '“Oh, be ye reconciled,” thus saith my lord and king,', chorus: true },
    { text: '“Oh, be ye reconciled to God.”', chorus: true },
];

const PLEDGE = [
    'To become a well-informed, responsible follower of Christ;',
    'To have a Christ-like concern for all people;',
    'To learn how to carry the message of Christ around the world;',
    'To work with others in sharing Christ; and',
    'To keep myself clean and healthy in mind and body.',
];

/** A line that comes into focus as it reaches the middle of the screen. */
function Line({ children, className = '' }: { children: React.ReactNode; className?: string }) {
    const ref = useRef<HTMLParagraphElement>(null);
    const { scrollYProgress } = useScroll({ target: ref, offset: ['start 0.92', 'start 0.55'] });
    const opacity = useTransform(scrollYProgress, [0, 1], [0.18, 1]);
    return (
        <motion.p ref={ref} style={{ opacity }} className={className}>
            {children}
        </motion.p>
    );
}

export const HymnAndPledge = () => (
    <section id="heritage" className="relative bg-ink text-white py-28 md:py-44 overflow-hidden">
        <div className="absolute -top-40 left-1/2 -translate-x-1/2 w-[70rem] h-[40rem] rounded-full bg-braid/10 blur-[140px] pointer-events-none" />
        <div className="relative mx-auto max-w-7xl px-6 md:px-10">
            <Eyebrow tone="light">Our heritage</Eyebrow>
            <h2 className="mt-6 font-display font-black uppercase text-[clamp(2.8rem,8vw,7.5rem)] leading-[0.88]">
                <MaskLines
                    lines={[
                        'What we sing.',
                        <span key="s" className="text-braid-bright">
                            What we pledge.
                        </span>,
                    ]}
                />
            </h2>

            <div className="mt-20 md:mt-28 grid lg:grid-cols-2 gap-20 lg:gap-28">
                <div>
                    <h3 className="font-label text-xs uppercase tracking-[0.3em] text-braid-bright mb-10">
                        The RA hymn
                    </h3>
                    <div className="space-y-5">
                        {HYMN.map((l) => (
                            <Line
                                key={l.text}
                                className={
                                    l.chorus
                                        ? 'font-body italic text-xl md:text-2xl text-braid-bright/95 pl-6 border-l border-braid/40'
                                        : 'font-body font-semibold text-2xl md:text-3xl'
                                }
                            >
                                {l.text}
                            </Line>
                        ))}
                    </div>
                </div>

                <div className="lg:pt-24">
                    <h3 className="font-label text-xs uppercase tracking-[0.3em] text-braid-bright mb-10">
                        The RA pledge
                    </h3>
                    <Line className="font-display font-extrabold uppercase text-3xl md:text-5xl leading-[0.98] mb-10">
                        As a Royal Ambassador <span className="text-braid-bright">I will do my best:</span>
                    </Line>
                    <ul className="space-y-6">
                        {PLEDGE.map((p) => (
                            <li key={p} className="flex gap-5">
                                <span className="mt-2.5 h-2 w-2 rotate-45 bg-braid-bright shrink-0" aria-hidden />
                                <Line className="font-body text-xl md:text-2xl text-white/90 leading-snug">{p}</Line>
                            </li>
                        ))}
                    </ul>
                </div>
            </div>
        </div>
    </section>
);
