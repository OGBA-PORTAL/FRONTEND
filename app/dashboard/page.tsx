'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Loader from '@/components/Loader';
import { useAuth } from '@/context/AuthContext';
import { homeFor } from '@/lib/roles';

/** /dashboard has no content of its own: send each signed-in user to the dashboard for their role. */
export default function DashboardIndexPage() {
    const { user, isLoading } = useAuth();
    const router = useRouter();

    useEffect(() => {
        if (isLoading) return;
        if (!user) router.replace('/login');
        else router.replace(homeFor(user.role));
    }, [user, isLoading, router]);

    return <Loader size="lg" className="min-h-screen" />;
}
