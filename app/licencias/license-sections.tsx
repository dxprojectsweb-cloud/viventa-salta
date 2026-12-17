import { faqs, included, licenseModels, notIncluded } from "./license-data";

const eyebrow = "mb-2 text-[11px] font-bold uppercase tracking-[1.8px] text-[#8A6B2D]";

export function Hero() {
  return (
    <section className="relative isolate overflow-hidden bg-[#4A1425] text-[#F4EBDD]">
      <div className="mx-auto max-w-[1240px] px-5 py-16 lg:px-8 lg:py-24">
        <span className="inline-flex rounded-[7px] border border-[#D8B978]/40 bg-[#170B10]/35 px-3.5 py-2 text-[11px] font-semibold text-[#F4EBDD]">Para portales e inmobiliarias</span>
        <h1 className="mt-6 max-w-[760px] text-[38px] font-bold leading-[1.05] tracking-[-1.6px] text-[#F4EBDD] sm:text-[52px]">
          Licencia la plataforma <span className="text-[#D8B978]">ALTORA.</span>
        </h1>
        <p className="mt-5 max-w-[580px] text-[16px] leading-7 text-[#F4EBDD]/85">
          Una experiencia de búsqueda inmobiliaria sin saltos entre pestañas, con planos, ubicación, consultas y reputación visible de cada anunciante.
        </p>
        <a href="#contacto" className="mt-8 inline-flex rounded-[7px] bg-[#D8B978] px-6 py-3 text-[13px] font-bold text-[#170B10] no-underline hover:bg-[#E8D4A8]">Solicitar una demo</a>
      </div>
    </section>
  );
}

export function Included() {
  return (
    <section className="bg-[#F4EBDD] text-[#4A1425]">
      <div className="mx-auto max-w-[1240px] px-5 py-14 lg:px-8 lg:py-16">
        <p className={eyebrow}>Qué se licencia</p>
        <h2 className="text-[29px] font-bold tracking-[-1px] text-[#4A1425] sm:text-[34px]">Lo que hoy ofrece la plataforma</h2>
        <ul className="mt-8 grid gap-3 sm:grid-cols-2">
          {included.map((item) => (
            <li key={item} className="rounded-[8px] border border-[#9F233D]/25 bg-white/75 p-5 text-[13px] leading-6 text-[#35101D]">{item}</li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function Differentiators() {
  const items = [
    { title: "Sin pestañas de más", text: "La ficha se abre sobre el mismo listado: la persona conserva sus filtros y puede comparar sin perder el hilo." },
    { title: "Reputación visible", text: "Clientes y anunciantes pueden valorarse después de una consulta, y la puntuación aparece en cada aviso." },
    { title: "Información clara", text: "Plano de planta, mapa y datos de contacto dentro de la misma ficha." },
  ];
  return (
    <section className="border-y border-[#9F233D] bg-[#35101D] text-[#F4EBDD]">
      <div className="mx-auto max-w-[1240px] px-5 py-14 lg:px-8 lg:py-16">
        <p className="mb-2 text-[11px] font-bold uppercase tracking-[1.8px] text-[#D8B978]">Por qué es distinta</p>
        <h2 className="text-[29px] font-bold tracking-[-1px] text-[#F4EBDD] sm:text-[34px]">Pensada para navegar con fluidez</h2>
        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          {items.map((item, index) => (
            <article key={item.title} className="rounded-[8px] border border-[#D8B978]/30 bg-[#170B10] p-5 text-[#F4EBDD]">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#4A1425] text-[12px] font-extrabold text-[#D8B978]">0{index + 1}</span>
              <h3 className="mt-4 text-[16px] font-bold text-[#F4EBDD]">{item.title}</h3>
              <p className="mt-2 text-[12px] leading-5 text-[#F4EBDD]/80">{item.text}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Models() {
  return (
    <section className="bg-[#F4EBDD] text-[#4A1425]">
      <div className="mx-auto max-w-[1240px] px-5 py-14 lg:px-8 lg:py-16">
        <p className={eyebrow}>Modelos de licencia</p>
        <h2 className="text-[29px] font-bold tracking-[-1px] text-[#4A1425] sm:text-[34px]">Elegí cómo trabajar juntos</h2>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {licenseModels.map((model) => (
            <article key={model.id} className="flex flex-col rounded-[8px] border border-[#9F233D]/25 bg-white/80 p-5">
              <h3 className="text-[16px] font-bold text-[#4A1425]">{model.title}</h3>
              <p className="mt-2 flex-1 text-[12px] leading-5 text-[#604652]">{model.text}</p>
              <p className="mt-4 text-[11px] font-semibold text-[#8A6B2D]">Condiciones: consultanos</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Process() {
  const steps = ["Contacto", "Demo", "Propuesta", "Contrato", "Puesta en marcha"];
  return (
    <section className="border-y border-[#9F233D]/35 bg-[#35101D] text-[#F4EBDD]">
      <div className="mx-auto max-w-[1240px] px-5 py-14 lg:px-8">
        <p className="mb-2 text-[11px] font-bold uppercase tracking-[1.8px] text-[#D8B978]">Cómo funciona</p>
        <ol className="mt-4 grid gap-3 sm:grid-cols-5">
          {steps.map((step, index) => (
            <li key={step} className="rounded-xl border border-[#D8B978]/25 bg-[#170B10] p-4 text-[13px] font-bold text-[#F4EBDD]">
              <span className="mr-2 text-[#D8B978]">{index + 1}.</span>{step}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export function RealStatus() {
  return (
    <section className="bg-[#F4EBDD] text-[#4A1425]">
      <div className="mx-auto max-w-[1240px] px-5 py-14 lg:px-8 lg:py-16">
        <p className={eyebrow}>Transparencia</p>
        <h2 className="text-[29px] font-bold tracking-[-1px] text-[#4A1425] sm:text-[34px]">Estado real del producto</h2>
        <p className="mt-2 max-w-[620px] text-[14px] leading-6 text-[#604652]">Preferimos que sepas desde el principio qué existe hoy y qué no.</p>
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          <div className="rounded-[8px] border border-[#42664a]/25 bg-[#F1F8F2] p-6">
            <h3 className="text-[15px] font-bold text-[#315B3B]">Disponible hoy</h3>
            <ul className="mt-3 space-y-2 text-[13px] leading-5 text-[#315B3B]">
              {included.map((item) => <li key={item}>✓ {item}</li>)}
            </ul>
          </div>
          <div className="rounded-[8px] border border-[#846542]/25 bg-[#FAF5ED] p-6">
            <h3 className="text-[15px] font-bold text-[#76572F]">Todavía no existe</h3>
            <ul className="mt-3 space-y-2 text-[13px] leading-5 text-[#725B3C]">
              {notIncluded.map((item) => <li key={item}>– {item}</li>)}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}

export function Faq() {
  return (
    <section className="border-y border-[#9F233D]/25 bg-[#F4EBDD] text-[#4A1425]">
      <div className="mx-auto max-w-[900px] px-5 py-14 lg:px-8 lg:py-16">
        <p className={eyebrow}>Preguntas frecuentes</p>
        <div className="mt-4 divide-y divide-[#9F233D]/25">
          {faqs.map((item) => (
            <details key={item.q} className="group py-4">
              <summary className="cursor-pointer list-none text-[14px] font-bold text-[#4A1425]">{item.q}</summary>
              <p className="mt-2 text-[13px] leading-6 text-[#604652]">{item.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
