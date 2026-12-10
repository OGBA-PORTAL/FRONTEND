'use client';

import { useRef } from 'react';
import { motion, MotionValue, useScroll, useTransform } from 'motion/react';
import { Eyebrow, MaskLines } from './ui';

const STATEMENT =
    'We nurture young ambassadors to know Christ, to live disciplined lives, and to carry a passion for missions, and we equip them to lead faithfully in the church and in society.';

function Word({ word, progress, range }: { word: string; progress: MotionValue<number>; range: [number, number] }) {
    const opacity = useTransform(progress, range, [0.14, 1]);
    return (
        <span className="relative inline-block mr-[0.28em]">
            <span className="absolute inset-0 opacity-[0.14]" aria-hidden>
                {word}
            </span>
            <motion.span style={{ opacity }} className="relative">
                {word}
            </motion.span>
        </span>
    );
}

const pillars = [
    { k: 'Know Christ', v: 'Faith that is understood, not only inherited.' },
    { k: 'Live disciplined', v: 'Character built through order, drill and example.' },
    { k: 'Carry the mission', v: 'A heart for service that reaches beyond the church walls.' },
];

export const Vision = () => {
    const ref = useRef<HTMLElement>(null);
    const { scrollYProgress } = useScroll({ target: ref, offset: ['start 0.75', 'end 0.55'] });
    const words = STATEMENT.split(' ');

    return (
        <section ref={ref} id="vision" className="relative bg-chalk text-parade py-28 md:py-44 overflow-hidden">
            <div className="mx-auto max-w-7xl px-6 md:px-10">
                <Eyebrow>Our vision</Eyebrow>

                <h2 className="mt-8 font-display font-black uppercase text-[clamp(2.4rem,7.2vw,6.6rem)] leading-[0.9] text-parade">
                    <MaskLines
                        lines={[
                            'Touching the lives of boys…',
                            <span key="b" className="text-braid">
                                impacting the eternity of men.
                            </span>,
                        ]}
                    />
                </h2>

                <p className="mt-16 md:mt-24 max-w-5xl font-body font-semibold text-[clamp(1.5rem,3.2vw,2.9rem)] leading-[1.25] tracking-[-0.01em] text-parade">
                    {words.map((w, i) => (
                        <Word
                            key={i}
                            word={w}
                            progress={scrollYProgress}
                            range={[i / words.length, (i + 1.6) / words.length]}
                        />
                    ))}
                </p>

                <div className="mt-20 md:mt-28 grid md:grid-cols-3 gap-px bg-parade/15 border border-parade/15 rounded-3xl overflow-hidden">
                    {pillars.map((p, i) => (
                        <motion.div
                            key={p.k}
                            initial={{ opacity: 0, y: 30 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true, margin: '-10%' }}
                            transition={{ delay: i * 0.12, duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
                            className="bg-chalk p-8 md:p-10 group hover:bg-white transition-colors duration-500"
                        >
                            <p className="font-label text-xs uppercase tracking-[0.25em] text-braid">Pillar</p>
                            <h3 className="mt-3 font-display font-extrabold uppercase text-4xl text-parade">{p.k}</h3>
                            <p className="mt-3 font-body text-parade/65 leading-relaxed">{p.v}</p>
                        </motion.div>
                    ))}
                </div>

                <p className="mt-14 max-w-3xl font-body text-lg md:text-xl text-parade/75 leading-relaxed">
                    Through leadership training, camping, parade competitions, sports and mission outreach, we give
                    members the values and skills to grow spiritually, lead faithfully and make a positive impact in
                    their communities and beyond.
                </p>
            </div>
        </section>
    );
};
