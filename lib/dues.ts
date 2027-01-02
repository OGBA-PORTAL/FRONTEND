export interface DuesYear {
    id: string;
    year: number;
    amount: number;
    dueDate: string | null;
    note: string | null;
    totals?: {
        churches: number;
        paid: number;
        expected: number;
        collected: number;
        outstanding: number;
        /** Churches the admin has not given an amount to yet. */
        notSet: number;
    };
    myDues?: ChurchDues | null;
}
export interface ChurchDues {
    id: string;
    churchId: string;
    churchName?: string;
    amountDue: number;
    amountPaid: number;
    paymentStatus: 'PENDING' | 'PAID';
    paidAt: string | null;
    /** Set when the association lets this church's members sit exams although the dues are only part paid. */
    examsAllowedAt?: string | null;
}
/** One church in the association's year view. A church with no amount yet has id and amountDue null. */
export interface ChurchDuesRow {
    id: string | null;
    churchId: string;
    churchName: string;
    amountDue: number | null;
    amountPaid: number;
    paymentStatus: 'PENDING' | 'PAID' | null;
    lastPaymentAt?: string | null;
    examsAllowedAt?: string | null;
}
export interface DuesPayment {
    id: string;
    amount: number;
    note: string | null;
    createdAt: string;
}

/** Reads a church-and-amount sheet (Church, Amount) and matches the church names to real churches. */
export function matchAmounts(
    rows: Record<string, unknown>[],
    churches: { id: string; name: string }[],
): { amounts: Record<string, string>; unmatched: string[] } {
    const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, ' ');
    const byName = new Map(churches.map((c) => [norm(c.name), c.id]));
    const amounts: Record<string, string> = {};
    const unmatched: string[] = [];
    for (const r of rows) {
        const key = (re: RegExp) => Object.keys(r).find((k) => re.test(k.trim().toLowerCase()));
        const name = String(r[key(/church/) ?? ''] ?? '').trim();
        const raw = String(r[key(/amount|due|fee/) ?? ''] ?? '').replace(/[₦,\s]/g, '');
        if (!name) continue;
        const id = byName.get(norm(name));
        if (id && raw !== '' && Number(raw) >= 0) amounts[id] = raw;
        else unmatched.push(name);
    }
    return { amounts, unmatched };
}

export const formatDate = (d: string | null) =>
    d ? new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
/** Date and time with am/pm, e.g. "11 Dec 2026, 3:42 pm", for knowing when money came in. */
export const formatDateTime = (d: string | null) =>
    d
        ? new Date(d).toLocaleString('en-GB', {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
              hour: 'numeric',
              minute: '2-digit',
              hour12: true,
          })
        : '';
export const isOverdue = (y: Pick<DuesYear, 'dueDate'>, paid: boolean) =>
    !paid && !!y.dueDate && new Date(y.dueDate) < new Date(new Date().toDateString());

/** A church's members may sit exams once it has paid this share of its annual dues (or the association allows them). */
export const DUES_EXAM_SHARE = 0.5;
/** The least a church must have paid for exams to open: half the amount due, to the kobo. */
export const duesNeededForExams = (amountDue: number): number =>
    Math.ceil(Math.round(amountDue * 100) * DUES_EXAM_SHARE) / 100;
/** Has the church paid enough for its members to sit exams? (Without counting an association permission.) */
export const paidEnoughForExams = (amountDue: number, amountPaid: number): boolean =>
    Number(amountDue) <= 0 ||
    Math.round(Number(amountPaid) * 100) >= Math.round(duesNeededForExams(Number(amountDue)) * 100);
