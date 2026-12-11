'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Loader from '@/components/Loader';
import { useAuth } from '@/context/AuthContext';
import { homeFor } from '@/lib/roles';
import { UserRole } from '@/lib/types';

interface ProtectedRouteProps {
    children: React.ReactNode;
    allowedRoles?: UserRole[];
}

export default function ProtectedRoute({ children, allowedRoles }: ProtectedRouteProps) {
    const { user, isAuthenticated, isLoading, hasRole } = useAuth();
    const router = useRouter();

    useEffect(() => {
        if (isLoading) return;

        if (!isAuthenticated) {
            router.replace('/login');
            return;
        }

        if (allowedRoles && !hasRole(...allowedRoles)) {
            // Redirect to the appropriate dashboard based on role
            router.replace(homeFor(user!.role));
        }
    }, [isAuthenticated, isLoading, allowedRoles, hasRole, router, user]);

    if (isLoading) return <Loader size="lg" className="min-h-[60vh]" />;

    if (!isAuthenticated) return null;
    if (allowedRoles && !hasRole(...allowedRoles)) return null;

    return <>{children}</>;
}
