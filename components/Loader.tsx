'use client';

import Image from 'next/image';
import { useEffect, useState } from 'react';
import logo from '@/app/assets/ralogo.png';

const SIZE = { sm: 64, md: 104, lg: 144 } as const;
const TICKS = Array.from({ length: 24 }, (_, i) => i);

/**
 * The loading state for the whole site: the crest inside a parade dial. Two braid arcs circle it in opposite
 * directions and 24 ticks pulse round the rim in sequence. Sits in the middle of whatever space it is given, and
 * after a few seconds says so when the server is slow to answer (it sleeps when unused).
 */
export default function Loader({
    label = 'Loading',
    size = 'md',
    className = '',
}: {
    label?: string;
    size?: keyof typeof SIZE;
    className?: string;
}) {
    const [slow, setSlow] = useState(false);
    useEffect(() => {
        const t = setTimeout(() => setSlow(true), 7000);
        return () => clearTimeout(t);
    }, []);
    const px = SIZE[size];
    return (
        <div
            role="status"
            aria-live="polite"
            className={`flex flex-col items-center justify-center gap-4 py-12 text-parade dark:text-white ${className}`}
        >
            <div className="relative" style={{ width: px, height: px }}>
                <svg viewBox="0 0 120 120" className="absolute inset-0 h-full w-full" aria-hidden>
                    <circle className="loader-glow" cx="60" cy="60" r="40" fill="#d4a93c" opacity="0.25" />
                    {TICKS.map((i) => (
                        <line
                            key={i}
                            className="loader-tick"
                            x1="60"
                            y1="2.5"
                            x2="60"
                            y2={i % 6 === 0 ? '10' : '7'}
                            stroke={i % 6 === 0 ? '#d4a93c' : 'currentColor'}
                            strokeWidth={i % 6 === 0 ? 2.4 : 1.6}
                            strokeLinecap="round"
                            transform={`rotate(${i * 15} 60 60)`}
                            style={{ animationDelay: `${(i * 1.8) / 24}s` }}
                        />
                    ))}
                    <circle
                        cx="60"
                        cy="60"
                        r="47"
                        fill="none"
                        stroke="currentColor"
                        strokeOpacity="0.1"
                        strokeWidth="2"
                    />
                    <g className="loader-cw">
                        <circle
                            cx="60"
                            cy="60"
                            r="47"
                            fill="none"
                            stroke="#d4a93c"
                            strokeWidth="3.5"
                            strokeLinecap="round"
                            strokeDasharray="82 214"
                        />
                    </g>
                    <g className="loader-ccw">
                        <circle
                            cx="60"
                            cy="60"
                            r="39"
                            fill="none"
                            stroke="#f1c84b"
                            strokeOpacity="0.8"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeDasharray="34 211"
                        />
                    </g>
                </svg>
                <div className="loader-breathe absolute inset-[27%] overflow-hidden rounded-full bg-parade shadow-lg ring-2 ring-braid/60">
                    <Image src={logo} alt="" fill sizes="64px" className="object-cover" priority />
                </div>
            </div>
            <p className="font-label text-[11px] uppercase tracking-[0.3em] text-parade/60 dark:text-white/60">
                {label}
            </p>
            {slow && (
                <p className="max-w-xs text-center text-xs text-parade/55 dark:text-white/50">
                    Still working. The server may be waking up, which can take a few seconds the first time.
                </p>
            )}
        </div>
    );
}
