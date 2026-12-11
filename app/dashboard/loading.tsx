import Loader from '@/components/Loader';

/** Shown inside the dashboard shell while a page is on its way. */
export default function Loading() {
    return <Loader size="lg" className="min-h-[60vh]" />;
}
