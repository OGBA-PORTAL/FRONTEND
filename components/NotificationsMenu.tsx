import React, { useState, useEffect, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { Bell, Loader2 } from 'lucide-react';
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
            if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        }
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const timeAgo = (dateStr: string) => {
        const diff = Math.floor((new Date().getTime() - new Date(dateStr).getTime()) / 60000);
        if (diff < 1) return 'Just now';
        if (diff < 60) return `${diff}m ago`;
        if (diff < 1440) return `${Math.floor(diff / 60)}h ago`;
        return `${Math.floor(diff / 1440)}d ago`;
    };

    return (
        <div className="relative z-50" ref={menuRef}>
            {/* Bell Button */}
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="relative w-9 h-9 flex items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                aria-label="Notifications"
            >
                <Bell className="w-[18px] h-[18px]" />
                {unreadCount > 0 && (
                    <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-slate-100 dark:border-slate-800" />
                )}
            </button>

            {/* Dropdown Menu */}
            {isOpen && (
                <div className="absolute right-0 top-full z-50 mt-2 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-2xl bg-chalk text-parade shadow-2xl ring-1 ring-parade/10 animate-slide-down dark:bg-[#0a1535] dark:text-slate-200 dark:ring-white/10">
                    <div className="relative flex items-center justify-between bg-parade px-4 py-3.5 text-white">
                        <h3 className="font-display text-2xl font-black uppercase leading-none">Notifications</h3>
                        {unreadCount > 0 && (
                            <button
                                onClick={() => markAllAsRead.mutate()}
                                disabled={markAllAsRead.isPending}
                                className="font-label text-[10px] uppercase tracking-[0.14em] text-braid hover:underline"
                            >
                                Mark all read
                            </button>
                        )}
                        <div className="absolute inset-x-0 bottom-0 h-1 bg-braid" />
                    </div>

                    <div className="max-h-80 overflow-y-auto custom-scrollbar p-1">
                        {isLoading ? (
                            <div className="flex items-center justify-center p-6">
                                <Loader2 className="h-5 w-5 animate-spin text-braid" />
                            </div>
                        ) : notifications.length === 0 ? (
                            <div className="p-6 text-center">
                                <p className="font-display text-2xl font-black uppercase">All caught up</p>
                                <p className="mt-1 text-xs text-parade/60 dark:text-white/50">
                                    You have no notifications.
                                </p>
                            </div>
                        ) : (
                            <div className="space-y-1">
                                {notifications.map((n) => (
                                    <button
                                        key={n.id}
                                        onClick={() => {
                                            if (!n.read) markAsRead.mutate(n.id);
                                        }}
                                        className={`w-full text-left p-3 rounded-xl transition-colors ${
                                            n.read
                                                ? 'opacity-65 hover:bg-parade/5 dark:hover:bg-white/5'
                                                : 'bg-braid/12 hover:bg-braid/20'
                                        }`}
                                    >
                                        <div className="flex items-start justify-between gap-3">
                                            <div className="flex-1 min-w-0">
                                                <p
                                                    className={`text-sm truncate ${n.read ? 'font-medium' : 'font-bold'}`}
                                                >
                                                    {n.title}
                                                </p>
                                                <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-parade/65 dark:text-white/55">
                                                    {n.message}
                                                </p>
                                                <p className="mt-2 font-label text-[10px] uppercase tracking-[0.14em] text-parade/45 dark:text-white/40">
                                                    {timeAgo(n.createdAt)}
                                                </p>
                                            </div>
                                            {!n.read && (
                                                <div className="mt-1.5 h-2 w-2 flex-shrink-0 rounded-full bg-braid" />
                                            )}
                                        </div>
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
