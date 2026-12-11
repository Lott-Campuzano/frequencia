import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const now = new Date();
  return [
    { url: base, lastModified: now, changeFrequency: "hourly", priority: 1 },
    { url: `${base}/artistas`, lastModified: now, changeFrequency: "daily", priority: 0.7 },
    { url: `${base}/historia`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: `${base}/participa`, lastModified: now, changeFrequency: "monthly", priority: 0.8 },
    { url: `${base}/patrocinios`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: `${base}/legal`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    {
      url: `${base}/legal/aviso-de-privacidad`,
      lastModified: now,
      changeFrequency: "yearly",
      priority: 0.3,
    },
    {
      url: `${base}/legal/codigo-de-conducta`,
      lastModified: now,
      changeFrequency: "yearly",
      priority: 0.3,
    },
    { url: `${base}/legal/reglamento`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    { url: `${base}/legal/arco`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
  ];
}
