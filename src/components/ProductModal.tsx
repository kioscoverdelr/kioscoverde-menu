"use client";

import Image from "next/image";
import { useState } from "react";
import { Gift, Minus, Plus, UtensilsCrossed } from "lucide-react";
import { BottomSheet } from "@/components/BottomSheet";
import { useToast } from "@/components/Toast";
import { useCart, MAX_NOTE_LENGTH, MAX_QUANTITY } from "@/context/CartContext";
import type { MenuProduct } from "@/lib/types";
import { drinkText } from "@/utils/drink";
import { formatCurrency } from "@/utils/formatCurrency";
import { haptic } from "@/utils/haptic";

type ProductModalProps = {
  product: MenuProduct;
  onClose: () => void;
};

// Se monta con key={product.id} desde el padre: el estado arranca limpio por producto.
export function ProductModal({ product, onClose }: ProductModalProps) {
  const cart = useCart();
  const toast = useToast();
  const [quantity, setQuantity] = useState(1);
  const [note, setNote] = useState("");
  const drink = drinkText(product);

  function add() {
    cart.addLine(product.id, quantity, note);
    haptic();
    toast.show("Agregado al pedido");
    onClose();
  }

  return (
    <BottomSheet title={product.name} onClose={onClose}>
      <div className="space-y-4 p-5">
        <div className="relative aspect-[16/9] overflow-hidden rounded-2xl bg-surface-2">
          {product.imageUrl ? (
            <Image
              src={product.imageUrl}
              alt={product.name}
              fill
              sizes="(min-width: 640px) 512px, 100vw"
              className="object-cover"
            />
          ) : (
            <div className="flex size-full items-center justify-center text-muted">
              <UtensilsCrossed className="size-12" aria-hidden="true" />
            </div>
          )}
        </div>

        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 space-y-1.5">
            {product.description && <p className="text-sm text-muted">{product.description}</p>}
            {drink && (
              <p className="flex items-start gap-1.5 text-sm font-medium text-brand-text">
                <Gift className="mt-px size-4 shrink-0" aria-hidden="true" />
                <span>{drink}</span>
              </p>
            )}
          </div>
          <p className="shrink-0 text-lg font-bold">{formatCurrency(product.price)}</p>
        </div>

        <div>
          <label htmlFor="product-note" className="mb-1.5 block text-sm font-medium">
            Nota para cocina <span className="text-muted">(opcional)</span>
          </label>
          <textarea
            id="product-note"
            value={note}
            maxLength={MAX_NOTE_LENGTH}
            onChange={(event) => setNote(event.target.value)}
            rows={2}
            placeholder="Ej: sin mayonesa"
            className="w-full resize-none rounded-xl border border-line bg-ink px-3.5 py-3 text-base outline-none placeholder:text-zinc-600 focus:border-brand"
          />
        </div>

        <div className="flex items-center justify-between gap-4 pb-1">
          <div className="flex items-center gap-2 rounded-full border border-line bg-surface-2 p-1">
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              aria-label="Quitar uno"
              disabled={quantity <= 1}
              className="flex size-11 items-center justify-center rounded-full hover:bg-line disabled:opacity-40"
            >
              <Minus className="size-4" aria-hidden="true" />
            </button>
            <span className="w-8 text-center text-lg font-bold tabular-nums">{quantity}</span>
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.min(MAX_QUANTITY, q + 1))}
              aria-label="Agregar uno"
              disabled={quantity >= MAX_QUANTITY}
              className="flex size-11 items-center justify-center rounded-full hover:bg-line disabled:opacity-40"
            >
              <Plus className="size-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={add}
          className="flex h-14 w-full items-center justify-center rounded-2xl bg-brand text-base font-bold text-ink transition-colors hover:bg-brand-hover"
        >
          Agregar · {formatCurrency(product.price * quantity)}
        </button>
      </div>
    </BottomSheet>
  );
}
