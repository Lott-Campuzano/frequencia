# Locutores IA: voces naturales, diálogos y controles en `/admin`

La Freqüencia combina intervenciones individuales (`/api/segment`) y conversaciones entre dos locutores (`/api/dialogue`). En **`v2.4.0`** se rediseñó toda la capa de guiones y síntesis para que suenen como **compas universitarios del TESVG platicando relajados mientras ponen música**, con género gramatical correcto, sin risas robóticas y con los **5 parámetros de ElevenLabs** editables desde `/admin`.

---

## 1. Elenco, género gramatical y prioridad de Voice IDs

| `locutor_id` | Personaje | Género | Host equivalente | Respaldo env (opcional) |
| --- | --- | --- | --- | --- |
| `locutor_1` | Xander | Hombre (`masculino`) | `xander` | `VOICE_ID_LOCUTOR_1` |
| `locutor_2` | Sari | Mujer (`femenino`) | `sari` | `VOICE_ID_LOCUTOR_2` |
| `locutor_3` | Jai | Hombre (`masculino`) | `jai` | `VOICE_ID_LOCUTOR_3` |
| `locutor_4` | Bry | Hombre (`masculino`) | `bry` | `VOICE_ID_LOCUTOR_4` |

- **Prioridad de Voice IDs (`src/lib/locutors.ts`):** se prioriza siempre el `elevenlabs_voice_id` real guardado en Supabase (`/admin → Locutores`) para que cualquier cambio en el panel surta efecto al instante y ningún placeholder (`REEMPLAZAR_*`) en variables de entorno lo sobrescriba. Si no hay voz en DB, cae a `VOICE_ID_LOCUTOR_1..4`.
- **Personalidad sincronizada:** tanto los cortes individuales como los diálogos de 2 voces leen el `personality_prompt` y los 5 parámetros de voz guardados en `/admin → Locutores`.
- **Género gramatical explícito:** `DialogueLocutor.gender` inyecta en cada prompt que **Sari** se trata siempre en femenino (*mandona, intensa, loca, terca, doña perfecta*) y **Xander, Jai y Bry** en masculino (*menso, loco, terco, payaso, compa*).

### Modos de diálogo
- **`rutina_libre` (35–65 s, 5–10 turnos):** plática ágil entre dos compas usando temas reales de su identidad/pueblo (`host_topics`) o anécdotas del TESVG, cerrando con la siguiente canción verificada.
- **`interrupcion_cambio` (12–22 s, 3–5 turnos):** clip rápido al cambiar manualmente de locutor en la portada; el entrante releva al saliente con carrilla ligera respetando género y presentan juntos la canción siguiente.

---

## 2. Reglas de naturalidad y sanitizador (`sanitizeSpokenText`)

En ElevenLabs `eleven_multilingual_v2`, escribir risas literales (`"jajaja"`, `"pfff"`, `"*cof*"`, `"mmmjum"`, `"nmms"`) o insultos secos produce lecturas robóticas o agresivas. Por eso:

1. **Carrilla burlona de compas (sin sonar a streamers):** los prompts en `src/lib/dialogue-prompt.ts` y `src/lib/radio.ts` fomentan incredulidad burlona (*"¿cómo que trajiste tres cables y ninguno carga?!"*), exageración absurda cotidiana, réplica rápida y remates secos, prohibiendo jerga de streamers (*chat, stream, directo, clip, suscríbanse, bro*) e insultos pesados en seco.
2. **Sanitizador automático (`sanitizeSpokenText` en `src/lib/elevenlabs.ts`):** antes de enviar cualquier texto a ElevenLabs, limpia `jajaja/jejeje`, `pfff`, `*cof*`, `[se ríe]`, `(risas)`, `mmmjum` y convierte `nmms` → `no manches`.
3. **Continuidad prosódica:** cada turno del diálogo manda `previous_text` y `next_text` a ElevenLabs para que la entonación responda con fluidez a lo que acaba de decir el otro compa.

---

## 3. Parámetros de voz en `/admin → Locutores`

Los 5 parámetros oficiales de `voice_settings` de ElevenLabs se guardan en `public.hosts.voice_settings` (JSONB) y aplican al instante:

| Parámetro | Rango | Recomendado para charla natural |
| --- | --- | --- |
| **Estabilidad (`stability`)** | `0.00 – 1.00` | **`0.50 – 0.65`** (muy bajo distorsiona; muy alto suena plano) |
| **Exageración de estilo (`style_exaggeration`)** | `0.00 – 1.00` | **`0.10 – 0.25`** (valores > `0.35` suenan teatrales/robóticos) |
| **Similitud (`similarity_boost`)** | `0.00 – 1.00` | **`0.70 – 0.80`** |
| **Velocidad (`speed`)** | `0.70 – 1.20` | **`1.02x – 1.06x`** (ritmo casual de conversación) |
| **Realce (`use_speaker_boost`)** | `true / false` | `true` (desactívalo si alguna voz suena metálica) |

