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
- **`rutina_libre` (45–75 s, 5–10 turnos):** charla familiar entre dos amigos donde **expanden una noticia, evento en México o tema real** de sus gustos (`host_topics`), explican **su punto de vista y por qué les apasiona**, se tiran bromas sanas y cierran presentando la siguiente canción verificada.
- **`interrupcion_cambio` (14–24 s, 3–5 turnos):** clip rápido al cambiar manualmente de locutor en la portada; el entrante releva al saliente con bromas familiares respetando el género de ambos, deja caer un guiño a sus temas y presentan juntos la canción siguiente.

---

## 2. Tono familiar mexicano, género, opinión propia y efectos vocales (`v2` vs `eleven_v3`)

**Por qué diseñamos esta capa así (`v2.4.2`):** para abrir la estación a una audiencia familiar (niños, jóvenes y adultos) sin perder la frescura ni la cercanía mexicana, eliminamos groserías e insultos (`güey`, `cabrón`/`cabrona`, `pendejo`/`pendeja`, `no mames`, `desmadre`) y los sustituimos por modismos cotidianos sanos, además de dar a cada locutor un enfoque claro para comentar y expandir noticias con su propia perspectiva.

1. **Modismos mexicanos familiares y carrilla sana (cero insultos, cero jerga streamer):** usan expresiones cotidianas como `¡Changos!`, `¡Chispas!`, `¡No manches!`, `¡Órale!`, `¡Híjole!`, `¡A poco!`, `¡Ora!`, `Ash...`, `¡Qué oso!` y `compa`/`carnala`/`amiga` respetando siempre el género gramatical (Sari en femenino; Xander, Jai y Bry en masculino). Además, [`sanitizeSpokenText`](../src/lib/elevenlabs.ts) filtra automáticamente cualquier palabra altisonante si un modelo llegara a generarla.
2. **Noticias expandidas con punto de vista y eventos reales en México (`src/lib/host-topics-core.ts`):**
   - **Jai:** animación tradicional 2D/stop-motion, cine retro, serigrafía, ilustración y eventos culturales en México (*Pixelatl*, *Cineteca Nacional*, festivales de cine y animación).
   - **Xander:** videojuegos y las historias detrás de su desarrollo, películas y series de ciencia ficción/cyberpunk, programación, Linux y software libre.
   - **Sari:** café mexicano de especialidad y ferias cafetaleras, deportes de contacto, anime y arte expresionista.
   - **Bry:** jardines botánicos, flora y fauna mexicana, festivales de muralismo/graffiti y arte digital en Linux.
3. **Cuándo elegir `eleven_multilingual_v2` vs `eleven_v3`:**
   - **`eleven_multilingual_v2` (por defecto):** ideal cuando quieres ajustar los 5 parámetros continuos (`stability`, `style`, `similarity_boost`, `speed`, `use_speaker_boost`). El sanitizador (`sanitizeSpokenText`) limpia cualquier `[tag]` o `"jajaja"`/`"*cof*"` robótico y logra expresividad con ritmo hablado (`"Ash..."`, `"¡Ora!"`, `"¡Changos!"`, `"¡No manches!"`).
   - **`eleven_v3` (activando `ELEVENLABS_MODEL=eleven_v3`):** habilita automáticamente los **audio tags nativos** (`[scoffs]`, `[sighs]`, `[chuckles]`, `[snorts]`, `[laughs]`), ajusta `stability` a los valores discretos de v3 (`0.0`, `0.5` o `1.0`) y omite campos no soportados (`style`, `speed`, `use_speaker_boost`, `previous_text`/`next_text`).
4. **Continuidad prosódica segura:** `previous_text` y `next_text` se envían únicamente cuando dos turnos seguidos pertenecen al **mismo locutor** en `eleven_multilingual_v2` (en `eleven_v3`/`v4` se omiten porque la API de ElevenLabs no los soporta en `/v1/text-to-speech`). Pasar el texto del *otro* locutor alteraba la entonación y aceleraba turnos cortos.

