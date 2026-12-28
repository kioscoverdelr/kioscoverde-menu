"use client";

import { ShoppingBag } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { formatCurrency } from "@/utils/formatCurrency";

export function StickyCartBar() {
  const cart = useCart();
  if (!cart.ready || cart.items.length === 0 || cart.drawerOpen) return null;

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 px-4 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] pt-3">
      <button
        type="button"
        onClick={() => cart.setDrawerOpen(true)}
        className="mx-auto flex h-14 w-full max-w-lg items-center justify-between gap-3 rounded-2xl bg-brand px-5 text-ink shadow-[0_10px_30px_rgba(34,197,94,0.25)] transition-colors hover:bg-brand-hover"
      >
        <span className="flex items-center gap-2 text-sm font-semibold">
          <ShoppingBag className="size-5" aria-hidden="true" />
          {cart.availableCount > 0
            ? `${cart.availableCount} ${cart.availableCount === 1 ? "ítem" : "ítems"}`
            : "Revisá tu pedido"}
        </span>
        {cart.availableCount > 0 && (
          <span className="text-base font-bold tabular-nums">{formatCurrency(cart.total)}</span>
        )}
        <span className="rounded-full bg-ink px-3 py-1.5 text-sm font-bold text-brand-text">
          Ver pedido
        </span>
      </button>
    </div>
  );
}
