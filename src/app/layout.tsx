import type { Metadata, Viewport } from "next";
import "./globals.css";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { ThemeCustomizerProvider } from "@/design-system/customizer";
import { SITE } from "@/lib/site";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://java-radio.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: `${SITE.name} — Radio musical independiente en línea`,
    template: `%s · ${SITE.name}`,
  },
  description:
    "La Freqüencia: cuatro amigos conectados por llamada desde casa compartiendo música independiente, plática cercana para toda la familia y audio ultrarrápido.",
  applicationName: SITE.name,
  manifest: "/manifest.webmanifest",
  keywords: [
    "La Freqüencia",
    "radio en línea",
    "música independiente México",
    "radio universitaria",
    "TESVG",
    "radio open source",
  ],
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/gemini.svg.svg", type: "image/svg+xml" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    shortcut: "/favicon.svg",
    apple: "/apple-touch-icon.png",
  },
  openGraph: {
    title: SITE.name,
    description: SITE.tagline,
    url: siteUrl,
    siteName: SITE.name,
    type: "website",
    locale: "es_MX",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "La Freqüencia — Emblema oficial y estación en línea",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: SITE.name,
    description: SITE.tagline,
    images: ["/og-image.png"],
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f7f6f2" },
    { media: "(prefers-color-scheme: dark)", color: "#111110" },
  ],
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

/**
 * Bootstrap síncrono en `<head>` antes del primer pintado:
 * restaura `data-theme="[id-del-tema]"` (Nostalgia UI) y `data-mode="light" | "dark"`
 * desde `localStorage` sin FOUC y sin forzar paleta global por locutor.
 */
const INIT_SCRIPT = `(function(){try{var d=document.documentElement;var raw=localStorage.getItem('nostalgia_ui_theme_v31')||localStorage.getItem('fq_ui_custom_v3');var c=raw?JSON.parse(raw):{};var pref=c.themePref||'auto';var h=new Date().getHours();var mode=pref==='light'||pref==='dark'?pref:(h>=7&&h<19?'light':'dark');var preset=c.preset||'editorial';if(preset==='apple-music')preset='nothing';if(preset==='material-you')preset='material-you-expressive';d.dataset.theme=preset;d.dataset.preset=preset;d.dataset.mode=mode;d.dataset.themePref=pref;d.dataset.bgStyle=c.backgroundStyle||'editorial-grain';d.dataset.radius=c.radiusScale||'balanced';}catch(e){var d=document.documentElement;d.dataset.theme='editorial';d.dataset.preset='editorial';d.dataset.mode='light';}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-MX" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: INIT_SCRIPT }} />
        <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
        <link rel="alternate icon" type="image/png" href="/icon-192.png" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap"
        />
      </head>
      <body className="flex min-h-screen flex-col">
        <ThemeCustomizerProvider>
          <a
            href="#contenido"
            className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[100] focus:rounded border border-signal bg-surface px-3 py-2 text-xs"
          >
            Saltar al contenido
          </a>
          <SiteHeader />
          <main id="contenido" className="flex-1">
            {children}
          </main>
          <SiteFooter />
        </ThemeCustomizerProvider>
      </body>
    </html>
  );
}
