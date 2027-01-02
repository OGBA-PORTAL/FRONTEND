/**
 * The charge the payer adds on top of the price, so the association receives the full price. Mirrors the server
 * (BACKEND src/domain/gatewayFees.ts), which is what actually decides the amount; this is only for showing it.
 * Bachs's naira rates: bank transfer 1.5%, card 2%, each never more than ₦2,000 on one payment.
 */
export type PayMethod = 'CARD' | 'TRANSFER';

export const FEE_RULES: Record<PayMethod, { percent: number; cap: number; label: string; hint: string }> = {
    TRANSFER: {
        percent: 1.5,
        cap: 2000,
        label: 'Bank transfer',
        hint: 'Pay from your bank app or with a transfer code',
    },
    CARD: { percent: 2, cap: 2000, label: 'Card', hint: 'Visa or Mastercard issued in Nigeria' },
};

const cents = (n: number) => Math.round(n * 100);

function gatewayCharge(total: number, m: PayMethod): number {
    const r = FEE_RULES[m];
    return Math.min(Math.ceil((cents(total) * r.percent) / 100), cents(r.cap)) / 100;
}

export function payerFee(price: number, m: PayMethod): number {
    if (!(price > 0)) return 0;
    const r = FEE_RULES[m];
    const p = cents(price);
    const grossedUp = Math.ceil(p / (1 - r.percent / 100));
    const total = grossedUp - p > cents(r.cap) ? p + cents(r.cap) : grossedUp;
    let fee = total - p;
    while (p + fee - cents(gatewayCharge((p + fee) / 100, m)) < p) fee += 1;
    return fee / 100;
}

export const quote = (price: number, m: PayMethod) => {
    const fee = payerFee(price, m);
    return { fee, total: (cents(price) + cents(fee)) / 100 };
};

/** Naira to the kobo: charges are rarely whole numbers, so ₦152.29 must not read as ₦152. */
export const naira2 = (n: number) =>
    new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN', minimumFractionDigits: 2 }).format(n);
