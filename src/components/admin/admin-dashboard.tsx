"use client";

import { useCallback, useEffect, useState } from "react";
import type { AdminData } from "@/lib/types";
import { LogOutIcon, RefreshIcon, WarningIcon } from "@/components/icons";
import { AdminArtists } from "./admin-artists";
import { AdminHosts } from "./admin-hosts";
import { AdminSongs } from "./admin-songs";
import { AdminSponsors } from "./admin-sponsors";
import { AdminSubmissions } from "./admin-submissions";
import { AdminDialogue } from "./admin-dialogue";
import { AdminMessages } from "./admin-messages";
import {
  AdminSection,
  ModeBadge,
  Notice,
  adminFetch,
} from "./admin-ui";

type Tab =
  | "resumen"
  | "solicitudes"
  | "dedicatorias"
  | "artistas"
  | "canciones"
  | "hosts"
  | "locutores-ia"
  | "patrocinios"
  | "contexto";

const TABS: { id: Tab; label: string }[] = [
  { id: "resumen", label: "Resumen" },
  { id: "solicitudes", label: "Solicitudes" },
  { id: "dedicatorias", label: "Dedicatorias" },
  { id: "artistas", label: "Artistas" },
  { id: "canciones", label: "Canciones" },
  { id: "hosts", label: "Locutores" },
  { id: "locutores-ia", label: "Locutores IA" },
  { id: "patrocinios", label: "Patrocinios" },
  { id: "contexto", label: "Contexto local" },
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
        <p className="display mt-3 text-6xl leading-none">Cargando señal…</p>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="shell py-16">
        <p className="meta">Consola</p>
        <div className="mt-4 max-w-lg border border-live/50 bg-live/5 p-4 text-sm text-live">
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
    ? Math.round(
        data.stats.reduce((sum, stat) => sum + stat.retention_percent, 0) / data.stats.length,
      )
    : 0;

  return (
    <div className="shell py-6 sm:py-8">
      <header className="flex flex-col gap-4 border-b border-line pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="display text-[clamp(2.8rem,6vw,4.6rem)] leading-[0.8]">
              LA FREQ<span className="text-signal">.</span>
            </h1>
            <ModeBadge mode={data.mode} />
          </div>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
            Consola de La Frequencia. Artistas, rolas, locutores, patrocinios y contexto.
            Los cambios entran al siguiente segmento o a la próxima carga de cola.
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
            className="flex gap-1 overflow-x-auto border border-line bg-surface p-1 no-scrollbar lg:sticky lg:top-20 lg:flex-col lg:overflow-visible lg:p-2"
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
                <span className="hidden font-mono text-[9px] text-muted lg:inline">
                  {item.id === "solicitudes"
                    ? data.submissions.filter((s) => s.status === "new").length || ""
                    : item.id === "dedicatorias"
                      ? data.messages.filter((m) => m.status === "pending").length || ""
                      : item.id === "artistas"
                      ? data.artists.length
                      : item.id === "canciones"
                        ? data.songs.length
                        : item.id === "hosts"
                          ? data.hosts.length
                          : item.id === "patrocinios"
                            ? data.sponsors.length
                            : ""}
                </span>
              </button>
            ))}
          </nav>

          <div className="mt-3 hidden border border-line bg-surface p-3 lg:block">
            <p className="meta">Pulso</p>
            <dl className="mt-2.5 space-y-2 font-mono text-[10px] uppercase tracking-[0.1em]">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted">Oyentes</dt>
                <dd className="text-acid">{data.sessions.active}</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted">Hoy</dt>
                <dd>{data.sessions.totalToday}</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted">Plays</dt>
                <dd>{totalPlays.toLocaleString("es-MX")}</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted">Retención</dt>
                <dd>{avgRetention}%</dd>
              </div>
            </dl>
          </div>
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
              <section className="border border-line bg-surface" aria-label="Pulso de la estación">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-2.5">
                  <p className="meta">Pulso de la estación</p>
                  <button
                    type="button"
                    className="btn btn-ghost min-h-8 px-2.5 py-1 text-[10px]"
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
                    { label: "Artistas", value: data.artists.length },
                    { label: "Canciones", value: data.songs.length },
                    { label: "Plays", value: totalPlays.toLocaleString("es-MX") },
                    { label: "Retención", value: `${avgRetention}%`, accent: true },
                  ].map((cell) => (
                    <div key={cell.label} className="p-4">
                      <dt className="meta">{cell.label}</dt>
                      <dd
                        className={`display mt-2 text-[clamp(2rem,4vw,3rem)] leading-none ${
                          cell.accent ? "text-acid" : ""
                        }`}
                      >
                        {cell.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              </section>

            <div className="grid gap-4 lg:grid-cols-2">
              <AdminSection
                title="Contexto local"
                description="Se actualiza cada 2 horas con Open-Meteo y Google News RSS."
                actions={
                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={() => void refreshContext()}
                    disabled={refreshing}
                  >
                    <RefreshIcon className="h-4 w-4" />
                    {refreshing ? "Actualizando…" : "Actualizar ahora"}
                  </button>
                }
              >
                {contextMessage ? <Notice tone="ok">{contextMessage}</Notice> : null}
                {data.context ? (
                  <div className="mt-2 space-y-3">
                    <div className="flex items-end justify-between gap-3">
                      <p className="display text-5xl leading-none">
                        {data.context.weather_temp ?? "—"}°
                      </p>
                      <p className="text-right text-xs leading-snug text-muted">
                        {data.context.weather_condition ?? "Sin dato"}
                        <br />
                        {data.context.weather_tip ?? ""}
                      </p>
                    </div>
                    <p className="border-t border-line pt-3 text-xs leading-relaxed text-paper/80">
                      {data.context.local_news ?? "Sin noticia verificada."}
                    </p>
                    {data.context.local_event ? (
                      <p className="text-xs leading-relaxed text-muted">
                        Agenda: {data.context.local_event}
                      </p>
                    ) : null}
                    <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
                      {data.context.city_focus} · {formatDate(data.context.created_at)} ·{" "}
                      {data.context.source}
                    </p>
                  </div>
                ) : (
                  <Notice tone="warn">
                    Sin contexto guardado. Los locutores no mencionarán clima ni noticias hasta
                    que exista uno verificado.
                  </Notice>
                )}
              </AdminSection>

              <AdminSection title="Sesiones por ciudad" description="Últimas 24 horas.">
                {data.sessions.cities.length === 0 ? (
                  <p className="text-sm text-muted">Sin oyentes identificados todavía.</p>
                ) : (
                  <ul className="space-y-2">
                    {data.sessions.cities.map((city) => {
                      const max = Math.max(...data.sessions.cities.map((c) => c.count), 1);
                      return (
                        <li key={city.city}>
                          <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.12em]">
                            <span>{city.city}</span>
                            <span className="text-muted">{city.count}</span>
                          </div>
                          <div className="mt-1 h-1 w-full bg-line">
                            <div
                              className="h-full bg-acid"
                              style={{ width: `${Math.round((city.count / max) * 100)}%` }}
                            />
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </AdminSection>
            </div>

            <AdminSection
              title="Actividad del panel"
              description="Registro de cambios administrativos. Requiere la migración 0002."
            >
              <div className="overflow-x-auto">
                <table className="admin-table min-w-[620px]">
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
                        <td colSpan={5} className="text-muted">
                          Sin actividad registrada o migración pendiente.
                        </td>
                      </tr>
                    ) : (
                      data.audit.map((entry) => (
                        <tr key={entry.id}>
                          <td className="whitespace-nowrap font-mono text-[10px] text-muted">
                            {formatDate(entry.created_at)}
                          </td>
                          <td className="font-mono text-[11px] uppercase text-acid">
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

            <AdminSection
              title="Últimos segmentos de voz"
              description="Guiones generados y si usaron voz real o cortinilla demo."
            >
              <div className="overflow-x-auto">
                <table className="admin-table min-w-[680px]">
                  <thead>
                    <tr>
                      <th>Locutor</th>
                      <th>Modo</th>
                      <th>Guion</th>
                      <th>Fecha</th>
                      <th>Audio</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.segments.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="text-muted">
                          Todavía no se ha generado ningún segmento.
                        </td>
                      </tr>
                    ) : (
                      data.segments.map((segment) => (
                        <tr key={segment.id}>
                          <td className="font-mono text-[11px] uppercase text-paper">
                            {segment.host_id}
                          </td>
                          <td>
                            <span
                              className={`pill ${
                                segment.mode === "live"
                                  ? "border-acid/50 text-acid"
                                  : "border-signal/50 text-signal"
                              }`}
                            >
                              {segment.mode}
                            </span>
                          </td>
                          <td className="max-w-[420px] text-muted">{segment.text_generated}</td>
                          <td className="whitespace-nowrap font-mono text-[10px] text-muted">
                            {formatDate(segment.created_at)}
                          </td>
                          <td>
                            {segment.audio_url ? (
                              <a
                                href={segment.audio_url}
                                target="_blank"
                                rel="noreferrer noopener"
                                className="font-mono text-[10px] uppercase tracking-[0.12em] text-acid hover:underline"
                              >
                                Abrir
                              </a>
                            ) : (
                              <span className="text-muted">—</span>
                            )}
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

        {tab === "solicitudes" ? (
          <AdminSubmissions submissions={data.submissions} reload={reload} />
        ) : null}

        {tab === "dedicatorias" ? (
          <AdminMessages messages={data.messages} reload={reload} />
        ) : null}

        {tab === "artistas" ? <AdminArtists artists={data.artists} reload={reload} /> : null}

        {tab === "canciones" ? (
          <AdminSongs songs={data.songs} artists={data.artists} reload={reload} />
        ) : null}

        {tab === "hosts" ? <AdminHosts hosts={data.hosts} reload={reload} /> : null}

        {tab === "locutores-ia" ? <AdminDialogue hosts={data.hosts} /> : null}

        {tab === "patrocinios" ? (
          <AdminSponsors sponsors={data.sponsors} reload={reload} />
        ) : null}

        {tab === "contexto" ? (
          <div className="space-y-4">
            <AdminSection
              title="Contexto local"
              description="El cron de Supabase ejecuta la edge function cada 2 horas. Si Open-Meteo o el RSS fallan, se conserva el último dato válido; nunca se inventa."
              actions={
                <button
                  type="button"
                  className="btn btn-acid"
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
                <dl className="mt-3 grid gap-4 sm:grid-cols-2">
                  <div>
                    <dt className="label">Clima</dt>
                    <dd className="mt-1 text-sm">
                      {data.context.weather_temp ?? "—"}°C ·{" "}
                      {data.context.weather_condition ?? "sin dato"}
                    </dd>
                    <dd className="mt-1 text-xs text-muted">{data.context.weather_tip}</dd>
                  </div>
                  <div>
                    <dt className="label">Ciudad foco</dt>
                    <dd className="mt-1 text-sm">{data.context.city_focus}</dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="label">Noticia local</dt>
                    <dd className="mt-1 text-sm text-paper/80">
                      {data.context.local_news ?? "Sin noticia verificada."}
                    </dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="label">Evento</dt>
                    <dd className="mt-1 text-sm text-paper/80">
                      {data.context.local_event ?? "Sin evento cargado."}
                    </dd>
                  </div>
                  <div>
                    <dt className="label">Fuente</dt>
                    <dd className="mt-1 font-mono text-[11px] text-muted">{data.context.source}</dd>
                  </div>
                  <div>
                    <dt className="label">Actualizado</dt>
                    <dd className="mt-1 font-mono text-[11px] text-muted">
                      {formatDate(data.context.created_at)}
                    </dd>
                  </div>
                </dl>
              ) : (
                <Notice tone="warn">Todavía no existe contexto local guardado.</Notice>
              )}
            </AdminSection>

            <AdminSection title="Métricas por artista">
              <div className="overflow-x-auto">
                <table className="admin-table min-w-[620px]">
                  <thead>
                    <tr>
                      <th>Artista</th>
                      <th>Plays</th>
                      <th>Oyentes promedio</th>
                      <th>Retención</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.stats.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="text-muted">
                          Sin datos todavía.
                        </td>
                      </tr>
                    ) : (
                      data.stats.map((stat) => (
                        <tr key={stat.artist}>
                          <td className="text-paper">{stat.artist}</td>
                          <td className="font-mono text-[11px]">
                            {stat.plays.toLocaleString("es-MX")}
                          </td>
                          <td className="font-mono text-[11px] text-muted">
                            {stat.avg_listeners_during_song}
                          </td>
                          <td>
                            <div className="flex items-center gap-2">
                              <div className="h-1 w-24 bg-line">
                                <div
                                  className="h-full bg-acid"
                                  style={{ width: `${stat.retention_percent}%` }}
                                />
                              </div>
                              <span className="font-mono text-[11px] text-paper">
                                {stat.retention_percent}%
                              </span>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </AdminSection>
          </div>
        ) : null}
        </div>
      </div>
    </div>
  );
}
