import { Calendar, MapPin, Users, Wallet, HeartHandshake } from 'lucide-react';
import { Programme, STATUS_LABELS, formatWhen, isPaidProgramme, kindName, money } from '@/lib/programmes';

const statusStyle: Record<string, string> = {
    DRAFT: 'bg-slate-100 text-slate-600',
    PUBLISHED: 'bg-emerald-100 text-emerald-700',
    CLOSED: 'bg-amber-100 text-amber-700',
    CANCELLED: 'bg-red-100 text-red-600',
};

/** One programme as a card. `actions` is whatever the page needs (register button, manage link …). */
export default function ProgrammeCard({ p, actions }: { p: Programme; actions?: React.ReactNode }) {
    return (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col">
            {p.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element -- remote Supabase Storage URL, not known at build time
                <img src={p.imageUrl} alt="" className="h-40 w-full object-cover" />
            ) : (
                <div
                    className="h-40 w-full flex items-center justify-center text-white text-lg font-bold px-4 text-center"
                    style={{ background: 'linear-gradient(135deg, #1e3a8a, #3b82f6)' }}
                >
                    {kindName(p)}
                </div>
            )}
            <div className="p-5 flex flex-col gap-3 flex-1">
                <div className="flex items-start justify-between gap-2">
                    <h3 className="font-bold text-slate-900 dark:text-slate-100 leading-snug">{p.title}</h3>
                    <span
                        className={`text-xs font-semibold px-2 py-1 rounded-full whitespace-nowrap ${statusStyle[p.status]}`}
                    >
                        {STATUS_LABELS[p.status]}
                    </span>
                </div>
                <div className="text-sm text-slate-500 dark:text-slate-400 space-y-1.5">
                    <div className="flex items-center gap-2">
                        <Calendar className="w-4 h-4" /> {formatWhen(p.startsAt)}
                    </div>
                    {p.venue && (
                        <div className="flex items-center gap-2">
                            <MapPin className="w-4 h-4" /> {p.venue}
                        </div>
                    )}
                    <div className="flex items-center gap-2">
                        <Wallet className="w-4 h-4" /> {isPaidProgramme(p) ? money(p.fee!) : 'Free'}
                    </div>
                    <div className="flex items-center gap-2">
                        <Users className="w-4 h-4" /> {p.registeredCount ?? 0} registered
                        {p.capacity ? ` of ${p.capacity}` : ''}
                    </div>
                    {p.isJoint && (
                        <div className="flex items-center gap-2 text-purple-600">
                            <HeartHandshake className="w-4 h-4" /> Joint with Lydia Ambassadors
                            {p.guestCount ? ` · ${p.guestCount} guests` : ''}
                        </div>
                    )}
                </div>
                {p.description && (
                    <p className="text-sm text-slate-600 dark:text-slate-300 line-clamp-3">{p.description}</p>
                )}
                {actions && <div className="mt-auto pt-2 flex flex-wrap gap-2">{actions}</div>}
            </div>
        </div>
    );
}
