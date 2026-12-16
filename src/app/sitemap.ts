import type { MetadataRoute } from "next";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://java-radio.vercel.app";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const routes: Array<{ path: string; priority: number; changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"] }> = [
    { path: "/", priority: 1.0, changeFrequency: "daily" },
    { path: "/historia", priority: 0.9, changeFrequency: "weekly" },
    { path: "/anuncios", priority: 0.85, changeFrequency: "daily" },
    { path: "/artistas", priority: 0.85, changeFrequency: "weekly" },
    { path: "/rewind", priority: 0.8, changeFrequency: "weekly" },
    { path: "/participa", priority: 0.75, changeFrequency: "monthly" },
    { path: "/patrocinios", priority: 0.7, changeFrequency: "monthly" },
    { path: "/legal", priority: 0.4, changeFrequency: "yearly" },
    { path: "/legal/aviso-de-privacidad", priority: 0.4, changeFrequency: "yearly" },
    { path: "/legal/reglamento", priority: 0.35, changeFrequency: "yearly" },
    { path: "/legal/codigo-de-conducta", priority: 0.35, changeFrequency: "yearly" },
    { path: "/legal/arco", priority: 0.35, changeFrequency: "yearly" },
  ];

  return routes.map((r) => ({
    url: `${siteUrl}${r.path}`,
    lastModified: now,
    changeFrequency: r.changeFrequency,
    priority: r.priority,
  }));
}
