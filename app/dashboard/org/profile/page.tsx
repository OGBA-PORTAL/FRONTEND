'use client';

import ProtectedRoute from '@/components/ProtectedRoute';
import ProfileView from '@/components/dashboard/ProfileView';

export default function ProfilePage() {
    return (
        <ProtectedRoute>
            <ProfileView />
        </ProtectedRoute>
    );
}
