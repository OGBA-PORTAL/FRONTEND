/** The message to show for a failed API call: the first validation error, else the server's message, else `fallback`. */
export function apiMessage(err: unknown, fallback: string): string {
    const r = (
        err as { response?: { data?: { message?: string; errors?: { path?: string; message: string }[] } } } | null
    )?.response?.data;
    return r?.errors?.[0]
        ? `${r.errors[0].path ? r.errors[0].path + ': ' : ''}${r.errors[0].message}`
        : (r?.message ?? fallback);
}
