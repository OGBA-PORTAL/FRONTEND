import React, { useState, useEffect, useLayoutEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { Bell, BellOff, CheckCheck, Loader2, X } from 'lucide-react';
import { useToast } from '@/context/ToastContext';

export interface Notification {
    id: string;
    userId: string;
    title: string;
    message: string;
    type: string;
    read: boolean;
    createdAt: string;
}

export function NotificationsMenu() {
    const [isOpen, setIsOpen] = useState(false);
    const menuRef = useRef<HTMLDivElement>(null);
    const panelRef = useRef<HTMLDivElement>(null);
    const [anchor, setAnchor] = useState<{ top: number; right: number } | null>(null);
    const qc = useQueryClient();
    const toast = useToast();

    // Fetch Notifications
    const { data: notifications = [], isLoading } = useQuery<Notification[]>({
        queryKey: ['notifications'],
        queryFn: async () => (await api.get('/notifications')).data.data.notifications,
        refetchInterval: 30000, // Poll every 30 seconds
    });

    const unreadCount = notifications.filter((n) => !n.read).length;

    // Mutate Single Read
    const markAsRead = useMutation({
        mutationFn: (id: string) => api.patch(`/notifications/${id}/read`),
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: ['notifications'] });
        },
    });

    // Mutate All Read
    const markAllAsRead = useMutation({
        mutationFn: () => api.patch('/notifications/read-all'),
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: ['notifications'] });
            toast.success('Done', 'All notifications marked as read.');
            setIsOpen(false);
        },
    });

    // Handle clicking outside to close
    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            const t = event.target as Node;
            if (menuRef.current?.contains(t) || panelRef.current?.contains(t)) return;
            setIsOpen(false);
        }
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    // Close on Escape; lock page scroll while the mobile sheet is open.
    useEffect(() => {
        if (!isOpen) return;
        const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setIsOpen(false);
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, [isOpen]);

    // Desktop: hang the panel under the bell. Mobile: it becomes a bottom sheet, so the anchor is unused.
    useLayoutEffect(() => {
        if (!isOpen || !menuRef.current) return;
        const place = () => {
            const r = menuRef.current!.getBoundingClientRect();
            setAnchor({ top: r.bottom + 8, right: Math.max(12, window.innerWidth - r.right) });
        };
        place();
        window.addEventListener('resize', place);
        return () => window.removeEventListener('resize', place);
    }, [isOpen]);

    const timeAgo = (dateStr: string) => {
        const diff = Math.floor((new Date().getTime() - new Date(dateStr).getTime()) / 60000);
        if (diff < 1) return 'Just now';
        if (diff < 60) return `${diff}m ago`;
        if (diff < 1440) return `${Math.floor(diff / 60)}h ago`;
        return `${Math.floor(diff / 1440)}d ago`;
    };

    const fresh = notifications.filter((n) => !n.read);
    const earlier = notifications.filter((n) => n.read);
    const row = (n: Notification) => (
        <button
            key={n.id}
            onClick={() => {
                if (!n.read) markAsRead.mutate(n.id);
            }}
            className={`relative flex w-full gap-3 px-5 py-4 text-left transition-colors ${
                n.read ? 'hover:bg-parade/5 dark:hover:bg-white/5' : 'bg-braid/10 hover:bg-braid/20'
            }`}
        >
            {!n.read && <span className="absolute inset-y-0 left-0 w-1 bg-braid" aria-hidden />}
            <div className="min-w-0 flex-1">
                <p className={`text-sm leading-snug ${n.read ? 'font-semibold opacity-75' : 'font-bold'}`}>{n.title}</p>
                <p className="mt-1 line-clamp-3 text-xs leading-relaxed text-parade/65 dark:text-white/55">
                    {n.message}
                </p>
                <p className="mt-2 font-label text-[10px] uppercase tracking-[0.14em] text-parade/45 dark:text-white/40">
                    {timeAgo(n.createdAt)}
                </p>
            </div>
        </button>
    );
    const group = (label: string, list: Notification[]) =>
        list.length === 0 ? null : (
            <div>
                <p className="sticky top-0 z-10 bg-chalk/95 px-5 py-2 font-label text-[10px] uppercase tracking-[0.2em] text-parade/55 backdrop-blur dark:bg-[#0a1535]/95 dark:text-white/45">
                    {label} · {list.length}
                </p>
                <div className="divide-y divide-parade/8 dark:divide-white/8">{list.map(row)}</div>
            </div>
        );

    const panel = (
        <div className="dash-theme font-body">
            <div className="fixed inset-0 z-[90] bg-ink/60 backdrop-blur-[2px] animate-in fade-in duration-200 sm:hidden" />
            <div
                ref={panelRef}
                role="dialog"
                aria-label="Notifications"
                style={
                    anchor
                        ? ({ '--np-top': `${anchor.top}px`, '--np-right': `${anchor.right}px` } as React.CSSProperties)
                        : undefined
                }
                className="fixed inset-x-0 bottom-0 z-[100] flex max-h-[82dvh] flex-col overflow-hidden rounded-t-3xl bg-chalk text-parade shadow-2xl animate-in slide-in-from-bottom duration-300 dark:bg-[#0a1535] dark:text-slate-200 sm:inset-x-auto sm:bottom-auto sm:right-[var(--np-right)] sm:top-[var(--np-top)] sm:max-h-[min(34rem,calc(100dvh-6rem))] sm:w-[24rem] sm:rounded-2xl sm:animate-in sm:fade-in sm:slide-in-from-top-2 sm:ring-1 sm:ring-parade/10 dark:sm:ring-white/10"
            >
                <div className="relative bg-parade px-5 pb-4 pt-5 text-white">
                    <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/25 sm:hidden" />
                    <div className="flex items-start justify-between gap-3">
                        <div>
                            <p className="font-label text-[10px] uppercase tracking-[0.24em] text-braid">
                                {unreadCount > 0 ? `${unreadCount} unread` : 'Nothing new'}
                            </p>
                            <h3 className="mt-0.5 font-display text-4xl font-black uppercase leading-[0.9]">
                                Notifications
                            </h3>
                        </div>
                        <button
                            onClick={() => setIsOpen(false)}
                            aria-label="Close notifications"
                            className="rounded-lg p-1.5 hover:bg-white/10"
                        >
                            <X className="h-5 w-5" />
                        </button>
                    </div>
                    {unreadCount > 0 && (
                        <button
                            onClick={() => markAllAsRead.mutate()}
                            disabled={markAllAsRead.isPending}
                            className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5 text-xs font-bold hover:bg-white/20 disabled:opacity-60"
                        >
                            <CheckCheck className="h-3.5 w-3.5" /> Mark all as read
                        </button>
                    )}
                    <div className="absolute inset-x-0 bottom-0 h-1 bg-braid" />
                </div>

                <div className="custom-scrollbar min-h-0 flex-1 overflow-y-auto overscroll-contain pb-[env(safe-area-inset-bottom)]">
                    {isLoading ? (
                        <div className="flex items-center justify-center p-10">
                            <Loader2 className="h-5 w-5 animate-spin text-braid" />
                        </div>
                    ) : notifications.length === 0 ? (
                        <div className="px-6 py-12 text-center">
                            <BellOff className="mx-auto h-8 w-8 text-braid" />
                            <p className="mt-3 font-display text-3xl font-black uppercase">All caught up</p>
                            <p className="mt-1 text-xs text-parade/60 dark:text-white/50">
                                New activity on your account will show up here.
                            </p>
                        </div>
                    ) : (
                        <>
                            {group('New', fresh)}
                            {group('Earlier', earlier)}
                        </>
                    )}
                </div>
            </div>
        </div>
    );

    return (
        <div className="relative z-50" ref={menuRef}>
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-500 transition-colors hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-slate-700"
                aria-label={unreadCount > 0 ? `Notifications, ${unreadCount} unread` : 'Notifications'}
                aria-expanded={isOpen}
            >
                <Bell className="h-[18px] w-[18px]" />
                {unreadCount > 0 && (
                    <span className="absolute -right-1.5 -top-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-braid px-1 font-label text-[10px] font-bold leading-none text-ink ring-2 ring-chalk dark:ring-[#050a1c]">
                        {unreadCount > 99 ? '99+' : unreadCount}
                    </span>
                )}
            </button>
            {isOpen && typeof document !== 'undefined' && createPortal(panel, document.body)}
        </div>
    );
}
