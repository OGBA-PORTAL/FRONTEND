import * as XLSX from 'xlsx';
import { formatDateTime } from '@/lib/dues';

export type Stream = 'DUES' | 'EXAM_FEES' | 'PROGRAMME' | 'TEAM' | 'ORG_EXAM';
export type FeeSource = 'BACHS' | 'MANUAL' | 'ESTIMATE' | 'NOT_SET' | 'NONE';

export interface Totals {
    count: number;
    gross: number;
    /** The gateway charge payers added on top of their price. */
    payerFee: number;
    gatewayFee: number;
    portalFee: number;
    owedToOrganisations: number;
    net: number;
}
export interface Line {
    id: string;
    paidAt: string;
    stream: Stream;
    method: 'ONLINE' | 'MANUAL';
    churchId: string | null;
    church: string;
    organisation: string | null;
    payer: string;
    description: string;
    reference: string;
    gross: number;
    payerFee: number;
    gatewayFee: number | null;
    gatewayFeeSource: FeeSource;
    portalFee: number;
    owedToOrganisation: number;
    recordedBy: string | null;
}
export interface OwedItem {
    kind: 'DUES' | 'EXAM_FEE' | 'PROGRAMME' | 'TEAM';
    who: string;
    what: string;
    due: number;
    paid: number;
    owed: number;
    /** Annual dues only: has the church paid the half that opens exams? */
    examsOpen?: boolean;
}
/** One church's unpaid money today, with who owes each part. */
export interface Owing {
    churchId: string | null;
    church: string;
    dues: number;
    examFees: number;
    programmes: number;
    total: number;
    items: OwedItem[];
}
export interface Withdrawal {
    id: string;
    withdrawnAt: string;
    amount: number;
    fee: number;
    reference: string | null;
    note: string | null;
    recordedBy: string | null;
}

export interface PaymentReport {
    period: { from: string | null; to: string | null };
    rule: { percent: number | null; flat: number | null; cap: number | null };
    summary: {
        totals: Totals;
        gatewayFee: { actual: number; estimated: number; notSetCount: number };
        byStream: Record<string, Totals>;
        byMethod: Record<string, Totals>;
        byMonth: { month: string; totals: Totals }[];
        byChurch: { churchId: string | null; church: string; totals: Totals; byStream: Record<string, number> }[];
    };
    lines: Line[];
    held: {
        review: { id: string; createdAt: string; stream: Stream; amount: number; reason: string; resolved: boolean }[];
        reviewTotal: number;
        pendingCount: number;
        expiredCount: number;
    };
    outstanding: Owing[];
    organisations: {
        id: string;
        name: string;
        code: string;
        paidIn: number;
        portalFee: number;
        owed: number;
        payments: number;
        paidOut: number;
        balance: number;
    }[];
    withdrawals: {
        list: Withdrawal[];
        totals: { count: number; withdrawn: number; fees: number };
        /** All time, so it can be compared with the balance shown in the gateway's own dashboard. */
        position: { received: number; charges: number; withdrawn: number; withdrawalFees: number; atGateway: number };
    };
    reconciliation: { unapplied: { id: string; paidAt: string | null; stream: Stream; amount: number }[] };
}

export const STREAM_LABEL: Record<string, string> = {
    DUES: 'Annual dues',
    EXAM_FEES: 'Exam fees',
    PROGRAMME: 'Programmes',
    TEAM: 'Team fees',
    ORG_EXAM: 'Organisation exams',
};
export const FEE_LABEL: Record<FeeSource, string> = {
    BACHS: 'Actual',
    MANUAL: 'Actual (entered)',
    ESTIMATE: 'Estimated',
    NOT_SET: 'Not set',
    NONE: '—',
};

/** Naira with kobo, because a gateway charge is rarely a round number. */
export const naira = (n: number) =>
    new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN', minimumFractionDigits: 2 }).format(n);

export const monthLabel = (m: string) =>
    new Date(`${m}-01T12:00:00Z`).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' });

