'use client';

import { useEffect, useRef, useState } from 'react';
import Image, { StaticImageData } from 'next/image';
import { animate, motion, useMotionValue, useTransform } from 'motion/react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { Eyebrow, MaskLines } from './ui';

import director from '@/app/assets/director.png';
import vice from '@/app/assets/vice.png';
import rec from '@/app/assets/rec.png';
import treasurer from '@/app/assets/treasurer.png';
import mission1 from '@/app/assets/mission1.png';
import ranking from '@/app/assets/ranking.png';
import comm1 from '@/app/assets/comma1.png';
import comm2 from '@/app/assets/comm2.png';
import conference from '@/app/assets/conference.png';
import sec from '@/app/assets/sec.png';
import finan from '@/app/assets/finan.png';
import exofficio from '@/app/assets/exofficio.png';
import band from '@/app/assets/band.png';
import pro from '@/app/assets/pro.png';
import ex from '@/app/assets/ex.png';
import asvc from '@/app/assets/asvc.png';
import mission2 from '@/app/assets/mission2.png';
import coun from '@/app/assets/coun.png';
import junior from '@/app/assets/junior.png';

interface Officer {
    name: string;
    role: string;
    img?: StaticImageData;
}

const officers: Officer[] = [
    { name: 'Amb. Ezekiel Ogunmola', role: 'Director', img: director },
    { name: 'Amb. Akande Damilola', role: 'Vice Director', img: vice },
    { name: 'Amb. Ogunesan Johnson', role: 'General Secretary', img: sec },
    { name: 'Amb. Adewale Idowu', role: 'Recording Secretary', img: rec },
    { name: 'Amb. Adegoke Damilare', role: 'Treasurer', img: treasurer },
    { name: 'Amb. Ige Kehinde', role: 'Financial Secretary', img: finan },
    { name: 'Amb. Samuel Adewale', role: 'Missions Coordinator 1', img: mission1 },
    { name: 'Amb. Ajayi Christopher', role: 'Missions Coordinator 2', img: mission2 },
    { name: 'Amb. Sunday Damilare', role: 'Public Relations Officer', img: pro },
    { name: 'Amb. Aderemi Timothy', role: 'Ranking Coordinator', img: ranking },
    { name: 'Amb. Taiwo Adewuyi', role: 'Commander 1', img: comm1 },
    { name: 'Amb. Owoade Ayomide', role: 'Commander 2', img: comm2 },
    { name: 'Amb. Oladipupo Toyin', role: 'Sport/Band Major', img: band },
    { name: 'Amb. Bankole Ajibade', role: 'Custodian' },
    { name: 'Amb. Awolola Stephen', role: 'ASVC', img: asvc },
    { name: 'Amb. Adepoju Daniel', role: 'Junior & Intermediate President', img: junior },
    { name: 'Coun. Oyelowo Ireti', role: 'Pleni. Coord / IPD', img: exofficio },
    { name: 'Amb. Oyebode Isaiah', role: 'Ex officio', img: ex },
    { name: 'Coun. Oyeyinka Tobiloba', role: 'Conference Auditor', img: conference },
    { name: 'Coun. Moronkola Olaoluwa', role: 'Counselor', img: coun },
];

const initials = (n: string) =>
    n
        .replace(/^(Amb\.|Coun\.)\s*/, '')
        .split(' ')
        .map((w) => w[0])
        .slice(0, 2)
        .join('');

