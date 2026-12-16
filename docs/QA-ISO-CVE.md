# Programa de Pruebas Automatizadas, Calidad ISO y Compuerta en Rama `test`

Ningún cambio llega a producción en **La Freqüencia** sin pasar el **100 %** de las pruebas automatizadas, los **13 dominios ISO/IEC 25010 & 27001**, la auditoría de **cero vulnerabilidades críticas/altas CVE** y el **benchmark real `<800 ms`** en la rama **`test`**.

> **Repositorio independiente reutilizable:** este programa de pruebas y seguridad fue extraído y publicado en [`Lott-Campuzano/frequencia-security-qa`](https://github.com/Lott-Campuzano/frequencia-security-qa) para auditar y proteger otros proyectos de la comunidad.

---

## 1. Compuerta obligatoria en la rama `test` (`.github/workflows/test-gate.yml`)

Cada `push` o Pull Request hacia `test` o `main` ejecuta en orden estricto:
1. `pnpm install --frozen-lockfile` — verifica hashes exactos e integridad de la cadena de suministro (*supply chain*).
2. `pnpm audit --audit-level=high` — exige **cero vulnerabilidades críticas y altas nivel CVE**.
3. `pnpm typecheck` — validación estricta TypeScript (`tsc --noEmit`).
4. `pnpm build` — compilación limpia de producción Next.js 15.
5. `node scripts/unit-tests.mjs` — pruebas unitarias (XSS, phishing, tono familiar mexicano, empalme MP3 Mono 44.1 kHz, circuit breakers, resolutor externo, Anti-SSRF, Magic Bytes y privacidad Open Source).
6. `node scripts/qa-suite.mjs` — auditoría de los **13 dominios ISO/IEC 25010 & 27001** + escaneo anti-malware/supply-chain.
7. `node scripts/media-benchmark.mjs` — benchmark real con `ffmpeg` sobre **WAV 80 MB**, **PNG 5 MB**, **enlace público GitHub** y **enlace público Google Drive**, exigiendo arranque **`<800 ms`**.

**Regla de bloqueo:** si **un solo paso falla**, la versión permanece bloqueada en `test` y **no** puede fusionarse a `main` ni promoverse a producción.

---

## 2. Cobertura de los 13 dominios alineados a ISO/IEC 25010 & 27001

| # | Dominio | Estándar ISO | Qué valida la suite automatizada |
|---:|---|---|---|
| 1 | **Experiencia de usuario (UX)** | ISO/IEC 25010 · Operability | Arranque `<800 ms`, Media Session API en pantalla bloqueada, Rewind, Nosotros, Anuncios, presets y tipografía sin Helvetica. |
| 2 | **Calidad de código** | ISO/IEC 25010 · Maintainability | Sintaxis/tipado estricto, cero `eval()`/`new Function()`, terminología 100 % `Locutor`/`Locutores`. |
| 3 | **Mantenimiento** | ISO/IEC 25010 · Modularity | Módulos núcleo desacoplados con documentación de cabecera clara en español. |
| 4 | **Sostenibilidad** | ISO/IEC 25010 · Resource Utilization | Caché inmutable 1 año, `loading="lazy"`, `waveform.json` ligero y limpieza automática `pg_cron`. |
| 5 | **Escalabilidad** | ISO/IEC 25010 · Capacity | Índices compuestos SQL, poda de memoria (`MAX_BUCKETS = 8000`) y rate-limit distribuido en Supabase. |
| 6 | **Ciberseguridad** | ISO/IEC 27001 · A.8 / OWASP | Cabeceras HTTP (CSP/HSTS/nosniff/XFO), RLS fail-closed, bloqueo por IP (**5 intentos / 15 min**), Magic Bytes, cuarentena, Anti-SSRF, 0 CVE y supply-chain. |
| 7 | **Phishing** | ISO/IEC 27001 · Anti-Phishing | Bloqueo de `user:pass@host`, protección IDN/punycode (`xn--`), limpieza BiDi (Trojan Source) y `rel="noreferrer noopener"`. |
| 8 | **Ingeniería social** | ISO/IEC 27001 · Social Engineering | Detección de *prompt injection*, moderación híbrida en dedicatorias/negocios y cero exposición de reglas internas en código público. |
| 9 | **Accesibilidad** | ISO/IEC 25010 · Accessibility / WCAG | `lang="es-MX"`, enlace *skip-to-content*, `:focus-visible`, `prefers-reduced-motion` y auto-contraste Claro/Oscuro. |
| 10 | **Usabilidad** | ISO/IEC 25010 · Usability | Controles táctiles Framer Motion, `LocutorSealBadge`, diálogo accesible (`role="dialog"`, cierre con `Escape`). |
| 11 | **Arquitectura** | ISO/IEC 25010 · Architecture | Aislamiento cliente/servidor (cero secretos en UI), fronteras SEO (`/admin` y `/api` bloqueados en `robots.ts` y fuera de `sitemap.ts`). |
| 12 | **Resiliencia síncrona y asíncrona** | ISO/IEC 25010 · Fault Tolerance | Timeouts, fallbacks asíncronos, *circuit breakers* y watchdog `120 s` con `SIGKILL` en `ffmpeg`. |
| 13 | **Caída de servicio y restauración** | ISO/IEC 27001 · Business Continuity | *Kill switches* operativos en `/admin → Emergencia`, monitoreo `/api/health`, degradación a música continua y playbooks de rollback. |

---

## 3. Apoyo en herramientas externas (CodeRabbit y controles tipo Malwarebytes)

- **CodeRabbit (`.coderabbit.yaml`):** configurado en español para auditar automáticamente cada Pull Request con foco en terminología `Locutor`, seguridad OWASP/RLS/SSRF, cero CVE, privacidad Open Source y cumplimiento ISO 25010/27001.
- **Controles anti-malware estilo Malwarebytes (`fq-malware-scan`):** inspecciona firmas binarias reales (Magic Bytes), bloquea dobles extensiones, audita `package.json` contra hooks de instalación maliciosos (`preinstall`/`postinstall`) y verifica ausencia de binarios o scripts ejecutables en `public/`.

---

## 4. Comandos locales de verificación

```bash
pnpm test:unit         # Pruebas unitarias (seguridad, audio, locutores)
pnpm test:qa           # Suite completa de 13 dominios ISO 25010 & 27001
pnpm test:benchmark    # Benchmark real ffmpeg (<800ms)
pnpm test:all          # Ejecuta pruebas unitarias + 13 dominios ISO
pnpm audit --audit-level=high   # Auditoría CVE
```
