'use client';

import { homeFor } from '@/lib/roles';
import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { User, UserRole } from '@/lib/types';

interface AuthContextType {
    user: User | null;
    token: string | null;
    isLoading: boolean;
    isAuthenticated: boolean;
    login: (raNumber: string, password: string) => Promise<void>;
    logout: () => Promise<void>;
    hasRole: (...roles: UserRole[]) => boolean;
    /** Re-reads the signed-in user, e.g. after they change their name. */
    refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
    const [user, setUser] = useState<User | null>(null);
    const [token, setToken] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const router = useRouter();
    const queryClient = useQueryClient();

    // Fetch current user on mount
    const fetchMe = useCallback(async () => {
        const storedToken = localStorage.getItem('token');
        if (!storedToken) {
            setIsLoading(false);
            return;
        }
        try {
            setToken(storedToken);
            const res = await api.get('/users/me');
            setUser(res.data.data.user);
        } catch {
            localStorage.removeItem('token');
            setToken(null);
            setUser(null);
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchMe();

        // Silent interval to instantly catch account suspensions or token invalidations
        const intervalId = setInterval(async () => {
            const currentToken = localStorage.getItem('token');
            if (currentToken) {
                try {
                    await api.get('/users/me'); // The authMiddleware throws 401 if suspended
                } catch {
                    // Central interceptor handles the logout logic on 401
                    clearInterval(intervalId);
                }
            }
        }, 5000); // 5 seconds

        return () => clearInterval(intervalId);
    }, [fetchMe]);

    const login = async (raNumber: string, password: string) => {
        const res = await api.post('/auth/login', { raNumber, password });
        const { token: newToken, data } = res.data;

        localStorage.setItem('token', newToken);
        setToken(newToken);
        setUser(data.user);
        // The profile read also carries an outside account's organisation, shown as their badge
        if (data.user.role === 'ORG_ADMIN' || data.user.role === 'EXTERNAL') {
            try {
                setUser((await api.get('/users/me')).data.data.user);
            } catch {
                /* the badge appears on the next refresh */
            }
        }

        if (data.user.mustChangePassword) {
            router.push('/change-password');
            return;
        }

        // Role-based redirect
        router.push(homeFor(data.user.role as UserRole));
    };

    const logout = async () => {
        try {
            await api.get('/auth/logout');
        } catch {
            /* ignore */
        }
        localStorage.removeItem('token');
        setToken(null);
        setUser(null);
        queryClient.clear();
        router.push('/login');
    };

    const refreshUser = async () => {
        try {
            const res = await api.get('/users/me');
            setUser(res.data.data.user);
        } catch {
            /* the central interceptor handles a 401 */
        }
    };

    const hasRole = (...roles: UserRole[]) => {
        return user ? roles.includes(user.role) : false;
    };

    return (
        <AuthContext.Provider
            value={{
                user,
                token,
                isLoading,
                isAuthenticated: !!user,
                login,
                logout,
                hasRole,
                refreshUser,
            }}
        >
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const ctx = useContext(AuthContext);
    if (!ctx) throw new Error('useAuth must be used within AuthProvider');
    return ctx;
};
