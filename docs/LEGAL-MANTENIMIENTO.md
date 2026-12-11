# Mantenimiento de los documentos legales

Los documentos de `/legal` son una **base de trabajo**, no asesoría jurídica.
Fueron redactados para describir el proyecto con honestidad y para que una
persona abogada los revise antes de considerarlos definitivos.

> Si publicas el sitio tal cual, deja visible la nota de “Revisión pendiente” del
> componente `LegalLayout`. No la quites hasta que alguien con formación jurídica
> apruebe los textos.

---

## 1. Archivos

| Documento | Ruta |
| --- | --- |
| Índice | `src/app/legal/page.tsx` |
| Código de conducta | `src/app/legal/codigo-de-conducta/page.tsx` |
| Reglamento | `src/app/legal/reglamento/page.tsx` |
| Aviso de privacidad | `src/app/legal/aviso-de-privacidad/page.tsx` |
| Derechos ARCO+ | `src/app/legal/arco/page.tsx` |
| Layout y navegación | `src/components/legal-layout.tsx` |
| Datos del sitio | `src/lib/site.ts` |

`src/lib/site.ts` concentra:

```ts
email: process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "contacto@lafrequencia.mx"
legalUpdated: "9 de diciembre de 2026"
responsible: "La Frequencia, proyecto de código abierto"
origin: "San José Tenería, Tenancingo, Estado de México"
```

Cambia `legalUpdated` cada vez que publiques una revisión sustancial. Cambia el
correo si `NEXT_PUBLIC_CONTACT_EMAIL` no aplica.

---

## 2. Qué debe revisar una persona abogada

- **Sujeto obligado y responsable:** confirmar quién responde legalmente por el
  proyecto (persona física, asociación, colectivo) y si hace falta un domicilio
  fiscal.
- **Aviso de privacidad:** que las finalidades, plazos de conservación y
  encargados coincidan con lo que realmente hace la app.
- **Transferencias internacionales:** Supabase, Vercel, Resend, OpenAI y
  ElevenLabs pueden procesar datos fuera de México. Confirmar cláusulas y
  mecanismos de transferencia.
- **Derechos ARCO+:** plazos, requisitos de identificación y procedimiento
  interno. La LFPDPPP y su Reglamento marcan los mínimos; la autoridad puede
  actualizar criterios.
- **Licencia de difusión musical:** que la licencia no exclusiva, gratuita y
  revocable sea suficiente para la forma en que se distribuye el audio.
- **Patrocinios:** que la identificación de publicidad y las restricciones
  (tabaco, apuestas, etc.) cumplan la normativa aplicable.
- **Menores de edad:** confirmar la edad mínima y el procedimiento si llega una
  solicitud de una persona menor.
- **Propiedad intelectual:** que el aviso sobre código MIT, marca y catálogo sea
  correcto.
- **GDPR / CCPA-CPRA:** si el sitio recibe personas de la UE o California,
  confirmar bases legales, derechos y representante cuando aplique.

La autoridad federal en materia de protección de datos ha cambiado de nombre y
de adscripción en los últimos años. Los textos evitan nombrar una institución
específica y dicen “la autoridad federal competente”. Si la persona abogada
confirma el nombre vigente, se puede precisar.

---

## 3. Cuándo actualizar

- Cambia el correo de contacto o el responsable.
- Cambias los proveedores (por ejemplo, si migras de Vercel a otro hosting).
- Cambias los plazos de conservación o agregas una finalidad nueva.
- Agregas pagos, cuentas de usuario o datos sensibles.
- Cambia la ley o la autoridad publica nuevos lineamientos.
- Recibes una solicitud ARCO+ que revela un vacío en el procedimiento.

Al actualizar:

1. Edita el texto.
2. Cambia `legalUpdated` en `src/lib/site.ts`.
3. Corre `pnpm typecheck` y `pnpm build`.
4. Publica y avisa en el sitio si el cambio es sustancial.
5. Guarda una copia de la versión anterior si el cambio afecta derechos.

---

## 4. Cómo atender una solicitud real

1. Recibe la solicitud en el correo público.
2. Registra fecha, derecho ejercido y medio de contacto.
3. Verifica identidad si hay duda razonable (sin pedir más datos de los
   necesarios).
4. Responde dentro de los plazos indicados en `/legal/arco`.
5. Si procede, ejecuta el cambio en Supabase o en el store local.
6. Documenta la decisión y la fecha.
7. Si no procede, explica el motivo y el derecho a acudir a la autoridad.

No prometas plazos que no puedas cumplir. Si el volumen crece, define un correo
dedicado y una persona responsable.

---

## 5. Qué no hacer

- No inventes instituciones, plazos o números de ley.
- No copies textos de otra empresa sin adaptarlos.
- No quites la nota de revisión pendiente sin aprobación jurídica.
- No publiques datos personales de solicitantes.
- No uses los datos de los formularios para publicidad ni los vendas.
- No presentes la ficción de los locutores como historia real.
