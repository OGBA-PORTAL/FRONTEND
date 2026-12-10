export interface DuesYear {
    id: string;
    year: number;
    amount: number;
    dueDate: string | null;
    note: string | null;
    totals?: { churches: number; paid: number; expected: number; collected: number; outstanding: number };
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
}
export interface DuesPayment {
    id: string;
    amount: number;
    note: string | null;
    createdAt: string;
}

export const formatDate = (d: string | null) =>
    d ? new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
export const isOverdue = (y: Pick<DuesYear, 'dueDate'>, paid: boolean) =>
    !paid && !!y.dueDate && new Date(y.dueDate) < new Date(new Date().toDateString());
