import type { Metadata, Viewport } from "next";
import "./globals.css";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: {
    default: "La Freqüencia",
    template: "%s · La Freqüencia",
  },
  description: "La Freqüencia — una radio online hecha por Lott Campuzano.",
  applicationName: "La Freqüencia",
  icons: { icon: "/favicon.svg" },
  openGraph: {
    title: "La Freqüencia",
    description: "Una radio online hecha por Lott Campuzano.",
    type: "website",
    locale: "es_MX",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fafaf8" },
    { media: "(prefers-color-scheme: dark)", color: "#121212" },
  ],
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

/**
 * Script inline síncrono ejecutado en `<head>` antes del primer pintado e hidratación:
 *
 * Por qué existe (evita FOUC / parpadeo de tema y color de acento):
 * - El servidor SSR no conoce la hora local del visitante ni su preferencia en `localStorage`.
 *   Aplicar `data-theme` (`light` 07:00–18:59 / `dark` de noche o valor guardado en `fq_theme`)
 *   y `data-host` (acento por locutor en `fq_host` o por horario) antes de que pinte el CSS
 *   evita que la pantalla parpadee en claro/oscuro al cargar.
 * - `<html>` lleva `suppressHydrationWarning` específicamente porque este script muta sus
 *   atributos `data-*` antes de que React hidrate el árbol.
 */
const INIT_SCRIPT = `(function(){try{var d=document.documentElement;var pref=localStorage.getItem('fq_theme')||'auto';var h=new Date().getHours();var theme=pref==='light'||pref==='dark'?pref:(h>=7&&h<19?'light':'dark');d.dataset.theme=theme;d.dataset.themePref=pref;var savedHost=localStorage.getItem('fq_host');var valid=['xander','sari','jai','bry'];var byHour=h>=8&&h<12?'sari':h>=12&&h<16?'bry':h>=16&&h<20?'jai':'xander';d.dataset.host=valid.indexOf(savedHost)>=0?savedHost:byHour;}catch(e){document.documentElement.dataset.theme='light';document.documentElement.dataset.host='sari';}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-MX" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: INIT_SCRIPT }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&display=swap"
        />
      </head>
      <body className="flex min-h-screen flex-col">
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
      </body>
    </html>
  );
}
