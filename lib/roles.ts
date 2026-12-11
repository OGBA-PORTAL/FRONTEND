import type { UserRole } from '@/lib/types';

/** Where each kind of account lands after signing in. */
export function homeFor(role: UserRole): string {
    if (role === 'SYSTEM_ADMIN' || role === 'ASSOCIATION_OFFICER') return '/dashboard/admin';
    if (role === 'CHURCH_ADMIN') return '/dashboard/church-admin';
    if (role === 'ORG_ADMIN') return '/dashboard/org';
    return '/dashboard/student';
}

/** Exam management is shared by association staff and organisation admins; this is the base path of the one in use. */
export const examsBase = (pathname: string | null) =>
    pathname?.startsWith('/dashboard/org') ? '/dashboard/org/exams' : '/dashboard/admin/exams';
