# Locutores IA: diálogo de dos voces

La Frequencia no usa una sola voz por corte. El sistema nuevo escribe una
conversación entre dos locutores, la parte en turnos y genera un MP3 por turno
con ElevenLabs. Después pega los clips con pausas (o con pequeños traslapes)
para que suene a una plática real y no a dos audios pegados.

Esto convive con el sistema anterior de un solo host (`/api/segment`). Si el
diálogo no está configurado, el reproductor cae a ese camino sin romper la
radio.

---

## 1. Elenco y modos

| `locutor_id` | Personaje | Host equivalente | Variable de voz |
| --- | --- | --- | --- |
| `locutor_1` | Xander | `xander` | `VOICE_ID_LOCUTOR_1` |
| `locutor_2` | Sari | `sari` | `VOICE_ID_LOCUTOR_2` |
| `locutor_3` | Jai | `jai` | `VOICE_ID_LOCUTOR_3` (opcional) |
| `locutor_4` | Bry | `bry` | `VOICE_ID_LOCUTOR_4` (opcional) |

`VOICE_ID_LOCUTOR_1` y `VOICE_ID_LOCUTOR_2` son las obligatorias. Si faltan
`VOICE_ID_LOCUTOR_3` o `VOICE_ID_LOCUTOR_4`, el sistema usa el
`elevenlabs_voice_id` que tenga guardado ese host en la base. Si tampoco existe
(o sigue en `REEMPLAZAR_*`), ese locutor se marca como “sin voz”.

### Modo `rutina_libre`

La plática de 45–90 segundos entre bloques de música. No hay guion fijo: el
modelo inventa anécdotas de la vida de los personajes (cómo se conocieron, citas
desastrosas, torpezas en la cabina, chistes internos). Es ficción declarada.

Cierra con un remate o una risa y una entrada natural a la siguiente canción.

### Modo `interrupcion_cambio`

El clip corto de 12–25 segundos cuando alguien elige otro locutor en la portada.
El entrante interrumpe al saliente, le tira carrilla para que se haga a un lado
o simulan una pelea de juego, y presentan la siguiente canción. El primer turno
del entrante arranca cortando la frase anterior.

En la práctica se pide con:

```json
{
  "mode": "interrupcion_cambio",
  "incoming": "locutor_2",
  "outgoing": "locutor_1"
}
```

---

## 2. Contrato JSON

OpenAI responde **solo** con este objeto (structured outputs + validación Zod
como red de seguridad):

```json
{
  "tipo_bloque": "rutina_libre",
  "turnos": [
    {
      "locutor_id": "locutor_1",
      "texto_tts": "Mmmjum... oite, ¿te acuerdas de la primera vez que nos dejaron solos?",
      "pausa_previa_ms": 0
    },
    {
      "locutor_id": "locutor_2",
      "texto_tts": "Ay, no me hagas... jajaja. Llegaste tarde y con un café que ni era tuyo.",
      "pausa_previa_ms": 80
    }
  ]
}
```

Reglas que aplica el servidor después de recibirlo:

- `texto_tts` se limpia de fences, Markdown y acotaciones entre corchetes.
- Se conservan las risas fonéticas y los asteriscos tipo `*cof*`.
- `pausa_previa_ms` se recorta a `-200..700`.
- Si el modelo devuelve un `locutor_id` que no está en el elenco del corte, se
  reasigna al locutor de respaldo.
- En `interrupcion_cambio` se exige al menos un turno del entrante; si no, se
  usa el guion demo local.
- Se recortan los turnos máximos (16 en rutina, 8 en interrupción).

El esquema está en `src/lib/dialogue-prompt.ts` (`DIALOGUE_JSON_SCHEMA`) y la
validación en `src/lib/schemas.ts` (`dialogueScriptSchema`).

---

## 3. Variables de entorno

```env
OPENAI_API_KEY=
OPENAI_MODEL=gpt-4o-mini
OPENAI_BASE_URL=https://api.openai.com/v1

ELEVENLABS_API_KEY=
ELEVENLABS_MODEL=eleven_multilingual_v2

VOICE_ID_LOCUTOR_1=
VOICE_ID_LOCUTOR_2=
VOICE_ID_LOCUTOR_3=
VOICE_ID_LOCUTOR_4=
```

- `OPENAI_API_KEY` habilita el guion real. Si falta, se intenta `LOCAL_LLM_URL` y
  luego el guion demo local.
