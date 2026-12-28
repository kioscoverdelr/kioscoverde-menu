"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { BottomSheet } from "@/components/BottomSheet";
import { MAX_NAME_LENGTH } from "@/context/CartContext";

type NameDialogProps = {
  initialName: string;
  submitting: boolean;
  error: string | null;
  onCancel: () => void;
  onConfirm: (name: string, website: string) => void;
};

// Se monta solo cuando está abierto: el nombre inicial sale del carrito sin efectos.
export function NameDialog({ initialName, submitting, error, onCancel, onConfirm }: NameDialogProps) {
  const [name, setName] = useState(initialName);
  const [website, setWebsite] = useState("");

  return (
    <BottomSheet title="Tu nombre" onClose={onCancel} stacked>
      <form
        className="space-y-4 p-5"
        onSubmit={(event) => {
          event.preventDefault();
          if (!submitting) onConfirm(name, website);
        }}
      >
        <p className="text-sm text-muted">Ingresá tu nombre para asignárselo a este pedido.</p>

        <div>
          <label htmlFor="customer-name" className="mb-1.5 block text-sm font-medium">
            Nombre
          </label>
          <input
            id="customer-name"
            value={name}
            maxLength={MAX_NAME_LENGTH}
            onChange={(event) => setName(event.target.value)}
            autoComplete="given-name"
            placeholder="Ej: Juan Pérez"
            className="h-12 w-full rounded-xl border border-line bg-ink px-3.5 text-base outline-none placeholder:text-zinc-600 focus:border-brand"
          />
          <p className="mt-1.5 text-xs text-muted">Si lo dejás vacío, figurará como “Sin nombre”.</p>
        </div>

        {/* Campo trampa oculto para bots. */}
        <input
          type="text"
          name="website"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
          value={website}
          onChange={(event) => setWebsite(event.target.value)}
          className="absolute -left-[9999px] h-0 w-0 opacity-0"
        />

        {error && (
          <p role="alert" className="rounded-xl border border-red-900 bg-red-950/40 px-4 py-3 text-sm text-red-300">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-brand text-base font-bold text-ink transition-colors hover:bg-brand-hover disabled:opacity-60"
        >
          {submitting && <Loader2 className="size-5 animate-spin" aria-hidden="true" />}
          {submitting ? "Enviando…" : "Confirmar y abrir WhatsApp"}
        </button>
      </form>
    </BottomSheet>
  );
}