/** Sheets for the Excel export: summary, every payment, churches, organisations, held payments. */
export function exportWorkbook(r: PaymentReport, filename: string) {
    const t = r.summary.totals;
    const wb = XLSX.utils.book_new();
    const add = (name: string, rows: unknown[][]) =>
        XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows), name);
    add('Summary', [
        ['Royal Ambassadors, OGBA Association: payments report'],
        ['Period', `${r.period.from ?? 'start'} to ${r.period.to ?? 'today'}`],
        [],
        ['Total received (prices, without the charges payers added)', t.gross],
        ['Gateway charges paid by payers on top', t.payerFee],
        ['Gateway charges, actual', r.summary.gatewayFee.actual],
        ['Gateway charges, estimated', r.summary.gatewayFee.estimated],
        ['Online payments with no gateway charge set', r.summary.gatewayFee.notSetCount],
        ['Portal fees kept (organisation exams)', t.portalFee],
        ['Owed to organisations', t.owedToOrganisations],
        ['Net to the association', t.net],
        ['Withdrawn to the bank (period)', r.withdrawals.totals.withdrawn],
        ['Withdrawal fees (period)', r.withdrawals.totals.fees],
        ['Still at the gateway (all time)', r.withdrawals.position.atGateway],
        ['Held for review', r.held.reviewTotal],
        [],
        ['Stream', 'Payments', 'Received', 'Gateway charges', 'Net'],
        ...Object.entries(r.summary.byStream).map(([k, v]) => [
            STREAM_LABEL[k] ?? k,
            v.count,
            v.gross,
            v.gatewayFee,
            v.net,
        ]),
        [],
        ['Month', 'Payments', 'Received', 'Gateway charges', 'Net'],
        ...r.summary.byMonth.map((m) => [
            monthLabel(m.month),
            m.totals.count,
            m.totals.gross,
            m.totals.gatewayFee,
            m.totals.net,
        ]),
    ]);
    add('Payments', [
        [
            'Date and time',
            'Stream',
            'Method',
            'Church',
            'Organisation',
            'Payer',
            'Description',
            'Reference',
            'Received',
            'Charge paid by payer',
            'Gateway charge',
            'Charge is',
            'Portal fee',
            'Owed to organisation',
            'Recorded by',
        ],
        ...r.lines.map((l) => [
            formatDateTime(l.paidAt),
            STREAM_LABEL[l.stream],
            l.method === 'ONLINE' ? 'Online' : 'Recorded by hand',
            l.church,
            l.organisation ?? '',
            l.payer,
            l.description,
            l.reference,
            l.gross,
            l.payerFee,
            l.gatewayFee ?? '',
            FEE_LABEL[l.gatewayFeeSource],
            l.portalFee,
            l.owedToOrganisation,
            l.recordedBy ?? '',
        ]),
    ]);
    add('By church', [
        [
            'Church',
            'Payments',
            'Received',
            'Annual dues',
            'Exam fees',
            'Programmes',
            'Team fees',
            'Gateway charges',
            'Net',
        ],
        ...r.summary.byChurch.map((c) => [
            c.church,
            c.totals.count,
            c.totals.gross,
            c.byStream.DUES ?? 0,
            c.byStream.EXAM_FEES ?? 0,
            c.byStream.PROGRAMME ?? 0,
            c.byStream.TEAM ?? 0,
            c.totals.gatewayFee,
            c.totals.net,
        ]),
        [],
        ['Still owed today', 'Annual dues', 'Exam fees', 'Programmes', 'Total'],
        ...r.outstanding.map((o) => [o.church, o.dues, o.examFees, o.programmes, o.total]),
    ]);
    add('Who owes what', [
        ['Church', 'Owes', 'Who', 'For', 'Due', 'Paid', 'Still owed', 'Exams open'],
        ...r.outstanding.flatMap((o) =>
            o.items.map((i) => [
                o.church,
                { DUES: 'Annual dues', EXAM_FEE: 'Exam fee', PROGRAMME: 'Programme fee', TEAM: 'Team fee' }[i.kind],
                i.who,
                i.what,
                i.due,
                i.paid,
                i.owed,
                i.examsOpen === undefined ? '' : i.examsOpen ? 'Yes' : 'No',
            ]),
        ),
    ]);
    add('Organisations', [
        ['Organisation', 'Payments', 'Paid in', 'Portal fee kept', 'Owed to them', 'Paid out so far', 'Balance now'],
        ...r.organisations.map((o) => [o.name, o.payments, o.paidIn, o.portalFee, o.owed, o.paidOut, o.balance]),
    ]);
    add('Withdrawals', [
        ['Date and time', 'Reached the bank', 'Gateway fee', 'Reference', 'Note', 'Recorded by'],
        ...r.withdrawals.list.map((w) => [
            w.withdrawnAt,
            w.amount,
            w.fee,
            w.reference ?? '',
            w.note ?? '',
            w.recordedBy ?? '',
        ]),
    ]);
    add('Held payments', [
        ['Date and time', 'Stream', 'Amount', 'Reason', 'Status'],
        ...r.held.review.map((h) => [
            formatDateTime(h.createdAt),
            STREAM_LABEL[h.stream],
            h.amount,
            h.reason,
            h.resolved ? 'Resolved' : 'Held',
        ]),
    ]);
    XLSX.writeFile(wb, filename);
}
