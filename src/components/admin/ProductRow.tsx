"use client";

import { useState } from "react";
import { Check, ChevronDown, ChevronUp, Pencil, Trash2, X } from "lucide-react";
import {
  deleteProduct,
  moveProduct,
  setProductFlags,
  updateProduct,
  type ProductInput,
} from "@/app/admin/actions";
import type { Perform } from "@/components/admin/AdminDashboard";
import { ImageField } from "@/components/admin/ImageField";
import { btnGhost, btnPrimary, field, iconBtn } from "@/components/admin/styles";
import type { AdminProduct } from "@/lib/types";
import { formatCurrency } from "@/utils/formatCurrency";

type ProductRowProps = {
  product: AdminProduct;
  isFirst: boolean;
  isLast: boolean;
  disabled: boolean;
  perform: Perform;
};

export function ProductRow({ product, isFirst, isLast, disabled, perform }: ProductRowProps) {
  const [editing, setEditing] = useState(false);

  return (
    <li className="rounded-xl border border-line bg-ink p-3">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <p className="font-semibold leading-snug">
            {product.name}
            {!product.isAvailable && <span className="ml-2 text-xs text-amber-300">(oculto)</span>}
          </p>
          <p className="text-sm text-muted">
            {formatCurrency(product.price)}
            {product.isPromo && " · Promo"}
            {product.includesDrink && ` · ${product.drinkLabel || "Incluye bebida disponible"}`}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            className={iconBtn}
            disabled={disabled || isFirst}
            aria-label="Subir producto"
            onClick={() => perform(() => moveProduct(product.id, product.subcategoryId, "up"))}
          >
            <ChevronUp className="size-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            className={iconBtn}
            disabled={disabled || isLast}
            aria-label="Bajar producto"
            onClick={() => perform(() => moveProduct(product.id, product.subcategoryId, "down"))}
          >
            <ChevronDown className="size-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            className={iconBtn}
            aria-label={editing ? "Cerrar edición" : "Editar producto"}
            aria-expanded={editing}
            onClick={() => setEditing((value) => !value)}
          >
            <Pencil className="size-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            className={iconBtn}
            disabled={disabled}
            aria-label="Borrar producto"
            onClick={() => {
              if (confirm(`¿Borrar "${product.name}"?`)) perform(() => deleteProduct(product.id));
            }}
          >
            <Trash2 className="size-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        <Toggle
          active={product.isAvailable}
          disabled={disabled}
          label={product.isAvailable ? "Visible en el menú" : "Oculto en el menú"}
          onToggle={() => perform(() => setProductFlags(product.id, { isAvailable: !product.isAvailable }))}
        />
        <Toggle
          active={!product.isAgotado}
          disabled={disabled}
          label={product.isAgotado ? "Agotado" : "Disponible"}
          inactiveClass="border-amber-700 bg-amber-950/40 text-amber-200"
          onToggle={() => perform(() => setProductFlags(product.id, { isAgotado: !product.isAgotado }))}
        />
      </div>

      {editing && (
        <div className="mt-4 space-y-4 border-t border-line pt-4">
          <ImageField productId={product.id} imageUrl={product.imageUrl} disabled={disabled} perform={perform} />
          <ProductForm
            initial={{
              name: product.name,
              description: product.description ?? "",
              price: product.price,
              includesDrink: product.includesDrink,
              drinkLabel: product.drinkLabel ?? "",
              isPromo: product.isPromo,
            }}
            submitLabel="Guardar producto"
            disabled={disabled}
            onSubmit={(input) => {
              perform(() => updateProduct(product.id, input));
              setEditing(false);
            }}
          />
        </div>
      )}
    </li>
  );
}

function Toggle({
  active,
  disabled,
  label,
  activeClass = "border-brand/40 bg-brand-soft text-brand-text",
  inactiveClass = "border-line bg-surface-2 text-muted hover:text-white",
  onToggle,
}: {
  active: boolean;
  disabled: boolean;
  label: string;
  activeClass?: string;
  inactiveClass?: string;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      disabled={disabled}
      onClick={onToggle}
      className={`flex h-9 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition-colors disabled:opacity-50 ${
        active ? activeClass : inactiveClass
      }`}
    >
      {active ? (
        <Check className="size-3.5 shrink-0" aria-hidden="true" />
      ) : (
        <X className="size-3.5 shrink-0 opacity-50" aria-hidden="true" />
      )}
      {label}
    </button>
  );
}

export function ProductForm({
  initial,
  submitLabel,
  disabled,
  onSubmit,
  onCancel,
}: {
  initial?: { name: string; description: string; price: number; includesDrink: boolean; drinkLabel: string; isPromo: boolean };
  submitLabel: string;
  disabled: boolean;
  onSubmit: (input: ProductInput) => void;
  onCancel?: () => void;
}) {
  const [name, setName] = useState(initial?.name ?? "");
  const [price, setPrice] = useState(initial ? String(initial.price) : "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [includesDrink, setIncludesDrink] = useState(initial?.includesDrink ?? false);
  const [drinkLabel, setDrinkLabel] = useState(initial?.drinkLabel ?? "");
  const [isPromo, setIsPromo] = useState(initial?.isPromo ?? false);

  return (
    <form
      className="grid gap-3 sm:grid-cols-2"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit({
          name,
          description,
          price: Number(price),
          includesDrink,
          drinkLabel,
          isPromo,
        });
        if (!initial) {
          setName("");
          setPrice("");
          setDescription("");
          setIncludesDrink(false);
          setDrinkLabel("");
          setIsPromo(false);
        }
      }}
    >
      <label className="block space-y-1 sm:col-span-2">
        <span className="text-xs font-medium text-muted">Nombre</span>
        <input required maxLength={120} className={field} value={name} onChange={(e) => setName(e.target.value)} />
      </label>
      <label className="block space-y-1">
        <span className="text-xs font-medium text-muted">Precio (ARS)</span>
        <input
          required
          type="number"
          inputMode="numeric"
          min={0}
          step={1}
          className={field}
          value={price}
          onChange={(e) => setPrice(e.target.value)}
        />
      </label>
      <label className="block space-y-1">
        <span className="text-xs font-medium text-muted">Descripción (opcional)</span>
        <input maxLength={300} className={field} value={description} onChange={(e) => setDescription(e.target.value)} />
      </label>

      <div className="flex flex-wrap gap-4 sm:col-span-2">
        <label className="flex h-11 items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={isPromo}
            onChange={(e) => setIsPromo(e.target.checked)}
            className="size-5 accent-[#22c55e]"
          />
          Es promo
        </label>
        <label className="flex h-11 items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={includesDrink}
            onChange={(e) => setIncludesDrink(e.target.checked)}
            className="size-5 accent-[#22c55e]"
          />
          Incluye bebida
        </label>
      </div>

      {includesDrink && (
        <label className="block space-y-1 sm:col-span-2">
          <span className="text-xs font-medium text-muted">Texto de la bebida (vacío = “Incluye bebida disponible”)</span>
          <input
            maxLength={120}
            placeholder="Ej: Incluye Secco de 500ml de regalo"
            className={field}
            value={drinkLabel}
            onChange={(e) => setDrinkLabel(e.target.value)}
          />
        </label>
      )}

      <div className="flex gap-2 sm:col-span-2">
        <button type="submit" disabled={disabled} className={btnPrimary}>
          {submitLabel}
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel} className={btnGhost}>
            Cancelar
          </button>
        )}
      </div>
    </form>
  );
}
