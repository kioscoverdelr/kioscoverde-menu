import { createClient } from "@supabase/supabase-js";
import { isServiceRoleConfigured, supabaseUrl } from "@/lib/supabase/env";

export function createServiceClient() {
  if (!isServiceRoleConfigured()) return null;
  return createClient(supabaseUrl(), process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
