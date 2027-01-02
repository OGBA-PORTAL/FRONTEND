import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { AuthProvider } from '@/context/AuthContext';
import QueryProvider from '@/components/QueryProvider';
import { ThemeProvider } from '@/components/ThemeProvider';
import { ConfirmProvider } from '@/context/ConfirmContext';
import { ToastProvider } from '@/context/ToastContext';
import { PayMethodProvider } from '@/context/PayMethodContext';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
    title: 'OGBA Royal Ambassadors Portal',
    description: 'Official portal for the OGBA Royal Ambassadors Association',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
    return (
        <html lang="en" suppressHydrationWarning>
            <body className={inter.className}>
                <QueryProvider>
                    <AuthProvider>
                        <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
                            <ToastProvider>
                                <ConfirmProvider>
                                    <PayMethodProvider>{children}</PayMethodProvider>
                                </ConfirmProvider>
                            </ToastProvider>
                        </ThemeProvider>
                    </AuthProvider>
                </QueryProvider>
            </body>
        </html>
    );
}
