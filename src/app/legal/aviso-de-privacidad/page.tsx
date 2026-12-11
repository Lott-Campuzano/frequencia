import type { Metadata } from "next";
import { LegalLayout } from "@/components/legal-layout";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Aviso de privacidad",
  description:
    "Aviso de privacidad de La Frequencia: datos que recabamos, finalidades, encargados, conservación y derechos ARCO+.",
};

export default function AvisoPrivacidadPage() {
  return (
    <LegalLayout
      title="Aviso de privacidad"
      summary="Qué datos personales recaba La Frequencia, para qué los usa, con quién los comparte y cómo puedes controlarlos. Redactado para México, con referencias a GDPR y CCPA/CPRA."
    >
      <p>
        <strong>Versión de trabajo.</strong> Este aviso describe el tratamiento de datos
        de La Frequencia, un proyecto de código abierto operado por su comunidad. La
        versión vigente puede cambiar; la fecha de actualización aparece al inicio de la
        página.
      </p>

      <h2>1. Responsable del tratamiento</h2>
      <p>
        El responsable es <strong>{SITE.responsible}</strong>, con domicilio de contacto
        en {SITE.origin}. Para cualquier asunto relacionado con datos personales, el
        canal oficial es{" "}
        <a href={`mailto:${SITE.email}`}>{SITE.email}</a>.
      </p>

      <h2>2. Datos personales que recabamos</h2>
      <p>
        Recabamos únicamente los datos que nos compartes de forma voluntaria en los
        formularios de artistas y patrocinios, además de datos técnicos mínimos
        generados por el uso del sitio:
      </p>
      <ul>
        <li>
          <strong>Identificación y contacto:</strong> nombre o alias, correo electrónico,
          teléfono y ciudad.
        </li>
        <li>
          <strong>Perfil artístico o comercial:</strong> enlaces a música, redes, sitio
          web y la descripción del proyecto o negocio.
        </li>
        <li>
          <strong>Contenido del mensaje:</strong> lo que decidas escribirnos.
        </li>
        <li>
          <strong>Datos técnicos:</strong> dirección IP, fecha y hora del envío y origen
          del formulario. Se usan para seguridad y para prevenir abuso.
        </li>
        <li>
          <strong>Datos de escucha:</strong> un identificador de sesión anónimo, estado de
          reproducción y ciudad aproximada cuando el navegador la comparte. No creamos
          perfiles publicitarios.
        </li>
      </ul>
      <p>
        <strong>No solicitamos datos personales sensibles</strong> (salud, origen étnico,
        creencias religiosas, orientación sexual, datos biométricos o financieros). Por
        favor, no los incluyas en tu mensaje. Si los envías por iniciativa propia, los
        eliminaremos cuando lo detectemos.
      </p>

      <h2>3. Finalidades del tratamiento</h2>
      <h3>Finalidades primarias</h3>
      <ul>
        <li>Recibir, revisar y responder solicitudes de participación artística.</li>
        <li>Evaluar propuestas de patrocinio y contactar al negocio interesado.</li>
        <li>Incorporar música al catálogo y programar la rotación cuando corresponda.</li>
        <li>Operar la radio, medir audiencia de forma agregada y mantener la seguridad del servicio.</li>
        <li>Cumplir obligaciones legales y atender requerimientos de autoridad competente.</li>
      </ul>
      <h3>Finalidades secundarias</h3>
      <p>
        No usamos tus datos para publicidad de terceros, venta de bases de datos ni
        perfilamiento comercial. Si en el futuro quisiéramos usarlos para una finalidad
        distinta, te pediremos un consentimiento nuevo antes de hacerlo.
      </p>

      <h2>4. Consentimiento</h2>
      <p>
        Al marcar la casilla de consentimiento y enviar un formulario, aceptas este aviso
        y el tratamiento descrito. Puedes retirar tu consentimiento en cualquier momento
        sin efectos retroactivos, escribiendo al correo de contacto. La retirada no
        afecta la licitud del tratamiento previo.
      </p>

      <h2>5. Encargados y transferencias</h2>
      <p>
        Para operar el servicio usamos proveedores tecnológicos que pueden tratar datos
        por cuenta de La Frequencia:
      </p>
      <ul>
        <li><strong>Supabase</strong> — base de datos, autenticación y almacenamiento.</li>
        <li><strong>Vercel</strong> — alojamiento del sitio y funciones del servidor.</li>
        <li><strong>Resend</strong> — envío de correos de notificación.</li>
        <li><strong>OpenAI y ElevenLabs</strong> — generación de guiones y voz, solo con datos del catálogo y del contexto; no con datos de solicitantes.</li>
        <li><strong>Open-Meteo y Google News RSS</strong> — clima y noticias públicas.</li>
      </ul>
      <p>
        Estos proveedores pueden procesar información fuera de México, incluido Estados
        Unidos o la Unión Europea, bajo sus propios términos y medidas de seguridad. No
        vendemos, alquilamos ni cedemos tus datos a terceros con fines comerciales. Solo
        los compartimos cuando existe una obligación legal o una orden de autoridad
        competente.
      </p>

      <h2>6. Conservación</h2>
      <p>
        Conservamos las solicitudes hasta <strong>24 meses</strong> desde el último
        contacto, salvo que pidas su eliminación antes o que la ley exija conservarlas
        más tiempo. Los registros técnicos de seguridad se conservan hasta{" "}
        <strong>90 días</strong>. Las sesiones de escucha anónimas se eliminan a los{" "}
        <strong>7 días</strong>. Cuando el plazo termina, borramos o anonimizamos la
        información de forma segura.
      </p>

      <h2>7. Derechos ARCO+</h2>
      <p>
        Tienes derecho a acceder a tus datos, rectificarlos, cancelarlos, oponerte a su
        tratamiento y ejercer derechos adicionales como revocar el consentimiento o
        limitar su uso. El procedimiento, los plazos y una plantilla de solicitud están
        en{" "}
        <a href="/legal/arco">Derechos ARCO+</a>.
      </p>

      <h2>8. Medidas de seguridad</h2>
      <p>
        Aplicamos medidas administrativas, técnicas y físicas razonables: acceso
        restringido al panel, contraseñas y secretos fuera del código, cookies de sesión
        firmadas, límites de tasa, validación de formularios, cifrado en tránsito (HTTPS)
        y respaldos. Ningún sistema es infalible; si ocurre una vulneración que afecte
        tus derechos, te lo notificaremos por los canales disponibles.
      </p>

      <h2>9. Cookies y tecnologías similares</h2>
      <p>
        Usamos cookies estrictamente necesarias para la sesión del panel de
        administración. No usamos cookies publicitarias ni rastreadores de terceros. El
        reproductor guarda estado local en tu navegador para recordar volumen y sesión;
        puedes borrarlo desde la configuración del navegador.
      </p>

      <h2>10. Menores de edad</h2>
      <p>
        El sitio no está dirigido a menores de 18 años. Si eres menor, no envíes datos
        sin la autorización de tu madre, padre o tutor. Si detectamos datos de menores sin
        autorización, los eliminaremos.
      </p>

      <h2>11. Marco legal aplicable</h2>
      <ul>
        <li>
          México: Ley Federal de Protección de Datos Personales en Posesión de los
          Particulares vigente, su Reglamento y los lineamientos de la autoridad
          competente.
        </li>
        <li>
          Unión Europea: Reglamento (UE) 2016/679 (GDPR), para personas que se encuentren
          en el Espacio Económico Europeo.
        </li>
        <li>
          California, Estados Unidos: California Consumer Privacy Act, modificada por la
          CPRA, para residentes de California.
        </li>
        <li>
          México: Ley Federal del Derecho de Autor y demás normativa aplicable a la
          música y al contenido.
        </li>
      </ul>
      <p>
        Si resides en la Unión Europea, tienes además derecho a la portabilidad, a
        oponerte al tratamiento y a presentar una reclamación ante tu autoridad de
        protección de datos. Si resides en California, tienes derecho a saber qué datos
        recabamos, a solicitar su eliminación y a no ser discriminado por ejercer tus
        derechos. No vendemos datos personales.
      </p>

      <h2>12. Cambios a este aviso</h2>
      <p>
        Podemos actualizar este aviso para reflejar cambios legales o operativos. La
        versión vigente siempre estará publicada en esta página con su fecha de
        actualización. Si el cambio es sustancial, lo anunciaremos en el sitio.
      </p>

      <h2>13. Autoridad y reclamaciones</h2>
      <p>
        Si consideras que tu solicitud no fue atendida correctamente, puedes acudir a la
        autoridad federal competente en materia de protección de datos personales en
        México. En la Unión Europea, puedes acudir a la autoridad de control de tu país.
        En California, puedes contactar a la Oficina del Fiscal General de California.
      </p>

      <h2>14. Contacto</h2>
      <p>
        Para ejercer tus derechos, aclarar dudas o reportar un incidente, escribe a{" "}
        <a href={`mailto:${SITE.email}`}>{SITE.email}</a>. Responderemos en los plazos
        indicados en la página de derechos ARCO+.
      </p>
    </LegalLayout>
  );
}
