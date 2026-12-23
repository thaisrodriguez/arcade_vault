import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";

/**
 * Cliente de Supabase sin sesión ni cookies, solo para leer datos públicos (RLS con
 * `select` abierto a `anon`). Es el único que puede usarse dentro de una función con
 * `"use cache"` y en `generateStaticParams`, porque no lee `cookies()`.
 * Para lecturas que dependen de la sesión, usa `server.ts`.
 */
export function createClient() {
  return createSupabaseClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}
