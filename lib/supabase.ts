import { createClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";
import { resolveSupabaseConfig } from "./supabase-config";

// Cada variable debe leerse de forma literal para que Next.js la incruste en el build estatico.
// La clave "publishable" es la actual de Supabase; ANON_KEY sigue funcionando por compatibilidad.
const config = resolveSupabaseConfig({
  url: process.env.NEXT_PUBLIC_SUPABASE_URL,
  publishableKey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  anonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
});

export const isSupabaseConfigured = config.configured;

// Texto accionable cuando faltan o son invalidas las variables (null si todo esta bien).
// Solo nombra variables; nunca incluye valores.
export const supabaseConfigProblem: string | null = config.configured ? null : config.message;

export const supabase = config.configured
  ? createClient<Database>(config.url, config.key, {
      auth: {
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: true,
      },
    })
  : null;
