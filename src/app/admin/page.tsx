import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { AdminDashboard } from "@/components/admin/AdminDashboard";
import { SignOutButton } from "@/components/admin/SignOutButton";
import { card } from "@/components/admin/styles";
import { loadAdminData } from "@/lib/admin-data";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export default function AdminPage() {
  return (
    <Suspense fallback={<p className="p-6 text-sm text-muted">Cargando panel…</p>}>
      <AdminContent />
    </Suspense>
  );
}

async function AdminContent() {
  // El panel depende de la sesión y de la hora del día de negocio: se renderiza por pedido.
  await connection();

  if (!isSupabaseConfigured()) redirect("/admin/login");

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/admin/login");

  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (isAdmin !== true) {
    return (
      <div className="mx-auto mt-10 max-w-sm space-y-4 px-4">
        <div className={card}>
          <h1 className="text-lg font-bold">Sin permisos de administrador</h1>
          <p className="mt-2 text-sm text-muted">
            La cuenta {user.email} no está habilitada para editar el menú. Pedile al dueño que la agregue a la tabla
            <code className="mx-1 rounded bg-surface-2 px-1">admins</code>.
          </p>
        </div>
        <SignOutButton />
      </div>
    );
  }

  const data = await loadAdminData();
  return <AdminDashboard data={data} />;
}
