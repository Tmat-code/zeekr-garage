import type { Metadata, Viewport } from 'next';
import Script from 'next/script';
import { TEMA_SCRIPT } from '@/lib/tema';
// Display-font Archivo via @fontsource (self-hosted, ingen Google-request ved build/runtime).
import '@fontsource/archivo/500.css';
import '@fontsource/archivo/600.css';
import '@fontsource/archivo/700.css';
import '@fontsource/archivo/800.css';
import './globals.css';
import Header from '@/components/Header';
import StiSporer from '@/components/StiSporer';
import { Suspense } from 'react';
import Footer from '@/components/Footer';
import InstallerLytter from '@/components/InstallerLytter';
import { SITE } from '@/lib/config';
import { hentSprog } from '@/lib/i18n/server';
import { ordbog } from '@/lib/i18n';
import { SprogProvider } from '@/lib/i18n/klient';
import { getUlaestAntal } from '@/lib/notifikationer';

// Metadata på læserens UI-sprog (U1). Stierne er de samme på alle sprog (intet
// URL-præfiks), så søgemaskiner (tom Accept-Language -> dansk) ser den danske.
export async function generateMetadata(): Promise<Metadata> {
  const t = ordbog(await hentSprog());
  const titel = t.meta.titelStandard(SITE.name);
  return {
    metadataBase: new URL(`https://${SITE.domain}`),
    title: {
      default: titel,
      template: `%s - ${SITE.name}`,
    },
    description: t.meta.beskrivelse,
    // P46: intet robots-felt her - index/follow er standard, og et eksplicit
    // 'index, follow' stod som et ekstra, modstridende tag på 404-sider.
    openGraph: {
      type: 'website',
      locale: t.meta.ogLocale,
      siteName: SITE.name,
      title: titel,
      description: t.meta.beskrivelse,
      // Delings-/preview-billede (grafit+kobber-banner). metadataBase gør den absolut,
      // så Facebook/Messenger + vores egne forum-link-kort (P38) viser et billede.
      images: [
        {
          url: '/og-default.png',
          width: 1200,
          height: 630,
          alt: t.meta.ogAlt(SITE.name),
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: titel,
      description: t.meta.beskrivelse,
      images: ['/og-default.png'],
    },
  };
}

// Grafit tema-farve (browser-UI/adresselinje + app-splash). Matcher ikonet.
// P100b: viewportFit 'cover' giver env(safe-area-inset-*) rigtige tal på
// iPhone (hjem-stregen under bundmenuen) - se app/globals.css.
export const viewport: Viewport = {
  themeColor: '#17191d',
  viewportFit: 'cover',
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // P52: start klokke-tallet NU (samtidig med bruger + profil), så Header ikke
  // først begynder på det, når sproget er fundet. Header awaiter samme svar.
  getUlaestAntal().catch(() => undefined);
  const sprog = await hentSprog();
  return (
    // suppressHydrationWarning: data-tema sættes af TEMA_SCRIPT før React.
    <html lang={sprog} suppressHydrationWarning>
      <head>
        {/* 10-12: lys/mørk skærm - sættes før første maling, så siden ikke blinker. */}
        <script dangerouslySetInnerHTML={{ __html: TEMA_SCRIPT }} />
      </head>
      <body className="flex min-h-screen flex-col">
        <SprogProvider sprog={sprog}>
          <Header />
          <InstallerLytter />
          <Suspense fallback={null}>
            <StiSporer />
          </Suspense>
          <main className="flex-1 overflow-x-clip">{children}</main>
          <Footer />
        </SprogProvider>
        {/* 8-12 (Torben): Cloudflare Web Analytics - cookieløs besøgsstatistik
            (nævnt på /privatliv). Site-tokenet sætter Torben selv i Coolify som
            CF_WEB_ANALYTICS_TOKEN; uden det indlæses intet. spa: tæller også
            sideskift i appen. */}
        {process.env.CF_WEB_ANALYTICS_TOKEN && (
          <Script
            src="https://static.cloudflareinsights.com/beacon.min.js"
            strategy="afterInteractive"
            data-cf-beacon={JSON.stringify({ token: process.env.CF_WEB_ANALYTICS_TOKEN, spa: true })}
          />
        )}
      </body>
    </html>
  );
}
