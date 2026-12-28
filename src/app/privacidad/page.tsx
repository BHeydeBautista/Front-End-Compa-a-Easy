import type { Metadata } from "next";
import { Section } from "@/components/ui/Section";

export const metadata: Metadata = { title: "Privacidad | Compañía Easy" };

const BLOQUES = [
  {
    titulo: "Quiénes somos",
    texto: [
      "Compañía Easy es un clan de Arma 3 sin fines comerciales. Esta página sirve para que cada integrante vea su rango, sus cursos y sus asistencias.",
    ],
  },
  {
    titulo: "Qué guardamos",
    texto: [
      "De cada integrante: nombre en el clan, correo, rango, división, cursos aprobados, asistencias y avance hacia el próximo ascenso. Estos datos salen de la planilla de la Compañía.",
      "Si los cargás en tu perfil: foto, fondo, Steam, Discord, WhatsApp y teléfono.",
      "De cada sesión en nuestro servidor de Arma 3: tu nick, los minutos jugados y las bajas y muertes.",
    ],
  },
  {
    titulo: "Si entrás con Google",
    texto: [
      "Google nos pasa tu nombre, tu correo y tu foto de perfil. Los usamos solo para reconocer tu cuenta. No accedemos a tu Gmail, tus contactos ni tus archivos, y nunca vemos tu contraseña de Google.",
    ],
  },
  {
    titulo: "Qué se ve en público",
    texto: [
      "La lista de miembros muestra nombre, rango, división y foto. Las asistencias muestran el nick y los datos de cada sesión. El correo y el teléfono no se publican. Tus diplomas los ven vos, los instructores del curso y los administradores.",
    ],
  },
  {
    titulo: "Con quién se comparten",
    texto: [
      "No vendemos tus datos ni los usamos para publicidad. Se guardan en los servicios que hacen funcionar la página: Vercel, Render, Supabase y Cloudinary (fotos). Usamos cookies solo para mantener tu sesión abierta.",
    ],
  },
  {
    titulo: "Ver, corregir o borrar tus datos",
    texto: ["Escribinos a compeasyy@gmail.com y lo resolvemos."],
  },
];

export default function PrivacidadPage() {
  return (
    <Section title="Privacidad" subtitle="Qué datos guarda esta página y para qué. Actualizado el 27 de diciembre de 2026.">
      <div className="max-w-2xl space-y-8">
        {BLOQUES.map((b) => (
          <section key={b.titulo}>
            <h2 className="text-lg font-semibold text-foreground">{b.titulo}</h2>
            {b.texto.map((t) => (
              <p key={t} className="mt-2 text-sm leading-6 text-foreground/70">
                {t}
              </p>
            ))}
          </section>
        ))}
      </div>
    </Section>
  );
}
