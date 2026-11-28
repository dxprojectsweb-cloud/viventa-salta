"use client";

import { useState } from "react";

const properties = [
  {
    title: "Departamento moderno",
    location: "Tres Cerritos, Salta",
    price: "$650.000",
    period: "/ mes",
    image: "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=900&q=85",
    score: "4.9",
    direct: true,
  },
  {
    title: "Casa con patio y pileta",
    location: "Centro, Salta",
    price: "$1.300.000",
    period: "/ mes",
    image: "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=900&q=85",
    score: "4.8",
    direct: true,
  },
  {
    title: "PH luminoso y reciclado",
    location: "Bicentenario, Salta",
    price: "$120.000",
    period: "",
    image: "https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea?auto=format&fit=crop&w=900&q=85",
    score: "4.7",
    direct: false,
  },
];

function Icon({ name, size = 20 }: { name: "search" | "pin" | "heart" | "user" | "bed" | "bath" | "area" | "star"; size?: number }) {
  const paths = {
    search: <><circle cx="11" cy="11" r="6" /><path d="m16 16 4 4" /></>,
    pin: <><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></>,
    heart: <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z" />,
    user: <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>,
    bed: <><path d="M3 18v-7h18v7M3 15h18M6 11V7h5v4M11 11V8h7v3" /></>,
    bath: <><path d="M4 12h16v3a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5v-3ZM7 12V5a3 3 0 0 1 6 0" /></>,
    area: <path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" />,
    star: <path d="m12 3 2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9L12 3Z" />,
  };
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      {paths[name]}
    </svg>
  );
}

