"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from "react";
import Image from "next/image";
import type { Session } from "@supabase/supabase-js";
import type { Database, UserRole } from "@/lib/database.types";
import { isSupabaseConfigured, supabase, supabaseConfigProblem } from "@/lib/supabase";
import { classifySignUp } from "@/lib/signup-outcome";
import { toggleFavorite, useFavoriteIds } from "./favorites";
import PwaInstallPrompt from "./pwa-install";
import ScrollStory from "./_components/scroll-story";
import SupportContact from "./_components/support-contact";

type Profile = Database["public"]["Tables"]["profiles"]["Row"];
type ProfileContact = Database["public"]["Tables"]["profile_contacts"]["Row"];
type Listing = Database["public"]["Tables"]["listings"]["Row"];
type Inquiry = Database["public"]["Tables"]["inquiries"]["Row"];

type Property = Listing & {
  owner: Pick<Profile, "id" | "full_name"> & Pick<ProfileContact, "phone" | "public_email">;
  rating: number;
  reviewCount: number;
  demo?: boolean;
};

type InquiryItem = {
  inquiry: Inquiry;
  listing: Pick<Listing, "id" | "title">;
  target: Pick<Profile, "id" | "full_name">;
  reviewed: boolean;
};

type IconName = "arrow" | "pin" | "bed" | "bath" | "area" | "search" | "home" | "star" | "close" | "plus" | "user" | "heart" | "chevronLeft" | "chevronRight" | "grid" | "building" | "land" | "layers";

// Aviso de demo: se muestra solo si NEXT_PUBLIC_DEMO_RETENTION_DAYS es un entero positivo.
// Debe coincidir con la duración configurada en la migración de vencimiento de cuentas.
const demoRetentionDays = Number(process.env.NEXT_PUBLIC_DEMO_RETENTION_DAYS);
const showDemoNotice = Number.isInteger(demoRetentionDays) && demoRetentionDays > 0;

const demoOwner: Property["owner"] = {
  id: "demo-owner-1",
  full_name: "Equipo ALTORA",
  phone: null,
  public_email: "consultas@example.com",
};

const demoProperties: Property[] = [
  {
    id: "demo-1",
    owner_id: demoOwner.id,
    title: "Luz, verde y amplitud en Tres Cerritos",
    description: "Casa contemporánea con ambientes integrados, jardín y una distribución pensada para disfrutar cada espacio.",
    operation: "sale",
    property_type: "Casa",
    price: 245000,
    currency: "USD",
    bedrooms: 3,
    bathrooms: 2,
    area: 186,
    address: "Los Jazmines 840",
    neighborhood: "Tres Cerritos",
    latitude: -24.7713,
    longitude: -65.4054,
    image_url: "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1200&q=85",
    floor_plan_url: "/floor-plan-demo.svg",
    model_3d_url: null,
    published: true,
    created_at: "2026-01-20T12:00:00Z",
    owner: demoOwner,
    rating: 4.9,
    reviewCount: 18,
    demo: true,
  },
  {
    id: "demo-2",
    owner_id: demoOwner.id,
    title: "Tu próximo hogar cerca del centro",
    description: "Departamento luminoso, con balcón y espacios cómodos. A pasos de comercios, transporte y servicios.",
    operation: "rent",
    property_type: "Departamento",
    price: 520000,
    currency: "ARS",
    bedrooms: 2,
    bathrooms: 1,
    area: 78,
    address: "Caseros 1270",
    neighborhood: "Centro",
    latitude: -24.7905,
    longitude: -65.4111,
    image_url: "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=85",
    floor_plan_url: "/floor-plan-demo.svg",
    model_3d_url: null,
    published: true,
    created_at: "2026-01-18T12:00:00Z",
    owner: demoOwner,
    rating: 4.8,
    reviewCount: 12,
    demo: true,
  },
  {
    id: "demo-3",
    owner_id: demoOwner.id,
    title: "Refugio urbano con terraza propia",
    description: "Diseño actual, mucha luz natural y una terraza ideal para disfrutar el aire libre durante todo el año.",
    operation: "sale",
    property_type: "Departamento",
    price: 168000,
    currency: "USD",
    bedrooms: 2,
    bathrooms: 2,
    area: 103,
    address: "Pueyrredón 450",
    neighborhood: "Monumental",
    latitude: -24.7784,
    longitude: -65.4177,
    image_url: "https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea?auto=format&fit=crop&w=1200&q=85",
    floor_plan_url: "/floor-plan-demo.svg",
    model_3d_url: null,
    published: true,
    created_at: "2026-01-15T12:00:00Z",
    owner: demoOwner,
    rating: 4.7,
    reviewCount: 9,
    demo: true,
  },
];

function Icon({ name, size = 18, filled = false }: { name: IconName; size?: number; filled?: boolean }) {
  const paths: Record<IconName, ReactNode> = {
    arrow: <><path d="M5 12h14" /><path d="m13 6 6 6-6 6" /></>,
    pin: <><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></>,
    bed: <><path d="M3 20v-8h18v8M3 16h18M5 12V6h6v6M13 12V9h6v3" /></>,
    bath: <><path d="M9 6 7.5 4.5a2.12 2.12 0 0 0-3 3L6 9M3 12h18v3a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5v-3ZM6 20l-1 2M18 20l1 2" /></>,
    area: <><rect x="3" y="3" width="18" height="18" rx="2" /><path d="M9 3v6h6M3 15h6v6M15 21v-6h6" /></>,
    search: <><circle cx="11" cy="11" r="6" /><path d="m16 16 4 4" /></>,
    home: <><path d="m3 10 9-7 9 7" /><path d="M5 9v12h14V9M9 21v-7h6v7" /></>,
    star: <path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9L12 3Z" />,
    close: <><path d="m18 6-12 12M6 6l12 12" /></>,
    plus: <><path d="M12 5v14M5 12h14" /></>,
    user: <><circle cx="12" cy="8" r="4" /><path d="M5 21a7 7 0 0 1 14 0" /></>,
    heart: <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />,
    chevronLeft: <path d="m15 18-6-6 6-6" />,
    chevronRight: <path d="m9 18 6-6-6-6" />,
    grid: <><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></>,
    building: <><rect x="5" y="3" width="14" height="18" rx="1.5" /><path d="M9 7h2M13 7h2M9 11h2M13 11h2M9 15h2M13 15h2M10 21v-3h4v3" /></>,
    land: <><path d="m3 19 6-9 4 5 3-4 5 8Z" /><circle cx="17" cy="6" r="2" /></>,
    layers: <><path d="m12 3 9 5-9 5-9-5 9-5Z" /><path d="m3 13 9 5 9-5" /></>,
  };

  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      {paths[name]}
    </svg>
  );
}

function formatPrice(price: number, currency: string) {
  return new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(price);
}

function safeHttpsUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}

const propertyCategories: { id: string; label: string; icon: IconName }[] = [
  { id: "all", label: "Todo", icon: "grid" },
  { id: "casa", label: "Casas", icon: "home" },
  { id: "departamento", label: "Departamentos", icon: "building" },
  { id: "ph", label: "PH", icon: "layers" },
  { id: "terreno", label: "Terrenos", icon: "land" },
  { id: "casa eventual", label: "Casas eventuales", icon: "home" },
  { id: "salón de eventos", label: "Salones", icon: "building" },
];

type CardSlide = { src: string; label: string; kind: "photo" | "plan" };

function resolveAssetUrl(property: Property, value: string) {
  return property.demo && value.startsWith("/") ? value : safeHttpsUrl(value);
}

// Diapositivas de la tarjeta: la foto principal y, si existe, el plano.
// Cuando haya más fotos por aviso (galería), se agregan acá.
function getCardSlides(property: Property): CardSlide[] {
  const slides: CardSlide[] = [];
  const photo = resolveAssetUrl(property, property.image_url);
  if (photo) slides.push({ src: photo, label: `Fotografía de ${property.title}`, kind: "photo" });
  const plan = property.floor_plan_url ? resolveAssetUrl(property, property.floor_plan_url) : null;
  if (plan) slides.push({ src: plan, label: `Plano de ${property.title}`, kind: "plan" });
  return slides;
}

const arrowButtonClass = "absolute top-1/2 z-10 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full bg-white/95 text-[#3b3340] shadow-md transition-opacity hover:bg-white md:opacity-0 md:group-hover:opacity-100 md:focus-visible:opacity-100";

