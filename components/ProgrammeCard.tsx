import { HeartHandshake, MapPin } from 'lucide-react';
import { Programme, STATUS_LABELS, formatWhen, isPaidProgramme, kindName, money } from '@/lib/programmes';

const statusStyle: Record<string, string> = {
    DRAFT: 'bg-white/15 text-white',
    PUBLISHED: 'bg-emerald-400 text-ink',
    CLOSED: 'bg-braid text-ink',
    CANCELLED: 'bg-red-500 text-white',
};

/** One programme as a ticket: a navy stub with the date, then the details. `actions` is whatever the page needs. */
export default function ProgrammeCard({ p, actions }: { p: Programme; actions?: React.ReactNode }) {
    const date = p.startsAt ? new Date(p.startsAt) : null;
    const registered = p.registeredCount ?? 0;
    const fill = p.capacity ? Math.min(100, Math.round((registered / p.capacity) * 100)) : null;
    return (
        <article className="flex flex-col overflow-hidden rounded-2xl border border-parade/12 bg-white dark:border-white/10 dark:bg-white/[0.04]">
            <div className="relative bg-parade text-white">
                {p.imageUrl && (
                    // eslint-disable-next-line @next/next/no-img-element -- remote Supabase Storage URL, not known at build time
                    <img src={p.imageUrl} alt="" className="absolute inset-0 h-full w-full object-cover opacity-25" />
                )}
                <div className="relative flex items-start justify-between gap-4 p-5">
                    <div>
                        <p className="font-label text-[10px] uppercase tracking-[0.22em] text-braid">{kindName(p)}</p>
                        {date ? (
                            <p className="mt-2 flex items-baseline gap-2">
                                <span className="font-display text-6xl font-black leading-none text-braid-bright">
                                    {date.getDate()}
                                </span>
                                <span className="font-label text-xs uppercase tracking-[0.18em] text-white/70">
                                    {date.toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })}
                                </span>
                            </p>
                        ) : (
                            <p className="mt-2 font-display text-3xl font-black uppercase leading-none text-white/70">
                                Date to be set
                            </p>
                        )}
                    </div>
                    <span
                        className={`whitespace-nowrap rounded-full px-2.5 py-1 font-label text-[10px] uppercase tracking-[0.14em] ${statusStyle[p.status]}`}
                    >
                        {STATUS_LABELS[p.status]}
                    </span>
                </div>
                <div className="relative h-1.5 bg-braid" />
            </div>

            <div className="flex flex-1 flex-col gap-4 p-5">
                <div>
                    <h3 className="font-display text-3xl font-extrabold uppercase leading-[0.95]">{p.title}</h3>
                    <p className="mt-2 text-sm text-parade/60 dark:text-white/50">{formatWhen(p.startsAt)}</p>
                    {p.venue && (
                        <p className="mt-1 flex items-center gap-1.5 text-sm text-parade/60 dark:text-white/50">
                            <MapPin className="h-3.5 w-3.5 shrink-0" /> {p.venue}
                        </p>
                    )}
                    {p.isJoint && (
                        <p className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-purple-600 dark:text-purple-300">
                            <HeartHandshake className="h-3.5 w-3.5" /> Joint with Lydia Ambassadors
                            {p.guestCount ? ` · ${p.guestCount} guests` : ''}
                        </p>
                    )}
                </div>

                {p.description && (
                    <p className="line-clamp-2 text-sm text-parade/70 dark:text-white/60">{p.description}</p>
                )}

                <div className="mt-auto flex items-end justify-between gap-4 border-t border-dashed border-parade/25 pt-4 dark:border-white/20">
                    <div>
                        <p className="font-label text-[10px] uppercase tracking-[0.18em] text-parade/50 dark:text-white/45">
                            Fee
                        </p>
                        <p className="font-display text-3xl font-black leading-none">
                            {isPaidProgramme(p) ? money(p.fee!) : 'Free'}
                        </p>
                    </div>
                    <div className="min-w-0 flex-1 text-right">
                        <p className="font-label text-[10px] uppercase tracking-[0.18em] text-parade/50 dark:text-white/45">
                            {registered} registered{p.capacity ? ` of ${p.capacity}` : ''}
                        </p>
                        {fill !== null && (
                            <div className="ml-auto mt-2 h-1.5 w-full max-w-[9rem] overflow-hidden rounded-full bg-parade/10 dark:bg-white/10">
                                <div className="h-full rounded-full bg-braid" style={{ width: `${fill}%` }} />
                            </div>
                        )}
                    </div>
                </div>

                {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
            </div>
        </article>
    );
}
