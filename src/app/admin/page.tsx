import type { Metadata } from "next";
import { AdminDashboard } from "@/components/admin/admin-dashboard";
import { AdminLogin } from "@/components/admin/admin-login";
import { adminConfigured, isAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Panel de control",
  description: "Administración de artistas, canciones, locutores y patrocinios de La Frequencia.",
  robots: { index: false, follow: false },
};

export default async function AdminPage() {
  const [authorized, configured] = await Promise.all([
    isAdmin(),
    Promise.resolve(adminConfigured()),
  ]);

  if (!authorized) return <AdminLogin configured={configured} />;
  return <AdminDashboard />;
}