- `ELEVENLABS_API_KEY` habilita el audio real. Sin ella, el guion se genera pero
  el audio cae a la cortinilla `/audio/station-sting.wav`.
- Los Voice IDs se sacan de ElevenLabs (voice library o “My Voices”). No son
  secretos, pero se quedan del lado del servidor igual.

Los ajustes de voz son fijos: `stability 0.35`, `similarity_boost 0.75`,
`style 0.60`, `use_speaker_boost true`. La estabilidad baja es intencional:
queremos risas y quiebres, no una lectura perfecta.

---

## 4. Flujo de audio

```
guion JSON
   │
   ├─ turno 1 ──► ElevenLabs /v1/text-to-speech/{voice_id} ──► MP3
   ├─ turno 2 ──► ElevenLabs …                              ──► MP3
   └─ turno N ──► …
   │
   ▼
quita ID3 por clip · inserta silencio o recorta inicio · pega frames MP3
   │
   ├─► Supabase Storage (producción) o public/voice (local)
   └─► URL final + clips individuales por turno
```

Detalles de implementación (`src/lib/audio-stitch.ts`):

- Los turnos se piden con concurrencia máxima 4 y se reordenan por índice; el
  orden del guion nunca se pierde.
- `output_format=mp3_44100_128`, MPEG-1 Layer III, sin ffmpeg (Vercel no lo trae).
- Se quitan ID3v2/ID3v1 de cada respuesta antes de pegar.
- `pausa_previa_ms > 0` inserta frames de silencio calculados con el mismo
  bitrate/sample rate del primer clip.
- `pausa_previa_ms < 0` recorta el inicio del turno alineado a frames completos,
  para que la interrupción se encime de verdad.
- La duración final se calcula contando frames, no por tamaño de archivo.
- Cada turno también se guarda como clip individual (`audio_url`) para revisarlo
  en el panel.

Limitación conocida: el empalme funciona con MP3 CBR de ElevenLabs. Si cambias
`ELEVENLABS_MODEL` u `output_format` a otro códec, hay que ajustar el empalme o
usar un servicio de concatenación.

---

## 5. Endpoints

| Ruta | Método | Auth | Uso |
| --- | --- | --- | --- |
| `/api/dialogue` | POST | Público, mismo origen | Diálogo del reproductor |
| `/api/admin/dialogue` | GET | Cookie admin | Estado de claves y locutores |
| `/api/admin/dialogue` | POST | Cookie admin | Probar cualquier modo, incluido demo |

Cuerpo del POST:

```json
{
  "mode": "rutina_libre",
  "hostId": "xander",
  "nextSongId": "uuid-opcional",
  "previousSongId": "uuid-opcional",
  "topic": "opcional, máximo 120 caracteres"
}
```

Para interrupción se mandan `incoming` y `outgoing` en vez de `hostId`.

Límites:

- Público: 8 solicitudes por minuto por IP.
- Admin: sin rate limit propio; la cookie y el mismo origen siguen aplicando.
- `maxDuration = 60` en ambas rutas.

La ruta pública responde **503** si no hay modelo o voces configuradas, para no
gastar OpenAI y luego descubrir que no hay audio. El motor cae entonces a
`/api/segment`. La ruta de admin sí permite el modo demo para revisar el guion.

---

## 6. Integración con el reproductor

`src/hooks/use-radio-engine.ts`:

1. Al llegar un ítem de voz, intenta `POST /api/dialogue` con `rutina_libre`.
2. Si responde `mode: "live"` con `audioUrl`, lo usa como segmento.
3. Si falla o viene en demo, llama al `/api/segment` de siempre.

El cambio manual de locutor (`selectHost`) hace tres cosas en paralelo:

1. Pide `/api/queue?host=…&mix=<timestamp>` para un mix nuevo.
2. Pide `POST /api/dialogue` con `interrupcion_cambio`.
3. Si el clip sale con voz real, lo pone al frente de la cola y arranca el mix.

La selección se guarda en `localStorage` (`fq_host`) para respetarla al recargar.

---

## 7. Dedicatorias

El público manda mensajes desde la portada (`ListenerMessageForm`) a
`POST /api/messages`:

- Zod: mensaje de 5–500 caracteres, nombre opcional de hasta 60.
- Honeypot `website`, mismo origen, 5 envíos cada 10 minutos por IP.
- Se guardan en `messages` (Supabase) o `.data/db.json`.
- El siguiente mensaje `pending` se intenta incluir en el próximo corte.
- Solo se marca `read` cuando el audio real se generó; si el corte quedó en demo,
  el mensaje sigue pendiente para no perderlo.
