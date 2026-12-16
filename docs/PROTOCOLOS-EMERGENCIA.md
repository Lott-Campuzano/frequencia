# Protocolos de Emergencia, Resiliencia y Contingencia

La Freqüencia v3.0.0 está diseñada con **desacoplamiento y degradación elegante (*graceful degradation*)**: si falla OpenAI, ElevenLabs, el servicio de clima/noticias o incluso la base de datos externa, la reproducción musical y la interfaz principal siguen respondiendo sin derribar la aplicación.

---

## 1. Mecanismos operativos incorporados

### A. Circuit Breakers y Timeouts (`src/lib/resilience.ts`)
- Toda llamada crítica hacia APIs externas (OpenAI, ElevenLabs, Supabase Storage, feeds RSS, Edge Functions) corre bajo `withResilience()` con *timeout* acotado y *circuit breaker*.
- Si un proveedor acumula fallos consecutivos, el circuito se abre temporalmente (modo degradado), evitando saturar hilos del servidor y devolviendo un *fallback* seguro (por ejemplo, música continua sin cortes de voz).
- El estado en tiempo real de todos los circuitos y la salud de base de datos se consultan en **`GET /api/health`**.

### B. Kill Switches en caliente (`/admin → Emergencia` · `POST /api/admin/emergency`)
Tabla `public.emergency_state` (con respaldo local si Supabase no responde) que permite actuar en segundos sin redesplegar:

| Kill Switch | Efecto inmediato | Cuándo activarlo |
|---|---|---|
| **`maintenance_mode`** | Activa aviso de contingencia y detiene ingesta/mutaciones públicas no críticas; mantiene música base en caché/fallback. | Caída grave de almacenamiento, migración de emergencia o incidente severo. |
| **`voice_ai_enabled`** | Apaga al instante la generación de guiones/voces (OpenAI + ElevenLabs) y deja la estación en modo **solo música continua**. | Caída de OpenAI/ElevenLabs, cuota agotada o anomalía en audio de locutores. |
| **`dedications_enabled`** | Cierra temporalmente el envío público de dedicatorias (`HTTP 503`). | Ola de spam coordinado o abuso masivo en formularios. |
| **`ingest_enabled`** | Pausa subidas de audio/portadas e ingesta de enlaces externos (`/api/admin/upload`, `/api/admin/ingest`). | Sospecha de abuso en almacenamiento o intento repetido de archivos maliciosos. |
| **`moderation_strict`** | Endurece la moderación automática (bloquea ante cualquier duda o indisponibilidad del verificador remoto). | Ataques de evasión de moderación o eventos con alta exposición pública. |

---

## 2. Playbooks paso a paso ante fallas críticas

### Escenario 1: Caída total de Supabase (Base de Datos o Storage)
1. **Diagnóstico:** consultar `GET /api/health` (`db.ok === false`) y el panel de estado de Supabase.
2. **Contención automática:** la aplicación entra en *fallback* de lectura segura (semillas locales y catálogo en memoria sin exponer trazas internas).
3. **Mitigación:** activar `maintenance_mode` si el problema afecta escrituras; revisar cuota o restaurar PITR/backup desde Supabase Dashboard.
4. **Recuperación:** confirmar `db.ok === true` en `/api/health`, desactivar `maintenance_mode` y verificar `/api/now-playing` y `/api/queue`.

### Escenario 2: Fallo o sobrecosto en APIs de IA / Voz (OpenAI o ElevenLabs)
1. **Diagnóstico:** revisar `circuits` en `GET /api/health` y correr diagnóstico en `/admin → Locutores IA`.
2. **Contención:** apagar **`voice_ai_enabled`** desde `/admin → Emergencia`. La radio seguirá reproduciendo música continua sin interrupciones ni errores al oyente.
3. **Mitigación:** rotar API key si expiró o reducir concurrencia/modelo; validar con `POST /api/admin/ai-test`.
4. **Recuperación:** reactivar **`voice_ai_enabled`**.

### Escenario 3: Pico de tráfico DDoS o ataque de fuerza bruta por IP
1. **Defensa automática activa:**
   - Login `/admin`: **5 intentos fallidos en 15 minutos -> bloqueo automático de 15 minutos por IP** (`public.ip_rate_limits` + memoria).
   - Ingesta multimedia: **1 archivo por minuto por IP**.
   - Endpoints públicos: lectura `120 req/min/IP`, formularios `6 req/10 min/IP`, Rewind `30 req/min/IP`.
2. **Contención reforzada:** si el ataque persiste desde múltiples IPs, habilitar *Attack Challenge Mode* en Vercel / Cloudflare y pausar temporalmente `dedications_enabled` e `ingest_enabled`.
3. **Auditoría:** inspeccionar `public.media_security_logs` y `public.admin_audit` para identificar patrones o rangos abusivos.

### Escenario 4: Publicación accidental de contenido prohibido (dedicatoria, anuncio o audio)
1. **Contención (<60 s):**
   - Eliminar la dedicatoria, anuncio o canción inmediatamente desde `/admin` (el borrado de canciones/artistas elimina en cascada tanto registros en base de datos como archivos en Storage).
   - Activar **`moderation_strict`** en `/admin → Emergencia`.
2. **Prevención inmediata:** añadir los términos, apodos o variantes detectadas en `/admin → Moderación` para bloqueo en tiempo real.
3. **Verificación:** comprobar que ya no aparece en `/`, `/anuncios` ni en `/api/queue`.

### Escenario 5: Despliegue defectuoso en Vercel o Docker (Rollback sin pérdida de datos)
- **En Vercel:**
  1. Entrar al proyecto en Vercel -> **Deployments**.
  2. Seleccionar el último despliegue verde anterior -> menú `...` -> **Instant Rollback**.
  3. El cambio es atómico y **no** toca tablas ni archivos en Supabase (todas las migraciones SQL de La Freqüencia son estrictamente aditivas e idempotentes).
- **En Docker / servidor propio:**
  ```bash
  git checkout <tag-estable-anterior>
  docker compose up --build -d
  ```
- **Regla post-incidente:** reproducir el fallo en la rama **`test`**, añadir una prueba automatizada que lo cubra en `scripts/unit-tests.mjs` o `scripts/qa-suite.mjs`, y volver a promover a `main` únicamente cuando el 100 % de la compuerta CI esté en verde.
