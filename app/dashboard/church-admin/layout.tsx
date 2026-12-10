'use client';

import {
    Award,
    BookOpen,
    CalendarDays,
    FileText,
    Landmark,
    LayoutDashboard,
    Receipt,
    Ticket,
    User,
    Users,
} from 'lucide-react';
import DashboardShell, { type NavSection } from '@/components/dashboard/DashboardShell';

const sections: NavSection[] = [
    {
        title: 'Me',
        items: [
            { href: '/dashboard/church-admin', label: 'My dashboard', icon: LayoutDashboard, exact: true },
            { href: '/dashboard/church-admin/exams', label: 'My exams', icon: BookOpen },
            { href: '/dashboard/church-admin/results', label: 'My results', icon: Award },
            { href: '/dashboard/church-admin/profile', label: 'My profile', icon: User },
        ],
    },
    {
        title: 'My church',
        items: [
            { href: '/dashboard/church-admin/members', label: 'Church members', icon: Users },
            { href: '/dashboard/church-admin/programmes', label: 'Programmes', icon: CalendarDays },
            { href: '/dashboard/church-admin/exam-fees', label: 'Exam fees', icon: Ticket },
            { href: '/dashboard/church-admin/dues', label: 'Annual dues', icon: Landmark },
            { href: '/payment/receipts', label: 'Receipts', icon: Receipt },
            { href: '/dashboard/church-admin/reports', label: 'Official reports', icon: FileText },
        ],
    },
];

export default function ChurchAdminLayout({ children }: { children: React.ReactNode }) {
    return (
        <DashboardShell
            portal="Church admin"
            crumb="Church admin"
            sections={sections}
            profileHref="/dashboard/church-admin/profile"
            paymentBanner
        >
            {children}
        </DashboardShell>
    );
}