function PropertyCard({ property, onOpen, favorite, onToggleFavorite }: { property: Property; onOpen: () => void; favorite: boolean; onToggleFavorite: () => void }) {
  const slides = getCardSlides(property);
  const [slideIndex, setSlideIndex] = useState(0);
  const currentIndex = Math.min(slideIndex, Math.max(slides.length - 1, 0));
  const hasPlan = slides.some((slide) => slide.kind === "plan");
  const has3d = Boolean(property.model_3d_url && safeHttpsUrl(property.model_3d_url));

  return (
    <article className="property-card group overflow-hidden rounded-[22px] border border-[#ece7e4] bg-white">
      <div className="relative h-[230px] overflow-hidden">
        <button type="button" onClick={onOpen} className="absolute inset-0 block h-full w-full overflow-hidden text-left" aria-label={`Ver detalles: ${property.title}`}>
          {slides.length ? (
            <div className="flex h-full w-full transition-transform duration-500 group-hover:scale-[1.04]" style={{ transform: `translateX(-${currentIndex * 100}%)` }}>
              {slides.map((slide) => (
                <div
                  key={slide.kind}
                  role="img"
                  aria-label={slide.label}
                  className={`h-full w-full shrink-0 ${slide.kind === "photo" ? "property-photo" : "bg-white bg-contain bg-center bg-no-repeat"}`}
                  style={{ backgroundImage: `url("${slide.src}")` }}
                />
              ))}
            </div>
          ) : (
            <div
              role="img"
              aria-label={`Fotografía de ${property.title}`}
              className="property-photo h-full w-full"
              style={{ backgroundImage: "linear-gradient(135deg,#102947,#061a35)" }}
            />
          )}
          <span className="absolute left-4 top-4 rounded-full bg-white/95 px-3 py-1.5 text-[11px] font-bold text-[#3b3340]">
            {property.operation === "sale" ? "EN VENTA" : property.property_type.toLocaleLowerCase("es-AR") === "salón de eventos" ? "POR EVENTO" : property.property_type.toLocaleLowerCase("es-AR") === "casa eventual" ? "POR ESTADÍA" : "EN ALQUILER"}
          </span>
          {property.demo && <span className="absolute bottom-4 left-4 rounded-full bg-[#681F32]/85 px-3 py-1.5 text-[10px] font-bold text-white">AVISO DE MUESTRA</span>}
        </button>
        <button
          type="button"
          onClick={onToggleFavorite}
          aria-pressed={favorite}
          aria-label={favorite ? `Quitar de favoritos: ${property.title}` : `Guardar en favoritos: ${property.title}`}
          className="absolute right-3 top-3 z-10 grid h-9 w-9 place-items-center rounded-full bg-white/95 text-[#8B642A] shadow-sm transition-transform hover:scale-105 hover:bg-white"
        >
          <Icon name="heart" size={18} filled={favorite} />
        </button>
        {currentIndex > 0 && (
          <button type="button" aria-label="Ver imagen anterior" onClick={() => setSlideIndex(currentIndex - 1)} className={`${arrowButtonClass} left-3`}>
            <Icon name="chevronLeft" size={16} />
          </button>
        )}
        {currentIndex < slides.length - 1 && (
          <button type="button" aria-label="Ver imagen siguiente" onClick={() => setSlideIndex(currentIndex + 1)} className={`${arrowButtonClass} right-3`}>
            <Icon name="chevronRight" size={16} />
          </button>
        )}
        {slides.length > 1 && (
          <>
            <div aria-hidden="true" className="absolute bottom-3 left-1/2 z-10 flex -translate-x-1/2 gap-1.5">
              {slides.map((slide, index) => (
                <span key={slide.kind} className={`h-1.5 rounded-full bg-white transition-all ${index === currentIndex ? "w-4" : "w-1.5 opacity-70"}`} />
              ))}
            </div>
            <span className="sr-only" aria-live="polite">Imagen {currentIndex + 1} de {slides.length}</span>
          </>
        )}
      </div>
      <div className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="property-meta text-[11px] font-semibold text-[#887b8d]">{property.property_type} <span className="px-1">·</span> {property.neighborhood}</p>
            <h3 className="mt-1.5 text-[18px] font-bold leading-snug tracking-[-.4px] text-[#292330]">{property.title}</h3>
          </div>
          <span className="property-rating mt-1 flex shrink-0 items-center gap-1 text-[12px] font-bold text-[#A17A39]" aria-label={property.reviewCount ? `Puntuación ${property.rating.toFixed(1)} de 5` : "Anunciante nuevo, sin reseñas"}>
            <Icon name="star" size={14} /> {property.reviewCount ? property.rating.toFixed(1) : "Nuevo"}
          </span>
        </div>
        {(hasPlan || has3d) && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {hasPlan && <span className="rounded-full bg-[#F4F0E6] px-2.5 py-1 text-[10px] font-bold text-[#A17A39]">Con plano</span>}
            {has3d && <span className="rounded-full bg-[#F4F0E6] px-2.5 py-1 text-[10px] font-bold text-[#A17A39]">Recorrido 3D</span>}
          </div>
        )}
        <p className="property-price mt-4 text-[21px] font-extrabold tracking-[-.6px] text-[#8B642A]">{formatPrice(property.price, property.currency)}{property.operation === "rent" && <span className="ml-1 text-[12px] font-semibold text-[#887b8d]">{property.property_type.toLocaleLowerCase("es-AR") === "salón de eventos" ? "/ evento" : property.property_type.toLocaleLowerCase("es-AR") === "casa eventual" ? "/ estadía" : "/ mes"}</span>}</p>
        <div className="property-details mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-[#f0ecef] pt-4 text-[12px] font-medium text-[#716a75]">
          <span className="inline-flex items-center gap-1.5"><Icon name="bed" size={15} /> {property.bedrooms} dorm.</span>
          <span className="inline-flex items-center gap-1.5"><Icon name="bath" size={15} /> {property.bathrooms} baños</span>
          <span className="inline-flex items-center gap-1.5"><Icon name="area" size={15} /> {property.area} m²</span>
        </div>
        <button type="button" onClick={onOpen} className="property-action mt-5 flex w-full items-center justify-between rounded-xl bg-[#F4F0E6] px-4 py-3 text-[13px] font-bold text-[#8B642A] transition-colors hover:bg-[#E9DFC9]">
          Ver propiedad y plano <Icon name="arrow" size={16} />
        </button>
        <p className="property-owner mt-3 text-[11px] text-[#8b838d]">Anunciante: {property.owner.full_name} · {property.reviewCount} reseñas</p>
      </div>
    </article>
  );
}

function PropertyCardSkeleton() {
  return (
    <div aria-hidden="true" className="animate-pulse overflow-hidden rounded-[22px] border border-[#ece7e4] bg-white">
      <div className="h-[230px] bg-[#eee8f0]" />
      <div className="space-y-3 p-5">
        <div className="h-3 w-1/3 rounded bg-[#eee8f0]" />
        <div className="h-5 w-4/5 rounded bg-[#eee8f0]" />
        <div className="h-6 w-1/3 rounded bg-[#eee8f0]" />
        <div className="h-px bg-[#f0ecef]" />
        <div className="h-3 w-2/3 rounded bg-[#eee8f0]" />
        <div className="h-11 rounded-xl bg-[#F4F0E6]" />
      </div>
    </div>
  );
}

let scrollLocks = 0;
let overflowBeforeLock = "";

const focusableSelector = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function Modal({ title, onClose, children, wide = false }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  const panelRef = useRef<HTMLElement>(null);
  const pressStartedOnBackdrop = useRef(false);

  useEffect(() => {
    const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (scrollLocks === 0) {
      overflowBeforeLock = document.body.style.overflow;
      document.body.style.overflow = "hidden";
    }
    scrollLocks += 1;
    panelRef.current?.focus();

    return () => {
      scrollLocks -= 1;
      if (scrollLocks === 0) document.body.style.overflow = overflowBeforeLock;
      previouslyFocused?.focus();
    };
  }, []);

  function handleKeyDown(event: ReactKeyboardEvent<HTMLElement>) {
    if (event.key === "Escape") {
      event.stopPropagation();
      onClose();
      return;
    }
    if (event.key !== "Tab" || !panelRef.current) return;

    const focusable = Array.from(panelRef.current.querySelectorAll<HTMLElement>(focusableSelector));
    if (!focusable.length) {
      event.preventDefault();
      return;
    }
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    const active = document.activeElement;
    if (event.shiftKey && (active === first || active === panelRef.current)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
  }

  return (
    <div
      className="modal-backdrop fixed inset-0 z-50 flex items-center justify-center overflow-y-auto p-4"
      onMouseDown={(event) => {
        pressStartedOnBackdrop.current = event.target === event.currentTarget;
      }}
      onClick={(event) => {
        // Close only when the pointer starts and ends on the backdrop.
        if (pressStartedOnBackdrop.current && event.target === event.currentTarget) onClose();
        pressStartedOnBackdrop.current = false;
      }}
    >
      <section
        ref={panelRef}
        tabIndex={-1}
        onKeyDown={handleKeyDown}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`modal-panel relative my-auto w-full ${wide ? "max-w-4xl" : "max-w-lg"} rounded-[24px] bg-white p-5 shadow-2xl outline-none sm:p-7`}
      >
        <div className="mb-5 flex items-start justify-between gap-4">
          <h2 className="text-[22px] font-bold tracking-[-.7px] text-[#292330]">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Cerrar" className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#F4F0E6] text-[#5b4b62] hover:bg-[#E9DFC9]"><Icon name="close" size={18} /></button>
        </div>
        {children}
      </section>
    </div>
  );
}

