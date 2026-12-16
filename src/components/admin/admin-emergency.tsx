"use client";

import { useState } from "react";
import { TactileButton, TactileSwitch } from "@/design-system/primitives";
import type { EmergencyState } from "@/lib/types";
import { AdminSection, Field, Notice, adminFetch } from "./admin-ui";

/**
 * Panel operativo de Protocolos de Emergencia y Kill Switches (Sección 8.3).
 * Permite contener fallas críticas en 1 clic sin tumbar la reproducción musical.
 */
export function AdminEmergency({
  emergency,
  reload,
}: {
  emergency: EmergencyState;
  reload: () => Promise<void>;
}) {
  const [banner, setBanner] = useState(emergency.emergency_banner ?? "");
  const [busy, setBusy] = useState(false);
  const [ok, setOk] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function patch(update: Partial<EmergencyState>) {
    setBusy(true);
    setOk(null);
    setError(null);
    try {
      await adminFetch("/api/admin/emergency", {
        method: "PATCH",
        body: JSON.stringify(update),
      });
      setOk("Estado de emergencia actualizado inmediatamente.");
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo actualizar el estado.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <AdminSection
        title="Protocolos de emergencia y Kill Switches"
        description="Controles de contención inmediata ante caída de APIs, picos DDoS o incidentes de contenido. La música continúa operando incluso si se apagan módulos secundarios."
      >
        {ok ? <Notice tone="ok">{ok}</Notice> : null}
        {error ? <Notice tone="error">{error}</Notice> : null}

        <div className="mt-4 space-y-4">
          <TactileSwitch
            checked={emergency.voice_ai_enabled}
            onChange={(v) => void patch({ voice_ai_enabled: v })}
            label="Síntesis de voz IA (OpenAI / ElevenLabs)"
            description="Si falla o hay abuso de cuota, apágalo para pasar a modo música continua sin errores."
            disabled={busy}
          />
          <TactileSwitch
            checked={emergency.dedications_enabled}
            onChange={(v) => void patch({ dedications_enabled: v })}
            label="Buzón público de dedicatorias"
            description="Pausa la recepción de mensajes si detectas spam coordinado."
            disabled={busy}
          />
          <TactileSwitch
            checked={emergency.submissions_enabled}
            onChange={(v) => void patch({ submissions_enabled: v })}
            label="Formularios de artistas, patrocinios y talento"
            description="Cierra temporalmente los envíos públicos externos."
            disabled={busy}
          />
          <TactileSwitch
            checked={emergency.ingest_enabled}
            onChange={(v) => void patch({ ingest_enabled: v })}
            label="Ingesta de archivos multimedia (audios y portadas)"
            description="Detiene subidas y procesamiento ffmpeg ante incidentes de seguridad."
            disabled={busy}
          />
          <TactileSwitch
            checked={emergency.maintenance_mode}
            onChange={(v) => void patch({ maintenance_mode: v })}
            label="Modo contingencia global (solo lectura + música)"
            description="Congela escrituras públicas y voz IA manteniendo el reproductor en línea."
            disabled={busy}
          />
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void patch({ emergency_banner: banner.trim() || null });
          }}
          className="mt-6 space-y-3 border-t border-line pt-4"
        >
          <Field label="Aviso visible sobre el reproductor (vacío para ocultar)">
            <input
              className="field"
              value={banner}
              onChange={(e) => setBanner(e.target.value)}
              placeholder="Ej. Estamos actualizando la señal: la música sigue sonando con normalidad."
            />
          </Field>
          <div className="flex flex-wrap gap-2">
            <TactileButton type="submit" variant="signal" size="sm" disabled={busy}>
              Guardar aviso
            </TactileButton>
            <TactileButton
              type="button"
              size="sm"
              variant="ghost"
              disabled={busy}
              onClick={() => {
                setBanner("");
                void patch({ emergency_banner: null });
              }}
            >
              Quitar aviso
            </TactileButton>
          </div>
        </form>
      </AdminSection>
    </div>
  );
}
