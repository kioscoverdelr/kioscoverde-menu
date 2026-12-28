"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useState, useTransition } from "react";
import { saveSettings, type ActionResult, type SettingsInput } from "@/app/admin/actions";
import { CatalogEditor } from "@/components/admin/CatalogEditor";
import { OrdersToday } from "@/components/admin/OrdersToday";
import { SettingsForm } from "@/components/admin/SettingsForm";
import { SignOutButton } from "@/components/admin/SignOutButton";
import { btnGhost } from "@/components/admin/styles";
import type { AdminData } from "@/lib/admin-data";

export type Perform = (action: () => Promise<ActionResult>) => void;

export function AdminDashboard({ data }: { data: AdminData }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  // Ejecuta una acción del servidor, muestra el error si falla y si sale bien
  // vuelve a leer los datos para que el panel quede al día.
  const perform = useCallback<Perform>(
    (action) => {
      startTransition(async () => {
        const result = await action();
        if (result.ok) {
          setError(null);
          router.refresh();
        } else {
          setError(result.error);
        }
      });
    },
    [router],
  );

  return (
    <div className="mx-auto max-w-3xl space-y-8 px-4 pb-24 pt-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm text-muted">Panel de administración</p>
          <h1 className="text-2xl font-extrabold tracking-tight">{data.settings.storeName}</h1>
        </div>
        <div className="flex gap-2">
          <Link href="/" className={btnGhost}>
            Ver menú
          </Link>
          <SignOutButton />
        </div>
      </header>

      {error && (
        <div
          role="alert"
          className="flex items-start justify-between gap-3 rounded-xl border border-red-900 bg-red-950/40 px-4 py-3 text-sm text-red-300"
        >
          <p>{error}</p>
          <button type="button" onClick={() => setError(null)} className="shrink-0 underline">
            Cerrar
          </button>
        </div>
      )}

      <OrdersToday day={data.day} orders={data.orders} />

      <SettingsForm
        settings={data.settings}
        disabled={isPending}
        onSave={(input: SettingsInput) => perform(() => saveSettings(input))}
      />

      <CatalogEditor categories={data.categories} disabled={isPending} perform={perform} />
    </div>
  );
}