export default function PropertyApp() {
  const [properties, setProperties] = useState<Property[]>(isSupabaseConfigured ? [] : demoProperties);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [inquiries, setInquiries] = useState<InquiryItem[]>([]);
  const [activeFilter, setActiveFilter] = useState<"all" | "rent" | "sale">("all");
  const [query, setQuery] = useState("");
  const [propertyTypeFilter, setPropertyTypeFilter] = useState("all");
  const [bedroomFilter, setBedroomFilter] = useState(0);
  const [currencyFilter, setCurrencyFilter] = useState("all");
  const [maxPriceFilter, setMaxPriceFilter] = useState("");
  const [selectedProperty, setSelectedProperty] = useState<Property | null>(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [listingOpen, setListingOpen] = useState(false);
  const [inquiryProperty, setInquiryProperty] = useState<Property | null>(null);
  const [authMode, setAuthMode] = useState<"login" | "signup">("signup");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const favoriteIds = useFavoriteIds();

  const loadProperties = useCallback(async () => {
    if (!supabase) {
      return;
    }

    const { data: listings, error: listingsError } = await supabase
      .from("listings")
      .select("*")
      .eq("published", true)
      .order("created_at", { ascending: false });

    if (listingsError) {
      setError(`No se pudieron cargar las propiedades: ${listingsError.message}`);
      setLoading(false);
      return;
    }

    setError("");
    if (!listings?.length) {
      setProperties([]);
      setLoading(false);
      return;
    }

    const ownerIds = [...new Set(listings.map((listing) => listing.owner_id))];
    const [{ data: owners, error: ownersError }, { data: contacts, error: contactsError }, { data: reviews, error: reviewsError }] = await Promise.all([
      supabase.from("profiles").select("id, full_name").in("id", ownerIds),
      supabase.from("profile_contacts").select("profile_id, phone, public_email").in("profile_id", ownerIds),
      supabase.from("reviews").select("target_id, score").in("target_id", ownerIds),
    ]);

    if (ownersError || contactsError || reviewsError) {
      setError(`No se pudieron cargar los datos de las propiedades: ${ownersError?.message ?? contactsError?.message ?? reviewsError?.message}`);
      setLoading(false);
      return;
    }

    const ownerById = new Map((owners ?? []).map((owner) => [owner.id, owner]));
    const contactsById = new Map((contacts ?? []).map((contact) => [contact.profile_id, contact]));
    const ratings = new Map<string, number[]>();
    for (const review of reviews ?? []) {
      const ownerRatings = ratings.get(review.target_id) ?? [];
      ownerRatings.push(review.score);
      ratings.set(review.target_id, ownerRatings);
    }

    setProperties(listings.flatMap((listing) => {
      const owner = ownerById.get(listing.owner_id);
      if (!owner) return [];
      const contact = contactsById.get(owner.id);
      const ownerRatings = ratings.get(owner.id) ?? [];
      const average = ownerRatings.length
        ? ownerRatings.reduce((sum, score) => sum + score, 0) / ownerRatings.length
        : 0;
      return [{
        ...listing,
        owner: {
          ...owner,
          phone: contact?.phone ?? null,
          public_email: contact?.public_email ?? null,
        },
        rating: average,
        reviewCount: ownerRatings.length,
      }];
    }));
    setLoading(false);
  }, []);

  const loadInquiries = useCallback(async (currentProfile: Profile | null) => {
    if (!supabase || !currentProfile) {
      return;
    }

    const { data: inquiryRows, error: inquiriesError } = await supabase
      .from("inquiries")
      .select("*")
      .order("created_at", { ascending: false });
    if (inquiriesError) {
      setError(`No se pudieron cargar tus consultas: ${inquiriesError.message}`);
      return;
    }
    if (!inquiryRows?.length) {
      setInquiries([]);
      return;
    }

    const propertyIds = [...new Set(inquiryRows.map((inquiry) => inquiry.listing_id))];
    const userIds = [...new Set(inquiryRows.map((inquiry) => inquiry.tenant_id))];
    const [{ data: ownedListings, error: ownedListingsError }, { data: clients, error: clientsError }, { data: submittedReviews, error: reviewsError }] = await Promise.all([
      supabase.from("listings").select("id, title, owner_id").in("id", propertyIds),
      supabase.from("profiles").select("id, full_name").in("id", userIds),
      supabase.from("reviews").select("inquiry_id, reviewer_id").in("inquiry_id", inquiryRows.map((inquiry) => inquiry.id)),
    ]);
    if (ownedListingsError || clientsError || reviewsError) {
      setError(`No se pudo cargar el resumen de tus consultas: ${ownedListingsError?.message ?? clientsError?.message ?? reviewsError?.message}`);
      return;
    }

    const listingById = new Map((ownedListings ?? []).map((listing) => [listing.id, listing]));
    const clientById = new Map((clients ?? []).map((client) => [client.id, client]));
    const ownerIds = [...new Set((ownedListings ?? []).map((listing) => listing.owner_id))];
    const { data: owners, error: ownersError } = await supabase.from("profiles").select("id, full_name").in("id", ownerIds);
    if (ownersError) {
      setError(`No se pudieron cargar los anunciantes: ${ownersError.message}`);
      return;
    }
    const ownerById = new Map((owners ?? []).map((owner) => [owner.id, owner]));
    const reviewedIds = new Set((submittedReviews ?? []).filter((review) => review.reviewer_id === currentProfile.id).map((review) => review.inquiry_id));

    setInquiries(inquiryRows.flatMap((inquiry) => {
      const listing = listingById.get(inquiry.listing_id);
      const target = currentProfile.role === "owner"
        ? clientById.get(inquiry.tenant_id)
        : listing ? ownerById.get(listing.owner_id) : undefined;
      if (!listing || !target) return [];
      return [{
        inquiry,
        listing: { id: listing.id, title: listing.title },
        target: { id: target.id, full_name: target.full_name },
        reviewed: reviewedIds.has(inquiry.id),
      }];
    }));
  }, []);

  useEffect(() => {
    const client = supabase;
    if (!client) return;

    let active = true;
    void Promise.resolve().then(loadProperties);
    const setCurrentSession = async (nextSession: Session | null) => {
      if (!active) return;
      setSession(nextSession);
      if (!nextSession) {
        setProfile(null);
        setInquiries([]);
        return;
      }

      const { data, error: profileError } = await client
        .from("profiles")
        .select("*")
        .eq("id", nextSession.user.id)
        .single();
      if (!active) return;
      if (profileError) {
        setError(`No se pudo cargar tu perfil: ${profileError.message}`);
        return;
      }
      setProfile(data);
    };

    void client.auth.getSession().then(({ data, error: sessionError }) => {
      if (sessionError) setError(`No se pudo recuperar tu sesión: ${sessionError.message}`);
      else void setCurrentSession(data.session);
    });

    const { data: authListener } = client.auth.onAuthStateChange((_event, nextSession) => {
      void setCurrentSession(nextSession);
    });
    return () => {
      active = false;
      authListener.subscription.unsubscribe();
    };
  }, [loadProperties]);

  useEffect(() => {
    void Promise.resolve().then(() => loadInquiries(profile));
  }, [loadInquiries, profile]);

  const visibleProperties = useMemo(() => properties.filter((property) => {
    const matchesOperation = activeFilter === "all" || property.operation === activeFilter;
    const search = query.trim().toLocaleLowerCase("es-AR");
    const matchesQuery = !search || `${property.title} ${property.neighborhood} ${property.property_type} ${property.address}`.toLocaleLowerCase("es-AR").includes(search);
    const matchesType = propertyTypeFilter === "all" || property.property_type.toLocaleLowerCase("es-AR") === propertyTypeFilter;
    const matchesBedrooms = !bedroomFilter || property.bedrooms >= bedroomFilter;
    const matchesCurrency = currencyFilter === "all" || property.currency === currencyFilter;
    const matchesMaxPrice = !maxPriceFilter || currencyFilter === "all" || property.price <= Number(maxPriceFilter);
    const matchesFavorites = !favoritesOnly || favoriteIds.includes(property.id);
    return matchesOperation && matchesQuery && matchesType && matchesBedrooms && matchesCurrency && matchesMaxPrice && matchesFavorites;
  }), [activeFilter, bedroomFilter, currencyFilter, favoriteIds, favoritesOnly, maxPriceFilter, properties, propertyTypeFilter, query]);

  const favoriteCount = properties.filter((property) => favoriteIds.includes(property.id)).length;
  const hasActiveFilters = activeFilter !== "all" || query.trim() !== "" || propertyTypeFilter !== "all" || bedroomFilter !== 0 || currencyFilter !== "all" || maxPriceFilter !== "" || favoritesOnly;

  function clearFilters() {
    setActiveFilter("all");
    setQuery("");
    setPropertyTypeFilter("all");
    setBedroomFilter(0);
    setCurrencyFilter("all");
    setMaxPriceFilter("");
    setFavoritesOnly(false);
  }

  function handlePropertySearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    document.getElementById("propiedades")?.scrollIntoView({ behavior: "smooth" });
  }

  function showAuth(mode: "login" | "signup" = "signup") {
    setAuthMode(mode);
    setFormError("");
    setNotice("");
    setAuthOpen(true);
  }

  async function handleSignOut() {
    if (!supabase) return;
    const { error: signOutError } = await supabase.auth.signOut();
    if (signOutError) setFormError(`No se pudo cerrar sesión: ${signOutError.message}`);
    else {
      setAccountOpen(false);
      setNotice("Sesión cerrada correctamente.");
      setFormError("");
    }
  }

  async function handleAuth(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    setNotice("");
    if (!supabase) {
      setFormError(supabaseConfigProblem ?? "Las cuentas no están activas en este entorno.");
      return;
    }
    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email") ?? "").trim();
    const password = String(formData.get("password") ?? "");

    if (authMode === "login") {
      const { error: loginError } = await supabase.auth.signInWithPassword({ email, password });
      if (loginError) setFormError(`No se pudo iniciar sesión: ${loginError.message}`);
      else {
        setAuthOpen(false);
        setNotice("¡Bienvenido/a de nuevo!");
      }
      return;
    }

    const fullName = String(formData.get("fullName") ?? "").trim();
    const role = String(formData.get("role") ?? "") as UserRole;
    if (role !== "owner" && role !== "client") {
      setFormError("Elegí un perfil para continuar.");
      return;
    }
    const phone = String(formData.get("phone") ?? "").trim();
    const publicEmail = String(formData.get("publicEmail") ?? "").trim();
    const signUpResult = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName, role, phone, public_email: publicEmail },
        // El enlace del correo vuelve a este mismo sitio (Preview o produccion). Debe estar en
        // Supabase > Authentication > URL Configuration > Redirect URLs; si no, Supabase usa el Site URL.
        emailRedirectTo: `${window.location.origin}/`,
      },
    });
    const outcome = classifySignUp(signUpResult);
    if (outcome.kind === "error") {
      setFormError(`No se pudo crear tu cuenta: ${outcome.message}`);
      return;
    }
    if (outcome.kind === "already_registered") {
      setFormError("Ese correo ya tiene una cuenta. Iniciá sesión con tu contraseña.");
      return;
    }
    setAuthOpen(false);
    setNotice(outcome.kind === "confirm_email"
      ? "Te enviamos un correo para confirmar tu cuenta. Revisá tu bandeja de entrada y la carpeta de spam."
      : "Tu cuenta ya está lista.");
  }

  async function handlePublish(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    if (!supabase || !session || profile?.role !== "owner") {
      setFormError("Iniciá sesión con una cuenta de propietario o vendedor para publicar.");
      return;
    }
    const formData = new FormData(event.currentTarget);
    const imageUrl = safeHttpsUrl(String(formData.get("imageUrl") ?? "").trim());
    const planUrl = safeHttpsUrl(String(formData.get("planUrl") ?? "").trim());
    const modelUrl = String(formData.get("modelUrl") ?? "").trim()
      ? safeHttpsUrl(String(formData.get("modelUrl") ?? "").trim())
      : null;
    if (!imageUrl || (formData.get("planUrl") && !planUrl) || (formData.get("modelUrl") && !modelUrl)) {
      setFormError("Las imágenes y enlaces de planos deben usar una URL segura HTTPS.");
      return;
    }

    const { error: publishError } = await supabase.from("listings").insert({
      owner_id: session.user.id,
      title: String(formData.get("title") ?? "").trim(),
      description: String(formData.get("description") ?? "").trim(),
      operation: String(formData.get("operation") ?? "rent") as Listing["operation"],
      property_type: String(formData.get("propertyType") ?? "Casa"),
      price: Number(formData.get("price")),
      currency: String(formData.get("currency") ?? "ARS") as Listing["currency"],
      bedrooms: Number(formData.get("bedrooms")),
      bathrooms: Number(formData.get("bathrooms")),
      area: Number(formData.get("area")),
      address: String(formData.get("address") ?? "").trim(),
      neighborhood: String(formData.get("neighborhood") ?? "").trim(),
      latitude: Number(formData.get("latitude")),
      longitude: Number(formData.get("longitude")),
      image_url: imageUrl,
      floor_plan_url: planUrl,
      model_3d_url: modelUrl,
      published: true,
    });
    if (publishError) {
      setFormError(`No se pudo publicar la propiedad: ${publishError.message}`);
      return;
    }
    setListingOpen(false);
    setNotice("Tu propiedad ya está publicada.");
    await loadProperties();
  }

  async function handleInquiry(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    if (!supabase || !session || profile?.role !== "client" || !inquiryProperty) {
      setFormError("Iniciá sesión con una cuenta de cliente para enviar una consulta.");
      return;
    }
    const formData = new FormData(event.currentTarget);
    const message = String(formData.get("message") ?? "").trim();
    const { error: inquiryError } = await supabase.from("inquiries").insert({
      listing_id: inquiryProperty.id,
      tenant_id: session.user.id,
      message,
    });
    if (inquiryError) {
      setFormError(`No se pudo enviar tu consulta: ${inquiryError.message}`);
      return;
    }
    setInquiryProperty(null);
    setSelectedProperty(null);
    setNotice("Tu consulta fue enviada al anunciante. Podés puntuar la experiencia desde tu cuenta.");
    await loadInquiries(profile);
  }

  async function handleReview(event: FormEvent<HTMLFormElement>, item: InquiryItem) {
    event.preventDefault();
    setFormError("");
    if (!supabase || !session) return;
    const formData = new FormData(event.currentTarget);
    const { error: reviewError } = await supabase.from("reviews").insert({
      inquiry_id: item.inquiry.id,
      reviewer_id: session.user.id,
      target_id: item.target.id,
      score: Number(formData.get("score")),
      comment: String(formData.get("comment") ?? "").trim(),
    });
    if (reviewError) {
      setFormError(`No se pudo guardar tu puntuación: ${reviewError.message}`);
      return;
    }
    setNotice("Gracias, tu puntuación se guardó correctamente.");
    await loadInquiries(profile);
    await loadProperties();
  }

  return (
    <div className="luxury-site min-h-screen">
      <PwaInstallPrompt />
      {showDemoNotice && (
        <p role="note" className="bg-[#681F32] px-5 py-2 text-center text-[11px] font-semibold leading-5 text-white/90">
          Versión de demostración: las cuentas y avisos se eliminan automáticamente a los {demoRetentionDays} días. Evitá cargar datos personales reales.
        </p>
      )}
      <header className="luxury-header sticky top-0 z-30 border-b border-[#E4D6BA] bg-[#fbfaf8]/95 backdrop-blur-md">
        <div className="mx-auto flex h-[72px] max-w-[1240px] items-center justify-between gap-4 px-5 lg:px-8">
          <a href="#inicio" className="flex items-center gap-2.5 text-[#292330] no-underline">
            <Image src="/altora-mark.svg" alt="" width={56} height={32} unoptimized className="h-9 w-12 object-contain" />
            <span className="text-[21px] font-extrabold tracking-[.22em]">ALTORA</span>
          </a>
          <nav aria-label="Navegación principal" className="hidden items-center gap-7 text-[13px] font-semibold text-[#716a75] md:flex">
            <a href="#propiedades" className="transition-colors hover:text-[#8B642A]">Propiedades</a>
            <a href="#experiencia" className="transition-colors hover:text-[#8B642A]">Cómo funciona</a>
            <a href="#publicar" className="transition-colors hover:text-[#8B642A]">Publicar</a>
            <a href="#soporte" className="transition-colors hover:text-[#8B642A]">Soporte</a>
            <a href="/licencias" className="transition-colors hover:text-[#8B642A]">Licencias</a>
          </nav>
          <div className="flex items-center gap-2">
            <span className={`hidden rounded-full px-3 py-1.5 text-[10px] font-bold sm:inline-flex ${isSupabaseConfigured ? "bg-[#eaf4ed] text-[#427052]" : "bg-[#f4eee5] text-[#846542]"}`}>
              {isSupabaseConfigured ? "● Conectado" : "● Modo muestra"}
            </span>
            {profile ? (
              <button type="button" onClick={() => { setFormError(""); setAccountOpen(true); }} className="inline-flex items-center gap-2 rounded-full bg-[#8B642A] px-4 py-2.5 text-[12px] font-bold text-white hover:bg-[#6C4D22]">
                <Icon name="user" size={15} /> Mi cuenta
              </button>
            ) : (
              <>
                <button type="button" onClick={() => showAuth("login")} className="hidden rounded-full px-4 py-2.5 text-[12px] font-bold text-[#8B642A] hover:bg-[#F4F0E6] sm:inline-flex">Ingresar</button>
                <button type="button" onClick={() => showAuth("signup")} className="rounded-full bg-[#8B642A] px-4 py-2.5 text-[12px] font-bold text-white hover:bg-[#6C4D22]">Crear cuenta <span className="hidden sm:inline">gratis</span></button>
              </>
            )}
          </div>
        </div>
      </header>

      <main id="inicio">
        <section className="luxury-hero relative isolate overflow-hidden bg-[#241d2a]">
          <div className="hero-image absolute inset-0 -z-10 opacity-60" aria-hidden="true" />
          <div className="mx-auto grid min-h-[500px] max-w-[1240px] items-center gap-9 px-5 pb-24 pt-28 lg:grid-cols-[1.1fr_.9fr] lg:px-8 lg:pb-28 lg:pt-32">
            <div className="relative z-10 max-w-[640px]">
              <span className="inline-flex items-center gap-2 rounded-full border border-[#D9A441]/50 bg-[#061A35]/45 px-3.5 py-2 text-[11px] font-semibold uppercase tracking-[1.8px] text-[#F5F7FA]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#681F32]" /> Descubrí otra perspectiva
              </span>
              <h1 className="mt-6 max-w-[690px] text-[45px] font-bold leading-[1.03] tracking-[-2px] text-white sm:text-[62px] lg:text-[72px]">
                Encontrá el espacio
                <span className="mt-1 block text-[#F1C66E]">ideal para vos.</span>
              </h1>
              <p className="mt-5 max-w-[520px] text-[16px] leading-7 text-white/80">
                Viví, trabajá o disfrutá Salta con la ubicación y el espacio que buscás.
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-[11px] font-semibold text-white/75">
                <span className="inline-flex items-center gap-2"><Icon name="pin" size={15} /> Salta Capital, Argentina</span>
                <span>Planos · Ubicación · Contacto</span>
              </div>
            </div>
            <div className="hidden items-end justify-end self-end pb-2 lg:flex">
              <span className="hero-location inline-flex items-center gap-2 rounded-full border border-white/25 bg-[#061A35]/50 px-4 py-2.5 text-[11px] font-medium text-white/90 backdrop-blur-md">
                <Icon name="pin" size={14} /> Basílica y Convento de San Francisco
              </span>
            </div>
          </div>
        </section>

        <section aria-label="Buscador de propiedades" className="relative z-10 mx-auto -mt-16 max-w-[1240px] px-5 lg:px-8">
          <form onSubmit={handlePropertySearch} className="luxury-search-panel rounded-[20px] border border-[#ece6ef] bg-white p-4 shadow-[0_18px_55px_rgba(35,25,45,0.13)] sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#f0ecef] pb-4">
              <div className="flex flex-wrap gap-1 rounded-xl bg-[#f7f5f8] p-1" aria-label="Operación">
                {[
                  { id: "all", label: "Todas" },
                  { id: "sale", label: "Comprar" },
                  { id: "rent", label: "Alquilar" },
                ].map((operation) => (
                  <button
                    key={operation.id}
                    type="button"
                    onClick={() => setActiveFilter(operation.id as typeof activeFilter)}
                    aria-pressed={activeFilter === operation.id}
                    className={`rounded-lg px-4 py-2 text-[12px] font-bold transition-colors ${activeFilter === operation.id ? "bg-[#8B642A] text-white shadow-sm" : "text-[#716a75] hover:text-[#8B642A]"}`}
                  >
                    {operation.label}
                  </button>
                ))}
              </div>
              <span className="text-[11px] font-semibold text-[#93899a]">Explorá opciones en Salta Capital</span>
            </div>
            <div className="mt-4 grid gap-3 md:grid-cols-2 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,.95fr)_minmax(0,.7fr)_minmax(0,.7fr)_minmax(0,1fr)_auto] lg:items-end">
              <label className="form-label min-w-0">
                Barrio o zona
                <span className="flex h-[48px] items-center gap-2 rounded-xl border border-[#E4D6BA] px-3 text-[#72568a] focus-within:ring-2 focus-within:ring-[#C9AB6E]">
                  <Icon name="pin" size={17} />
                  <input aria-label="Barrio o zona" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Ej. Tres Cerritos" className="w-full border-0 bg-transparent text-[13px] font-medium text-[#292330] outline-none placeholder:text-[#a79dac]" />
                </span>
              </label>
              <label className="form-label min-w-0">Tipo de propiedad
                <select value={propertyTypeFilter} onChange={(event) => setPropertyTypeFilter(event.target.value)} className="form-input">
                  <option value="all">Todos los tipos</option>
                  <option value="casa">Casa</option>
                  <option value="departamento">Departamento</option>
                  <option value="ph">PH</option>
                  <option value="terreno">Terreno</option>
                  <option value="casa eventual">Casa eventual</option>
                  <option value="salón de eventos">Salón de eventos</option>
                </select>
              </label>
              <label className="form-label min-w-0">Dormitorios
                <select value={bedroomFilter} onChange={(event) => setBedroomFilter(Number(event.target.value))} className="form-input">
                  <option value={0}>Cualquiera</option>
                  <option value={1}>1 o más</option>
                  <option value={2}>2 o más</option>
                  <option value={3}>3 o más</option>
                  <option value={4}>4 o más</option>
                </select>
              </label>
              <label className="form-label min-w-0">Moneda
                <select value={currencyFilter} onChange={(event) => setCurrencyFilter(event.target.value)} className="form-input">
                  <option value="all">Cualquiera</option>
                  <option value="ARS">Pesos argentinos</option>
                  <option value="USD">Dólares</option>
                </select>
              </label>
              <label className="form-label min-w-0">Precio máximo
                <input type="number" min="0" step="1000" value={maxPriceFilter} onChange={(event) => setMaxPriceFilter(event.target.value)} placeholder="Sin límite" className="form-input" />
              </label>
              <button type="submit" className="flex h-[48px] items-center justify-center gap-2 rounded-xl bg-[#8B642A] px-6 text-[13px] font-bold text-white transition-colors hover:bg-[#6C4D22]">
                <Icon name="search" size={17} /> Buscar
              </button>
            </div>
            {maxPriceFilter && currencyFilter === "all" && <p role="status" className="mt-2 text-[10px] font-medium text-[#846542]">Elegí una moneda para aplicar el precio máximo.</p>}
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="mr-1 text-[10px] font-bold uppercase tracking-[.8px] text-[#93899a]">Zonas buscadas</span>
              {["Centro", "Tres Cerritos", "Grand Bourg", "Zona norte"].map((area) => (
                <button key={area} type="button" onClick={() => setQuery(area)} className={`rounded-full border px-3 py-1.5 text-[10px] font-semibold transition-colors ${query === area ? "border-[#C9AB6E] bg-[#F4F0E6] text-[#8B642A]" : "border-[#E4D6BA] text-[#756d79] hover:border-[#C9AB6E]"}`}>
                  {area}
                </button>
              ))}
            </div>
          </form>
        </section>

        <section id="propiedades" className="luxury-listings mx-auto max-w-[1240px] scroll-mt-24 px-5 pb-20 pt-14 lg:px-8 lg:pt-[72px]">
          <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
            <div>
              <p className="listing-eyebrow mb-2 text-[11px] font-bold uppercase tracking-[1.8px] text-[#927ba1]">Encontrá tu próximo hogar</p>
              <h2 className="text-[31px] font-bold tracking-[-1.2px] sm:text-[36px]">Propiedades para vos</h2>
              <p className="mt-2 text-[14px] leading-6 text-[#756d79]">Explorá avisos, conocé sus espacios y contactá a quien los publica.</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {hasActiveFilters && (
                <button type="button" onClick={clearFilters} className="rounded-full border border-[#E4D6BA] px-3.5 py-2 text-[11px] font-bold text-[#8B642A] transition-colors hover:bg-[#F4F0E6]">Limpiar filtros</button>
              )}
              <span className="property-count rounded-full bg-[#F4F0E6] px-3.5 py-2 text-[11px] font-bold text-[#8B642A]">{visibleProperties.length} {visibleProperties.length === 1 ? "propiedad" : "propiedades"}</span>
            </div>
          </div>

          <div className="mt-7 flex items-end gap-3 border-b border-[#E4D6BA]">
            <div role="group" aria-label="Categorías de propiedades" className="scroll-row flex min-w-0 flex-1 gap-1 overflow-x-auto">
              {propertyCategories.map((category) => {
                const active = propertyTypeFilter === category.id;
                return (
                  <button
                    key={category.id}
                    type="button"
                    onClick={() => setPropertyTypeFilter(category.id)}
                    aria-pressed={active}
                    className={`-mb-px flex shrink-0 flex-col items-center gap-1.5 border-b-2 px-4 pb-3 pt-1 text-[11px] font-bold transition-colors ${active ? "border-[#8B642A] text-[#8B642A]" : "border-transparent text-[#887b8d] hover:text-[#8B642A]"}`}
                  >
                    <Icon name={category.icon} size={22} />
                    {category.label}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => setFavoritesOnly((value) => !value)}
              aria-pressed={favoritesOnly}
              className={`mb-3 inline-flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-2 text-[11px] font-bold transition-colors ${favoritesOnly ? "border-[#8B642A] bg-[#8B642A] text-white" : "border-[#E4D6BA] text-[#8B642A] hover:bg-[#F4F0E6]"}`}
            >
              <Icon name="heart" size={14} filled={favoritesOnly} /> Favoritos{favoriteCount > 0 && <span aria-label={`${favoriteCount} guardados`}>({favoriteCount})</span>}
            </button>
          </div>

          {error && <p role="alert" className="mt-5 rounded-xl border border-[#f0caca] bg-[#fff4f3] px-4 py-3 text-[13px] text-[#9a3838]">{error}</p>}
          {notice && <p role="status" className="mt-5 rounded-xl border border-[#dce9de] bg-[#f1f8f2] px-4 py-3 text-[13px] text-[#42664a]">{notice}</p>}

          {loading ? (
            <div className="mt-8" role="status" aria-busy="true">
              <span className="sr-only">Cargando propiedades…</span>
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {Array.from({ length: 6 }, (_, index) => <PropertyCardSkeleton key={index} />)}
              </div>
            </div>
          ) : visibleProperties.length ? (
            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {visibleProperties.map((property) => (
                <PropertyCard
                  key={property.id}
                  property={property}
                  onOpen={() => { setSelectedProperty(property); setError(""); }}
                  favorite={favoriteIds.includes(property.id)}
                  onToggleFavorite={() => toggleFavorite(property.id)}
                />
              ))}
            </div>
          ) : (
            <div className="luxury-empty-state mt-8 rounded-[22px] border border-dashed border-[#C8B58F] bg-white px-6 py-14 text-center">
              <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-[#F4F0E6] text-[#8B642A]"><Icon name="home" size={21} /></span>
              <h3 className="mt-4 text-[17px] font-bold">{favoritesOnly ? "Todavía no guardaste favoritos" : "Todavía no hay propiedades para mostrar"}</h3>
              <p className="mt-2 text-[13px] text-[#756d79]">{favoritesOnly ? "Tocá el corazón de una propiedad para guardarla y encontrarla acá." : "Probá con otro filtro o volvé más tarde para ver nuevos avisos."}</p>
              {hasActiveFilters && <button type="button" onClick={clearFilters} className="mt-5 rounded-full bg-[#8B642A] px-5 py-2.5 text-[12px] font-bold text-white hover:bg-[#6C4D22]">Limpiar filtros</button>}
            </div>
          )}

          {!isSupabaseConfigured && <p className="mt-5 text-center text-[11px] leading-5 text-[#8b838d]">Vista de presentación con propiedades y puntuaciones ilustrativas. Configurá Supabase para habilitar cuentas, publicaciones y reseñas reales.</p>}
        </section>

        <section id="experiencia" className="luxury-experience border-y border-[#E4D6BA] bg-white">
          <div className="mx-auto max-w-[1240px] px-5 py-14 lg:px-8 lg:py-16">
            <div className="mx-auto max-w-2xl text-center">
              <p className="mb-2 text-[11px] font-bold uppercase tracking-[1.8px] text-[#D9A441]">Una experiencia completa</p>
              <h2 className="text-[29px] font-bold tracking-[-1px] sm:text-[34px]">Más que encontrar una dirección</h2>
              <p className="mt-3 text-[14px] leading-6 text-[#756d79]">Información clara para que cada decisión empiece con el pie derecho.</p>
            </div>
            <div className="mt-9 grid gap-4 sm:grid-cols-3">
              {[
                { title: "Visualizá el espacio", text: "Consultá el plano de cada propiedad y, si está disponible, recorré su modelo 3D." },
                { title: "Llegá fácilmente", text: "Revisá la dirección y abrí el mapa para ubicar la propiedad en la ciudad." },
                { title: "Conocé a las personas", text: "Contactá al anunciante y consultá las valoraciones de la comunidad." },
              ].map((item, index) => (
                <article key={item.title} className="rounded-[18px] border border-[#E4D6BA] bg-[#fbfaf8] p-5">
                  <span className="experience-number grid h-9 w-9 place-items-center rounded-xl bg-[#F4F0E6] text-[12px] font-extrabold text-[#8B642A]">0{index + 1}</span>
                  <h3 className="mt-4 text-[16px] font-bold">{item.title}</h3>
                  <p className="mt-2 text-[12px] leading-5 text-[#756d79]">{item.text}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <ScrollStory />

        <section id="publicar" className="mx-auto max-w-[1240px] scroll-mt-24 px-5 py-14 lg:px-8 lg:py-16">
          <div className="luxury-publish flex flex-col gap-6 rounded-[24px] bg-[#681F32] p-7 text-white sm:p-10 md:flex-row md:items-center md:justify-between">
            <div className="max-w-[650px]">
              <p className="publish-eyebrow mb-2 text-[11px] font-bold uppercase tracking-[1.6px] text-[#d2bde0]">¿Tenés una propiedad?</p>
              <h2 className="text-[27px] font-bold leading-tight tracking-[-.8px] sm:text-[32px]">Publicala y conectá con tu próximo cliente.</h2>
              <p className="mt-3 text-[13px] leading-6 text-white/70">Creá una cuenta de propietario o vendedor para compartir fotos, planos, ubicación y tus datos de contacto.</p>
            </div>
            <button type="button" onClick={() => {
              if (!profile) showAuth("signup");
              else if (profile.role === "owner") { setFormError(""); setListingOpen(true); }
              else setError("La publicación está disponible para cuentas de propietario.");
            }} className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-white px-5 py-3 text-[13px] font-bold text-[#8B642A] transition-colors hover:bg-[#F4F0E6]">
              Publicar propiedad <Icon name="arrow" size={16} />
            </button>
          </div>
        </section>
      </main>

      <section id="soporte" className="mx-auto max-w-[1240px] scroll-mt-24 px-5 pb-16 lg:px-8">
          <SupportContact />
        </section>

      <footer className="luxury-footer bg-[#041328] text-white">
        <div className="mx-auto flex max-w-[1240px] flex-col gap-4 px-5 py-7 sm:flex-row sm:items-center sm:justify-between lg:px-8">
          <a href="#inicio" className="flex w-fit items-center gap-2.5 text-white no-underline">
            <Image src="/altora-mark.svg" alt="" width={48} height={28} unoptimized className="h-8 w-11 object-contain" />
            <span className="text-[18px] font-extrabold tracking-[.2em]">ALTORA</span>
          </a>
          <div className="max-w-[610px] text-[11px] leading-5 text-white/55">
            <p>Cada anunciante es responsable por la información, disponibilidad y condiciones de su publicación. Las reseñas reflejan experiencias de usuarios.</p>
            <p className="mt-1 text-[10px]">
              <a href="https://commons.wikimedia.org/wiki/File:Salta,y_su_Catedral..JPG" target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-white">Foto nocturna del Convento de San Francisco (recortada y oscurecida): Preiva / Wikimedia Commons</a>
              {" · "}
              <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-white">CC BY-SA 4.0</a>
            </p>
          </div>
          <a href="#propiedades" className="inline-flex items-center gap-2 text-[12px] font-semibold text-white/75 no-underline hover:text-white">Volver arriba <Icon name="arrow" size={14} /></a>
        </div>
      </footer>

      {authOpen && (
        <Modal title={authMode === "signup" ? "Creá tu cuenta" : "Ingresá a ALTORA"} onClose={() => setAuthOpen(false)}>
          <p className="mb-5 text-[13px] leading-5 text-[#756d79]">{authMode === "signup" ? "Elegí tu perfil para empezar a publicar o encontrar tu próximo hogar." : "Ingresá con el correo y la contraseña de tu cuenta."}</p>
          {showDemoNotice && authMode === "signup" && (
            <p className="mb-4 rounded-xl border border-[#eadfce] bg-[#F6F0E3] px-4 py-3 text-[12px] leading-5 text-[#725b3c]">
              <strong>Cuenta de demostración.</strong> Se elimina automáticamente a los {demoRetentionDays} días, junto con tus avisos, consultas y reseñas. Evitá cargar datos personales reales.
            </p>
          )}
          {!isSupabaseConfigured ? (
            <div className="rounded-xl border border-[#eadfce] bg-[#F6F0E3] p-4 text-[13px] leading-5 text-[#725b3c]">
              <strong>Las cuentas no están activas en este entorno.</strong>
              <p role="alert" className="mt-1">{supabaseConfigProblem} No se creó ninguna cuenta ni se guardó ninguna contraseña. Avisá al administrador del sitio.</p>
            </div>
          ) : (
            <form onSubmit={handleAuth} className="space-y-3">
              {authMode === "signup" && (
                <>
                  <label className="form-label">Nombre y apellido<input required name="fullName" autoComplete="name" minLength={2} className="form-input" placeholder="Tu nombre" /></label>
                  <label className="form-label">Quiero usar ALTORA como
                    <select required name="role" className="form-input">
                      <option value="client">Cliente (comprador o inquilino)</option>
                      <option value="owner">Propietario o vendedor (publica propiedades)</option>
                    </select>
                  </label>
                  <label className="form-label">Teléfono para tus anuncios (opcional)<input name="phone" type="tel" autoComplete="tel" className="form-input" placeholder="+54 9 387 ..." /></label>
                  <label className="form-label">Correo público de tus anuncios (opcional)<input name="publicEmail" type="email" autoComplete="email" className="form-input" placeholder="Visible cuando publiques una propiedad" /></label>
                </>
              )}
              <label className="form-label">Correo electrónico<input required name="email" type="email" autoComplete="email" className="form-input" placeholder="vos@correo.com" /></label>
              <label className="form-label">Contraseña<input required name="password" type="password" autoComplete={authMode === "login" ? "current-password" : "new-password"} minLength={8} className="form-input" placeholder="Mínimo 8 caracteres" /></label>
              {formError && <p role="alert" className="rounded-lg bg-[#fff4f3] p-3 text-[12px] text-[#9a3838]">{formError}</p>}
              <button type="submit" className="w-full rounded-xl bg-[#8B642A] px-4 py-3 text-[13px] font-bold text-white hover:bg-[#6C4D22]">{authMode === "signup" ? "Crear cuenta" : "Ingresar"}</button>
            </form>
          )}
          <p className="mt-5 text-center text-[12px] text-[#756d79]">
            {authMode === "signup" ? "¿Ya tenés cuenta?" : "¿Todavía no tenés cuenta?"}{" "}
            <button type="button" onClick={() => setAuthMode(authMode === "signup" ? "login" : "signup")} className="font-bold text-[#8B642A] underline underline-offset-2">{authMode === "signup" ? "Ingresá" : "Registrate"}</button>
          </p>
        </Modal>
      )}

      {selectedProperty && (
        <Modal title={selectedProperty.title} onClose={() => setSelectedProperty(null)} wide>
          <div className="grid gap-6 md:grid-cols-[1.05fr_.95fr]">
            <div>
              <div role="img" aria-label={`Fotografía de ${selectedProperty.title}`} className="property-photo h-[230px] rounded-2xl" style={{ backgroundImage: `url("${safeHttpsUrl(selectedProperty.image_url) ?? (selectedProperty.demo ? selectedProperty.image_url : "")}")` }} />
              <div className="mt-4 rounded-2xl border border-[#E4D6BA] bg-[#fbfaf8] p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div><p className="text-[11px] font-bold uppercase tracking-[1px] text-[#927ba1]">Plano de planta</p><p className="mt-1 text-[12px] text-[#756d79]">Distribución ilustrativa de los ambientes</p></div>
                  {selectedProperty.model_3d_url && safeHttpsUrl(selectedProperty.model_3d_url) && (
                    <a href={safeHttpsUrl(selectedProperty.model_3d_url) ?? "#"} target="_blank" rel="noopener noreferrer" className="rounded-full bg-[#8B642A] px-3 py-2 text-[11px] font-bold text-white no-underline">Abrir recorrido 3D ↗</a>
                  )}
                </div>
                {selectedProperty.floor_plan_url && (
                  <div role="img" aria-label="Plano de la propiedad" className="mt-3 h-[200px] rounded-xl bg-white bg-contain bg-center bg-no-repeat" style={{ backgroundImage: `url("${selectedProperty.demo && selectedProperty.floor_plan_url.startsWith("/") ? selectedProperty.floor_plan_url : safeHttpsUrl(selectedProperty.floor_plan_url) ?? ""}")` }} />
                )}
              </div>
              <div className="mt-4 rounded-2xl border border-[#E4D6BA] p-4">
                <p className="text-[11px] font-bold uppercase tracking-[1px] text-[#927ba1]">Ubicación</p>
                <p className="mt-1 text-[13px] font-semibold">{selectedProperty.address}, {selectedProperty.neighborhood}</p>
                <div className="map-preview mt-3 overflow-hidden rounded-xl">
                  <iframe
                    title={`Mapa de ${selectedProperty.neighborhood}, Salta`}
                    src={`https://www.openstreetmap.org/export/embed.html?bbox=${selectedProperty.longitude - 0.008}%2C${selectedProperty.latitude - 0.006}%2C${selectedProperty.longitude + 0.008}%2C${selectedProperty.latitude + 0.006}&layer=mapnik&marker=${selectedProperty.latitude}%2C${selectedProperty.longitude}`}
                    className="h-[180px] w-full border-0"
                    loading="lazy"
                    referrerPolicy="no-referrer"
                  />
                </div>
                <a href={`https://www.google.com/maps/search/?api=1&query=${selectedProperty.latitude},${selectedProperty.longitude}`} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-2 text-[12px] font-bold text-[#8B642A]">Abrir indicaciones <Icon name="arrow" size={14} /></a>
              </div>
            </div>
            <div>
              <div className="flex flex-wrap gap-2">
                <span className="rounded-full bg-[#F4F0E6] px-3 py-1.5 text-[10px] font-bold text-[#8B642A]">{selectedProperty.operation === "sale" ? "EN VENTA" : selectedProperty.property_type.toLocaleLowerCase("es-AR") === "salón de eventos" ? "POR EVENTO" : selectedProperty.property_type.toLocaleLowerCase("es-AR") === "casa eventual" ? "POR ESTADÍA" : "EN ALQUILER"}</span>
                {selectedProperty.demo && <span className="rounded-full bg-[#f4eee5] px-3 py-1.5 text-[10px] font-bold text-[#846542]">AVISO DE MUESTRA</span>}
              </div>
              <p className="mt-4 text-[27px] font-extrabold tracking-[-.8px] text-[#8B642A]">{formatPrice(selectedProperty.price, selectedProperty.currency)}{selectedProperty.operation === "rent" && <span className="ml-1 text-[13px] font-semibold text-[#887b8d]">{selectedProperty.property_type.toLocaleLowerCase("es-AR") === "salón de eventos" ? "/ evento" : selectedProperty.property_type.toLocaleLowerCase("es-AR") === "casa eventual" ? "/ estadía" : "/ mes"}</span>}</p>
              <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-[#f8f6f8] p-3 text-center text-[11px] font-semibold text-[#6e6572]">
                <span><Icon name="bed" size={16} /><br />{selectedProperty.bedrooms} dorm.</span>
                <span><Icon name="bath" size={16} /><br />{selectedProperty.bathrooms} baños</span>
                <span><Icon name="area" size={16} /><br />{selectedProperty.area} m²</span>
              </div>
              <p className="mt-4 text-[13px] leading-6 text-[#756d79]">{selectedProperty.description}</p>
              <div className="mt-5 rounded-2xl border border-[#E4D6BA] p-4">
                <div className="flex items-center justify-between gap-3">
                  <div><p className="text-[10px] font-bold uppercase tracking-[1px] text-[#927ba1]">Anunciante</p><p className="mt-1 text-[14px] font-bold">{selectedProperty.owner.full_name}</p></div>
                  <div className="text-right">
                    <p className="flex items-center justify-end gap-1 text-[13px] font-extrabold text-[#8B642A]"><Icon name="star" size={14} /> {selectedProperty.reviewCount ? selectedProperty.rating.toFixed(1) : "Nuevo"}</p>
                    <p className="mt-1 text-[10px] text-[#887b8d]">{selectedProperty.reviewCount} reseñas</p>
                  </div>
                </div>
                <p className="mt-3 text-[11px] leading-5 text-[#756d79]">La comunidad puede valorar a propietarios e inquilinos después de una consulta.</p>
              </div>
              <div className="mt-4 space-y-2">
                {selectedProperty.owner.phone && (
                  <a href={`https://wa.me/${selectedProperty.owner.phone.replace(/\D/g, "")}`} target="_blank" rel="noopener noreferrer" className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#287653] px-4 py-3 text-[13px] font-bold text-white no-underline hover:bg-[#1e6545]">Consultar por WhatsApp</a>
                )}
                {selectedProperty.owner.public_email && (
                  <a href={`mailto:${selectedProperty.owner.public_email}?subject=${encodeURIComponent(`Consulta: ${selectedProperty.title}`)}`} className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#E4D6BA] px-4 py-3 text-[13px] font-bold text-[#8B642A] no-underline hover:bg-[#F4F0E6]">Escribir al anunciante</a>
                )}
                {!selectedProperty.demo && profile?.role === "client" && (
                  <button type="button" onClick={() => { setFormError(""); setInquiryProperty(selectedProperty); }} className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#8B642A] px-4 py-3 text-[13px] font-bold text-white hover:bg-[#6C4D22]">Enviar una consulta</button>
                )}
                {!profile && <button type="button" onClick={() => showAuth("signup")} className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#8B642A] px-4 py-3 text-[13px] font-bold text-white hover:bg-[#6C4D22]">Creá una cuenta para consultar</button>}
                {selectedProperty.demo && <p className="rounded-lg bg-[#F6F0E3] px-3 py-2 text-center text-[10px] text-[#846542]">Contacto y reseñas ilustrativos de una publicación de muestra.</p>}
              </div>
            </div>
          </div>
        </Modal>
      )}

      {inquiryProperty && (
        <Modal title="Enviar consulta" onClose={() => setInquiryProperty(null)}>
          {!profile ? (
            <div className="rounded-xl bg-[#F4F0E6] p-4 text-[13px] leading-5 text-[#756d79]">Iniciá sesión como cliente para dejar una consulta y contactar al anunciante.</div>
          ) : (
            <form onSubmit={handleInquiry} className="space-y-3">
              <p className="text-[13px] leading-5 text-[#756d79]">Tu mensaje se compartirá con <strong>{inquiryProperty.owner.full_name}</strong> sobre “{inquiryProperty.title}”.</p>
              <label className="form-label">Mensaje<textarea required name="message" minLength={5} maxLength={2000} rows={4} className="form-input resize-y" placeholder="Hola, me interesa conocer más sobre esta propiedad…" /></label>
              {formError && <p role="alert" className="rounded-lg bg-[#fff4f3] p-3 text-[12px] text-[#9a3838]">{formError}</p>}
              <button type="submit" className="w-full rounded-xl bg-[#8B642A] px-4 py-3 text-[13px] font-bold text-white hover:bg-[#6C4D22]">Enviar consulta</button>
            </form>
          )}
        </Modal>
      )}

      {listingOpen && (
        <Modal title="Publicá tu propiedad" onClose={() => setListingOpen(false)} wide>
          <form onSubmit={handlePublish} className="grid gap-3 sm:grid-cols-2">
            <label className="form-label sm:col-span-2">Título<input required name="title" minLength={5} maxLength={100} className="form-input" placeholder="Ej. Casa luminosa en Tres Cerritos" /></label>
            <label className="form-label sm:col-span-2">Descripción<textarea required name="description" minLength={10} maxLength={2000} rows={3} className="form-input resize-y" placeholder="Contá qué hace especial a tu propiedad" /></label>
            <label className="form-label">Operación<select name="operation" className="form-input"><option value="rent">Alquiler</option><option value="sale">Venta</option></select></label>
            <label className="form-label">Tipo<select name="propertyType" className="form-input"><option>Casa</option><option>Departamento</option><option>PH</option><option>Terreno</option><option>Casa eventual</option><option>Salón de eventos</option></select></label>
            <label className="form-label">Precio<input required name="price" type="number" min="1" step="1" className="form-input" placeholder="520000" /></label>
            <label className="form-label">Moneda<select name="currency" className="form-input"><option>ARS</option><option>USD</option></select></label>
            <label className="form-label">Dormitorios<input required name="bedrooms" type="number" min="0" max="30" defaultValue="2" className="form-input" /></label>
            <label className="form-label">Baños<input required name="bathrooms" type="number" min="0" max="30" defaultValue="1" className="form-input" /></label>
            <label className="form-label">Superficie (m²)<input required name="area" type="number" min="1" step="0.1" className="form-input" /></label>
            <label className="form-label">Barrio<input required name="neighborhood" className="form-input" placeholder="Tres Cerritos" /></label>
            <label className="form-label sm:col-span-2">Dirección<input required name="address" className="form-input" placeholder="Calle y altura" /></label>
            <label className="form-label">Latitud<input required name="latitude" type="number" min="-90" max="90" step="any" defaultValue="-24.7821" className="form-input" /></label>
            <label className="form-label">Longitud<input required name="longitude" type="number" min="-180" max="180" step="any" defaultValue="-65.4232" className="form-input" /></label>
            <label className="form-label sm:col-span-2">URL HTTPS de la foto principal<input required name="imageUrl" type="url" pattern="https://.*" className="form-input" placeholder="https://..." /></label>
            <label className="form-label sm:col-span-2">URL HTTPS del plano 2D (opcional)<input name="planUrl" type="url" pattern="https://.*" className="form-input" placeholder="https://..." /></label>
            <label className="form-label sm:col-span-2">URL HTTPS del recorrido 3D (opcional)<input name="modelUrl" type="url" pattern="https://.*" className="form-input" placeholder="https://..." /></label>
            {formError && <p role="alert" className="rounded-lg bg-[#fff4f3] p-3 text-[12px] text-[#9a3838] sm:col-span-2">{formError}</p>}
            <button type="submit" className="rounded-xl bg-[#8B642A] px-4 py-3 text-[13px] font-bold text-white hover:bg-[#6C4D22] sm:col-span-2">Publicar propiedad</button>
          </form>
        </Modal>
      )}

      {accountOpen && profile && (
        <Modal title="Mi cuenta" onClose={() => setAccountOpen(false)} wide>
          <div className="flex flex-col justify-between gap-3 rounded-2xl bg-[#F4F0E6] p-4 sm:flex-row sm:items-center">
            <div><p className="text-[16px] font-bold">{profile.full_name}</p><p className="mt-1 text-[12px] text-[#756d79]">{profile.role === "owner" ? "Propietario o vendedor" : "Cliente (comprador o inquilino)"}</p></div>
            {profile.role === "owner" && <button type="button" onClick={() => { setAccountOpen(false); setFormError(""); setListingOpen(true); }} className="rounded-full bg-[#8B642A] px-4 py-2.5 text-[12px] font-bold text-white">+ Publicar propiedad</button>}
          </div>
          <h3 className="mt-6 text-[16px] font-bold">Consultas y puntuaciones</h3>
          <p className="mt-1 text-[12px] leading-5 text-[#756d79]">Las dos partes pueden dejar una reseña después de iniciar una conversación sobre una propiedad.</p>
          {inquiries.length ? (
            <div className="mt-4 max-h-[45vh] space-y-3 overflow-y-auto pr-1">
              {inquiries.map((item) => (
                <article key={item.inquiry.id} className="rounded-xl border border-[#E4D6BA] p-4">
                  <p className="text-[12px] font-semibold text-[#756d79]">{profile.role === "owner" ? "Consulta recibida" : "Tu consulta"} · {item.listing.title}</p>
                  <p className="mt-1 text-[13px] font-bold">Valorar a {item.target.full_name}</p>
                  <p className="mt-2 rounded-lg bg-[#fbfaf8] px-3 py-2 text-[12px] leading-5 text-[#756d79]">{item.inquiry.message}</p>
                  {item.reviewed ? <p className="mt-3 rounded-lg bg-[#f1f8f2] px-3 py-2 text-[11px] font-semibold text-[#42664a]">Ya compartiste tu puntuación. ¡Gracias!</p> : (
                    <form onSubmit={(event) => void handleReview(event, item)} className="mt-3 space-y-2">
                      <label className="form-label">Puntuación
                        <select required name="score" defaultValue="5" className="form-input">
                          <option value="5">5 — Excelente</option><option value="4">4 — Muy buena</option><option value="3">3 — Buena</option><option value="2">2 — Regular</option><option value="1">1 — Mala</option>
                        </select>
                      </label>
                      <label className="form-label">Tu experiencia<textarea required name="comment" minLength={5} maxLength={1000} rows={2} className="form-input resize-y" placeholder="Contá brevemente cómo fue la experiencia" /></label>
                      <button type="submit" className="rounded-lg bg-[#8B642A] px-4 py-2 text-[11px] font-bold text-white hover:bg-[#6C4D22]">Enviar reseña</button>
                    </form>
                  )}
                </article>
              ))}
            </div>
          ) : <p className="mt-4 rounded-xl border border-dashed border-[#C8B58F] p-5 text-center text-[12px] text-[#756d79]">Todavía no hay consultas vinculadas a tu cuenta.</p>}
          {formError && <p role="alert" className="mt-4 rounded-lg bg-[#fff4f3] p-3 text-[12px] text-[#9a3838]">{formError}</p>}
          <button type="button" onClick={() => void handleSignOut()} className="mt-5 rounded-lg border border-[#E4D6BA] px-4 py-2.5 text-[12px] font-bold text-[#8B642A] hover:bg-[#F4F0E6]">Cerrar sesión</button>
        </Modal>
      )}
    </div>
  );
}
