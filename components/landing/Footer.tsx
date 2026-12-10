'use client';

import Image from 'next/image';
import Link from 'next/link';
import logo from '@/app/assets/ralogo.png';
import { goTo } from './LenisProvider';

const explore = [
    ['vision', 'Vision'],
    ['programs', 'Programmes'],
    ['ranks', 'Ranks'],
    ['officers', 'Leadership'],
    ['heritage', 'Heritage'],
    ['contact', 'Contact'],
] as const;

export const Footer = () => (
    <footer className="relative bg-ink text-white overflow-hidden">
        <div className="mx-auto max-w-7xl px-6 md:px-10 pt-20 pb-10">
            <div className="grid md:grid-cols-12 gap-12">
                <div className="md:col-span-5">
                    <div className="flex items-center gap-3">
                        <span className="relative w-12 h-12 rounded-full overflow-hidden ring-1 ring-braid/60">
                            <Image src={logo} alt="" fill sizes="48px" className="object-cover" />
                        </span>
                        <span className="font-display font-extrabold uppercase text-2xl leading-none">
                            Royal Ambassadors
                            <span className="block font-label text-[10px] tracking-[0.25em] text-braid-bright mt-1.5 font-normal">
                                Ogbomoso Goshen Baptist Association
                            </span>
                        </span>
                    </div>
                    <p className="mt-6 max-w-sm font-body text-white/55 leading-relaxed">
                        Touching the lives of boys… impacting the eternity of men!
                    </p>
                </div>
                <nav className="md:col-span-4" aria-label="Footer">
                    <p className="font-label text-[11px] uppercase tracking-[0.25em] text-white/40 mb-5">Explore</p>
                    <ul className="grid grid-cols-2 gap-y-3">
                        {explore.map(([id, label]) => (
                            <li key={id}>
                                <button
                                    onClick={() => goTo(id)}
                                    className="font-body text-white/75 hover:text-braid-bright transition-colors"
                                >
                                    {label}
                                </button>
                            </li>
                        ))}
                    </ul>
                </nav>
                <div className="md:col-span-3">
                    <p className="font-label text-[11px] uppercase tracking-[0.25em] text-white/40 mb-5">Members</p>
                    <ul className="space-y-3 font-body">
                        <li>
                            <Link href="/login" className="text-white/75 hover:text-braid-bright transition-colors">
                                Sign in to the portal
                            </Link>
                        </li>
                        <li>
                            <a
                                href="mailto:raogba012@gmail.com"
                                className="text-white/75 hover:text-braid-bright transition-colors"
                            >
                                raogba012@gmail.com
                            </a>
                        </li>
                    </ul>
                </div>
            </div>

            <p
                aria-hidden
                className="mt-20 font-display font-black uppercase text-center leading-[0.8] text-[clamp(5rem,27vw,26rem)] text-transparent select-none [-webkit-text-stroke:1.5px_rgba(255,255,255,0.3)] [mask-image:linear-gradient(to_bottom,black_25%,transparent_92%)]"
            >
                RA OGBA
            </p>
            <div className="mt-6 pt-6 border-t border-white/10 flex flex-col sm:flex-row justify-between gap-2 font-label text-[11px] text-white/35 uppercase tracking-[0.15em]">
                <span>&copy; {new Date().getFullYear()} Royal Ambassadors, OGBA</span>
                <span>For God and for country</span>
            </div>
        </div>
    </footer>
);
