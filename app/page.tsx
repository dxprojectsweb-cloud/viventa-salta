"use client";

import { useState, type FormEvent } from "react";

type Operation = "Alquiler" | "Venta";
type PropertyType = "Cualquier tipo" | "Casa" | "Departamento" | "PH" | "Terreno";

const sources = [
  {
    name: "ZonaProp",
    domain: "zonaprop.com.ar",
    category: "Portal inmobiliario",
    description: "Explorá avisos de casas, departamentos y terrenos.",
    mark: "Z",
    color: "bg-[#f3e9f4] text-[#783e83]",
  },
  {
    name: "Argenprop",
    domain: "argenprop.com",
    category: "Portal inmobiliario",
    description: "Compará publicaciones y encontrá opciones en Salta.",
    mark: "A",
    color: "bg-[#e9f1fb] text-[#346aa0]",
  },
  {
    name: "Mercado Libre",
    domain: "inmuebles.mercadolibre.com.ar",
    category: "Clasificados",
    description: "Buscá inmuebles publicados en su sección inmobiliaria.",
    mark: "M",
    color: "bg-[#fff4d9] text-[#8b6500]",
  },
  {
    name: "Facebook Marketplace",
    domain: "facebook.com",
    category: "Marketplace",
    description: "Revisá anuncios locales y contactá desde la publicación.",
    mark: "f",
    color: "bg-[#e8f0ff] text-[#3564b5]",
  },
  {
    name: "RE/MAX",
    domain: "remax.com.ar",
    category: "Red inmobiliaria",
    description: "Consultá publicaciones de agentes y oficinas de la red.",
    mark: "R",
    color: "bg-[#fce9e8] text-[#bd3b35]",
  },
];

const quickAreas = ["Cualquier zona", "Centro", "Tres Cerritos", "Grand Bourg", "Zona norte"];

function Icon({
  name,
  size = 20,
}: {
  name: "search" | "pin" | "home" | "external" | "arrow" | "shield";
  size?: number;
}) {
  const paths = {
    search: <><circle cx="11" cy="11" r="6" /><path d="m16 16 4 4" /></>,
    pin: <><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></>,
    home: <><path d="m3 10 9-7 9 7" /><path d="M5 9v12h14V9M9 21v-7h6v7" /></>,
    external: <><path d="M14 3h7v7" /><path d="M10 14 21 3" /><path d="M19 13v7H4V5h7" /></>,
    arrow: <><path d="M5 12h14" /><path d="m13 6 6 6-6 6" /></>,
    shield: <><path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" /><path d="m9 12 2 2 4-4" /></>,
  };

  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths[name]}
    </svg>
  );
}

function buildSearchUrl(source: (typeof sources)[number], query: string) {
  if (source.name === "Facebook Marketplace") {
    return `https://www.facebook.com/marketplace/search/?query=${encodeURIComponent(query)}`;
  }

  return `https://www.google.com/search?q=${encodeURIComponent(`site:${source.domain} ${query}`)}`;
}

