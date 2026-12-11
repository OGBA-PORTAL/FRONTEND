'use client';

import { BarChart3, BookOpen, LayoutDashboard, UserCircle, Users, Wallet } from 'lucide-react';
import DashboardShell, { type NavSection } from '@/components/dashboard/DashboardShell';

const sections: NavSection[] = [
    {
        items: [
            { href: '/dashboard/org', label: 'Overview', icon: LayoutDashboard, exact: true },
            { href: '/dashboard/org/exams', label: 'Exams', icon: BookOpen },
            { href: '/dashboard/org/candidates', label: 'Candidates', icon: Users },
            { href: '/dashboard/org/results', label: 'Results', icon: BarChart3 },
            { href: '/dashboard/org/money', label: 'Money', icon: Wallet },
        ],
    },
    { title: 'Account', items: [{ href: '/dashboard/org/profile', label: 'My profile', icon: UserCircle }] },
];

export default function OrgLayout({ children }: { children: React.ReactNode }) {
    return (
        <DashboardShell
            portal="Organisation portal"
            crumb="Organisation"
            sections={sections}
            profileHref="/dashboard/org/profile"
        >
            {children}
        </DashboardShell>
    );
}
