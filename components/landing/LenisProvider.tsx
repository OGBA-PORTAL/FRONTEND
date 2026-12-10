'use client';

import { useEffect } from 'react';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';

declare global {
    interface Window {
        __lenis?: Lenis;
    }
}

/** Inertial scrolling for the landing page. Off for people who ask for reduced motion. */
export function LenisProvider({ children }: { children: React.ReactNode }) {
    useEffect(() => {
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        const lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 0.95 });
        window.__lenis = lenis;
        let raf = requestAnimationFrame(function loop(t) {
            lenis.raf(t);
            raf = requestAnimationFrame(loop);
        });
        return () => {
            cancelAnimationFrame(raf);
            lenis.destroy();
            delete window.__lenis;
        };
    }, []);
    return <>{children}</>;
}

/** Scrolls to a section, smoothly, under the floating nav. */
export function goTo(id: string) {
    const el = document.getElementById(id);
    if (!el) return;
    if (window.__lenis) window.__lenis.scrollTo(el, { offset: -20, duration: 1.4 });
    else el.scrollIntoView({ behavior: 'smooth' });
}
