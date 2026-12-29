"use client";

import Image from "next/image";
import { Gift, Minus, Plus, UtensilsCrossed } from "lucide-react";
import type { MenuProduct } from "@/lib/types";
import { drinkText } from "@/utils/drink";
import { formatCurrency } from "@/utils/formatCurrency";

type ProductCardProps = {
  product: MenuProduct;
  quantity: number;
  onOpen: (product: MenuProduct) => void;
  onAdjust: (product: MenuProduct, delta: number) => void;
};

export function ProductCard({ product, quantity, onOpen, onAdjust }: ProductCardProps) {
  const soldOut = product.isAgotado;
  const drink = drinkText(product);

  return (
    <article
      className={`flex gap-3 rounded-2xl border border-line bg-surface p-3 ${soldOut ? "opacity-60" : ""}`}
    >
      <button
        type="button"
        onClick={() => onOpen(product)}
        aria-label={`Ver detalle de ${product.name}`}
        className="flex min-w-0 flex-1 items-start gap-3 text-left"
      >
        <div className="relative size-20 shrink-0 overflow-hidden rounded-xl bg-surface-2">
          {product.imageUrl ? (
            <Image
              src={product.imageUrl}
              alt=""
              fill
              sizes="80px"
              className={`object-cover ${soldOut ? "grayscale" : ""}`}
            />
          ) : (
            <div className="flex size-full items-center justify-center text-muted">
              <UtensilsCrossed className="size-7" aria-hidden="true" />
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <h3 className="text-base font-bold leading-snug tracking-tight">{product.name}</h3>
          </div>

          {product.description && (
            <p className="mt-0.5 line-clamp-2 text-sm text-muted">{product.description}</p>
          )}

          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            {product.isPromo && (
              <span className="rounded-full bg-brand-soft px-2 py-0.5 text-xs font-semibold text-brand-text">
                Promo
              </span>
            )}
            {soldOut && (
              <span className="rounded-full bg-line px-2 py-0.5 text-xs font-semibold text-muted">
                Agotado
              </span>
            )}
          </div>

          {drink && (
            <p className="mt-1.5 flex items-start gap-1.5 text-xs font-medium text-brand-text">
              <Gift className="mt-px size-3.5 shrink-0" aria-hidden="true" />
              <span>{drink}</span>
            </p>
          )}

          <p className="mt-1.5 font-bold">{formatCurrency(product.price)}</p>
        </div>
      </button>

      {!soldOut && (
        <div className="flex shrink-0 flex-col items-center justify-center gap-1 self-center">
          {quantity > 0 ? (
            <div className="flex items-center gap-1 rounded-full border border-line bg-surface-2 p-1">
              <button
                type="button"
                onClick={() => onAdjust(product, -1)}
                aria-label={`Quitar uno de ${product.name}`}
                className="flex size-9 items-center justify-center rounded-full hover:bg-line"
              >
                <Minus className="size-4" aria-hidden="true" />
              </button>
              <span className="w-5 text-center text-sm font-bold tabular-nums" aria-live="polite">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => onAdjust(product, 1)}
                aria-label={`Agregar uno de ${product.name}`}
                className="flex size-9 items-center justify-center rounded-full bg-brand text-ink hover:bg-brand-hover"
              >
                <Plus className="size-4" aria-hidden="true" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onAdjust(product, 1)}
              aria-label={`Agregar ${product.name}`}
              className="flex size-11 items-center justify-center rounded-full bg-brand text-ink transition-colors hover:bg-brand-hover"
            >
              <Plus className="size-5" aria-hidden="true" />
            </button>
          )}
        </div>
      )}
    </article>
  );
}
