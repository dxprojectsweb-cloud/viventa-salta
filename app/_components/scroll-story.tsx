"use client";

import { useEffect, useRef, useState } from "react";

const scenes = [
  {
    id: "salta",
    eyebrow: "01 / IDENTIDAD",
    title: "Salta, desde otra perspectiva.",
    description: "Una ciudad con historia, arquitectura y lugares que merecen ser descubiertos.",
    image: "/san-francisco-salta-night.jpg",
    alt: "Iglesia San Francisco iluminada en la ciudad de Salta",
    position: "center 44%",
  },
  {
    id: "hogares",
    eyebrow: "02 / PROPIEDADES",
    title: "Espacios para vivir mejor.",
    description: "Casas y departamentos elegidos para que encuentres el lugar que se siente propio.",
    image: "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1800&q=85",
    alt: "Interior contemporáneo, cálido y luminoso",
    position: "center center",
  },
  {
    id: "arquitectura",
    eyebrow: "03 / TECNOLOGÍA",
    title: "Antes de visitarlo, exploralo.",
    description: "Planos 2D y experiencias 3D para comprender cada ambiente y decidir con más claridad.",
    image: "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1800&q=85",
    alt: "Arquitectura residencial contemporánea",
    position: "center center",
  },
  {
    id: "momentos",
    eyebrow: "04 / EXPERIENCIAS",
    title: "Lugares para momentos únicos.",
    description: "Encontrá espacios para celebrar, descansar y compartir experiencias en Salta.",
    image: "https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=1800&q=85",
    alt: "Espacio elegante preparado para un evento",
    position: "center center",
  },
];

export default function ScrollStory() {
  const [active, setActive] = useState(0);
  const sceneRefs = useRef<(HTMLElement | null)[]>([]);

  useEffect(() => {
    const nodes = sceneRefs.current.filter((node): node is HTMLElement => Boolean(node));
    if (!nodes.length || !("IntersectionObserver" in window)) return;

    const observer = new IntersectionObserver((entries) => {
      const visible = entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (!visible) return;
      const index = nodes.indexOf(visible.target as HTMLElement);
      if (index >= 0) setActive(index);
    }, { rootMargin: "-18% 0px -38% 0px", threshold: [0.15, 0.35, 0.6] });

    nodes.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, []);

  return (
    <section aria-label="Descubrí ALTORA" className="altora-story relative isolate">
      <div className="altora-story__visual sticky top-0 -z-10 h-[72svh] min-h-[440px] max-h-[760px] overflow-hidden sm:h-[78svh]">
        {scenes.map((scene, index) => (
          <div
            key={scene.id}
            role="img"
            aria-label={scene.alt}
            aria-hidden={active !== index}
            className={`altora-story__image absolute inset-0 transition-opacity duration-1000 ease-out ${active === index ? "is-active" : ""}`}
            style={{ backgroundImage: `linear-gradient(90deg, rgb(23 11 16 / 86%) 0%, rgb(23 11 16 / 48%) 48%, rgb(23 11 16 / 8%) 100%), linear-gradient(0deg, #170B10 0%, transparent 44%), url("${scene.image}")`, backgroundPosition: `center, center, ${scene.position}` }}
          />
        ))}
        <div className="absolute inset-0 flex items-end">
          <div className="mx-auto w-full max-w-[1240px] px-5 pb-12 sm:pb-16 lg:px-8">
            <div className="max-w-2xl">
              <p className="mb-4 text-[10px] font-semibold uppercase tracking-[.24em] text-[var(--altora-champagne)] sm:text-xs">{scenes[active].eyebrow}</p>
              <h2 className="max-w-xl text-4xl font-medium leading-[1.08] tracking-[-.045em] text-[var(--altora-ivory)] sm:text-5xl lg:text-6xl">{scenes[active].title}</h2>
              <p className="mt-5 max-w-lg text-sm leading-7 text-white/85 sm:text-base">{scenes[active].description}</p>
              <div className="mt-7 flex items-center gap-2" aria-label={`Escena ${active + 1} de ${scenes.length}`}>
                {scenes.map((scene, index) => (
                  <span key={scene.id} className={`h-[3px] rounded-full transition-all duration-500 ${active === index ? "w-10 bg-[var(--altora-champagne)]" : "w-5 bg-white/45"}`} />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="altora-story__chapters relative z-10 mx-auto -mt-2 grid max-w-[1240px] gap-3 px-5 pb-16 sm:grid-cols-2 lg:grid-cols-4 lg:px-8">
        {scenes.map((scene, index) => (
          <article
            key={scene.id}
            ref={(node) => { sceneRefs.current[index] = node; }}
            className={`altora-story__chapter rounded-[8px] border p-5 transition-all duration-500 ${active === index ? "is-active" : ""}`}
          >
            <p className="text-[10px] font-semibold tracking-[.18em] text-[var(--altora-champagne)]">{scene.eyebrow}</p>
            <h3 className="mt-3 text-base font-semibold leading-snug text-[var(--altora-ivory)]">{scene.title}</h3>
            <p className="mt-2 text-xs leading-5 text-[var(--altora-muted)]">{scene.description}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
