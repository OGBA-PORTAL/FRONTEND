'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';

/** Previous / next with "21–40 of 130". Hidden when everything fits on one page. */
export default function Pager({
    page,
    pageSize,
    total,
    onPage,
}: {
    page: number;
    pageSize: number;
    total: number;
    onPage: (p: number) => void;
}) {
    const pages = Math.max(1, Math.ceil(total / pageSize));
    if (total <= pageSize) return null;
    const from = (page - 1) * pageSize + 1;
    const to = Math.min(page * pageSize, total);
    const btn =
        'rounded-lg border border-parade/20 p-2 hover:bg-parade/5 disabled:opacity-30 dark:border-white/20 dark:hover:bg-white/5';
    return (
        <nav
            aria-label="Pages"
            className="flex items-center justify-between gap-3 border-t border-parade/10 px-4 py-3 font-label text-[11px] uppercase tracking-[0.14em] text-parade/60 dark:border-white/10 dark:text-white/50"
        >
            <span>
                {from}–{to} of {total}
            </span>
            <div className="flex items-center gap-2">
                <button
                    className={btn}
                    disabled={page <= 1}
                    onClick={() => onPage(page - 1)}
                    aria-label="Previous page"
                >
                    <ChevronLeft className="w-4 h-4" />
                </button>
                <span>
                    Page {page} of {pages}
                </span>
                <button
                    className={btn}
                    disabled={page >= pages}
                    onClick={() => onPage(page + 1)}
                    aria-label="Next page"
                >
                    <ChevronRight className="w-4 h-4" />
                </button>
            </div>
        </nav>
    );
}
