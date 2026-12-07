import { useSyncExternalStore } from "react";

// Favoritos guardados en el navegador (localStorage). No requieren cuenta ni Supabase.
// Si el almacenamiento no está disponible (modo privado, datos bloqueados), la lista
// se mantiene en memoria mientras la pestaña esté abierta.

const STORAGE_KEY = "viventa:favorites";
const MAX_FAVORITES = 200;
const emptyIds: string[] = [];

const listeners = new Set<() => void>();
let cachedRaw: string | null | undefined;
let cachedIds: string[] = emptyIds;
let storageUnavailable = false;

function parseIds(raw: string | null): string[] {
  if (!raw) return emptyIds;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return emptyIds;
    return parsed.filter((value): value is string => typeof value === "string").slice(0, MAX_FAVORITES);
  } catch {
    return emptyIds;
  }
}

// useSyncExternalStore exige devolver la misma referencia mientras nada cambie.
function readSnapshot(): string[] {
  if (storageUnavailable) return cachedIds;
  let raw: string | null;
  try {
    raw = window.localStorage.getItem(STORAGE_KEY);
  } catch {
    storageUnavailable = true;
    return cachedIds;
  }
  if (raw === cachedRaw) return cachedIds;
  cachedRaw = raw;
  cachedIds = parseIds(raw);
  return cachedIds;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === STORAGE_KEY) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function toggleFavorite(id: string) {
  const current = readSnapshot();
  const next = current.includes(id)
    ? current.filter((value) => value !== id)
    : [id, ...current].slice(0, MAX_FAVORITES);
  const raw = JSON.stringify(next);
  try {
    window.localStorage.setItem(STORAGE_KEY, raw);
    cachedRaw = raw;
  } catch {
    storageUnavailable = true;
  }
  cachedIds = next;
  listeners.forEach((listener) => listener());
}

export function useFavoriteIds(): string[] {
  return useSyncExternalStore(subscribe, readSnapshot, () => emptyIds);
}
