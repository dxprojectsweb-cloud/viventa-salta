import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import LicenseForm from "./license-form";
import { Differentiators, Faq, Hero, Included, Models, Process, RealStatus } from "./license-sections";

export const metadata: Metadata = {
  title: "Licencias | Viventa",
  description: "Licencia la plataforma inmobiliaria Viventa: fichas con plano y mapa, consultas y reseñas recíprocas, en el modelo que mejor te convenga.",
  openGraph: {
    title: "Licencia la plataforma Viventa",
    description: "Una experiencia de búsqueda inmobiliaria fluida, con planos, ubicación y reputación visible de anunciantes.",
    locale: "es_AR",
    type: "website",
  },
};

export default function LicensesPage() {
  return (
    <div className="min-h-screen bg-[#F5F7FA] text-[#061A35]">
      <header className="sticky top-0 z-30 border-b border-[#E2E8EF] bg-[#F5F7FA]/95 backdrop-blur-md">
        <div className="mx-auto flex h-[72px] max-w-[1240px] items-center justify-between gap-4 px-5 lg:px-8">
          <Link href="/" className="flex items-center gap-2.5 text-[22px] font-bold tracking-[-.8px] text-[#061A35] no-underline">
            <Image src="/viventa-emblem.png" alt="" width={56} height={32} unoptimized className="h-8 w-14 object-contain" />
            viventa
          </Link>
          <div className="flex items-center gap-2">
            <Link href="/" className="hidden rounded-full px-4 py-2.5 text-[12px] font-bold text-[#061A35] hover:bg-[#F5F7FA] sm:inline-flex">Ver propiedades</Link>
            <a href="#contacto" className="rounded-full bg-[#061A35] px-4 py-2.5 text-[12px] font-bold text-white no-underline hover:bg-[#041328]">Contacto</a>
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
          <p className="mb-2 text-[11px] font-bold uppercase tracking-[1.8px] text-[#D9A441]">Contacto</p>
          <h2 className="text-[29px] font-bold tracking-[-1px] sm:text-[34px]">Hablemos de una licencia</h2>
          <p className="mb-6 mt-2 text-[14px] leading-6 text-[#4D5C70]">Contanos qué necesitás y coordinamos una demo.</p>
          <div className="relative rounded-[24px] border border-[#E2E8EF] bg-white p-5 sm:p-7">
            <LicenseForm />
          </div>
        </section>
      </main>

      <footer className="bg-[#061A35] text-white">
        <div className="mx-auto max-w-[1240px] px-5 py-7 text-[11px] leading-5 text-white/55 lg:px-8">
          Esta página es informativa y no constituye una oferta vinculante. Las condiciones de cualquier licencia se establecen por contrato escrito entre las partes.
        </div>
      </footer>
    </div>
  );
}
