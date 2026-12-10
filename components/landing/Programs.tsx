'use client';

import { useState } from 'react';
import Image, { StaticImageData } from 'next/image';
import { motion } from 'motion/react';
import quiz from '@/app/assets/quiz.png';
import ltc from '@/app/assets/ltc.png';
import camp from '@/app/assets/camp.png';
import parade from '@/app/assets/parade.png';
import sport from '@/app/assets/sport.png';
import { Eyebrow, MaskLines } from './ui';

interface Programme {
    title: string;
    tag: string;
    text: string;
    image: StaticImageData;
}

const programmes: Programme[] = [
    {
        title: 'Missions Training',
        tag: 'Outreach',
        text: 'Royal Ambassadors share love and serve their communities. Through visits, support and evangelism, members learn compassion, service and how to spread the message of Christ.',
        image: quiz,
    },
    {
        title: 'Leadership Development',
        tag: 'Training',
        text: 'Mentorship, learning sessions and practical activities give members the knowledge and character to lead, with discipline and a heart for service.',
        image: ltc,
    },
    {
        title: 'Camps & Conferences',
        tag: 'Gathering',
        text: 'RAs come together to learn, grow and build friendships. Outdoor activities, devotion and teamwork build courage, discipline and a deeper walk with God.',
        image: camp,
    },
    {
        title: 'Parade Competition',
        tag: 'Discipline',
        text: 'Coordinated marching and commands show discipline and unity. It builds confidence, orderliness and pride in the uniform.',
        image: parade,
    },
    {
        title: 'Sport Competition',
        tag: 'Brotherhood',
        text: 'One of our most exciting programmes: energy, teamwork and friendship. Beyond winning, it teaches unity and the spirit of brotherhood while keeping bodies strong.',
        image: sport,
    },
];

export const Programs = () => {
    const [active, setActive] = useState(0);

    return (
        <section id="programs" className="relative bg-parade text-white py-28 md:py-40 overflow-hidden">
            <div className="mx-auto max-w-7xl px-6 md:px-10">
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-8 mb-14 md:mb-20">
                    <div>
                        <Eyebrow tone="light">What we do</Eyebrow>
                        <h2 className="mt-6 font-display font-black uppercase text-[clamp(2.8rem,8vw,7.5rem)] leading-[0.88]">
                            <MaskLines
                                lines={[
                                    'Five ways we',
                                    <span key="f" className="text-braid-bright">
                                        forge character.
                                    </span>,
                                ]}
                            />
                        </h2>
                    </div>
                    <p className="max-w-sm font-body text-white/65 leading-relaxed">
                        Activities that build strength, deepen faith and shape the kind of young men a church and a
                        nation can trust.
                    </p>
                </div>

                <div className="flex flex-col lg:flex-row gap-3 h-[860px] lg:h-[640px]">
                    {programmes.map((p, i) => {
                        const on = active === i;
                        return (
                            <button
                                key={p.title}
                                onClick={() => setActive(i)}
                                onMouseEnter={() => setActive(i)}
                                onFocus={() => setActive(i)}
                                aria-expanded={on}
                                aria-label={p.title}
                                style={{ flexGrow: on ? 6 : 1 }}
                                className="group relative min-h-0 min-w-0 basis-0 overflow-hidden rounded-3xl text-left transition-[flex-grow] duration-[900ms] ease-[cubic-bezier(0.76,0,0.24,1)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-braid-bright"
                            >
                                <Image
                                    src={p.image}
                                    alt=""
                                    fill
                                    sizes="(min-width:1024px) 60vw, 100vw"
                                    className={`object-cover transition-[filter,transform] duration-[1200ms] ease-out ${on ? 'grayscale-0 scale-100' : 'grayscale scale-110'}`}
                                />
                                <div
                                    className={`absolute inset-0 transition-opacity duration-700 ${on ? 'opacity-100 bg-gradient-to-t from-ink via-ink/50 to-transparent' : 'opacity-100 bg-ink/65'}`}
                                />

                                {/* Closed: the name, set along the panel */}
                                <span
                                    className={`absolute font-display font-extrabold uppercase text-2xl tracking-wide text-white/90 transition-opacity duration-500 left-6 top-1/2 -translate-y-1/2 lg:left-1/2 lg:-translate-x-1/2 lg:[writing-mode:vertical-rl] lg:rotate-180 lg:text-3xl ${on ? 'opacity-0' : 'opacity-100'}`}
                                >
                                    {p.title}
                                </span>

                                {/* Open: the full story */}
                                <motion.div
                                    initial={false}
                                    animate={{ opacity: on ? 1 : 0, y: on ? 0 : 24 }}
                                    transition={{ duration: 0.7, delay: on ? 0.35 : 0, ease: [0.16, 1, 0.3, 1] }}
                                    className="absolute inset-x-0 bottom-0 p-6 md:p-10 pointer-events-none"
                                >
                                    <p className="font-label text-[11px] uppercase tracking-[0.28em] text-braid-bright">
                                        {p.tag}
                                    </p>
                                    <h3 className="mt-2 font-display font-black uppercase text-[clamp(2.2rem,4.6vw,4.4rem)] leading-[0.92]">
                                        {p.title}
                                    </h3>
                                    <p className="mt-4 max-w-lg font-body text-white/80 leading-relaxed text-sm md:text-base">
                                        {p.text}
                                    </p>
                                </motion.div>
                            </button>
                        );
                    })}
                </div>
            </div>
        </section>
    );
};
