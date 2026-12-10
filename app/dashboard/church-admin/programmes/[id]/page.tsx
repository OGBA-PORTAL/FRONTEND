'use client';

import { use } from 'react';
import Link from 'next/link';
import ProtectedRoute from '@/components/ProtectedRoute';
import ProgrammeManager from '@/components/ProgrammeManager';

export default function ChurchProgrammePage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = use(params);
    return (
        <ProtectedRoute allowedRoles={['CHURCH_ADMIN']}>
            <Link href="/dashboard/church-admin/programmes" className="text-sm text-blue-600 hover:underline">
                ← All programmes
            </Link>
            <div className="mt-4">
                <ProgrammeManager id={id} scope="church" />
            </div>
        </ProtectedRoute>
    );
}