export const Officers = () => {
    const viewport = useRef<HTMLDivElement>(null);
    const track = useRef<HTMLDivElement>(null);
    const [limit, setLimit] = useState(0);
    const x = useMotionValue(0);
    const progress = useTransform(x, [-(limit || 1), 0], [1, 0]);

    useEffect(() => {
        const measure = () => {
            if (!viewport.current || !track.current) return;
            setLimit(Math.max(track.current.scrollWidth - viewport.current.clientWidth, 0));
        };
        measure();
        const ro = new ResizeObserver(measure);
        if (viewport.current) ro.observe(viewport.current);
        window.addEventListener('resize', measure);
        return () => {
            ro.disconnect();
            window.removeEventListener('resize', measure);
        };
    }, []);

    const slide = (dir: 1 | -1) => {
        const next = Math.min(0, Math.max(-limit, x.get() - dir * 680));
        animate(x, next, { type: 'spring', stiffness: 120, damping: 24 });
    };

    return (
        <section id="officers" className="relative bg-chalk text-parade py-28 md:py-40 overflow-hidden">
            <div className="mx-auto max-w-7xl px-6 md:px-10">
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-8 mb-12 md:mb-16">
                    <div>
                        <Eyebrow>Leadership</Eyebrow>
                        <h2 className="mt-6 font-display font-black uppercase text-[clamp(2.8rem,8vw,7.5rem)] leading-[0.88]">
                            <MaskLines
                                lines={[
                                    'The officers',
                                    <span key="w" className="text-braid">
                                        who lead us.
                                    </span>,
                                ]}
                            />
                        </h2>
                    </div>
                    <div className="flex items-center gap-3">
                        {[-1, 1].map((d) => (
                            <button
                                key={d}
                                onClick={() => slide(d as 1 | -1)}
                                aria-label={d === 1 ? 'Next officers' : 'Previous officers'}
                                className="w-14 h-14 rounded-full border border-parade/25 hover:bg-parade hover:text-white hover:border-parade transition-colors flex items-center justify-center"
                            >
                                {d === 1 ? <ArrowRight className="w-5 h-5" /> : <ArrowLeft className="w-5 h-5" />}
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            <div ref={viewport} className="overflow-hidden pl-[max(1.5rem,calc((100vw-80rem)/2+2.5rem))]">
                <motion.div
                    ref={track}
                    style={{ x }}
                    drag="x"
                    dragConstraints={{ left: -limit, right: 0 }}
                    dragElastic={0.08}
                    dragTransition={{ power: 0.25, timeConstant: 260 }}
                    className="flex gap-5 pr-10 cursor-grab active:cursor-grabbing w-max"
                >
                    {officers.map((o, i) => (
                        <motion.article
                            key={o.name}
                            initial={{ opacity: 0, y: 40 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true, margin: '0px 100px 0px 0px' }}
                            transition={{ duration: 0.8, delay: Math.min(i, 5) * 0.07, ease: [0.16, 1, 0.3, 1] }}
                            className="group w-[260px] md:w-[310px] shrink-0 select-none"
                        >
                            <div className="relative aspect-[3/4] overflow-hidden rounded-2xl bg-parade">
                                {o.img ? (
                                    <Image
                                        src={o.img}
                                        alt={`${o.name}, ${o.role}`}
                                        fill
                                        sizes="310px"
                                        draggable={false}
                                        className="object-cover object-top grayscale group-hover:grayscale-0 group-hover:scale-[1.05] transition-[filter,transform] duration-700 ease-out"
                                    />
                                ) : (
                                    <div className="absolute inset-0 flex items-center justify-center font-display font-black text-8xl text-braid-bright">
                                        {initials(o.name)}
                                    </div>
                                )}
                                <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-ink/70 to-transparent" />
                                <span className="absolute left-4 top-4 font-label text-[10px] uppercase tracking-[0.2em] bg-chalk/90 text-parade rounded-full px-3 py-1">
                                    {String(i + 1).padStart(2, '0')}
                                </span>
                            </div>
                            <h3 className="mt-5 font-display font-extrabold uppercase text-2xl leading-tight">
                                {o.name}
                            </h3>
                            <p className="mt-1 font-label text-[11px] uppercase tracking-[0.18em] text-braid">
                                {o.role}
                            </p>
                        </motion.article>
                    ))}
                </motion.div>
            </div>

            <div className="mx-auto max-w-7xl px-6 md:px-10 mt-12">
                <div className="h-px bg-parade/15 relative overflow-hidden rounded-full">
                    <motion.div
                        style={{ scaleX: progress }}
                        className="absolute inset-0 origin-left bg-parade h-[3px] -top-px"
                    />
                </div>
                <p className="mt-3 font-label text-[11px] uppercase tracking-[0.2em] text-parade/50">
                    Drag or use the arrows
                </p>
            </div>
        </section>
    );
};
