import type { Metadata } from "next";
import { LegalLayout } from "@/components/legal-layout";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Reglamento",
  description:
    "Reglamento de La Frequencia: participación de artistas, licencia de difusión, patrocinios, rotación, propiedad intelectual y límites del servicio.",
};

export default function ReglamentoPage() {
  return (
    <LegalLayout
      title="Reglamento"
      summary="Reglas para enviar música, entrar a la rotación, patrocinar un bloque y usar el sitio. También explica qué licencia otorgas y qué no hacemos."
    >
      <h2>1. Objeto</h2>
      <p>
        Este reglamento ordena la participación en La Frequencia, una radio musical
        automatizada y un directorio de artistas locales. Aplica a artistas, bandas,
        sellos, patrocinadores y cualquier persona que use los formularios o el catálogo.
      </p>

      <h2>2. Naturaleza del servicio</h2>
      <ul>
        <li>La Frequencia es una estación automatizada: no tiene programas en vivo ni locutores humanos.</li>
        <li>La programación se arma por bloques de tres canciones y una intervención de voz sintética.</li>
        <li>El servicio se ofrece “tal como está”. No garantizamos disponibilidad ininterrumpida, ausencia de errores ni permanencia de una canción en la rotación.</li>
        <li>La Freqüencia es una estación en línea experimental hecha por Lott Campuzano; los personajes y su historia son ficticios.</li>
      </ul>

      <h2>3. Participación de artistas</h2>
      <h3>Requisitos</h3>
      <ul>
        <li>Ser autor o tener autorización suficiente sobre la obra y las grabaciones.</li>
        <li>Enviar datos reales y verificables: nombre artístico, ciudad, género y enlaces.</li>
        <li>Proporcionar una biografía breve real. Sin ella, el sistema no genera presentaciones para evitar inventar datos.</li>
        <li>Asegurar que el audio no contenga contenido ilegal, discurso de odio, acoso ni material de terceros sin permiso.</li>
        <li>Ser mayor de edad o contar con autorización de madre, padre o tutor.</li>
      </ul>

      <h3>Proceso</h3>
      <ol>
        <li>Envías el formulario con tus datos y enlaces.</li>
        <li>El equipo escucha el material y verifica que los enlaces funcionen.</li>
        <li>Si el material encaja, se te pide el audio final y los metadatos.</li>
        <li>La canción se carga al catálogo y entra a la rotación cuando el equipo lo decida.</li>
      </ol>
      <p>
        No cobramos por recibir, revisar o programar una canción. Tampoco garantizamos
        que toda solicitud sea aceptada. La selección es discrecional y se basa en el
        proyecto, la calidad y la programación, no en pagos.
      </p>

      <h2>4. Licencia de difusión</h2>
      <p>
        Al aceptar la inclusión de una obra en el catálogo, otorgas a La Frequencia una
        licencia <strong>no exclusiva, gratuita, mundial y por el tiempo en que la obra
        permanezca en el catálogo</strong> para:
      </p>
      <ul>
        <li>Reproducir, transmitir y comunicar públicamente la obra en el sitio y en los canales de la estación.</li>
        <li>Almacenar copias técnicas y generar versiones necesarias para el streaming.</li>
        <li>Usar el nombre artístico, la ciudad, el género y la biografía corta en el directorio y en las presentaciones.</li>
        <li>Promocionar la estación con fragmentos breves de la obra, sin venderla como producto independiente.</li>
      </ul>
      <p>
        Conservas todos los derechos sobre tu música. La licencia no transfiere la
        titularidad ni permite a La Frequencia vender, licenciar o distribuir tu obra
        fuera de la estación. Puedes pedir la retirada en cualquier momento; la licencia
        termina cuando la obra sale del catálogo, salvo usos ya realizados y copias de
        respaldo.
      </p>

      <h2>5. Contenido y derechos</h2>
      <ul>
        <li>No se aceptan obras plagiadas, covers sin licencia ni samples sin autorización.</li>
        <li>Si usas una base, beat o colaboración, debes poder acreditarla y demostrar permiso.</li>
        <li>El contenido generado con IA debe declararse cuando sea relevante. No se aceptan imitaciones de voces reales sin consentimiento.</li>
        <li>La Frequencia puede retirar una obra si recibe un reclamo de derechos o detecta un incumplimiento.</li>
      </ul>

      <h2>6. Rotación y programación</h2>
      <ul>
        <li>La cola se arma con tres canciones y una voz, en bloques.</li>
        <li>Se procura no repetir artista en la misma tanda y mantener variedad de géneros.</li>
        <li>La selección puede cambiar por horario, contexto o decisión editorial.</li>
        <li>Las métricas de plays y retención son estimaciones del sistema, no certificaciones de audiencia.</li>
      </ul>

      <h2>7. Patrocinios</h2>
      <ul>
        <li>Los patrocinios se acuerdan por bloque y se identifican como tales.</li>
        <li>El patrocinador puede proponer un mensaje breve; La Frequencia aprueba el texto final.</li>
        <li>No se aceptan tabaco, vapeo, armas, apuestas, contenido para adultos, multinivel ni propaganda política.</li>
        <li>El patrocinio no otorga control sobre la selección musical ni sobre la línea editorial.</li>
        <li>La Frequencia puede rechazar o cancelar un patrocinio si incumple este reglamento o el código de conducta.</li>
      </ul>

      <h2>8. Conducta en los canales del proyecto</h2>
      <p>
        Aplica el <a href="/legal/codigo-de-conducta">código de conducta</a>. No se
        tolera acoso, discriminación, doxxing, spam ni suplantación. El equipo puede
        moderar, suspender o expulsar a quien incumpla.
      </p>

      <h2>9. Propiedad intelectual del proyecto</h2>
      <ul>
        <li>El código de La Frequencia se distribuye bajo licencia MIT. Puedes usarlo, modificarlo y redistribuirlo conservando el aviso de licencia.</li>
        <li>La marca, el nombre y la identidad visual del proyecto no se licencian automáticamente con el código.</li>
        <li>La música del catálogo pertenece a sus autores y se usa bajo la licencia de difusión descrita arriba.</li>
        <li>Los textos, documentos legales y el diseño del sitio se publican para el proyecto; su reutilización fuera de él requiere autorización, salvo el código MIT.</li>
      </ul>

      <h2>10. Disponibilidad y limitación de responsabilidad</h2>
      <p>
        La Frequencia hace un esfuerzo razonable por mantener el servicio disponible y
        seguro, pero no garantiza que el sitio, el reproductor o los enlaces de terceros
        funcionen sin interrupciones. En la medida permitida por la ley, no somos
        responsables por daños indirectos, pérdida de datos, lucro cesante o fallas de
        servicios de terceros. Nada en este reglamento limita derechos irrenunciables de
        consumidores o de personas usuarias.
      </p>

      <h2>11. Sanciones</h2>
      <p>
        El incumplimiento puede llevar a la remoción del catálogo, la suspensión del
        patrocinio, la expulsión de los canales del proyecto o, cuando exista un delito,
        a la comunicación a la autoridad competente. Las decisiones se documentan y
        pueden apelarse conforme al código de conducta.
      </p>

      <h2>12. Modificaciones</h2>
      <p>
        El reglamento puede actualizarse para reflejar cambios del proyecto o de la ley.
        La versión vigente se publica en esta página con su fecha. Los cambios
        sustanciales se anuncian en el sitio; el uso continuado implica aceptación.
      </p>

      <h2>13. Contacto</h2>
      <p>
        Dudas, solicitudes de retirada o reclamos:{" "}
        <a href={`mailto:${SITE.email}`}>{SITE.email}</a>.
      </p>
    </LegalLayout>
  );
}
