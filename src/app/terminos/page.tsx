import type { Metadata } from 'next';
import Link from 'next/link';
import { LegalPage, LegalSection, ResponsableInfo } from '@/components/layout/legal-page';
import { EDAD_MINIMA, LEGAL } from '@/lib/legal';

export const metadata: Metadata = {
  title: 'Términos y Condiciones | AlquilaNEA',
  alternates: { canonical: '/terminos' },
};

export default function TerminosPage() {
  return (
    <LegalPage title="Términos y Condiciones de Uso">
      <LegalSection title="1. Quién opera AlquilaNEA">
        <p>
          AlquilaNEA es un sitio de avisos de alquiler de inmuebles. Al registrarte o publicar aceptás estos Términos y la{' '}
          <Link href="/privacidad" className="text-orange-700 underline">Política de Privacidad</Link>. Si no estás de
          acuerdo, no uses el servicio.
        </p>
        <ResponsableInfo />
      </LegalSection>

      <LegalSection title="2. Qué es y qué no es AlquilaNEA">
        <p>
          AlquilaNEA es un portal de clasificados: permite a propietarios e inmobiliarias publicar inmuebles en alquiler
          y a los interesados contactarlos directamente, por ejemplo por WhatsApp. Publicar y consultar es gratis.
        </p>
        <p>
          AlquilaNEA <strong>no es una inmobiliaria</strong>: no intermedia en las operaciones, no cobra comisiones, no
          firma ni redacta contratos, no recibe pagos, señas ni depósitos, y no es parte de los acuerdos entre anunciantes
          e interesados.
        </p>
      </LegalSection>

      <LegalSection title="3. Requisitos para registrarse">
        <ul className="list-disc pl-5 space-y-1">
          <li>Tener {EDAD_MINIMA} años o más y capacidad legal para contratar.</li>
          <li>Dar datos verdaderos y mantenerlos actualizados, en especial el WhatsApp de contacto.</li>
          <li>Cuidar tu contraseña. Sos responsable de lo que se haga desde tu cuenta.</li>
          <li>
            Si publicás como inmobiliaria, declarás contar con la matrícula de corredor inmobiliario vigente que exige tu
            provincia y que los datos de matrícula que cargás son correctos.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="4. Reglas de las publicaciones">
        <p>Cada aviso tiene que:</p>
        <ul className="list-disc pl-5 space-y-1">
          <li>Corresponder a un inmueble real, disponible para alquilar, que tengas derecho a ofrecer.</li>
          <li>Mostrar el precio y las condiciones reales (expensas, requisitos, garantías y depósito).</li>
          <li>Usar fotos propias o con autorización, que muestren el inmueble publicado.</li>
          <li>Pausarse o eliminarse cuando el inmueble ya no esté disponible.</li>
        </ul>
        <p>Está prohibido:</p>
        <ul className="list-disc pl-5 space-y-1">
          <li>Publicar avisos falsos, engañosos o duplicados, o usar el sitio para estafas.</li>
          <li>
            Incluir condiciones discriminatorias por origen, religión, nacionalidad, género, orientación sexual,
            discapacidad u otros motivos alcanzados por la Ley 23.592.
          </li>
          <li>Publicar datos personales de terceros sin su consentimiento, o contenido ilegal u ofensivo.</li>
          <li>Pedir pagos por adelantado para mostrar el inmueble.</li>
        </ul>
        <p>
          Si no marcás &ldquo;Mostrar la dirección exacta&rdquo;, el aviso muestra solo la zona aproximada y la altura
          redondeada de la calle.
        </p>
      </LegalSection>

      <LegalSection title="5. Moderación, denuncias y verificación">
        <p>
          Cualquier persona puede denunciar un aviso desde su página. Podemos pausar o eliminar avisos y suspender o dar de
          baja cuentas que incumplan estos Términos, sin aviso previo cuando haya riesgo para otros usuarios.
        </p>
        <p>
          La insignia &ldquo;Verificado&rdquo; indica que revisamos algunos datos del anunciante. No es una garantía sobre
          el inmueble ni sobre la operación.
        </p>
      </LegalSection>

      <LegalSection title="6. Recomendaciones de seguridad">
        <ul className="list-disc pl-5 space-y-1">
          <li>No transfieras dinero, señas ni depósitos antes de visitar el inmueble.</li>
          <li>Verificá la identidad de quien alquila y que sea el propietario o una inmobiliaria matriculada.</li>
          <li>Leé el contrato antes de firmarlo y, si tenés dudas, consultá a un profesional.</li>
          <li>Si algo te parece sospechoso, denunciá el aviso.</li>
        </ul>
      </LegalSection>

      <LegalSection title="7. Responsabilidad">
        <p>
          Cada anunciante es el único responsable de lo que publica y de las operaciones que acuerde. AlquilaNEA no
          garantiza la veracidad de los avisos, la disponibilidad de los inmuebles ni el cumplimiento de los acuerdos entre
          usuarios. Hacemos lo posible para que el sitio funcione siempre, pero puede tener interrupciones por
          mantenimiento o por causas ajenas a nosotros.
        </p>
        <p>Nada de esto limita los derechos que te reconoce la Ley 24.240 de Defensa del Consumidor.</p>
      </LegalSection>

      <LegalSection title="8. Contenido que subís">
        <p>
          Seguís siendo dueño de los textos y fotos que publicás. Nos autorizás a mostrarlos en el sitio, en los resultados
          de búsqueda y en las vistas previas al compartir el aviso, mientras el aviso esté publicado.
        </p>
      </LegalSection>

      <LegalSection title="9. Baja de la cuenta">
        <p>
          Podés eliminar tu cuenta cuando quieras desde{' '}
          <Link href="/mi-cuenta" className="text-orange-700 underline">Mi cuenta</Link>. Se borran tu perfil, tus avisos y
          sus fotos.
        </p>
      </LegalSection>

      <LegalSection title="10. Cambios en estos Términos">
        <p>
          Podemos actualizar estos Términos. Si el cambio es importante, lo avisamos en el sitio antes de que empiece a
          regir. Seguir usando AlquilaNEA después de esa fecha implica aceptarlo.
        </p>
      </LegalSection>

      <LegalSection title="11. Ley aplicable">
        <p>
          Estos Términos se rigen por las leyes de la República Argentina. Ante un conflicto intervienen los tribunales
          ordinarios de {LEGAL.jurisdiccion}, salvo que la ley de Defensa del Consumidor te permita reclamar ante los de tu
          domicilio.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
