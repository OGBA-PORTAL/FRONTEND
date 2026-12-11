import Image from 'next/image';
import '@/components/landing/fonts';
import logo from '@/app/assets/ralogo.png';

/** Centered card on chalk for the standalone auth pages (choose password, join by invite). Navy head, gold braid. */
export default function AuthCard({
    eyebrow,
    title,
    children,
}: {
    eyebrow: string;
    title: React.ReactNode;
    children: React.ReactNode;
}) {
    return (
        <div className="font-body flex min-h-[100svh] items-center justify-center bg-chalk p-4 text-parade">
            <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-xl shadow-parade/10">
                <div className="relative bg-parade p-7 text-white">
                    <Image src={logo} alt="" className="mb-5 h-11 w-11 object-contain" />
                    <p className="font-label text-[11px] uppercase tracking-[0.24em] text-braid">{eyebrow}</p>
                    <h1 className="mt-1.5 font-display text-5xl font-black uppercase leading-[0.9]">{title}</h1>
                    <div className="absolute inset-x-0 bottom-0 h-1.5 bg-braid" />
                </div>
                <div className="p-7">{children}</div>
            </div>
        </div>
    );
}

export const authField =
    'h-14 w-full rounded-xl border border-parade/15 bg-white px-5 font-medium text-parade outline-none transition-[border-color,box-shadow] duration-200 placeholder:font-normal placeholder:text-parade/35 hover:border-parade/30 focus:border-parade focus:ring-4 focus:ring-parade/10';
export const authButton =
    'flex h-14 w-full items-center justify-center gap-2 rounded-xl bg-parade font-bold text-white transition-transform active:scale-[0.98] disabled:opacity-60';
