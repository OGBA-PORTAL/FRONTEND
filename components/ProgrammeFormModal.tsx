'use client';

import { useState } from 'react';
import { Loader2, X } from 'lucide-react';
import api from '@/lib/api';
import { useToast } from '@/context/ToastContext';
import { Programme, ProgrammeStatus, ProgrammeType, STATUS_LABELS, TYPE_LABELS, apiMessage, fromLocalInput, toLocalInput } from '@/lib/programmes';

const input = 'w-full px-3 py-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 rounded-lg text-sm focus:outline-none focus:border-blue-500';
const label = 'block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1';

/** Shrinks a poster in the browser so uploads stay small and fast on weak connections. */
async function compressImage(file: File, maxSide = 1400): Promise<Blob> {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not process image'))), 'image/jpeg', 0.85));
}

export default function ProgrammeFormModal({ programme, onClose, onSaved }: { programme: Programme | null; onClose: () => void; onSaved: () => void }) {
    const toast = useToast();
    const [busy, setBusy] = useState(false);
    const [file, setFile] = useState<File | null>(null);
    const [f, setF] = useState({
        title: programme?.title ?? '',
        type: (programme?.type ?? 'OTHER') as ProgrammeType,
        description: programme?.description ?? '',
        venue: programme?.venue ?? '',
        startsAt: toLocalInput(programme?.startsAt ?? null),
        endsAt: toLocalInput(programme?.endsAt ?? null),
        registrationDeadline: toLocalInput(programme?.registrationDeadline ?? null),
        capacity: programme?.capacity ? String(programme.capacity) : '',
        fee: programme?.fee ? String(programme.fee) : '',
        isJoint: programme?.isJoint ?? false,
        status: (programme?.status ?? 'DRAFT') as ProgrammeStatus,
    });
    const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((s) => ({ ...s, [k]: v }));

    const save = async (e: React.FormEvent) => {
        e.preventDefault();
        setBusy(true);
        const body = {
            title: f.title,
            type: f.type,
            description: f.description || null,
            venue: f.venue || null,
            startsAt: fromLocalInput(f.startsAt),
            endsAt: fromLocalInput(f.endsAt),
            registrationDeadline: fromLocalInput(f.registrationDeadline),
            capacity: f.capacity ? Number(f.capacity) : null,
            fee: f.fee ? Number(f.fee) : null,
            isJoint: f.isJoint,
            status: f.status,
        };
        try {
            const res = programme ? await api.patch(`/programmes/${programme.id}`, body) : await api.post('/programmes', body);
            const id: string = res.data.data.programme.id;
            if (file) {
                try {
                    await api.post(`/programmes/${id}/image`, await compressImage(file), { headers: { 'Content-Type': 'image/jpeg' } });
                } catch (err) {
                    toast.error('Programme saved, poster failed', apiMessage(err, 'Try uploading the poster again.'));
                }
            }
            onSaved();
            onClose();
        } catch (err) {
            toast.error('Could not save', apiMessage(err, 'Please check the form.'));
        } finally {
            setBusy(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
            <form onSubmit={save} className="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-2xl max-h-[92vh] flex flex-col">
                <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                    <h2 className="font-bold text-lg dark:text-slate-100">{programme ? 'Edit programme' : 'New programme'}</h2>
                    <button type="button" onClick={onClose} aria-label="Close"><X className="w-5 h-5 text-slate-500" /></button>
                </div>
                <div className="p-5 overflow-y-auto space-y-4">
                    <div className="grid sm:grid-cols-2 gap-4">
                        <div className="sm:col-span-2"><label className={label}>Title *</label><input className={input} value={f.title} onChange={(e) => set('title', e.target.value)} required minLength={2} /></div>
                        <div><label className={label}>Type</label>
                            <select className={input} value={f.type} onChange={(e) => set('type', e.target.value as ProgrammeType)}>{Object.entries(TYPE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
                        <div><label className={label}>Status</label>
                            <select className={input} value={f.status} onChange={(e) => set('status', e.target.value as ProgrammeStatus)}>{Object.entries(STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
                        <div><label className={label}>Starts</label><input type="datetime-local" className={input} value={f.startsAt} onChange={(e) => set('startsAt', e.target.value)} /></div>
                        <div><label className={label}>Ends</label><input type="datetime-local" className={input} value={f.endsAt} onChange={(e) => set('endsAt', e.target.value)} /></div>
                        <div><label className={label}>Registration deadline</label><input type="datetime-local" className={input} value={f.registrationDeadline} onChange={(e) => set('registrationDeadline', e.target.value)} /></div>
                        <div><label className={label}>Venue</label><input className={input} value={f.venue} onChange={(e) => set('venue', e.target.value)} /></div>
                        <div><label className={label}>Fee per person (₦) — empty = free</label><input type="number" min="0" className={input} value={f.fee} onChange={(e) => set('fee', e.target.value)} /></div>
                        <div><label className={label}>Capacity — empty = unlimited</label><input type="number" min="1" className={input} value={f.capacity} onChange={(e) => set('capacity', e.target.value)} /></div>
                    </div>
                    <div><label className={label}>Description</label><textarea rows={4} className={input} value={f.description} onChange={(e) => set('description', e.target.value)} /></div>
                    <label className="flex items-center gap-2 text-sm dark:text-slate-200"><input type="checkbox" checked={f.isJoint} onChange={(e) => set('isJoint', e.target.checked)} /> Joint programme — Lydia Ambassadors attend as guests</label>
                    <div><label className={label}>Poster / picture {programme?.imageUrl && '(choose a file to replace the current one)'}</label>
                        <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="text-sm dark:text-slate-200" /></div>
                </div>
                <div className="p-4 border-t border-slate-100 dark:border-slate-800 flex justify-end gap-2">
                    <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm dark:text-slate-200">Cancel</button>
                    <button disabled={busy} className="px-5 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold flex items-center gap-2 disabled:opacity-60">{busy && <Loader2 className="w-4 h-4 animate-spin" />} Save</button>
                </div>
            </form>
        </div>
    );
}
