import type { Metadata, Viewport } from "next";
import "./globals.css";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: {
    default: "La Frequencia — Radio musical desde San José Tenería",
    template: "%s · La Frequencia",
  },
  description:
    "La Frequencia (La Freq): radio musical automatizada desde San José Tenería, Estado de México, para exponer la escena musical local. Cuatro locutores sintéticos, su propio mixtape y una voz cada tres canciones.",
  applicationName: "La Frequencia",
  keywords: ["radio", "San José Tenería", "Tenancingo", "música local", "radio online", "La Frequencia", "La Freq"],
  icons: { icon: "/favicon.svg" },
  openGraph: {
    title: "La Frequencia",
    description: "Cuatro locutores sintéticos y su propio mixtape. Música local, cero programas en vivo.",
    type: "website",
    locale: "es_MX",
  },
};

export const viewport: Viewport = {
  themeColor: "#0b0a09",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-MX">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@500;600;700;800&family=DM+Sans:ital,wght@0,400;0,500;0,700;1,400&family=IBM+Plex+Mono:wght@400;500&display=swap"
        />
      </head>
      <body>
        <a
          href="#contenido"
          className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[100] focus:border focus:border-acid focus:bg-ink focus:px-4 focus:py-2 focus:font-mono focus:text-xs focus:uppercase"
        >
          Saltar al contenido
        </a>
        <SiteHeader />
        <main id="contenido">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
