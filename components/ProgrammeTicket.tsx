'use client';

import PayChoice from '@/components/PayChoice';
import type { Instalment } from '@/lib/payments';
import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import '@fontsource/big-shoulders/800.css';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/600.css';
import {
    Award,
    CalendarDays,
    Flag,
    HeartHandshake,
    Landmark,
    Loader2,
    MapPin,
    Medal,
    Sun,
    Tent,
    Users,
    Wallet,
} from 'lucide-react';
import { Programme, ProgrammeType, isPaidProgramme, kindName, money } from '@/lib/programmes';
import s from './ProgrammeTicket.module.css';

const GLYPHS: Record<ProgrammeType, typeof Flag> = {
    RA_WEEK: Flag,
    PARADE_COMPETITION: Medal,
    ASVC: Sun,
    CONFERENCE_IN_SESSION: Users,
    CONFERENCE_CAMP: Tent,
    CONVENTION_IN_SESSION: Landmark,
    LEADERSHIP_TRAINING_CONFERENCE: Award,
    OTHER: CalendarDays,
};

const SEGMENTS = 20;

/** "Closes in 3 days" / "Closes today" — or null once there is nothing useful to say. */
function deadlineText(iso: string | null, now = new Date()): string | null {
    if (!iso) return null;
    const ms = new Date(iso).getTime() - now.getTime();
    if (ms <= 0) return null;
    const days = Math.floor(ms / 86_400_000);
    if (days >= 1) return `Registration closes in ${days} day${days === 1 ? '' : 's'}`;
    return 'Registration closes today';
}

interface Props {
    p: Programme;
    /** The signed-in member: their RA number is the QR on the pass. */
    raNumber: string;
    busy: boolean;
    onRegister: () => void;
    onCancel: () => void;
    /** Pay what is owed online; shown on an unpaid registration. */
    onPayOnline?: (instalment: Instalment, amount: number) => void;
    /** Shown on a registered pass when the event asks questions. */
    onEditDetails?: () => void;
}

