import { createClient } from "@/lib/supabase/server";

export class AdminAuthError extends Error {
  constructor() {
    super("No autorizado");
  }
}

/** Devuelve el cliente de Supabase con la sesión del admin, o lanza AdminAuthError. */
export async function requireAdmin() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new AdminAuthError();

  const { data, error } = await supabase.rpc("is_admin");
  if (error || data !== true) throw new AdminAuthError();

  return supabase;
}
