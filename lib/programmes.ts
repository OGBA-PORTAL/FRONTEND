export type ProgrammeType =
    | 'RA_WEEK'
    | 'PARADE_COMPETITION'
    | 'ASVC'
    | 'CONFERENCE_IN_SESSION'
    | 'CONFERENCE_CAMP'
    | 'CONVENTION_IN_SESSION'
    | 'LEADERSHIP_TRAINING_CONFERENCE'
    | 'OTHER';
export type FieldType = 'TEXT' | 'LONG_TEXT' | 'NUMBER' | 'YES_NO' | 'CHOICE' | 'DATE';
export interface FormField {
    id: string;
    label: string;
    type: FieldType;
    required: boolean;
    help?: string | null;
    options?: string[];
}
export type Responses = Record<string, string | number | boolean>;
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
    formFields?: FormField[];
    entryMode?: 'INDIVIDUAL' | 'TEAM';
    teamMin?: number | null;
    teamMax?: number | null;
    status: ProgrammeStatus;
    registeredCount?: number;
    guestCount?: number;
    myRegistration?: { paymentStatus: PaymentStatus; checkedIn: boolean; responses?: Responses } | null;
}

export interface RegistrationRow {
    id: string;
    userId: string;
    paymentStatus: PaymentStatus;
    amountPaid: number;
    checkedInAt: string | null;
    responses?: Responses;
    teamId?: string | null;
    churchName: string;
    member: { id: string; firstName: string; lastName: string; raNumber: string; churchId: string | null } | null;
}

export const TYPE_LABELS: Record<ProgrammeType, string> = {
    RA_WEEK: 'RA Week',
    PARADE_COMPETITION: 'Parade Competition',
    ASVC: 'ASVC',
    CONFERENCE_IN_SESSION: 'Conference in Session',
    CONFERENCE_CAMP: 'Conference Camp',
    CONVENTION_IN_SESSION: 'Convention in Session',
    LEADERSHIP_TRAINING_CONFERENCE: 'Leadership Training Conference',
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

// ---------- registration questions ----------

export const FIELD_TYPE_LABELS: Record<FieldType, string> = {
    TEXT: 'Short answer',
    LONG_TEXT: 'Long answer',
    NUMBER: 'Number',
    YES_NO: 'Yes / No',
    CHOICE: 'Pick one',
    DATE: 'Date',
};

export const newFieldId = () => `q_${Math.random().toString(36).slice(2, 8)}`;

const q = (label: string, type: FieldType, required: boolean, extra: Partial<FormField> = {}): Omit<FormField, 'id'> => ({ label, type, required, ...extra });
const EMERGENCY = [q('Emergency contact name', 'TEXT', true), q('Emergency contact phone', 'TEXT', true)];
const HEALTH = q('Allergies or health needs', 'LONG_TEXT', false, { help: 'Anything the organisers should know' });
const SHIRT = q('Shirt size', 'CHOICE', true, { options: ['S', 'M', 'L', 'XL', 'XXL'] });
const BED = q('Needs accommodation', 'YES_NO', true);
const ATTENDING = q('Attending as', 'CHOICE', true, { options: ['Delegate', 'Observer', 'Official'] });

/** Starting points per kind of event. The admin edits freely: these only save typing. */
export const SUGGESTED_QUESTIONS: Record<ProgrammeType, Omit<FormField, 'id'>[]> = {
    RA_WEEK: [],
    PARADE_COMPETITION: [q('Parade theme or style', 'TEXT', false), q('Team leader phone', 'TEXT', true), q('Uniform ready', 'YES_NO', true)],
    ASVC: [q('Age', 'NUMBER', true), ...EMERGENCY, HEALTH],
    CONFERENCE_IN_SESSION: [ATTENDING, BED],
    CONFERENCE_CAMP: [SHIRT, BED, ...EMERGENCY, HEALTH],
    CONVENTION_IN_SESSION: [ATTENDING, BED],
    LEADERSHIP_TRAINING_CONFERENCE: [SHIRT, BED, ...EMERGENCY, HEALTH],
    OTHER: [],
};

/** Which required questions are still unanswered (the server checks again; this just saves a round trip). */
export function missingAnswers(fields: FormField[], values: Responses): Record<string, string> {
    const errors: Record<string, string> = {};
    for (const f of fields) {
        const v = values[f.id];
        const blank = v === undefined || v === null || (typeof v === 'string' && v.trim() === '');
        if (f.required && blank) errors[f.id] = 'Required';
    }
    return errors;
}

/** An answer as readable text, for tables and exports. */
export function answerText(f: FormField, v: Responses[string] | undefined): string {
    if (v === undefined || v === '') return '';
    return f.type === 'YES_NO' ? (v ? 'Yes' : 'No') : String(v);
}

export interface Team {
    id: string;
    name: string;
    churchId: string;
    churchName: string;
    captainId: string | null;
    responses: Responses;
    paymentStatus: PaymentStatus;
    amountPaid: number;
    members: { id: string; name: string; raNumber: string; checkedIn: boolean }[];
}
