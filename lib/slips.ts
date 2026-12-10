import QRCode from 'qrcode';

export interface Credential {
    firstName: string;
    lastName: string;
    raNumber: string;
    tempPassword: string;
    /** True when the church admin chose it: the member keeps it. */
    chosen?: boolean;
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** Opens a print-ready sheet of credential slips (QR = RA number, reused later for programme check-in). */
export async function printSlips(churchName: string, credentials: Credential[]): Promise<boolean> {
    const qrs = await Promise.all(credentials.map((c) => QRCode.toDataURL(c.raNumber, { margin: 1, width: 160 })));
    const slips = credentials
        .map(
            (c, i) => `
        <div class="slip">
            <img src="${qrs[i]}" alt="QR" />
            <div>
                <div class="church">${esc(churchName)} · OGBA Royal Ambassadors</div>
                <div class="name">${esc(c.firstName)} ${esc(c.lastName)}</div>
                <div class="row"><span>RA Number</span><b>${esc(c.raNumber)}</b></div>
                <div class="row"><span>${c.chosen ? 'Password' : 'Temporary password'}</span><b class="mono">${esc(c.tempPassword)}</b></div>
                <div class="hint">${c.chosen ? 'Sign in with this password. You can change it in your profile. Keep it private.' : 'Sign in, then choose your own new password. Keep it private.'}</div>
            </div>
        </div>`,
        )
        .join('');
    const w = window.open('', '_blank');
    if (!w) return false;
    w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Member slips</title><style>
        body{font-family:system-ui,sans-serif;margin:16px;color:#0f172a}
        .grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}
        .slip{display:flex;gap:12px;align-items:center;border:1.5px dashed #94a3b8;border-radius:10px;padding:10px;break-inside:avoid}
        .slip img{width:96px;height:96px}
        .church{font-size:10px;text-transform:uppercase;letter-spacing:.06em;color:#475569}
        .name{font-size:16px;font-weight:700;margin:2px 0 6px}
        .row{font-size:12px;display:flex;flex-direction:column;margin-bottom:4px}
        .row span{color:#64748b;font-size:10px}
        .mono{font-family:ui-monospace,monospace;font-size:15px;letter-spacing:.08em}
        .hint{font-size:9px;color:#64748b;margin-top:4px}
        @media print{body{margin:8mm}}
    </style></head><body><div class="grid">${slips}</div></body></html>`);
    w.document.close();
    w.onload = () => w.print();
    return true;
}

/** CSV of the credentials so the executive keeps a record. */
export function credentialsCsv(credentials: Credential[]): string {
    const q = (v: string) => `"${v.replace(/"/g, '""')}"`;
    return [
        'First name,Last name,RA number,Password',
        ...credentials.map((c) => [c.firstName, c.lastName, c.raNumber, c.tempPassword].map(q).join(',')),
    ].join('\n');
}
