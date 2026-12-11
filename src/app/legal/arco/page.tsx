import type { Metadata } from "next";
import { LegalLayout } from "@/components/legal-layout";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Derechos ARCO+",
  description:
    "Cómo ejercer tus derechos de acceso, rectificación, cancelación, oposición y derechos adicionales sobre tus datos en La Frequencia.",
};

export default function ArcoPage() {
  return (
    <LegalLayout
      title="Derechos ARCO+"
      summary="Procedimiento para acceder, rectificar, cancelar u oponerte al tratamiento de tus datos, más derechos adicionales de revocación, limitación y portabilidad."
    >
      <h2>1. Qué puedes pedir</h2>
      <ul>
        <li>
          <strong>Acceso:</strong> saber qué datos tenemos, de dónde salieron y para qué
          los usamos.
        </li>
        <li>
          <strong>Rectificación:</strong> corregir datos inexactos o incompletos.
        </li>
        <li>
          <strong>Cancelación:</strong> eliminar tus datos cuando ya no sean necesarios
          o cuando retires tu consentimiento.
        </li>
        <li>
          <strong>Oposición:</strong> pedir que dejemos de usar tus datos para una
          finalidad concreta.
        </li>
        <li>
          <strong>Revocación del consentimiento:</strong> retirar la autorización que
          nos diste, sin efectos retroactivos.
        </li>
        <li>
          <strong>Limitación del uso o divulgación:</strong> pedir que conservemos tus
          datos solo para lo indispensable.
        </li>
        <li>
          <strong>Portabilidad:</strong> recibir tus datos en un formato legible cuando
          el marco aplicable lo reconozca (por ejemplo, GDPR).
        </li>
      </ul>

      <h2>2. Cómo enviar tu solicitud</h2>
      <p>
        Escribe a <a href={`mailto:${SITE.email}`}>{SITE.email}</a> con el asunto{" "}
        <strong>“Derechos ARCO+”</strong>. Para poder identificarte y responderte,
        incluye:
      </p>
      <ul>
        <li>Tu nombre completo o alias y un correo de contacto.</li>
        <li>El derecho que quieres ejercer (acceso, rectificación, cancelación, oposición o adicional).</li>
        <li>Una descripción clara de los datos o del tratamiento al que se refiere.</li>
        <li>Si aplica, los documentos que acrediten tu identidad o representación legal.</li>
        <li>El correo o medio donde quieres recibir la respuesta.</li>
      </ul>
      <p>
        Si actúas en representación de otra persona, adjunta un poder o documento que
        acredite la representación. Si la solicitud está incompleta, te pediremos que la
        completes dentro de los días siguientes.
      </p>

      <h2>3. Plantilla de solicitud</h2>
      <p>Puedes copiar este texto y adaptarlo:</p>
      <pre className="overflow-x-auto whitespace-pre-wrap border border-line bg-surface p-4 font-mono text-xs leading-relaxed text-paper/85">
{`Asunto: Derechos ARCO+ — [tu nombre]

A: ${SITE.email}

Mi nombre es [nombre completo o alias].
Me identifico con el correo [correo] y, si aplica, con el documento [tipo y número].
Domicilio para notificaciones: [domicilio o correo].

Ejercito mi derecho de [acceso / rectificación / cancelación / oposición / revocación / limitación / portabilidad] sobre los datos que La Frequencia tiene de mí.

Descripción de los datos o del tratamiento:
[explica brevemente qué datos, en qué formulario o en qué fecha los enviaste].

Solicito:
[qué quieres que hagamos: mostrarme mis datos, corregirlos, eliminarlos, dejar de usarlos, etc.].

Adjunto los documentos de identidad y, en su caso, de representación.

Fecha: [día/mes/año]
Firma: [nombre]`}
      </pre>

      <h2>4. Plazos</h2>
      <p>
        Responderemos tu solicitud en un plazo máximo de <strong>20 días hábiles</strong>{" "}
        contados desde que la recibimos completa. Si procede, la haremos efectiva dentro
        de los <strong>15 días hábiles</strong> siguientes. Cuando exista una causa
        justificada, el plazo puede ampliarse por <strong>10 días hábiles</strong> más, y
        te lo comunicaremos por escrito.
      </p>
      <p>
        Para residentes en la Unión Europea, atenderemos las solicitudes conforme al
        GDPR, con un plazo general de <strong>un mes</strong> prorrogable por dos meses
        adicionales cuando la complejidad lo justifique.
      </p>

      <h2>5. Costo</h2>
      <p>
        El ejercicio de los derechos es <strong>gratuito</strong>. Solo podríamos cobrar
        costos de reproducción, envío o certificación cuando la ley lo permita y exista
        una solicitud reiterada en un periodo corto. En ese caso te informaríamos antes
        de cobrar.
      </p>

      <h2>6. Límites</h2>
      <p>
        No podemos eliminar datos cuando exista una obligación legal de conservarlos,
        cuando sean necesarios para defender un derecho en un procedimiento o cuando
        afecten derechos de terceros. Si ese es el caso, te explicaremos el motivo y
        bloquearemos el dato para que no se use en otras finalidades.
      </p>

      <h2>7. Si eres artista y quieres salir del catálogo</h2>
      <p>
        Además de los derechos ARCO+, puedes pedir la retirada de tu música del catálogo
        en cualquier momento. Escríbenos con el nombre del artista, las canciones y los
        enlaces. Retiraremos las pistas de la rotación y del sitio en un plazo razonable,
        sin penalización. La licencia de difusión termina cuando la obra sale del
        catálogo, salvo usos ya realizados o copias técnicas de respaldo.
      </p>

      <h2>8. Si no estás conforme</h2>
      <p>
        Si consideras que tu solicitud no fue atendida correctamente, puedes acudir a la
        autoridad federal competente en materia de protección de datos personales en
        México. En la Unión Europea, puedes presentar una reclamación ante la autoridad
        de control de tu país. En California, puedes contactar a la Oficina del Fiscal
        General de California.
      </p>

      <h2>9. Contacto</h2>
      <p>
        Todas las solicitudes se reciben en{" "}
        <a href={`mailto:${SITE.email}`}>{SITE.email}</a>. No envíes documentos
        sensibles por canales públicos; si necesitamos verificación adicional, te
        indicaremos un medio seguro.
      </p>
    </LegalLayout>
  );
}
