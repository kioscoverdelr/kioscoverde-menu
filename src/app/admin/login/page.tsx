import { LoginForm } from "@/components/admin/LoginForm";
import { card } from "@/components/admin/styles";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export default function LoginPage() {
  if (!isSupabaseConfigured()) {
    return (
      <div className="mx-auto mt-10 max-w-sm px-4">
        <div className={card}>
          <h1 className="text-lg font-bold">Falta configurar Supabase</h1>
          <p className="mt-2 text-sm text-muted">
            Cargá <code>NEXT_PUBLIC_SUPABASE_URL</code> y <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> en
            <code> .env.local</code> (ver README) y volvé a intentar.
          </p>
        </div>
      </div>
    );
  }
  return <LoginForm />;
}
