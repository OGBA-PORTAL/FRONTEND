import type { NextConfig } from 'next';

const isDev = process.env.NODE_ENV !== 'production';
// The API the browser talks to. In dev it is the local backend; in production set BACKEND_URL on Vercel.
const backend = process.env.BACKEND_URL ?? 'http://localhost:5000';
const apiUrl = process.env.NEXT_PUBLIC_API_URL?.startsWith('http') ? process.env.NEXT_PUBLIC_API_URL : '';

/**
 * Enforced now: nobody can frame the portal (clickjacking on payment and admin pages), and no injected <base>,
 * <object> or cross-site form can redirect a page. The wider policy is report-only first, so a missed source
 * shows in the browser console instead of breaking a page; once it is quiet it moves to Content-Security-Policy.
 */
const enforced = ["frame-ancestors 'none'", "base-uri 'self'", "object-src 'none'", "form-action 'self'"].join('; ');
const reportOnly = [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ''}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https:",
    "font-src 'self' data:",
    `connect-src 'self' ${backend} ${apiUrl} https://*.supabase.co`,
    "media-src 'self' blob:",
    "worker-src 'self' blob:",
    "frame-ancestors 'none'",
].join('; ');

const securityHeaders = [
    { key: 'Content-Security-Policy', value: enforced },
    { key: 'Content-Security-Policy-Report-Only', value: reportOnly },
    { key: 'X-Content-Type-Options', value: 'nosniff' },
    { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
    // The camera is only for exam monitoring; nothing else here needs the microphone, location or payment APIs
    { key: 'Permissions-Policy', value: 'camera=(self), microphone=(), geolocation=(), payment=()' },
    { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' },
    { key: 'X-Frame-Options', value: 'DENY' },
    { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
];

const nextConfig: NextConfig = {
    poweredByHeader: false,
    async headers() {
        return [{ source: '/:path*', headers: securityHeaders }];
    },
    async rewrites() {
        return [{ source: '/api/:path*', destination: `${backend}/api/:path*` }];
    },
};

export default nextConfig;
