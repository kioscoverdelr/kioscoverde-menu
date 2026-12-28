"use client";

import { useEffect, useState } from "react";
import { Share2 } from "lucide-react";
import { useToast } from "@/components/Toast";
import { copyToClipboard } from "@/utils/clipboard";
import { isKitchenOpen, minutesInTimeZone, STORE_TIME_ZONE } from "@/utils/hours";

type HeaderProps = {
  storeName: string;
  openingTime: string;
  closingTime: string;
};

export function Header({ storeName, openingTime, closingTime }: HeaderProps) {
  const toast = useToast();
  // null hasta montar en el cliente: evita diferencias de hidratación por la hora.
  const [open, setOpen] = useState<boolean | null>(null);

  useEffect(() => {
    const update = () => {
      const now = minutesInTimeZone(new Date(), STORE_TIME_ZONE);
      setOpen(isKitchenOpen(now, openingTime, closingTime));
    };
    update();
    const id = setInterval(update, 60_000);
    return () => clearInterval(id);
  }, [openingTime, closingTime]);

  async function share() {
    const url = window.location.origin;
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title: storeName, text: `Armá tu pedido en ${storeName}`, url });
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
      }
    }
    const copied = await copyToClipboard(url);
    toast.show(copied ? "Link copiado" : url);
  }

  return (
    <>
      <header className="flex items-center justify-between gap-3 px-4 pb-3 pt-5">
        <div className="min-w-0">
          <h1 className="truncate text-2xl font-extrabold tracking-tight">
            <span className="text-brand">{storeName.split(" ")[0]}</span>{" "}
            {storeName.split(" ").slice(1).join(" ")}
          </h1>
          <p className="mt-0.5 flex items-center gap-1.5 text-sm text-muted">
            <span
              aria-hidden="true"
              className={`inline-block size-2 rounded-full ${open ? "bg-brand" : "bg-zinc-600"}`}
            />
            {open === null
              ? `Cocina de ${openingTime} a ${closingTime} hs`
              : open
                ? `Abierto · cocina hasta ${closingTime} hs`
                : `Cocina de ${openingTime} a ${closingTime} hs`}
          </p>
        </div>
        <button
          type="button"
          onClick={share}
          aria-label="Compartir el menú"
          className="flex size-11 shrink-0 items-center justify-center rounded-full border border-line bg-surface transition-colors hover:bg-surface-2"
        >
          <Share2 className="size-5" aria-hidden="true" />
        </button>
      </header>

      {open === false && (
        <p className="mx-4 mb-3 rounded-xl border border-line bg-surface px-4 py-2.5 text-sm text-muted">
          Se atiende en cocina aprox. de {openingTime} a {closingTime} hs — podés ir armando tu pedido.
        </p>
      )}
    </>
  );
}
