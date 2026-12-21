// Resolucion de la configuracion publica de Supabase para el navegador.
//
// Next.js solo reemplaza `process.env.NEXT_PUBLIC_*` cuando se escribe cada
// variable de forma literal, por eso lib/supabase.ts lee las variables una por
// una y esta funcion (pura, sin acceso a process.env) valida los valores.

export const URL_VARIABLE = "NEXT_PUBLIC_SUPABASE_URL";
export const KEY_VARIABLES = "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY o NEXT_PUBLIC_SUPABASE_ANON_KEY";

export type SupabaseConfigInput = {
  url?: string;
  publishableKey?: string;
  anonKey?: string;
};

export type SupabaseConfig =
  | { configured: true; url: string; key: string }
  | { configured: false; reason: "missing" | "invalid_url" | "secret_key"; missing: string[]; message: string };

function clean(value: string | undefined): string {
  return (value ?? "").trim();
}

// Una clave con rol service_role (JWT) o con prefijo sb_secret_ jamas debe llegar al navegador.
export function isSecretKey(key: string): boolean {
  if (key.startsWith("sb_secret_")) return true;
  const parts = key.split(".");
  if (parts.length !== 3) return false;
  try {
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
    const payload = JSON.parse(atob(padded)) as { role?: unknown };
    return payload.role === "service_role";
  } catch {
    return false;
  }
}

function isAcceptableUrl(value: string): boolean {
  try {
    const url = new URL(value);
    const local = url.hostname === "localhost" || url.hostname === "127.0.0.1";
    return url.protocol === "https:" || (url.protocol === "http:" && local);
  } catch {
    return false;
  }
}

export function resolveSupabaseConfig(input: SupabaseConfigInput): SupabaseConfig {
  const url = clean(input.url);
  const key = clean(input.publishableKey) || clean(input.anonKey);

  const missing: string[] = [];
  if (!url) missing.push(URL_VARIABLE);
  if (!key) missing.push(KEY_VARIABLES);
  if (missing.length > 0) {
    return {
      configured: false,
      reason: "missing",
      missing,
      message: `Las cuentas no están activas en este entorno: falta configurar ${missing.join(" y ")} en el build del sitio.`,
    };
  }

  if (!isAcceptableUrl(url)) {
    return {
      configured: false,
      reason: "invalid_url",
      missing: [],
      message: `${URL_VARIABLE} no es una URL https válida.`,
    };
  }

  if (isSecretKey(key)) {
    return {
      configured: false,
      reason: "secret_key",
      missing: [],
      message: "Se detectó una clave secreta (service_role) en la configuración pública. Se bloqueó por seguridad: usá la clave publishable/anon.",
    };
  }

  return { configured: true, url, key };
}
