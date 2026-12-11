'use client';

import { use } from 'react';
import Link from 'next/link';
import ProtectedRoute from '@/components/ProtectedRoute';
import ProgrammeManager from '@/components/ProgrammeManager';

export default function AdminProgrammePage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = use(params);
    return (
        <ProtectedRoute allowedRoles={['SYSTEM_ADMIN', 'ASSOCIATION_OFFICER']}>
            <Link
                href="/dashboard/admin/programmes"
                className="inline-flex items-center gap-2 font-label text-[11px] uppercase tracking-[0.2em] text-parade/60 hover:text-parade dark:text-white/55 dark:hover:text-white"
            >
                ← All programmes
            </Link>
            <div className="mt-6">
                <ProgrammeManager id={id} scope="association" />
            </div>
        </ProtectedRoute>
    );
}
