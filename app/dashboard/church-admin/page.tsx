'use client';

import ProtectedRoute from '@/components/ProtectedRoute';
import { useAuth } from '@/context/AuthContext';
import { useMemberStats } from '@/lib/members';
import { Award, BookOpen, Landmark, Ticket, Users } from 'lucide-react';
import { ActionRow, PageHead, Stat } from '@/components/dashboard/ui';

export default function ChurchAdminHomePage() {
    const { user } = useAuth();
    const counts = useMemberStats().data;
    const mine = counts?.byChurch[0];

    return (
        <ProtectedRoute allowedRoles={['CHURCH_ADMIN']}>
            <div className="mx-auto max-w-5xl space-y-8">
                <PageHead
                    eyebrow={user?.churches?.name ?? 'Church admin'}
                    title={
                        <>
                            Welcome back, <span className="text-braid">{user?.firstName}.</span>
                        </>
                    }
                />

                <div className="grid grid-cols-2 gap-4">
                    <Stat
                        tone="gold"
                        label="Members"
                        value={counts?.byRole.RA ?? 0}
                        note="Registered in your church"
                        icon={Users}
                    />
                    <Stat label="Active" value={mine?.raActive ?? 0} note="Can sit exams now" icon={Award} />
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                    <ActionRow
                        href="/dashboard/church-admin/members"
                        label="Church members"
                        hint="Register and manage your members"
                        icon={Users}
                    />
                    <ActionRow
                        href="/dashboard/church-admin/exam-fees"
                        label="Exam fees"
                        hint="Pay for members to sit their next rank"
                        icon={Ticket}
                    />
                    <ActionRow
                        href="/dashboard/church-admin/dues"
                        label="Annual dues"
                        hint="See what your church owes this year"
                        icon={Landmark}
                    />
                    <ActionRow
                        href="/dashboard/church-admin/exams"
                        label="My exams"
                        hint="Take your own rank exam"
                        icon={BookOpen}
                    />
                </div>
            </div>
        </ProtectedRoute>
    );
}