export default function ProgrammeTicket({
    p,
    raNumber,
    busy,
    onRegister,
    onCancel,
    onEditDetails,
    onPayOnline,
}: Props) {
    const isTeam = p.entryMode === 'TEAM';
    const [qr, setQr] = useState<string | null>(null);
    const mine = p.myRegistration;
    const paid = isPaidProgramme(p);
    const Glyph = GLYPHS[p.type];

    useEffect(() => {
        if (!mine) return;
        let live = true;
        QRCode.toDataURL(raNumber, { margin: 1, width: 224, color: { dark: '#0E1A45', light: '#FFFFFF' } }).then(
            (url) => live && setQr(url),
        );
        return () => {
            live = false;
        };
    }, [mine, raNumber]);

    // eslint-disable-next-line @next/next/no-img-element -- generated data URL, nothing to optimise
    const qrImage = qr ? (
        <img className={s.qr} src={qr} alt={`QR code for ${raNumber}`} />
    ) : (
        <div className={s.qrSkeleton} />
    );

    const start = p.startsAt ? new Date(p.startsAt) : null;
    const registered = p.registeredCount ?? 0;
    const filled = p.capacity ? Math.min(SEGMENTS, Math.ceil((registered / p.capacity) * SEGMENTS)) : 0;
    const isFull = !!p.capacity && registered >= p.capacity;
    const closesIn = p.status === 'PUBLISHED' ? deadlineText(p.registrationDeadline) : null;
    const stateLabel =
        p.status === 'CANCELLED' ? 'Cancelled' : p.status === 'CLOSED' ? 'Registration closed' : 'Not open yet';

    return (
        <div className={`${s.wrap}`}>
            <article className={s.ticket} aria-label={p.title}>
                <div className={s.poster}>
                    {p.imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element -- remote Supabase Storage URL, not known at build time
                        <img src={p.imageUrl} alt="" />
                    ) : (
                        <Glyph className={s.glyph} aria-hidden />
                    )}
                    <span className={s.kind}>{kindName(p)}</span>
                </div>

                <div className={s.main}>
                    {mine && (
                        <div className={`${s.stamp} ${mine.checkedIn ? s.attended : ''}`}>
                            {mine.checkedIn ? 'Attended' : 'Registered'}
                        </div>
                    )}
                    <div className={s.eyebrow}>{p.isJoint ? 'Joint programme' : 'OGBA Royal Ambassadors'}</div>
                    <h3 className={s.title}>{p.title}</h3>
                    <div className={s.facts}>
                        {p.venue && (
                            <div className={s.fact}>
                                <MapPin aria-hidden /> {p.venue}
                            </div>
                        )}
                        <div className={s.fact}>
                            <Wallet aria-hidden /> {paid ? `${money(p.fee!)} per person` : 'Free to attend'}
                        </div>
                        {p.isJoint && (
                            <div className={`${s.fact} ${s.joint}`}>
                                <HeartHandshake aria-hidden /> With Lydia Ambassadors
                                {p.guestCount ? ` · ${p.guestCount} guests` : ''}
                            </div>
                        )}
                    </div>
                    <div className={s.places}>
                        {p.capacity ? (
                            <div
                                className={`${s.meter} ${isFull ? s.full : ''}`}
                                role="img"
                                aria-label={`${registered} of ${p.capacity} places taken`}
                            >
                                {Array.from({ length: SEGMENTS }, (_, i) => (
                                    <i key={i} className={i < filled ? s.on : ''} />
                                ))}
                            </div>
                        ) : null}
                        <div className={s.placesText}>
                            <span>
                                <b>{registered}</b> registered{p.capacity ? ` of ${p.capacity}` : ''}
                            </span>
                            {isFull && !mine && <span>Full</span>}
                        </div>
                    </div>
                </div>

                <aside className={s.stub}>
                    <div className={s.date}>
                        <span className={s.month}>
                            {start ? start.toLocaleString('en-GB', { month: 'short' }) : 'Date'}
                        </span>
                        <span className={`${s.day} ${start ? '' : s.dayTba}`}>{start ? start.getDate() : 'TBA'}</span>
                        {start && (
                            <span className={s.time}>
                                {start.toLocaleString('en-GB', { weekday: 'short' })} ·{' '}
                                {start.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}
                            </span>
                        )}
                    </div>

                    <div className={s.action}>
                        {mine ? (
                            <>
                                <div className={s.pass}>
                                    {qrImage}
                                    <div>
                                        <div className={s.admit}>Admit one</div>
                                        <div className={s.ra}>{raNumber}</div>
                                        <div className={s.hint}>Show this at the gate</div>
                                    </div>
                                </div>
                                {paid &&
                                    (mine.paymentStatus === 'PAID' ? (
                                        <div className={s.paid}>{isTeam ? 'Team fee paid' : 'Paid in full'}</div>
                                    ) : (
                                        <div className={s.owe}>
                                            {isTeam
                                                ? `Your church admin pays the team fee of ${money(p.fee!)}.`
                                                : `Pay ${money(p.fee!)} online, or to your church admin, to confirm your place.`}
                                        </div>
                                    ))}
                                {paid && !isTeam && mine.paymentStatus !== 'PAID' && onPayOnline && (
                                    <PayChoice
                                        className={s.cta}
                                        due={Number(p.fee)}
                                        paid={Number(mine.amountPaid ?? 0)}
                                        busy={busy}
                                        onPay={onPayOnline}
                                    >
                                        <span>Pay online</span>
                                        <span className={s.price}>
                                            {money(Math.max(Number(p.fee) - Number(mine.amountPaid ?? 0), 0))}
                                        </span>
                                    </PayChoice>
                                )}
                                {onEditDetails && !isTeam && (p.formFields?.length ?? 0) > 0 && !mine.checkedIn && (
                                    <button className={s.link} onClick={onEditDetails}>
                                        Edit my details
                                    </button>
                                )}
                                {!isTeam && !mine.checkedIn && mine.paymentStatus !== 'PAID' && (
                                    <button className={s.link} onClick={onCancel} disabled={busy}>
                                        Cancel my registration
                                    </button>
                                )}
                            </>
                        ) : isTeam && p.status === 'PUBLISHED' ? (
                            <div className={s.closed}>
                                Your church admin enters your church&apos;s team for this event.
                            </div>
                        ) : p.status === 'PUBLISHED' && !isFull ? (
                            <>
                                <button className={s.cta} onClick={onRegister} disabled={busy}>
                                    <span>{busy ? 'Registering…' : 'Register'}</span>
                                    {busy ? (
                                        <Loader2 className="animate-spin" size={16} aria-hidden />
                                    ) : (
                                        <span className={s.price}>{paid ? money(p.fee!) : 'Free'}</span>
                                    )}
                                </button>
                                {closesIn && <div className={s.deadline}>{closesIn}</div>}
                            </>
                        ) : (
                            <div className={s.closed}>
                                {isFull && p.status === 'PUBLISHED' ? 'All places taken' : stateLabel}
                            </div>
                        )}
                    </div>
                </aside>
            </article>
        </div>
    );
}
