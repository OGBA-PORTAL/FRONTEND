'use client';

import Link from 'next/link';
import { MaskLines, Magnetic } from './ui';

/** The one loud moment: a band of braid gold that points members to the portal. */
export const PortalCta = () => (
    <section className="relative bg-braid text-ink overflow-hidden">
        <div
            className="absolute inset-0 opacity-[0.07] bg-[repeating-linear-gradient(135deg,#000_0_2px,transparent_2px_14px)]"
            aria-hidden
        />
        <div className="relative mx-auto max-w-7xl px-6 md:px-10 py-24 md:py-36 flex flex-col lg:flex-row lg:items-end justify-between gap-12">
            <h2 className="font-display font-black uppercase text-[clamp(3rem,10vw,9.5rem)] leading-[0.85]">
                <MaskLines lines={['Already an', 'Ambassador?']} />
            </h2>
            <div className="max-w-sm">
                <p className="font-body text-lg leading-relaxed text-ink/80">
                    Sit your rank exams, check your results and follow programmes in the member portal. New members are
                    registered by their church admin.
                </p>
                <div className="mt-8">
                    <Magnetic>
                        <Link
                            href="/login"
                            className="group inline-flex items-center gap-3 rounded-full bg-ink text-white h-16 px-9 font-body font-bold text-lg hover:bg-parade transition-colors"
                        >
                            Open the portal
                            <span className="transition-transform duration-300 group-hover:translate-x-1.5" aria-hidden>
                                →
                            </span>
                        </Link>
                    </Magnetic>
                </div>
            </div>
        </div>
    </section>
);