---

## 3. Parámetros de voz en `/admin → Locutores`

Los 5 parámetros oficiales de `voice_settings` de ElevenLabs se guardan en `public.hosts.voice_settings` (JSONB) y aplican al instante:

| Parámetro | Rango | Recomendado para charla natural |
| --- | --- | --- |
| **Estabilidad (`stability`)** | `0.00 – 1.00` | **`0.50 – 0.65`** (en `eleven_v3` se ajusta a `0.0 / 0.5 / 1.0`) |
| **Exageración de estilo (`style_exaggeration`)** | `0.00 – 1.00` | **`0.08 – 0.20`** (valores > `0.35` producen timbre sintético o teatral en `v2`) |
| **Similitud (`similarity_boost`)** | `0.00 – 1.00` | **`0.70 – 0.80`** |
| **Velocidad (`speed`)** | `0.70 – 1.20` | **`0.98x – 1.03x`** (`1.00x` es lo más natural; > `1.08x` puede sonar acelerada/aguda) |
| **Realce (`use_speaker_boost`)** | `true / false` | `true` (desactívalo si alguna voz suena metálica en `v2`) |

El panel incluye además **3 presets de 1 clic** por locutor y un aviso automático si combinas `style > 0.35`, `stability < 0.40` o `speed > 1.08`:
- **Compas natural (recomendado):** `0.55 · 0.75 · 0.12 · 1.00x · boost on`
- **Tranquilo / nocturno:** `0.65 · 0.75 · 0.08 · 0.96x · boost on`
- **Más energía:** `0.48 · 0.75 · 0.20 · 1.03x · boost on`

*(Si usas `ELEVENLABS_MODEL=eleven_v3` o `eleven_v4`, el cliente omite automáticamente `style`, `speed`, `use_speaker_boost` y `previous_text`/`next_text` conforme a la API oficial de ElevenLabs.)*

---

## 4. Flujo de audio, concurrencia y empalme MP3 sin distorsión (`v2.4.1`)

```text
guion JSON (OpenAI gpt-4o-mini / LM Studio)
   │
   ▼  sanitizeSpokenText() + concurrencia máxima 2 (compatible con plan Free) + reintento 429/5xx
   ├─ turno 1 ──► ElevenLabs /v1/text-to-speech/{voice_id}?output_format=mp3_44100_128 ──► MP3 Mono
   ├─ turno 2 ──► ElevenLabs …                                                        ──► MP3 Mono
   └─ turno N ──► …                                                                   ──► MP3 Mono
   │
   ▼  src/lib/audio-stitch.ts (sin ffmpeg, ISO/IEC 11172-3 estricto)
quita ID3v2/ID3v1/APEv2 y cabeceras Xing/Info · valida sincronía encadenada ·
inserta silencios con el MISMO canal Mono (0xC0/0xC4) · une pausas <= 0 a ras sin romper bit reservoir
   │
   ▼  src/lib/storage.ts (Buffer binario, no Blob)
Supabase Storage bucket `voice_segments` (o public/voice en local)
```

> **Nota de arquitectura (`v2.4.1`):** anteriormente `silentFrames()` inyectaba frames Joint Stereo (`0x40`, 2 canales) entre clips Mono (`0xC0`, 1 canal) de ElevenLabs y `trimStartMs()` cortaba frames con `main_data_begin > 0`, provocando el efecto de "voz de ardilla" (2× velocidad / +1 octava) y chirridos sintéticos en las transiciones. Desde `v2.4.1` todos los frames del diálogo empalmado comparten exactamente el mismo formato (MPEG-1 Layer III, 44.1 kHz, Mono) y las voces terminan íntegras hasta `ended`. Como evolución futura (`v2.5.0`), se planea integrar `POST /v1/text-to-dialogue` para modelos `eleven_v3`/`v4`.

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
