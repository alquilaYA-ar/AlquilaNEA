import type { Metadata } from 'next';
import Link from 'next/link';
import { LegalPage, LegalSection, ResponsableInfo } from '@/components/layout/legal-page';
import { EDAD_MINIMA } from '@/lib/legal';

export const metadata: Metadata = {
  title: 'Política de Privacidad | AlquilaNEA',
  alternates: { canonical: '/privacidad' },
};

export default function PrivacidadPage() {
  return (
    <LegalPage title="Política de Privacidad">
      <LegalSection title="1. Responsable de tus datos">
        <p>
          Esta política explica qué datos personales trata AlquilaNEA, para qué y cuáles son tus derechos según la Ley
          25.326 de Protección de Datos Personales. El responsable de la base de datos es:
        </p>
        <ResponsableInfo />
      </LegalSection>

      <LegalSection title="2. Qué datos recolectamos">
        <ul className="list-disc pl-5 space-y-1">
          <li>
            <strong>Al registrarte:</strong> nombre, correo electrónico, contraseña (guardada cifrada, nunca la vemos),
            WhatsApp, teléfono opcional y, si sos inmobiliaria, nombre comercial y matrícula. También guardamos la fecha en
            que aceptaste estos documentos.
          </li>
          <li>
            <strong>Al publicar:</strong> los datos del inmueble, sus fotos y su ubicación (dirección y coordenadas).
          </li>
          <li>
            <strong>Al escribirnos:</strong> nombre, correo, teléfono opcional y el mensaje. <strong>Al denunciar un
            aviso:</strong> el motivo y el detalle que escribas.
          </li>
          <li>
            <strong>Datos técnicos:</strong> la dirección IP, usada solo para frenar abusos (por ejemplo, demasiados intentos
            de inicio de sesión), y estadísticas anónimas de visitas que no identifican a nadie.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="3. Para qué los usamos">
        <ul className="list-disc pl-5 space-y-1">
          <li>Crear y administrar tu cuenta y mostrar tus avisos.</li>
          <li>Permitir que los interesados te contacten.</li>
          <li>Enviarte correos de confirmación y de recuperación de contraseña.</li>
          <li>Responder consultas, revisar denuncias y prevenir fraudes.</li>
          <li>Mejorar el sitio con estadísticas anónimas.</li>
        </ul>
        <p>
          Tratamos tus datos con tu consentimiento, que das al registrarte. <strong>No vendemos ni cedemos</strong> tus datos
          a terceros para publicidad.
        </p>
      </LegalSection>

      <LegalSection title="4. Qué es público">
        <p>
          En cada aviso se ven el nombre del anunciante, su WhatsApp de contacto, los datos y fotos del inmueble y su
          ubicación: exacta si la elegiste, o aproximada (unas 4 cuadras) si no. Tu correo y tu teléfono opcional no se
          muestran.
        </p>
      </LegalSection>

      <LegalSection title="5. Servicios de terceros y transferencia internacional">
        <p>Para funcionar usamos estos proveedores. Algunos guardan los datos en servidores fuera de Argentina:</p>
        <ul className="list-disc pl-5 space-y-1">
          <li><strong>Supabase:</strong> base de datos, cuentas y fotos.</li>
          <li><strong>Vercel:</strong> alojamiento del sitio y estadísticas anónimas de visitas.</li>
          <li><strong>Resend:</strong> envío de correos.</li>
          <li>
            <strong>Google Maps:</strong> el mapa que se ve en los avisos. Google puede usar cookies propias, según su
            política de privacidad.
          </li>
          <li>
            <strong>Photon (komoot):</strong> sugerencias de direcciones al publicar. Solo recibe el texto que escribís en
            el buscador.
          </li>
          <li><strong>WhatsApp:</strong> cuando tocás &ldquo;Contactar&rdquo;, la conversación sigue en WhatsApp.</li>
        </ul>
        <p>
          Al aceptar esta política consentís esa transferencia. Elegimos proveedores con medidas de seguridad adecuadas
          para proteger los datos.
        </p>
      </LegalSection>

      <LegalSection title="6. Cookies">
        <p>
          Usamos solo las cookies necesarias para mantener tu sesión iniciada. No usamos cookies de publicidad. Las
          estadísticas de visitas no usan cookies.
        </p>
      </LegalSection>

      <LegalSection title="7. Cuánto tiempo guardamos los datos">
        <p>
          Mientras tu cuenta esté activa. Si la eliminás, borramos tu perfil, tus avisos y sus fotos en el momento. Los
          mensajes de contacto y las denuncias se guardan el tiempo necesario para atenderlos. Las copias de seguridad del
          proveedor se renuevan solas en pocos días.
        </p>
      </LegalSection>

      <LegalSection title="8. Tus derechos">
        <ul className="list-disc pl-5 space-y-1">
          <li>
            <strong>Acceso y rectificación:</strong> podés ver y corregir tus datos en{' '}
            <Link href="/mi-cuenta" className="text-orange-700 underline">Mi cuenta</Link>, o pedírnoslo por{' '}
            <Link href="/contacto" className="text-orange-700 underline">Contacto</Link>.
          </li>
          <li>
            <strong>Supresión:</strong> podés eliminar tu cuenta y todos tus avisos desde Mi cuenta, en cualquier momento.
          </li>
        </ul>
        <p>
          Respondemos los pedidos de acceso dentro de los 10 días corridos y los de rectificación o supresión dentro de los
          5 días hábiles, como indica la ley.
        </p>
        <p>
          El titular de los datos personales tiene la facultad de ejercer el derecho de acceso a los mismos en forma
          gratuita a intervalos no inferiores a seis meses, salvo que se acredite un interés legítimo al efecto conforme lo
          establecido en el artículo 14, inciso 3 de la Ley Nº 25.326.
        </p>
        <p>
          La AGENCIA DE ACCESO A LA INFORMACIÓN PÚBLICA, en su carácter de Órgano de Control de la Ley Nº 25.326, tiene la
          atribución de atender las denuncias y reclamos que interpongan quienes resulten afectados en sus derechos por
          incumplimiento de las normas vigentes en materia de protección de datos personales.
        </p>
      </LegalSection>

      <LegalSection title="9. Menores de edad">
        <p>
          AlquilaNEA no está pensado para menores de {EDAD_MINIMA} años. No pueden registrarse ni publicar.
        </p>
      </LegalSection>

      <LegalSection title="10. Seguridad">
        <p>
          Las conexiones están cifradas (HTTPS), las contraseñas se guardan cifradas y cada usuario solo puede modificar
          sus propios datos. Ningún sistema es 100% seguro: si detectamos un incidente que afecte tus datos, te lo vamos a
          avisar.
        </p>
      </LegalSection>

      <LegalSection title="11. Cambios en esta política">
        <p>
          Si cambiamos esta política de forma importante, lo avisamos en el sitio antes de que empiece a regir.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
