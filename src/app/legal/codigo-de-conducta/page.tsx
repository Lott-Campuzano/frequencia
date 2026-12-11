import type { Metadata } from "next";
import { LegalLayout } from "@/components/legal-layout";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Código de conducta",
  description:
    "Código de conducta de La Frequencia para artistas, patrocinadores, colaboradores y audiencia: respeto, créditos, privacidad y consecuencias.",
};

export default function CodigoConductaPage() {
  return (
    <LegalLayout
      title="Código de conducta"
      summary="Reglas de convivencia para artistas, patrocinadores, colaboradores y audiencia. Buscamos un espacio seguro para la escena local, sin acoso ni discriminación."
    >
      <h2>1. Alcance</h2>
      <p>
        Este código aplica a toda persona que interactúe con La Frequencia: artistas,
        bandas, sellos, patrocinadores, colaboradores, voluntarios, proveedores y
        audiencia. Cubre el sitio, los formularios, el correo, las redes sociales, los
        eventos y cualquier espacio donde se represente al proyecto, aunque ocurra fuera
        de línea.
      </p>

      <h2>2. Principios</h2>
      <ul>
        <li><strong>Respeto:</strong> se puede criticar una obra sin atacar a la persona.</li>
        <li><strong>Honestidad:</strong> no inventamos datos de artistas ni hacemos pasar ficción por realidad.</li>
        <li><strong>Crédito:</strong> la autoría se reconoce siempre que sea posible.</li>
        <li><strong>Privacidad:</strong> no se comparte información personal sin permiso.</li>
        <li><strong>Accesibilidad:</strong> procuramos que el sitio y la comunicación sean claros y utilizables.</li>
        <li><strong>Transparencia:</strong> los patrocinios se identifican y la IA se declara cuando corresponde.</li>
      </ul>

      <h2>3. Conductas prohibidas</h2>
      <p>No se tolera, en ningún espacio del proyecto:</p>
      <ul>
        <li>Acoso, intimidación, amenazas o seguimiento no consentido.</li>
        <li>Discriminación por género, identidad de género, orientación sexual, edad, discapacidad, origen étnico, religión, nacionalidad, condición social o cualquier otra categoría protegida.</li>
        <li>Violencia física o verbal, incluida la incitación a la violencia.</li>
        <li>Doxxing: publicar direcciones, teléfonos, documentos o datos privados de otra persona sin su consentimiento.</li>
        <li>Suplantación de identidad o creación de perfiles falsos para engañar.</li>
        <li>Spam, envío masivo de solicitudes o uso de los formularios para fines ajenos al proyecto.</li>
        <li>Contenido sexual explícito, explotación de menores o cualquier material ilegal.</li>
        <li>Plagio, uso de samples sin permiso o reclamo de autoría ajena.</li>
        <li>Manipulación del sistema, intentos de acceso no autorizado o sabotaje del servicio.</li>
        <li>Discurso de odio o contenido que promueva violencia contra personas o grupos.</li>
      </ul>

      <h2>4. Música, créditos e inteligencia artificial</h2>
      <ul>
        <li>La obra debe ser tuya o contar con autorización de quien tenga los derechos.</li>
        <li>Si usas samples, bases o colaboraciones, debes tener permiso y acreditarlo.</li>
        <li>Si una parte importante de la obra fue generada con IA, dilo al enviarla. No rechazamos la IA por sí misma, pero sí el engaño.</li>
        <li>No se aceptan canciones que imiten la voz de una persona real sin su consentimiento.</li>
        <li>Los datos de artistas que publicamos deben ser reales y verificables. No inventamos biografías, ciudades ni cifras.</li>
      </ul>

      <h2>5. Patrocinios y conflictos de interés</h2>
      <ul>
        <li>Todo patrocinio se identifica como tal.</li>
        <li>Un patrocinador no decide qué música suena ni qué artistas entran.</li>
        <li>No se aceptan tabaco, vapeo, armas, apuestas, contenido para adultos, esquemas de multinivel ni propaganda política.</li>
        <li>Si existe una relación personal o comercial con un artista, se declara para evitar favoritismos.</li>
      </ul>

      <h2>6. Cómo reportar</h2>
      <p>
        Si sufriste o presenciaste una conducta prohibida, escribe a{" "}
        <a href={`mailto:${SITE.email}`}>{SITE.email}</a> con el asunto{" "}
        <strong>“Reporte de conducta”</strong>. Incluye, si puedes:
      </p>
      <ul>
        <li>Qué ocurrió y cuándo.</li>
        <li>Quién estuvo involucrado (nombre, usuario o seudónimo).</li>
        <li>Enlaces, capturas o testigos, si existen.</li>
        <li>Qué medida consideras necesaria.</li>
        <li>Un medio seguro para contactarte.</li>
      </ul>
      <p>
        Puedes reportar de forma anónima. Si no quieres dar tu nombre, igual revisaremos
        el caso con la información disponible. No se cobra por reportar.
      </p>

      <h2>7. Proceso y medidas</h2>
      <p>
        El equipo revisará el reporte de forma confidencial, escuchará a las partes cuando
        sea posible y tomará una decisión. Las medidas pueden incluir:
      </p>
      <ul>
        <li>Una conversación o advertencia privada.</li>
        <li>La corrección o retirada de contenido.</li>
        <li>La suspensión temporal de la participación o del patrocinio.</li>
        <li>La expulsión del catálogo, del equipo o de los espacios del proyecto.</li>
        <li>La comunicación a la autoridad competente cuando exista un delito.</li>
      </ul>
      <p>
        La gravedad y la reincidencia determinan la medida. No prometemos un resultado
        específico, pero sí un proceso honesto y documentado.
      </p>

      <h2>8. Apelación</h2>
      <p>
        Cualquiera de las partes puede pedir una revisión de la decisión escribiendo al
        mismo correo dentro de los <strong>15 días naturales</strong> siguientes. La
        revisión la hará una persona que no haya participado en la decisión original,
        cuando sea posible.
      </p>

      <h2>9. Confidencialidad y no represalias</h2>
      <p>
        Los reportes se tratan con discreción. No se tomarán represalias contra quien
        reporte de buena fe, aunque el reporte no se confirme. Sí se pueden tomar medidas
        contra reportes deliberadamente falsos o usados para dañar a alguien.
      </p>

      <h2>10. Revisión</h2>
      <p>
        Este código se revisa cuando cambia el proyecto o cuando un caso lo exige. La
        versión vigente se publica en esta página. Las dudas se reciben en{" "}
        <a href={`mailto:${SITE.email}`}>{SITE.email}</a>.
      </p>
    </LegalLayout>
  );
}
