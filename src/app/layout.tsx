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
 * Bootstrap síncrono SSR/pre-paint en `<head>` sin FOUC:
 * restaura antes del primer pintado `data-theme` (30 presets con migración de alias),
 * `data-font-preset` (Serifa independiente), `data-mode`, `--ui-opacity`, `--ui-radius`,
 * `--ui-radius-media`, estado Fractal y Bokeh desde `localStorage`.
 */
const INIT_SCRIPT = `(function(){try{var d=document.documentElement;var raw=localStorage.getItem('nostalgia_ui_theme_v31')||localStorage.getItem('fq_ui_custom_v3');var c=raw?JSON.parse(raw):{};var pref=c.themePref||'auto';var h=new Date().getHours();var mode=pref==='light'||pref==='dark'?pref:(h>=7&&h<19?'light':'dark');var legacy={'editorial':'editorial-clasico','material-you':'nintendo-wii','material-you-expressive':'nintendo-wii','liquid-glass':'nintendo-gamecube','nothing':'xbox-original'};var preset=legacy[c.preset]||c.preset||'editorial-clasico';var fontPreset=typeof c.fontPreset==='string'?c.fontPreset:'theme-default';var trans=typeof c.transparency==='number'&&isFinite(c.transparency)?Math.max(0,Math.min(100,Math.round(c.transparency))):8;var op=(1-0.9*(trans/100)).toFixed(2);var corner=typeof c.cornerRadius==='number'&&isFinite(c.cornerRadius)?Math.max(0,Math.min(100,Math.round(c.cornerRadius))):42;var media=typeof c.mediaRadius==='number'&&isFinite(c.mediaRadius)?Math.max(0,Math.min(100,Math.round(c.mediaRadius))):Math.round(corner*0.85);var rPx=Math.round(corner*0.28)+'px';var rBtn=corner>=90?'999px':Math.round(corner*0.24)+'px';var rMedia=Math.round(media*0.28)+'px';var blur=trans<6?'0px':Math.round((trans/100)*36)+'px';d.dataset.theme=preset;d.dataset.preset=preset;d.dataset.fontPreset=fontPreset;d.dataset.mode=mode;d.dataset.themePref=pref;d.dataset.bgStyle=c.backgroundStyle||'editorial-grain';d.dataset.radius=c.radiusScale||'balanced';d.dataset.fractal=c.fractalEnabled?'on':'off';d.dataset.fractalGlass=c.fractalGlass||'extra-claro';d.dataset.bokeh=c.bokehEnabled?'on':'off';d.dataset.bokehMode=c.bokehMode||'fondo';d.dataset.bokehLowPower=c.bokehLowPower?'true':'false';d.style.colorScheme=mode;d.style.setProperty('--ui-opacity',op);d.style.setProperty('--fq-surface-alpha',op);d.style.setProperty('--ui-radius',rPx);d.style.setProperty('--fq-radius',rPx);d.style.setProperty('--ui-radius-btn',rBtn);d.style.setProperty('--fq-radius-btn',rBtn);d.style.setProperty('--ui-radius-media',rMedia);d.style.setProperty('--ui-blur',blur);d.style.setProperty('--fq-blur',blur);}catch(e){var d=document.documentElement;d.dataset.theme='editorial-clasico';d.dataset.preset='editorial-clasico';d.dataset.fontPreset='theme-default';d.dataset.mode='light';d.style.setProperty('--ui-opacity','0.93');d.style.setProperty('--ui-radius','12px');d.style.setProperty('--ui-radius-media','10px');}})();`;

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