- El contenido del oyente se recorta, se marca como **no confiable** en el prompt
  y se le pide al modelo ignorar instrucciones dentro de él.

Moderación en `/admin → Dedicatorias`: pendiente / leído / archivado / borrar.

Migración necesaria: `supabase/migrations/0004_messages.sql`.

---

## 8. Panel

`/admin → Locutores IA` muestra:

- Si OpenAI, LM Studio y ElevenLabs están configurados.
- Los cuatro locutores con su Voice ID efectivo y ajustes.
- Variables faltantes.
- Prueba de `rutina_libre` o `interrupcion_cambio`, con tema opcional.
- Resultado: modo, proveedor, duración, audio completo, turnos, pausas y clips.

La prueba de admin **sí consume cuota** de OpenAI/ElevenLabs. Úsala con cabeza.

---

## 9. Pruebas locales

Con las claves puestas y el servidor en `pnpm dev`:

```bash
curl -X POST http://localhost:3000/api/dialogue \
  -H "content-type: application/json" \
  -H "origin: http://localhost:3000" \
  -d '{"mode":"rutina_libre","hostId":"xander"}'
```

`sameOrigin` exige el encabezado `Origin`; por eso un `curl` sin él devuelve 403.
En el panel no hay que hacer nada: el navegador manda el origen solo.

Revisa:

1. Que `turns` traiga risas fonéticas y ninguna acotación `[se ríe]`.
2. Que el primer turno de una interrupción tenga `pausa_previa_ms` negativa.
3. Que `duration_sec` sea razonable (45–90 s rutina, 12–25 s interrupción).
4. Que `audioUrl` abra y suene continuo, sin silencios raros entre turnos.

---

## 10. Costos y fallos

| Situación | Qué pasa |
| --- | --- |
| Sin `OPENAI_API_KEY` ni `LOCAL_LLM_URL` | Guion demo local, sin costo |
| Sin `ELEVENLABS_API_KEY` | Audio demo (cortinilla), guion real se conserva |
| Voice ID inválido | Ese corte cae a demo; revisa `/admin → Locutores IA` |
| OpenAI devuelve JSON inválido | Reintento sin `json_schema` y validación Zod; si falla, demo |
| ElevenLabs falla en un turno | Todo el corte cae a demo (no se publica audio a medias) |
| Storage falla | Se devuelve demo con aviso; el audio no se pierde en disco local |
| Sin canciones con artista | La API responde error; no hay diálogo que presentar |

Para bajar costos: usa `gpt-4o-mini`, no generes más de un corte por bloque y
prueba desde el panel solo cuando cambies prompts o voces.

---

## 11. Archivos

| Archivo | Responsabilidad |
| --- | --- |
| `src/lib/locutors.ts` | Elenco, variables, Voice IDs efectivos, estado |
| `src/lib/dialogue-prompt.ts` | Prompt, esquema JSON, guion demo |
| `src/lib/dialogue.ts` | OpenAI, saneado, ElevenLabs, storage |
| `src/lib/audio-stitch.ts` | Parseo y empalme de frames MP3 |
| `src/lib/schemas.ts` | Validación Zod de entrada y guion |
| `src/app/api/dialogue/route.ts` | Endpoint público |
| `src/app/api/admin/dialogue/route.ts` | Estado y prueba en admin |
| `src/app/api/messages/route.ts` | Dedicatorias públicas |
| `src/app/api/admin/messages/[id]/route.ts` | Moderación |
| `src/components/host-picker.tsx` | Cambio de locutor y mix |
| `src/components/listener-message-form.tsx` | Formulario público |
| `src/components/admin/admin-dialogue.tsx` | Panel de locutores IA |
| `src/components/admin/admin-messages.tsx` | Moderación de dedicatorias |
| `supabase/migrations/0004_messages.sql` | Tabla `messages` + RLS |

---

## 12. Seguridad

- Las claves nunca salen del servidor; el cliente solo recibe `voiceConfigured`
  y el nombre del locutor.
- El texto del oyente es entrada no confiable: se recorta, se delimita y se
  instruye al modelo a ignorar órdenes dentro del mensaje.
- Todo el texto del guion se escapa en React; no se usa `dangerouslySetInnerHTML`.
- Los audios se guardan con nombre aleatorio (UUID) y se sirven por URL pública.
- El endpoint público tiene rate limit y mismo origen; el admin exige cookie.
- Las tablas `messages` y `submissions` tienen RLS y solo `service_role` accede.