export default function Home() {
  const [operation, setOperation] = useState<Operation>("Alquiler");
  const [propertyType, setPropertyType] = useState<PropertyType>("Cualquier tipo");
  const [neighborhood, setNeighborhood] = useState("");
  const [directOnly, setDirectOnly] = useState(true);
  const [searchNotice, setSearchNotice] = useState("");

  const searchQuery = [
    propertyType === "Cualquier tipo" ? "propiedad" : propertyType.toLowerCase(),
    operation.toLowerCase(),
    "Salta Capital",
    neighborhood.trim(),
    directOnly ? "dueño directo" : "",
  ].filter(Boolean).join(" ");

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSearchNotice(`Fuentes preparadas para ${searchQuery}. Elegí un sitio para ver sus resultados.`);
    document.getElementById("explorar")?.scrollIntoView({ behavior: "smooth" });
  }

  function selectArea(area: string) {
    setNeighborhood(area === "Cualquier zona" ? "" : area);
    setSearchNotice("");
  }

  return (
    <div className="min-h-screen overflow-hidden bg-[#fbfaf8] text-[#252036]">
      <header className="sticky top-0 z-30 border-b border-[#eee9f2] bg-[#fbfaf8]/95 backdrop-blur-md">
        <div className="mx-auto flex h-[76px] max-w-[1240px] items-center justify-between px-5 lg:px-8">
          <a href="#inicio" className="flex items-center gap-2.5 text-[#252036] no-underline">
            <span className="grid h-10 w-10 place-items-center rounded-[13px] bg-[#684a7c] text-white shadow-[0_5px_14px_rgba(104,74,124,0.2)]">
              <Icon name="home" size={20} />
            </span>
            <span className="text-[22px] font-bold tracking-[-0.8px]">viventa</span>
          </a>

          <nav aria-label="Navegación principal" className="hidden items-center gap-8 text-[14px] font-medium text-[#62586c] md:flex">
            <a href="#explorar" className="no-underline transition-colors hover:text-[#684a7c]">Explorar</a>
            <a href="#como-funciona" className="no-underline transition-colors hover:text-[#684a7c]">Cómo funciona</a>
            <a href="#propietarios" className="no-underline transition-colors hover:text-[#684a7c]">Para propietarios</a>
          </nav>

          <a
            href="#propietarios"
            className="hidden items-center gap-2 rounded-full bg-[#684a7c] px-5 py-3 text-[13px] font-bold text-white no-underline transition-colors hover:bg-[#563a69] sm:inline-flex"
          >
            Publicar propiedad <Icon name="arrow" size={15} />
          </a>
          <a href="#explorar" aria-label="Explorar propiedades" className="grid h-10 w-10 place-items-center rounded-full border border-[#e7e1e9] text-[#684a7c] sm:hidden">
            <Icon name="search" size={19} />
          </a>
        </div>
      </header>

      <main id="inicio">
        <section className="relative isolate bg-[#211b29]">
          <div
            aria-hidden="true"
            className="absolute inset-0 -z-10 bg-cover bg-center opacity-45"
            style={{
              backgroundImage: "linear-gradient(90deg, #211b29 5%, rgba(33,27,41,.93) 40%, rgba(33,27,41,.2) 100%), url('https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1800&q=85')",
            }}
          />
          <div className="mx-auto grid min-h-[510px] max-w-[1240px] items-center gap-10 px-5 py-16 lg:grid-cols-[1.05fr_0.95fr] lg:px-8 lg:py-[82px]">
            <div className="max-w-[620px]">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-2 text-[12px] font-semibold tracking-[0.3px] text-[#f2eaf5]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#cfb5db]" />
                Una nueva forma de buscar en Salta
              </span>
              <h1 className="mt-6 text-[42px] font-bold leading-[1.04] tracking-[-2px] text-white sm:text-[58px] lg:text-[64px]">
                El lugar que buscás.
                <span className="mt-2 block text-[#cbb5d8]">A tu manera.</span>
              </h1>
              <p className="mt-5 max-w-[510px] text-[16px] leading-7 text-white/75 sm:text-[17px]">
                Encontrá alquileres y propiedades en venta en Salta Capital. Una búsqueda simple que te conecta con publicaciones de distintos sitios.
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3 text-[12px] font-medium text-white/75">
                <span className="inline-flex items-center gap-2"><Icon name="pin" size={16} /> Foco local en Salta Capital</span>
                <span className="inline-flex items-center gap-2"><Icon name="external" size={15} /> Contacto en la fuente original</span>
              </div>
            </div>

            <div className="hidden justify-end lg:flex">
              <div className="w-full max-w-[370px] rounded-[26px] border border-white/20 bg-white/10 p-6 text-white shadow-2xl backdrop-blur-md">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-[12px] font-medium uppercase tracking-[1.5px] text-white/60">Tu próxima búsqueda</p>
                    <p className="mt-2 text-[23px] font-bold tracking-[-0.6px]">Empieza por lo que importa.</p>
                  </div>
                  <span className="grid h-11 w-11 place-items-center rounded-2xl bg-[#cbb5d8]/20 text-[#e5d5ed]"><Icon name="search" size={21} /></span>
                </div>
                <div className="mt-6 space-y-3">
                  {["Elegí alquiler o venta", "Acotá por zona y tipo", "Compará en portales externos"].map((item, index) => (
                    <div key={item} className="flex items-center gap-3 rounded-xl border border-white/10 bg-black/10 px-3.5 py-3">
                      <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-white/15 text-[12px] font-bold text-[#e5d5ed]">{index + 1}</span>
                      <span className="text-[13px] font-medium text-white/85">{item}</span>
                    </div>
                  ))}
                </div>
                <p className="mt-5 border-t border-white/15 pt-4 text-[11px] leading-5 text-white/55">
                  Los avisos y su disponibilidad se verifican siempre con quien los publicó.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section aria-label="Buscador de propiedades" className="relative z-10 mx-auto -mt-7 max-w-[1240px] px-5 lg:px-8">
          <form onSubmit={handleSearch} className="grid gap-3 rounded-[20px] border border-[#ece6ef] bg-white p-3 shadow-[0_18px_55px_rgba(35,25,45,0.12)] md:grid-cols-[1.2fr_0.8fr_1fr_auto] md:items-center md:p-4">
            <label className="flex h-[54px] items-center gap-3 rounded-xl px-3 text-[#72568a] focus-within:ring-2 focus-within:ring-[#cbb5d8]">
              <Icon name="pin" size={20} />
              <span className="sr-only">Barrio o zona</span>
              <input
                aria-label="Barrio o zona"
                className="w-full border-0 bg-transparent text-[14px] text-[#252036] outline-none placeholder:text-[#a79dac]"
                placeholder="Barrio o zona"
                value={neighborhood}
                onChange={(event) => {
                  setNeighborhood(event.target.value);
                  setSearchNotice("");
                }}
              />
            </label>
            <label className="grid h-[54px] content-center gap-0.5 rounded-xl bg-[#f7f5f8] px-4">
              <span className="text-[10px] font-bold uppercase tracking-[1px] text-[#968b9d]">Busco</span>
              <select
                aria-label="Tipo de operación"
                value={operation}
                onChange={(event) => {
                  setOperation(event.target.value as Operation);
                  setSearchNotice("");
                }}
                className="w-full border-0 bg-transparent text-[14px] font-semibold text-[#30283a] outline-none"
              >
                <option>Alquiler</option>
                <option>Venta</option>
              </select>
            </label>
            <label className="grid h-[54px] content-center gap-0.5 rounded-xl bg-[#f7f5f8] px-4">
              <span className="text-[10px] font-bold uppercase tracking-[1px] text-[#968b9d]">Tipo de propiedad</span>
              <select
                aria-label="Tipo de propiedad"
                value={propertyType}
                onChange={(event) => {
                  setPropertyType(event.target.value as PropertyType);
                  setSearchNotice("");
                }}
                className="w-full border-0 bg-transparent text-[14px] font-semibold text-[#30283a] outline-none"
              >
                <option>Cualquier tipo</option>
                <option>Casa</option>
                <option>Departamento</option>
                <option>PH</option>
                <option>Terreno</option>
              </select>
            </label>
            <button type="submit" className="flex h-[54px] items-center justify-center gap-2 rounded-xl bg-[#684a7c] px-7 text-[14px] font-bold text-white transition-colors hover:bg-[#563a69] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#684a7c]">
              <Icon name="search" size={18} /> Buscar
            </button>
            <div className="flex flex-wrap items-center gap-2 px-2 pb-1 md:col-span-4 md:px-1 md:pt-1">
              <span className="mr-1 text-[11px] font-semibold text-[#93899a]">Zonas:</span>
              {quickAreas.map((area) => (
                <button
                  type="button"
                  key={area}
                  onClick={() => selectArea(area)}
                  aria-pressed={neighborhood === area}
                  className={`rounded-full border px-3 py-1.5 text-[11px] font-semibold transition-colors ${neighborhood === area ? "border-[#684a7c] bg-[#f1ecf7] text-[#684a7c]" : "border-[#eee9f2] text-[#756d79] hover:border-[#cbb5d8] hover:text-[#684a7c]"}`}
                >
                  {area}
                </button>
              ))}
              <label className="ml-auto inline-flex cursor-pointer items-center gap-2 text-[11px] font-medium text-[#756d79]">
                <input
                  type="checkbox"
                  checked={directOnly}
                  onChange={(event) => {
                    setDirectOnly(event.target.checked);
                    setSearchNotice("");
                  }}
                  className="accent-[#684a7c]"
                />
                Priorizar dueño directo
              </label>
            </div>
          </form>
        </section>

        <section id="explorar" className="mx-auto max-w-[1240px] scroll-mt-24 px-5 pb-16 pt-16 lg:px-8 lg:pb-20 lg:pt-[82px]">
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div>
              <p className="mb-2 text-[11px] font-bold uppercase tracking-[1.8px] text-[#927ba1]">Explorá en un solo lugar</p>
              <h2 className="text-[30px] font-bold tracking-[-1.2px] text-[#252036] sm:text-[36px]">
                Fuentes para encontrar tu próximo hogar
              </h2>
              <p className="mt-3 max-w-[650px] text-[14px] leading-6 text-[#756d79]">
                Elegí dónde buscar. Preparamos una búsqueda con tus filtros para cada portal; abrí una publicación y verificá sus detalles y contacto en la fuente original.
              </p>
            </div>
            <span className="inline-flex w-fit items-center gap-2 rounded-full bg-[#f1ecf7] px-3.5 py-2 text-[11px] font-bold text-[#684a7c]">
              <Icon name="pin" size={14} /> Salta Capital
            </span>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {sources.map((source) => (
              <article key={source.name} className="group flex min-h-[208px] flex-col rounded-[18px] border border-[#eae5ed] bg-white p-5 transition-all duration-200 hover:-translate-y-1 hover:border-[#d3c3dc] hover:shadow-[0_15px_40px_rgba(53,38,64,0.08)]">
                <div className="flex items-start gap-4">
                  <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-[15px] text-[21px] font-extrabold ${source.color}`}>
                    {source.mark}
                  </span>
                  <div className="pt-0.5">
                    <p className="text-[10px] font-bold uppercase tracking-[1.2px] text-[#9b91a1]">{source.category}</p>
                    <h3 className="mt-1 text-[17px] font-bold text-[#252036]">{source.name}</h3>
                    <p className="mt-2 text-[13px] leading-5 text-[#756d79]">{source.description}</p>
                  </div>
                </div>
                <a
                  href={buildSearchUrl(source, searchQuery)}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Buscar ${operation.toLowerCase()} en ${source.name}, se abre en una pestaña nueva`}
                  className="mt-auto inline-flex items-center gap-2 pt-5 text-[13px] font-bold text-[#684a7c] no-underline transition-colors group-hover:text-[#4f3860]"
                >
                  {source.name === "Facebook Marketplace" ? "Buscar en Marketplace" : "Buscar en Google"} <Icon name="external" size={15} />
                </a>
              </article>
            ))}
          </div>

          {searchNotice && (
            <p role="status" className="mt-5 rounded-xl border border-[#e4dcec] bg-[#f7f4f9] px-4 py-3 text-[13px] leading-5 text-[#665e6d]">
              {searchNotice}
            </p>
          )}

          <div className="mt-6 flex items-start gap-3 rounded-2xl bg-[#f3f0f4] p-4 sm:p-5">
            <span className="mt-0.5 shrink-0 text-[#72568a]"><Icon name="shield" size={19} /></span>
            <p className="text-[12px] leading-5 text-[#756d79]">
              <strong className="font-bold text-[#51485a]">Buscá con tranquilidad.</strong> Los resultados pertenecen a cada plataforma y pueden incluir avisos vencidos o de intermediarios. “Dueño directo” es un término de búsqueda, no una verificación de titularidad. Confirmá disponibilidad, identidad y condiciones con el anunciante antes de avanzar.
            </p>
          </div>
        </section>

        <section id="como-funciona" className="border-y border-[#eee9f2] bg-white">
          <div className="mx-auto max-w-[1240px] px-5 py-16 lg:px-8 lg:py-[76px]">
            <div className="mx-auto max-w-2xl text-center">
              <p className="mb-2 text-[11px] font-bold uppercase tracking-[1.8px] text-[#927ba1]">Simple desde el primer paso</p>
              <h2 className="text-[30px] font-bold tracking-[-1.2px] text-[#252036] sm:text-[36px]">Una búsqueda más clara</h2>
              <p className="mt-3 text-[14px] leading-6 text-[#756d79]">Viventa reúne el camino; cada portal conserva la publicación y la relación con su anunciante.</p>
            </div>

            <div className="mt-10 grid gap-4 md:grid-cols-3">
              {[
                { number: "01", title: "Definí lo que necesitás", text: "Elegí alquiler o venta, tipo de inmueble y una zona de Salta." },
                { number: "02", title: "Compará fuentes", text: "Abrí resultados de distintos sitios desde una búsqueda organizada." },
                { number: "03", title: "Contactá al anunciante", text: "Revisá condiciones y hablá con quien publicó el aviso en su plataforma." },
              ].map((step) => (
                <article key={step.number} className="rounded-[18px] border border-[#eee9f2] bg-[#fbfaf8] p-6">
                  <span className="text-[12px] font-extrabold tracking-[1.5px] text-[#a087b0]">{step.number}</span>
                  <h3 className="mt-5 text-[18px] font-bold text-[#252036]">{step.title}</h3>
                  <p className="mt-2 text-[13px] leading-6 text-[#756d79]">{step.text}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="propietarios" className="mx-auto max-w-[1240px] scroll-mt-24 px-5 py-16 lg:px-8 lg:py-[76px]">
          <div className="relative overflow-hidden rounded-[26px] bg-[#30243a] px-6 py-9 sm:px-10 sm:py-11 lg:px-14">
            <div aria-hidden="true" className="absolute -right-20 -top-32 h-80 w-80 rounded-full border-[48px] border-white/[0.04]" />
            <div aria-hidden="true" className="absolute -bottom-48 right-40 h-80 w-80 rounded-full border-[1px] border-white/[0.08]" />
            <div className="relative grid gap-8 lg:grid-cols-[1fr_auto] lg:items-center">
              <div className="max-w-[700px]">
                <p className="mb-2 text-[11px] font-bold uppercase tracking-[1.8px] text-[#d2bde0]">¿Tenés una propiedad?</p>
                <h2 className="text-[30px] font-bold leading-tight tracking-[-1px] text-white sm:text-[38px]">Tu próximo buen inquilino puede estar buscándola.</h2>
                <p className="mt-4 max-w-[610px] text-[14px] leading-6 text-white/70">
                  Viventa está preparando la recepción y revisión de avisos propios en Salta. La publicación y cualquier dato de contacto se habilitarán con autorización expresa del titular.
                </p>
              </div>
              <div className="max-w-[260px] rounded-2xl border border-white/15 bg-white/[0.08] p-5">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-white/10 text-[#e3d1ed]"><Icon name="shield" size={20} /></span>
                <p className="mt-4 text-[14px] font-bold text-white">Publicación responsable</p>
                <p className="mt-2 text-[12px] leading-5 text-white/65">No recibimos datos por este sitio hasta activar un canal seguro y el proceso de revisión.</p>
              </div>
            </div>
          </div>
        </section>

        <section id="preguntas" className="border-t border-[#eee9f2] bg-white">
          <div className="mx-auto max-w-[900px] px-5 py-14 lg:py-16">
            <div className="text-center">
              <p className="mb-2 text-[11px] font-bold uppercase tracking-[1.8px] text-[#927ba1]">Antes de empezar</p>
              <h2 className="text-[28px] font-bold tracking-[-1px] text-[#252036]">Preguntas frecuentes</h2>
            </div>
            <div className="mt-7 divide-y divide-[#eee9f2]">
              <details className="group py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[14px] font-bold text-[#30283a]">
                  ¿Viventa publica directamente las propiedades?
                  <span className="text-[20px] font-normal text-[#927ba1] transition-transform group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3 max-w-[760px] text-[13px] leading-6 text-[#756d79]">Por ahora, Viventa te ayuda a encontrar avisos en plataformas externas. La publicación de propiedades propias estará disponible cuando se active el canal de recepción y revisión.</p>
              </details>
              <details className="group py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[14px] font-bold text-[#30283a]">
                  ¿Los avisos son exclusivamente de dueño directo?
                  <span className="text-[20px] font-normal text-[#927ba1] transition-transform group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3 max-w-[760px] text-[13px] leading-6 text-[#756d79]">La búsqueda puede priorizar la frase “dueño directo”, pero los portales no siempre permiten filtrar o verificar titularidad. Revisá cada aviso y confirmalo con quien publica.</p>
              </details>
              <details className="group py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[14px] font-bold text-[#30283a]">
                  ¿Cómo confirmo que una publicación sigue disponible?
                  <span className="text-[20px] font-normal text-[#927ba1] transition-transform group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3 max-w-[760px] text-[13px] leading-6 text-[#756d79]">Abrí el resultado en el sitio de origen y consultá al anunciante. Viventa no controla la vigencia, el precio ni las condiciones de publicaciones externas.</p>
              </details>
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-[#211b29] text-white">
        <div className="mx-auto flex max-w-[1240px] flex-col gap-6 px-5 py-8 sm:flex-row sm:items-center sm:justify-between lg:px-8">
          <a href="#inicio" className="flex w-fit items-center gap-2.5 text-white no-underline">
            <span className="grid h-8 w-8 place-items-center rounded-[10px] bg-white/10 text-[#d2bde0]"><Icon name="home" size={17} /></span>
            <span className="text-[18px] font-bold tracking-[-0.6px]">viventa</span>
          </a>
          <p className="max-w-[540px] text-[11px] leading-5 text-white/55">
            Viventa es un buscador de publicaciones externas. La información, disponibilidad y contacto pertenecen a cada anunciante y plataforma.
          </p>
          <a href="#preguntas" className="inline-flex items-center gap-2 text-[12px] font-semibold text-white/75 no-underline hover:text-white">
            Ayuda <Icon name="arrow" size={14} />
          </a>
        </div>
      </footer>
    </div>
  );
}
