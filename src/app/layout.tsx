import type { Metadata, Viewport } from "next";
import "./globals.css";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: {
    default: "La Freqüencia 140.1 — Radio universitaria TESVG",
    template: "%s · La Freqüencia",
  },
  description:
    "La Freqüencia: radio universitaria hecha por 4 ingenieros del TESVG desde San José Tenería, Estado de México.",
  applicationName: "La Freqüencia",
  keywords: [
    "La Freqüencia",
    "TESVG",
    "Villa Guerrero",
    "San José Tenería",
    "Tenancingo",
    "radio universitaria",
    "música local",
  ],
  icons: { icon: "/favicon.svg" },
  openGraph: {
    title: "La Freqüencia 140.1",
    description: "Radio universitaria hecha por 4 ingenieros del TESVG desde San José Tenería.",
    type: "website",
    locale: "es_MX",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f5f3ee" },
    { media: "(prefers-color-scheme: dark)", color: "#121316" },
  ],
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

/**
 * Script inline mínimo para evitar parpadeo de tema antes de hidratar React:
 * - Si el usuario guardó "light" o "dark" en localStorage, respeta su elección.
 * - Si está en "auto" (por defecto), aplica claro de 07:00 a 18:59 y oscuro de noche.
 */
const THEME_INIT_SCRIPT = `(function(){try{var pref=localStorage.getItem('fq_theme')||'auto';var h=new Date().getHours();var resolved=pref==='light'||pref==='dark'?pref:(h>=7&&h<19?'light':'dark');document.documentElement.dataset.theme=resolved;document.documentElement.dataset.themePref=pref;}catch(e){document.documentElement.dataset.theme='light';}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-MX" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=DM+Sans:ital,wght@0,400;0,500;0,700;1,400&family=IBM+Plex+Mono:wght@400;500&display=swap"
        />
      </head>
      <body className="flex min-h-screen flex-col">
        <a
          href="#contenido"
          className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[100] focus:rounded-md focus:border focus:border-signal focus:bg-surface focus:px-3 focus:py-2 focus:text-xs"
        >
          Saltar al contenido
        </a>
        <SiteHeader />
        <main id="contenido" className="flex-1">
          {children}
        </main>
        <SiteFooter />
      </body>
    </html>
  );
}