El panel incluye además **3 presets de 1 clic** por locutor:
- **Compas natural (recomendado):** `0.55 · 0.75 · 0.18 · 1.04x · boost on`
- **Tranquilo / nocturno:** `0.68 · 0.75 · 0.12 · 0.98x · boost on`
- **Más energía:** `0.45 · 0.78 · 0.28 · 1.07x · boost on`

*(Nota: si cambias `ELEVENLABS_MODEL` a `eleven_v4*`, el cliente omite automáticamente `style`, `speed` y `use_speaker_boost` conforme a la especificación de ElevenLabs v4.)*

---

## 4. Flujo de audio, concurrencia y almacenamiento

```text
guion JSON (OpenAI gpt-4o-mini / LM Studio)
   │
   ▼  sanitizeSpokenText() + concurrencia máxima 2 (compatible con plan Free) + reintento 429/5xx
   ├─ turno 1 (+ next_text)            ──► ElevenLabs /v1/text-to-speech/{voice_id} ──► MP3
   ├─ turno 2 (+ prev_text, next_text) ──► ElevenLabs …                              ──► MP3
   └─ turno N (+ prev_text)            ──► …
   │
   ▼  src/lib/audio-stitch.ts (sin ffmpeg)
quita ID3 por clip · inserta silencio o recorta inicio · pega frames MP3 CBR
   │
   ▼  src/lib/storage.ts (Buffer binario, no Blob)
Supabase Storage bucket `voice_segments` (o public/voice en local)
```

---

## 5. Endpoints y diagnóstico en vivo 1-clic

| Ruta | Método | Auth | Uso |
| --- | --- | --- | --- |
| `/api/dialogue` | POST | Público, mismo origen, 8 req/min | Diálogo del reproductor (`maxDuration = 60`) |
| `/api/segment` | POST | Público, mismo origen | Segmento de 1 host (`maxDuration = 60`) |
| `/api/admin/dialogue` | GET/POST | Cookie admin | Estado y prueba manual de diálogos (`maxDuration = 60`) |
| `/api/admin/segment` | POST | Cookie admin | Segmento de prueba por locutor (`maxDuration = 60`) |
| `/api/admin/ai-test` | POST | Cookie admin | **Diagnóstico en vivo 1-clic** (`maxDuration = 60`) |

### Botón "Probar APIs en vivo" (`/admin → Locutores IA`)
Ejecuta `POST /api/admin/ai-test` directamente desde el servidor (donde viven las claves) y reporta en segundos:
1. **OpenAI:** ping real de 12 tokens con latencia y respuesta del modelo.
2. **ElevenLabs:** suscripción/cuota + síntesis TTS real (`"Al aire."`) con **las 4 voces** en lotes de 2 (detecta al instante `HTTP 401`, `HTTP 402` de *Voice Library* en plan Free o `HTTP 404`).
3. **Supabase Storage:** subida real del MP3 de muestra al bucket `voice_segments` y reproductor `<audio>` integrado para escucharlo ahí mismo.
4. **Canciones (R2 / CDN):** estado `HEAD`, `Content-Type` y CORS de las canciones registradas.

---

## 6. Archivos clave

| Archivo | Responsabilidad |
| --- | --- |
| `src/lib/elevenlabs.ts` | Cliente HTTP puro de ElevenLabs, `sanitizeSpokenText`, reintentos `429`/`5xx`, errores exactos |
| `src/lib/locutors.ts` | Elenco, género explícito, Voice IDs efectivos y parámetros desde `/admin` |
| `src/lib/dialogue-prompt.ts` | Prompts con género y carrilla mexicana natural, esquema JSON, guion demo |
| `src/lib/dialogue.ts` | Generación OpenAI/LM Studio, concurrencia 2, `previous_text`/`next_text`, empalme MP3 |
| `src/lib/ai.ts` | Guion y síntesis para segmento individual |
| `src/lib/audio-stitch.ts` | Parseo y empalme de frames MP3 sin `ffmpeg` |
| `src/lib/storage.ts` | Subida con Node `Buffer` y errores detallados (`storeVoiceAudioDetailed`) |
| `src/app/api/admin/ai-test/route.ts` | Diagnóstico en vivo 1-clic |
| `src/components/admin/admin-hosts.tsx` | Editor de locutores con 5 sliders + 3 presets |
| `src/components/admin/admin-dialogue.tsx` | Panel Locutores IA + botón "Probar APIs en vivo" |
