'use client';

import { Award, BookOpen, CalendarDays, LayoutDashboard, User } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import DashboardShell, { type NavSection } from '@/components/dashboard/DashboardShell';

const sections: NavSection[] = [
    {
        items: [
            { href: '/dashboard/student', label: 'My dashboard', icon: LayoutDashboard, exact: true },
            { href: '/dashboard/student/exams', label: 'My exams', icon: BookOpen },
            { href: '/dashboard/student/programmes', label: 'Programmes', icon: CalendarDays },
            { href: '/dashboard/student/results', label: 'My results', icon: Award },
            { href: '/dashboard/student/profile', label: 'My profile', icon: User },
        ],
    },
];

export default function StudentLayout({ children }: { children: React.ReactNode }) {
    const { user } = useAuth();
    // outside candidates sit an organisation's exams: no programmes
    const nav =
        user?.role === 'EXTERNAL'
            ? sections.map((s) => ({ ...s, items: s.items.filter((i) => !i.href.endsWith('/programmes')) }))
            : sections;
    return (
        <DashboardShell
            portal="Member portal"
            crumb="Portal"
            sections={nav}
            profileHref="/dashboard/student/profile"
            paymentBanner
        >
            {children}
        </DashboardShell>
    );
}
