'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

/** /dashboard has no content of its own: send each signed-in user to the dashboard for their role. */
export default function DashboardIndexPage() {
    const { user, isLoading } = useAuth();
    const router = useRouter();

    useEffect(() => {
        if (isLoading) return;
        if (!user) router.replace('/login');
        else if (user.role === 'SYSTEM_ADMIN' || user.role === 'ASSOCIATION_OFFICER')
            router.replace('/dashboard/admin');
        else if (user.role === 'CHURCH_ADMIN') router.replace('/dashboard/church-admin');
        else router.replace('/dashboard/student');
    }, [user, isLoading, router]);

    return (
        <div className="flex min-h-screen items-center justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
        </div>
    );
}
