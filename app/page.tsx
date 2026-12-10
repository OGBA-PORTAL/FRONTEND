import { Navbar } from '@/components/landing/Navbar';
import { Hero } from '@/components/landing/Hero';
import { Vision } from '@/components/landing/Vision';
import { Programs } from '@/components/landing/Programs';
import { RankLadder } from '@/components/landing/RankLadder';
import { Officers } from '@/components/landing/Officers';
import { HymnAndPledge } from '@/components/landing/HymnAndPledge';
import { PortalCta } from '@/components/landing/PortalCta';
import { Contact } from '@/components/landing/Contact';
import { Footer } from '@/components/landing/Footer';
import { LenisProvider } from '@/components/landing/LenisProvider';
import '@/components/landing/fonts';

export default function Page() {
    return (
        <main className="font-body antialiased bg-ink selection:bg-braid selection:text-ink">
            <LenisProvider>
                <Navbar />
                <Hero />
                <Vision />
                <Programs />
                <RankLadder />
                <Officers />
                <HymnAndPledge />
                <PortalCta />
                <Contact />
                <Footer />
            </LenisProvider>
        </main>
    );
}
