import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';

/** Page title block: a mono eyebrow, a condensed headline and an optional action on the right. */
export function PageHead({
    eyebrow,
    title,
    action,
}: {
    eyebrow?: string;
    title: React.ReactNode;
    action?: React.ReactNode;
}) {
    return (
        <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
                {eyebrow && <p className="font-label text-[11px] uppercase tracking-[0.24em] text-braid">{eyebrow}</p>}
                <h2 className="mt-1.5 font-display text-4xl sm:text-5xl font-black uppercase leading-[0.92]">
                    {title}
                </h2>
            </div>
            {action}
        </div>
    );
}

export function PrimaryLink({ href, children }: { href: string; children: React.ReactNode }) {
    return (
        <Link
            href={href}
            className="group inline-flex items-center gap-2 rounded-lg bg-parade dark:bg-braid px-5 py-3 text-sm font-bold text-white dark:text-ink transition-transform active:scale-[0.97] hover:-translate-y-0.5"
        >
            {children}
            <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </Link>
    );
}

/** The one card style used across dashboards: white, hairline border, no shadows or gradients. */
export function Panel({
    title,
    eyebrow,
    action,
    children,
    className = '',
}: {
    title?: string;
    eyebrow?: string;
    action?: React.ReactNode;
    children: React.ReactNode;
    className?: string;
}) {
    return (
        <section
            className={`rounded-2xl border border-parade/10 dark:border-white/10 bg-white dark:bg-white/[0.03] ${className}`}
        >
            {(title || action) && (
                <header className="flex items-center justify-between gap-3 border-b border-parade/10 dark:border-white/10 px-6 py-4">
                    <div>
                        {eyebrow && (
                            <p className="font-label text-[10px] uppercase tracking-[0.22em] text-parade/45 dark:text-white/40">
                                {eyebrow}
                            </p>
                        )}
                        {title && (
                            <h3 className="font-display text-xl font-extrabold uppercase tracking-wide">{title}</h3>
                        )}
                    </div>
                    {action}
                </header>
            )}
            <div className="p-6">{children}</div>
        </section>
    );
}

/** A figure with a label. `tone="gold"` marks the one number the page is about. */
export function Stat({
    label,
    value,
    note,
    icon: Icon,
    tone,
}: {
    label: string;
    value: React.ReactNode;
    note?: string;
    icon?: React.ElementType;
    tone?: 'gold';
}) {
    const gold = tone === 'gold';
    return (
        <div
            className={`relative overflow-hidden rounded-2xl border p-6 ${
                gold
                    ? 'border-transparent bg-parade text-white'
                    : 'border-parade/10 dark:border-white/10 bg-white dark:bg-white/[0.03]'
            }`}
        >
            <div className="flex items-start justify-between">
                <p
                    className={`font-label text-[10px] uppercase tracking-[0.22em] ${
                        gold ? 'text-white/55' : 'text-parade/50 dark:text-white/45'
                    }`}
                >
                    {label}
                </p>
                {Icon && (
                    <Icon className={`h-4 w-4 ${gold ? 'text-braid-bright' : 'text-parade/30 dark:text-white/30'}`} />
                )}
            </div>
            <p
                className={`mt-3 font-display text-6xl font-black leading-none tabular-nums ${
                    gold ? 'text-braid-bright' : ''
                }`}
            >
                {value}
            </p>
            {note && (
                <p className={`mt-3 text-sm ${gold ? 'text-white/60' : 'text-parade/55 dark:text-white/50'}`}>{note}</p>
            )}
        </div>
    );
}

export function StatSkeleton({ n = 4 }: { n?: number }) {
    return (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {Array.from({ length: n }).map((_, i) => (
                <div key={i} className="h-[154px] animate-pulse rounded-2xl bg-parade/8 dark:bg-white/5" />
            ))}
        </div>
    );
}

/** A row link for quick actions. */
export function ActionRow({
    href,
    label,
    hint,
    icon: Icon,
}: {
    href: string;
    label: string;
    hint: string;
    icon: React.ElementType;
}) {
    return (
        <Link
            href={href}
            className="group flex items-center gap-4 rounded-xl border border-parade/10 dark:border-white/10 p-4 transition-colors hover:border-braid hover:bg-braid/[0.06]"
        >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-parade/6 dark:bg-white/8 text-parade dark:text-braid-bright transition-colors group-hover:bg-braid group-hover:text-ink">
                <Icon className="h-5 w-5" />
            </span>
            <span className="min-w-0 flex-1">
                <span className="block font-semibold">{label}</span>
                <span className="block truncate text-sm text-parade/55 dark:text-white/45">{hint}</span>
            </span>
            <ArrowUpRight className="h-4 w-4 text-parade/30 dark:text-white/30 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-parade dark:group-hover:text-white" />
        </Link>
    );
}

/** The ten-rank staircase, filled up to `level`. The portal's one recurring picture. */
export function RankStairs({ level, className = '' }: { level: number; className?: string }) {
    return (
        <div className={`flex items-end gap-1.5 ${className}`} role="img" aria-label={`Rank ${level} of 10`}>
            {Array.from({ length: 10 }).map((_, i) => {
                const on = i < level;
                return (
                    <span
                        key={i}
                        style={{ height: `${28 + i * 8}%` }}
                        className={`w-full rounded-t-md ${
                            on ? 'bg-gradient-to-b from-braid-bright to-braid' : 'bg-white/10'
                        } ${i + 1 === level ? 'ring-2 ring-braid-bright/60 ring-offset-2 ring-offset-parade' : ''}`}
                    />
                );
            })}
        </div>
    );
}
