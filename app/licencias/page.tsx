import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import LicenseForm from "./license-form";
import { Differentiators, Faq, Hero, Included, Models, Process, RealStatus } from "./license-sections";

export const metadata: Metadata = {
  title: "Licencias | ALTORA",
  description: "Licencia la plataforma inmobiliaria ALTORA: fichas con plano y mapa, consultas y reseñas recíprocas, en el modelo que mejor te convenga.",
  openGraph: {
    title: "Licencia la plataforma ALTORA",
    description: "Una experiencia de búsqueda inmobiliaria fluida, con planos, ubicación y reputación visible de anunciantes.",
    locale: "es_AR",
    type: "website",
  },
};

export default function LicensesPage() {
  return (
    <div className="min-h-screen bg-[#4A1425] text-[#4A1425]">
      <header className="sticky top-0 z-30 border-b border-[#9F233D] bg-[#35101D]/95 backdrop-blur-md">
        <div className="mx-auto flex h-[72px] max-w-[1240px] items-center justify-between gap-4 px-5 lg:px-8">
          <Link href="/" className="flex items-center gap-2.5 text-[22px] font-bold tracking-[-.8px] text-[#4A1425] no-underline">
            <Image src="/altora-mark.svg" alt="" width={56} height={32} unoptimized className="h-8 w-14 object-contain" />
            ALTORA
          </Link>
          <div className="flex items-center gap-2">
            <Link href="/" className="hidden rounded-[7px] px-4 py-2.5 text-[12px] font-bold text-[#4A1425] hover:bg-[#4A1425] sm:inline-flex">Ver propiedades</Link>
            <a href="#contacto" className="rounded-[7px] bg-[#4A1425] px-4 py-2.5 text-[12px] font-bold text-white no-underline hover:bg-[#041328]">Contacto</a>
          </div>
        </div>
      </header>

      <main>
        <Hero />
        <Included />
        <Differentiators />
        <Models />
        <Process />
        <RealStatus />
        <Faq />

        <section id="contacto" className="mx-auto max-w-[760px] scroll-mt-24 px-5 py-14 lg:px-8 lg:py-16">
          <p className="mb-2 text-[11px] font-bold uppercase tracking-[1.8px] text-[#D8B978]">Contacto</p>
          <h2 className="text-[29px] font-bold tracking-[-1px] sm:text-[34px]">Hablemos de una licencia</h2>
          <p className="mb-6 mt-2 text-[14px] leading-6 text-[#F4EBDD]">Contanos qué necesitás y coordinamos una demo.</p>
          <div className="relative rounded-[8px] border border-[#9F233D] bg-[#35101D] p-5 sm:p-7">
            <LicenseForm />
          </div>
        </section>
      </main>

      <footer className="bg-[#4A1425] text-white">
        <div className="mx-auto max-w-[1240px] px-5 py-7 text-[11px] leading-5 text-white/55 lg:px-8">
          Esta página es informativa y no constituye una oferta vinculante. Las condiciones de cualquier licencia se establecen por contrato escrito entre las partes.
        </div>
      </footer>
    </div>
  );
}
