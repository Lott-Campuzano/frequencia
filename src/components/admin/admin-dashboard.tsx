"use client";

import { useCallback, useEffect, useState } from "react";
import { LogOutIcon, RefreshIcon, WarningIcon } from "@/components/icons";
import type { AdminData } from "@/lib/types";
import { AdminAnnouncements } from "./admin-announcements";
import { AdminArtists } from "./admin-artists";
import { AdminDialogue } from "./admin-dialogue";
import { AdminEmergency } from "./admin-emergency";
import { AdminLocutores } from "./admin-locutores";
import { AdminMessages } from "./admin-messages";
import { AdminModeration } from "./admin-moderation";
import { AdminSongs } from "./admin-songs";
import { AdminSponsors } from "./admin-sponsors";
import { AdminSubmissions } from "./admin-submissions";
import { AdminSection, ModeBadge, Notice, adminFetch } from "./admin-ui";

type Tab =
  | "resumen"
  | "locutores"
  | "canciones"
  | "artistas"
  | "anuncios"
  | "moderacion"
  | "dedicatorias"
  | "solicitudes"
  | "locutores-ia"
  | "patrocinios"
  | "contexto"
  | "emergencia";

const TABS: { id: Tab; label: string }[] = [
  { id: "resumen", label: "Resumen" },
  { id: "locutores", label: "Locutores" },
  { id: "canciones", label: "Canciones" },
  { id: "artistas", label: "Artistas" },
  { id: "anuncios", label: "Anuncios" },
  { id: "moderacion", label: "Moderación" },
  { id: "dedicatorias", label: "Dedicatorias" },
  { id: "solicitudes", label: "Solicitudes" },
  { id: "locutores-ia", label: "Locutores IA" },
  { id: "patrocinios", label: "Patrocinios" },
  { id: "contexto", label: "Contexto local" },
  { id: "emergencia", label: "Emergencia" },
];

function formatDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat("es-MX", {
      timeZone: "America/Mexico_City",
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function AdminDashboard() {
  const [data, setData] = useState<AdminData | null>(null);
  const [tab, setTab] = useState<Tab>("resumen");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [contextMessage, setContextMessage] = useState<string | null>(null);
  const [refreshingStats, setRefreshingStats] = useState(false);

  const reload = useCallback(async () => {
    try {
      const fresh = await adminFetch<AdminData>("/api/admin/data");
      setData(fresh);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudieron cargar los datos.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  async function refreshContext() {
    setRefreshing(true);
    setContextMessage(null);
    setError(null);
    try {
      const result = await adminFetch<{ message: string; reused: boolean }>(
        "/api/admin/context",
        { method: "POST" },
      );
      setContextMessage(result.message);
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo actualizar el contexto.");
    } finally {
      setRefreshing(false);
    }
  }

  async function refreshStats() {
    setRefreshingStats(true);
    setError(null);
    try {
      await adminFetch("/api/admin/stats", { method: "POST" });
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudieron recalcular las métricas.");
    } finally {
      setRefreshingStats(false);
    }
  }

  async function logout() {
    await fetch("/api/admin/logout", {
      method: "POST",
      credentials: "same-origin",
    }).catch(() => undefined);
    window.location.reload();
  }

  if (loading && !data) {
    return (
      <div className="shell py-16">
        <p className="meta">Consola</p>
        <p className="display mt-3 text-5xl leading-none">Cargando señal…</p>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="shell py-16">
        <p className="meta">Consola</p>
        <div className="mt-4 max-w-lg rounded-xl border border-live/50 bg-live/5 p-4 text-sm text-live">
          {error ?? "No se pudo cargar el panel."}
        </div>
        <button type="button" className="btn btn-acid mt-4" onClick={() => void reload()}>
          <RefreshIcon className="h-4 w-4" /> Reintentar
        </button>
      </div>
    );
  }

  const totalPlays = data.songs.reduce((sum, song) => sum + (song.plays_count ?? 0), 0);
  const avgRetention = data.stats.length
    ? Math.round(data.stats.reduce((sum, stat) => sum + stat.retention_percent, 0) / data.stats.length)
    : 0;

  const badgeCount = (id: Tab): string | number => {
    switch (id) {
      case "locutores":
        return data.locutores.length;
      case "canciones":
        return data.songs.length;
      case "artistas":
        return data.artists.length;
      case "anuncios":
        return data.announcements.length;
      case "moderacion":
        return data.moderationTerms.length;
      case "dedicatorias":
        return data.messages.filter((m) => m.status === "pending").length || "";
      case "solicitudes":
        return data.submissions.filter((s) => s.status === "new").length || "";
      case "patrocinios":
        return data.sponsors.length;
      case "emergencia":
        return data.emergency.maintenance_mode ? "ON" : "";
      default:
        return "";
    }
  };

  return (
    <div className="shell py-6 sm:py-8">
      <header className="flex flex-col gap-4 border-b border-line pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="display text-[clamp(2.4rem,5vw,4rem)] leading-[0.88]">
              LA FREQ<span className="text-signal">.</span>
            </h1>
            <ModeBadge mode={data.mode} />
            {data.emergency.maintenance_mode ? (
              <span className="pill border-live text-live">CONTINGENCIA ACTIVA</span>
            ) : null}
          </div>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
            Consola v3.1.0 de La Freqüencia. Locutores dinámicos, ingesta OPUS/HLS/WebP, pool R2 3 GB,
            bot de moderación en tiempo real y kill switches de emergencia.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn btn-ghost" onClick={() => void reload()}>
            <RefreshIcon className="h-4 w-4" /> Actualizar
          </button>
          <button type="button" className="btn btn-ghost" onClick={() => void logout()}>
            <LogOutIcon className="h-4 w-4" /> Salir
          </button>
        </div>
      </header>

      <div className="mt-5 grid gap-5 lg:grid-cols-12">
        <aside className="lg:col-span-3">
          <nav
            aria-label="Secciones del panel"
            className="panel flex gap-1 overflow-x-auto p-1.5 no-scrollbar lg:sticky lg:top-20 lg:flex-col lg:overflow-visible lg:p-2"
          >
            <p className="meta hidden px-2 py-2 lg:block">Secciones</p>
            {TABS.map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={tab === item.id}
                data-active={tab === item.id}
                className="tab-btn whitespace-nowrap lg:w-full"
                onClick={() => setTab(item.id)}
              >
                <span>{item.label}</span>
                <span className="hidden font-mono text-[10px] text-muted lg:inline">
                  {badgeCount(item.id)}
                </span>
              </button>
            ))}
          </nav>
        </aside>

        <div className="space-y-4 lg:col-span-9">
          {error ? (
            <Notice tone="error">
              <span className="inline-flex items-center gap-2">
                <WarningIcon className="h-4 w-4" /> {error}
              </span>
            </Notice>
          ) : null}

          {tab === "resumen" ? (
            <>
              <section className="panel overflow-hidden" aria-label="Pulso de la estación">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-2.5">
                  <p className="meta">Pulso de la estación</p>
                  <button
                    type="button"
                    className="btn btn-ghost min-h-8 px-2.5 py-1 text-[11px]"
                    onClick={() => void refreshStats()}
                    disabled={refreshingStats}
                  >
                    <RefreshIcon className="h-3.5 w-3.5" />
                    {refreshingStats ? "Recalculando…" : "Recalcular métricas"}
                  </button>
                </div>
                <dl className="grid grid-cols-2 divide-x divide-y divide-line sm:grid-cols-3 lg:grid-cols-6 lg:divide-y-0">
                  {[
                    { label: "Oyentes activos", value: data.sessions.active, accent: true },
                    { label: "Sesiones hoy", value: data.sessions.totalToday },
                    { label: "Locutores", value: data.locutores.filter((l) => l.is_active).length },
                    { label: "Canciones", value: data.songs.length },
                    { label: "Plays", value: totalPlays.toLocaleString("es-MX") },
                    { label: "Retención", value: `${avgRetention}%`, accent: true },
                  ].map((cell) => (
                    <div key={cell.label} className="p-4">
                      <dt className="meta">{cell.label}</dt>
                      <dd
                        className={`display mt-2 text-[clamp(1.75rem,3vw,2.6rem)] leading-none ${
                          cell.accent ? "text-signal" : ""
                        }`}
                      >
                        {cell.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              </section>

              <AdminSection title="Actividad del panel" description="Últimos cambios auditados.">
                <div className="overflow-x-auto">
                  <table className="admin-table min-w-[600px]">
                    <thead>
                      <tr>
                        <th>Fecha</th>
                        <th>Acción</th>
                        <th>Entidad</th>
                        <th>Detalle</th>
                        <th>IP</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.audit.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="text-muted">Sin actividad registrada.</td>
                        </tr>
                      ) : (
                        data.audit.slice(0, 15).map((entry) => (
                          <tr key={entry.id}>
                            <td className="whitespace-nowrap font-mono text-[10px] text-muted">
                              {formatDate(entry.created_at)}
                            </td>
                            <td className="font-mono text-[11px] uppercase text-signal">
                              {entry.action}
                            </td>
                            <td className="font-mono text-[11px] uppercase text-paper">
                              {entry.entity}
                            </td>
                            <td className="max-w-[260px] truncate text-muted">
                              {entry.detail ?? entry.entity_id ?? "—"}
                            </td>
                            <td className="font-mono text-[10px] text-muted">
                              {entry.ip ?? "—"}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </AdminSection>

              <AdminSection title="Últimos segmentos de voz">
                <div className="overflow-x-auto">
                  <table className="admin-table min-w-[620px]">
                    <thead>
                      <tr>
                        <th>Locutor</th>
                        <th>Modo</th>
                        <th>Guion</th>
                        <th>Fecha</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.segments.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="text-muted">Sin segmentos recientes.</td>
                        </tr>
                      ) : (
                        data.segments.slice(0, 10).map((seg) => (
                          <tr key={seg.id}>
                            <td className="font-mono text-xs uppercase text-paper">
                              {seg.locutor_id}
                            </td>
                            <td>
                              <span className="pill text-[10px]">{seg.mode}</span>
                            </td>
                            <td className="max-w-[360px] text-xs text-muted">
                              {seg.text_generated}
                            </td>
                            <td className="whitespace-nowrap font-mono text-[10px] text-muted">
                              {formatDate(seg.created_at)}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </AdminSection>
            </>
          ) : null}

          {tab === "locutores" ? (
            <AdminLocutores locutores={data.locutores} reload={reload} />
          ) : null}

          {tab === "canciones" ? (
            <AdminSongs songs={data.songs} artists={data.artists} reload={reload} />
          ) : null}

          {tab === "artistas" ? <AdminArtists artists={data.artists} reload={reload} /> : null}

          {tab === "anuncios" ? (
            <AdminAnnouncements announcements={data.announcements} reload={reload} />
          ) : null}

          {tab === "moderacion" ? (
            <AdminModeration
              terms={data.moderationTerms}
              logs={data.moderationLogs}
              mediaLogs={data.mediaSecurityLogs}
              reload={reload}
            />
          ) : null}

          {tab === "dedicatorias" ? (
            <AdminMessages messages={data.messages} reload={reload} />
          ) : null}

          {tab === "solicitudes" ? (
            <AdminSubmissions submissions={data.submissions} reload={reload} />
          ) : null}

          {tab === "locutores-ia" ? <AdminDialogue locutores={data.locutores} /> : null}

          {tab === "patrocinios" ? (
            <AdminSponsors sponsors={data.sponsors} reload={reload} />
          ) : null}

          {tab === "contexto" ? (
            <AdminSection
              title="Contexto local"
              description="Open-Meteo + Google News RSS + temas de los locutores."
              actions={
                <button
                  type="button"
                  className="btn btn-signal"
                  onClick={() => void refreshContext()}
                  disabled={refreshing}
                >
                  <RefreshIcon className="h-4 w-4" />
                  {refreshing ? "Actualizando…" : "Actualizar contexto"}
                </button>
              }
            >
              {contextMessage ? <Notice tone="ok">{contextMessage}</Notice> : null}
              {data.context ? (
                <dl className="mt-3 grid gap-3 sm:grid-cols-2">
                  <div>
                    <dt className="label">Clima</dt>
                    <dd className="text-sm text-paper">
                      {data.context.weather_temp ?? "—"}°C · {data.context.weather_condition ?? "—"}
                    </dd>
                  </div>
                  <div>
                    <dt className="label">Ciudad foco</dt>
                    <dd className="text-sm text-paper">{data.context.city_focus}</dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="label">Noticia local</dt>
                    <dd className="text-sm text-paper-dim">{data.context.local_news ?? "—"}</dd>
                  </div>
                </dl>
              ) : (
                <Notice tone="warn">Sin contexto guardado todavía.</Notice>
              )}
            </AdminSection>
          ) : null}

          {tab === "emergencia" ? (
            <AdminEmergency emergency={data.emergency} reload={reload} />
          ) : null}
        </div>
      </div>
    </div>
  );
}
