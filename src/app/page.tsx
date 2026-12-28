import { HeroCarousel } from "@/components/hero/HeroCarousel";
import { Section } from "@/components/ui/Section";
import { CompanyStats } from "@/components/hero/CompanyStats";
import { Gallery } from "@/components/hero/Gallery";
import { fetchPublic } from "@/lib/public-backend";

export const revalidate = 300;
export const maxDuration = 60;

const galleryImages: Array<{ src: string; alt: string }> = [
  { src: "/img/20260107231154_1.jpg", alt: "Foto de la Compañía en operación" },
  { src: "/img/20260107231837_1.jpg", alt: "Foto de la Compañía en operación" },
  { src: "/img/20260107232105_1.jpg", alt: "Foto de la Compañía en operación" },
  { src: "/img/20260108005839_1.jpg", alt: "Foto de la Compañía en operación" },
  { src: "/img/20260108005911_1.jpg", alt: "Foto de la Compañía en operación" },
  { src: "/img/20260108005921_1.jpg", alt: "Foto de la Compañía en operación" },
  { src: "/img/20260123233002_1.jpg", alt: "Foto de la Compañía en operación" },
  { src: "/img/20260123233006_1.jpg", alt: "Foto de la Compañía en operación" },
  { src: "/img/20260123233043_1.jpg", alt: "Foto de la Compañía en operación" },
  { src: "/img/20260205002446_1.jpg", alt: "Foto de la Compañía en operación" },
  { src: "/img/20260212004024_1.jpg", alt: "Foto de la Compañía en operación" },
];

type PublicStats = { integrantes: number; cursos: number; misiones: number };

export default async function Home() {
  const stats = await fetchPublic<PublicStats>("/public/stats", revalidate);

  return (
    <div>
      <HeroCarousel />
      {stats ? <CompanyStats {...stats} /> : null}

      <Section
        id="galeria"
        title="Galería"
        subtitle="Momentos destacados, entrenamientos y operaciones."
      >
        <Gallery images={galleryImages} />
      </Section>
    </div>
  );
}
