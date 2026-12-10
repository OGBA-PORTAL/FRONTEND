export type ProgrammeType = 'LTC' | 'CAMP' | 'HIKING' | 'CONVENTION' | 'LOVE_FEAST' | 'OTHER';
export type ProgrammeStatus = 'DRAFT' | 'PUBLISHED' | 'CLOSED' | 'CANCELLED';
export type PaymentStatus = 'NOT_REQUIRED' | 'PENDING' | 'PAID';

export interface Programme {
    id: string;
    title: string;
    type: ProgrammeType;
    kindLabel?: string | null;
    description: string | null;
    imageUrl: string | null;
    startsAt: string | null;
    endsAt: string | null;
    venue: string | null;
    registrationDeadline: string | null;
    capacity: number | null;
    fee: number | null;
    isJoint: boolean;
    status: ProgrammeStatus;
    registeredCount?: number;
    guestCount?: number;
    myRegistration?: { paymentStatus: PaymentStatus; checkedIn: boolean } | null;
}

export interface RegistrationRow {
    id: string;
    userId: string;
    paymentStatus: PaymentStatus;
    amountPaid: number;
    checkedInAt: string | null;
    churchName: string;
    member: { id: string; firstName: string; lastName: string; raNumber: string; churchId: string | null } | null;
}

export const TYPE_LABELS: Record<ProgrammeType, string> = {
    LTC: 'Leadership Training Camp',
    CAMP: 'Camp',
    HIKING: 'Hiking',
    CONVENTION: 'Convention',
    LOVE_FEAST: 'Love Feast',
    OTHER: 'Other event',
};

export const STATUS_LABELS: Record<ProgrammeStatus, string> = {
    DRAFT: 'Draft',
    PUBLISHED: 'Open',
    CLOSED: 'Closed',
    CANCELLED: 'Cancelled',
};

/** What the card calls this kind of event: the custom name for "Other", else the standard label. */
export const kindName = (p: Pick<Programme, 'type' | 'kindLabel'>) => (p.type === 'OTHER' && p.kindLabel?.trim() ? p.kindLabel.trim() : TYPE_LABELS[p.type]);

export const isPaidProgramme = (p: Pick<Programme, 'fee'>) => (p.fee ?? 0) > 0;

export const money = (n: number) => new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN', maximumFractionDigits: 0 }).format(n);

export const formatWhen = (iso: string | null) =>
    iso ? new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'Date to be announced';

/** <input type="datetime-local"> value from an ISO string, and back. */
export const toLocalInput = (iso: string | null) => (iso ? new Date(new Date(iso).getTime() - new Date(iso).getTimezoneOffset() * 60000).toISOString().slice(0, 16) : '');
export const fromLocalInput = (v: string) => (v ? new Date(v).toISOString() : null);

export function apiMessage(err: unknown, fallback: string): string {
    const r = (err as { response?: { data?: { message?: string; errors?: { path?: string; message: string }[] } } }).response?.data;
    return r?.errors?.[0] ? `${r.errors[0].path ? r.errors[0].path + ': ' : ''}${r.errors[0].message}` : (r?.message ?? fallback);
}
