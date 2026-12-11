'use client';

import {
    AlertTriangle,
    BarChart3,
    BookOpen,
    CalendarDays,
    Church,
    FileText,
    Building2,
    LayoutDashboard,
    Landmark,
    Ticket,
    UserCircle,
    Users,
} from 'lucide-react';
import DashboardShell, { type NavSection } from '@/components/dashboard/DashboardShell';

const sections: NavSection[] = [
    {
        items: [
            { href: '/dashboard/admin', label: 'Overview', icon: LayoutDashboard, exact: true },
            { href: '/dashboard/admin/exams', label: 'Exam management', icon: BookOpen },
            { href: '/dashboard/admin/users', label: 'Members', icon: Users },
            { href: '/dashboard/admin/churches', label: 'Churches', icon: Church },
            { href: '/dashboard/admin/organisations', label: 'Organisations', icon: Building2 },
            { href: '/dashboard/admin/results', label: 'Results', icon: BarChart3 },
        ],
    },
    {
        title: 'Money',
        items: [
            { href: '/dashboard/admin/programmes', label: 'Programmes', icon: CalendarDays },
            { href: '/dashboard/admin/exam-fees', label: 'Exam fees', icon: Ticket },
            { href: '/dashboard/admin/dues', label: 'Annual dues', icon: Landmark },
            { href: '/dashboard/admin/payments-report', label: 'Payments report', icon: FileText },
            { href: '/dashboard/admin/payments', label: 'Payments to review', icon: AlertTriangle },
        ],
    },
    {
        title: 'Account',
        items: [
            { href: '/dashboard/admin/reports', label: 'Official reports', icon: FileText },
            { href: '/dashboard/admin/profile', label: 'My profile', icon: UserCircle },
        ],
    },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
    return (
        <DashboardShell
            portal="Admin console"
            crumb="Admin"
            sections={sections}
            profileHref="/dashboard/admin/profile"
            settingsHref="/dashboard/admin/settings"
        >
            {children}
        </DashboardShell>
    );
}