export default function Home() {
  const [mode, setMode] = useState<"Alquiler" | "Venta">("Alquiler");
  const [favorites, setFavorites] = useState<number[]>([]);

  const toggleFavorite = (index: number) => {
    setFavorites((current) => current.includes(index) ? current.filter((item) => item !== index) : [...current, index]);
  };

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 border-b border-[#eee9f2] bg-[#faf8fc]/95 backdrop-blur-md">
        <div className="mx-auto flex h-20 max-w-[1180px] items-center justify-between px-5 lg:px-8">
          <a href="#" className="flex items-center gap-2 text-[#252036] no-underline">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-[#eadff3]">
              <svg width="21" height="21" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M4 19V9l8-5 8 5v10" stroke="#72568a" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M9 19v-6h6v6M7 9l5-3 5 3" stroke="#72568a" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
            <span className="text-[21px] font-bold tracking-[-0.6px]">viventa</span>
          </a>

          <nav className="hidden items-center gap-8 text-[14px] font-semibold text-[#62586c] md:flex">
            <a href="#" className="text-[#252036] no-underline">Explorar</a>
            <a href="#" className="no-underline transition-colors hover:text-[#252036]">Publicar propiedad</a>
            <a href="#" className="no-underline transition-colors hover:text-[#252036]">Mensajes</a>
          </nav>

          <div className="flex items-center gap-3">
            <button aria-label="Favoritos" className="grid h-10 w-10 place-items-center rounded-full border border-[#e5deea] bg-white text-[#6c6175]">
              <Icon name="heart" size={18} />
            </button>
            <button aria-label="Abrir perfil" className="flex h-10 items-center gap-2 rounded-full border border-[#e5deea] bg-white px-3 text-[#6c6175]">
              <Icon name="user" size={18} />
              <span className="hidden text-sm font-semibold sm:inline">Mi perfil</span>
            </button>
          </div>
        </div>
      </header>

      <main>
        <section className="border-b border-[#eee9f2] bg-[#f1ecf7]">
          <div className="mx-auto max-w-[1180px] px-5 py-10 lg:px-8 lg:py-14">
            <div className="max-w-2xl">
              <p className="mb-3 text-[12px] font-bold uppercase tracking-[2px] text-[#806995]">Encontrá tu próximo lugar</p>
              <h1 className="text-[38px] font-bold leading-[1.06] tracking-[-2px] text-[#252036] sm:text-[52px]">
                Viví donde quieras,<br />
                <span className="text-[#9a7aaf]">sin intermediarios.</span>
              </h1>
            </div>

            <div className="mt-8 flex w-full max-w-[960px] flex-col gap-2 rounded-2xl border border-[#e4dcec] bg-white p-2 shadow-[0_12px_40px_rgba(92,67,112,0.09)] md:flex-row md:items-center">
              <div className="flex h-12 items-center gap-3 px-3 md:w-[35%]">
                <Icon name="pin" size={20} />
                <input aria-label="Ubicación" className="w-full border-0 bg-transparent text-[14px] outline-none placeholder:text-[#a79dac]" placeholder="Barrio o zona de Salta" />
              </div>
              <div className="hidden h-8 w-px bg-[#ebe6ef] md:block" />
              <select aria-label="Tipo de operación" value={mode} onChange={(event) => setMode(event.target.value as "Alquiler" | "Venta")} className="h-12 rounded-xl border-0 bg-[#faf8fc] px-4 text-[14px] font-semibold outline-none md:w-[150px]">
                <option>Alquiler</option>
                <option>Venta</option>
              </select>
              <select aria-label="Tipo de propiedad" className="h-12 rounded-xl border-0 bg-[#faf8fc] px-4 text-[14px] text-[#665e6d] outline-none md:w-[170px]">
                <option>Tipo de propiedad</option>
                <option>Casa</option>
                <option>Departamento</option>
                <option>PH</option>
              </select>
              <button className="flex h-12 items-center justify-center gap-2 rounded-xl bg-[#684a7c] px-6 text-[14px] font-bold text-white transition-colors hover:bg-[#7a5a90] md:ml-auto">
                <Icon name="search" size={18} />
                Buscar
              </button>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-[1180px] px-5 py-10 lg:px-8 lg:py-12">
          <div className="mb-6 flex items-end justify-between">
            <div>
              <p className="mb-1 text-[12px] font-bold uppercase tracking-[1.5px] text-[#9987a5]">Destacados en Salta</p>
              <h2 className="text-[28px] font-bold tracking-[-1px] text-[#252036]">Propiedades para {mode.toLowerCase()}</h2>
            </div>
            <button className="hidden text-[14px] font-bold text-[#72568a] sm:block">Ver todas →</button>
          </div>

          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {properties.map((property, index) => (
              <article key={property.title} className="group overflow-hidden rounded-[18px] border border-[#e9e4ed] bg-white transition-transform duration-300 hover:-translate-y-1">
                <div className="relative h-[220px] bg-cover bg-center" style={{ backgroundImage: `url("${property.image}")` }}>
                  {property.direct && (
                    <span className="absolute left-3 top-3 rounded-full bg-[#f0e8f6] px-3 py-1.5 text-[11px] font-bold text-[#72568a] shadow-sm">Trato directo</span>
                  )}
                  <button onClick={() => toggleFavorite(index)} aria-label={favorites.includes(index) ? "Quitar de favoritos" : "Agregar a favoritos"} className={`absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full shadow-sm ${favorites.includes(index) ? "bg-[#684a7c] text-white" : "bg-white/95 text-[#6c6175]"}`}>
                    <Icon name="heart" size={17} />
                  </button>
                </div>

                <div className="p-5">
                  <div className="mb-2 flex items-start justify-between gap-3">
                    <h3 className="text-[17px] font-bold tracking-[-0.2px] text-[#252036]">{property.title}</h3>
                    <span className="flex shrink-0 items-center gap-1 text-[12px] font-bold text-[#756d79]">
                      <span className="text-[#d7a83d]"><Icon name="star" size={14} /></span>
                      {property.score}
                    </span>
                  </div>
                  <p className="flex items-center gap-1.5 text-[13px] text-[#93899a]"><Icon name="pin" size={14} />{property.location}</p>
                  <div className="mt-4 flex items-center gap-4 border-t border-[#f1edf3] pt-4 text-[12px] font-semibold text-[#756d79]">
                    <span className="flex items-center gap-1.5"><Icon name="bed" size={16} />3 amb</span>
                    <span className="flex items-center gap-1.5"><Icon name="bath" size={15} />2 baños</span>
                    <span className="flex items-center gap-1.5"><Icon name="area" size={15} />72 m²</span>
                  </div>
                  <p className="mt-4 text-[20px] font-bold text-[#684a7c]">
                    {property.price}<span className="ml-1 text-[12px] font-medium text-[#998fa0]">{property.period}</span>
                  </p>
                </div>
              </article>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
