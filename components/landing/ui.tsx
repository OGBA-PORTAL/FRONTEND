'use client';

import { useRef } from 'react';
import { motion, useInView, useMotionValue, useReducedMotion, useSpring } from 'motion/react';

export const EASE = [0.76, 0, 0.24, 1] as const;
export const OUT = [0.16, 1, 0.3, 1] as const;

/** Small mono caption that sits above a heading. */
export function Eyebrow({ children, tone = 'dark' }: { children: React.ReactNode; tone?: 'dark' | 'light' }) {
    return (
        <p
            className={`font-label text-[11px] md:text-xs uppercase tracking-[0.28em] flex items-center gap-3 ${tone === 'light' ? 'text-braid-bright' : 'text-parade/70'}`}
        >
            <span className="h-px w-8 bg-current opacity-60" aria-hidden />
            {children}
        </p>
    );
}

/**
 * Text that rises out of a mask line by line when it scrolls into view. The trigger watches the outer block, not the
 * lines: the lines start pushed below their clipping box, where a scroll observer can never see them.
 */
export function MaskLines({
    lines,
    className = '',
    lineClassName = '',
    delay = 0,
}: {
    lines: (string | React.ReactNode)[];
    className?: string;
    lineClassName?: string;
    delay?: number;
}) {
    const ref = useRef<HTMLSpanElement>(null);
    const seen = useInView(ref, { once: true, margin: '0px 0px -12% 0px' });
    return (
        <span ref={ref} className={`block ${className}`}>
            {lines.map((l, i) => (
                <span key={i} className="block overflow-hidden pb-[0.06em] -mb-[0.06em]">
                    <motion.span
                        className={`block ${lineClassName}`}
                        initial={{ y: '112%' }}
                        animate={{ y: seen ? 0 : '112%' }}
                        transition={{ duration: 1.05, delay: delay + i * 0.11, ease: EASE }}
                    >
                        {l}
                    </motion.span>
                </span>
            ))}
        </span>
    );
}

/** A button that leans toward the pointer. */
export function Magnetic({ children, strength = 0.28 }: { children: React.ReactNode; strength?: number }) {
    const ref = useRef<HTMLDivElement>(null);
    const reduce = useReducedMotion();
    const x = useMotionValue(0);
    const y = useMotionValue(0);
    const sx = useSpring(x, { stiffness: 220, damping: 18, mass: 0.4 });
    const sy = useSpring(y, { stiffness: 220, damping: 18, mass: 0.4 });
    return (
        <motion.div
            ref={ref}
            style={{ x: sx, y: sy }}
            className="inline-block"
            onPointerMove={(e) => {
                if (reduce || !ref.current) return;
                const r = ref.current.getBoundingClientRect();
                x.set((e.clientX - (r.left + r.width / 2)) * strength);
                y.set((e.clientY - (r.top + r.height / 2)) * strength);
            }}
            onPointerLeave={() => {
                x.set(0);
                y.set(0);
            }}
        >
            {children}
        </motion.div>
    );
}
