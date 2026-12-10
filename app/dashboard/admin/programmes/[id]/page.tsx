'use client';

import { use } from 'react';
import Link from 'next/link';
import ProtectedRoute from '@/components/ProtectedRoute';
import ProgrammeManager from '@/components/ProgrammeManager';

export default function AdminProgrammePage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = use(params);
    return (
        <ProtectedRoute allowedRoles={['SYSTEM_ADMIN', 'ASSOCIATION_OFFICER']}>
            <Link href="/dashboard/admin/programmes" className="text-sm text-blue-600 hover:underline">
                ← All programmes
            </Link>
            <div className="mt-4">
                <ProgrammeManager id={id} scope="association" />
            </div>
        </ProtectedRoute>
    );
}
