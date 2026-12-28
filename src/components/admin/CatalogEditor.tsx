"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp, Eye, EyeOff, Plus, Trash2 } from "lucide-react";
import {
  createCategory,
  createProduct,
  createSubcategory,
  deleteCategory,
  deleteSubcategory,
  moveCategory,
  moveSubcategory,
  renameCategory,
  setCategoryActive,
  setSubcategoryActive,
  updateSubcategory,
} from "@/app/admin/actions";
import type { Perform } from "@/components/admin/AdminDashboard";
import { ProductForm, ProductRow } from "@/components/admin/ProductRow";
import { btnGhost, btnPrimary, card, field, iconBtn } from "@/components/admin/styles";
import type { AdminCategory, AdminSubcategory } from "@/lib/types";

type CatalogEditorProps = {
  categories: AdminCategory[];
  disabled: boolean;
  perform: Perform;
};

export function CatalogEditor({ categories, disabled, perform }: CatalogEditorProps) {
  const [newCategory, setNewCategory] = useState("");

  return (
    <section aria-labelledby="catalog-title" className="space-y-4">
      <div>
        <h2 id="catalog-title" className="text-lg font-bold">
          Menú
        </h2>
        <p className="text-sm text-muted">Los cambios se ven en el menú público al guardar.</p>
      </div>

      <form
        className="flex gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          const name = newCategory.trim();
          if (!name) return;
          perform(() => createCategory(name));
          setNewCategory("");
        }}
      >
        <label className="sr-only" htmlFor="new-category">
          Nueva categoría
        </label>
        <input
          id="new-category"
          className={field}
          placeholder="Nueva categoría (ej: Bebidas)"
          maxLength={60}
          value={newCategory}
          onChange={(event) => setNewCategory(event.target.value)}
        />
        <button type="submit" disabled={disabled} className={btnPrimary}>
          <Plus className="size-4" aria-hidden="true" />
          Agregar
        </button>
      </form>

      {categories.length === 0 && <p className="text-sm text-muted">Todavía no hay categorías.</p>}

      {categories.map((category, index) => (
        <CategoryBlock
          key={category.id}
          category={category}
          isFirst={index === 0}
          isLast={index === categories.length - 1}
          disabled={disabled}
          perform={perform}
        />
      ))}
    </section>
  );
}

function CategoryBlock({
  category,
  isFirst,
  isLast,
  disabled,
  perform,
}: {
  category: AdminCategory;
  isFirst: boolean;
  isLast: boolean;
  disabled: boolean;
  perform: Perform;
}) {
  const [name, setName] = useState(category.name);
  const [newSubName, setNewSubName] = useState("");
  const [newSubNote, setNewSubNote] = useState("");
  const dirty = name.trim() !== "" && name.trim() !== category.name;

  return (
    <article className={`${card} space-y-4`}>
      <div className="flex flex-wrap items-center gap-2">
        <input
          className={`${field} min-w-0 flex-1 text-lg font-bold`}
          value={name}
          maxLength={60}
          aria-label="Nombre de la categoría"
          onChange={(event) => setName(event.target.value)}
        />
        {dirty && (
          <button
            type="button"
            disabled={disabled}
            className={btnPrimary}
            onClick={() => perform(() => renameCategory(category.id, name.trim()))}
          >
            Guardar
          </button>
        )}
        <IconActions
          disabled={disabled}
          isFirst={isFirst}
          isLast={isLast}
          label="categoría"
          active={category.isActive}
          onUp={() => perform(() => moveCategory(category.id, "up"))}
          onDown={() => perform(() => moveCategory(category.id, "down"))}
          onToggle={() => perform(() => setCategoryActive(category.id, !category.isActive))}
          onDelete={() => {
            if (confirm(`¿Borrar la categoría "${category.name}" y todos sus productos?`)) {
              perform(() => deleteCategory(category.id));
            }
          }}
        />
      </div>
      {!category.isActive && (
        <p className="text-xs text-amber-300">Oculta: no aparece en el menú público.</p>
      )}

      <div className="space-y-4 sm:pl-4">
        {category.subcategories.map((subcategory, index) => (
          <SubcategoryBlock
            key={subcategory.id}
            subcategory={subcategory}
            categoryId={category.id}
            isFirst={index === 0}
            isLast={index === category.subcategories.length - 1}
            disabled={disabled}
            perform={perform}
          />
        ))}

        <form
          className="space-y-2 rounded-xl border border-dashed border-line p-3"
          onSubmit={(event) => {
            event.preventDefault();
            const subName = newSubName.trim();
            if (!subName) return;
            perform(() => createSubcategory(category.id, subName, newSubNote));
            setNewSubName("");
            setNewSubNote("");
          }}
        >
          <p className="text-xs font-semibold uppercase tracking-wider text-muted">Nueva subcategoría</p>
          <div className="grid gap-2 sm:grid-cols-2">
            <input
              className={field}
              placeholder="Nombre (ej: Lomos de Carne)"
              maxLength={80}
              aria-label="Nombre de la nueva subcategoría"
              value={newSubName}
              onChange={(event) => setNewSubName(event.target.value)}
            />
            <input
              className={field}
              placeholder="Nota (opcional)"
              maxLength={300}
              aria-label="Nota de la nueva subcategoría"
              value={newSubNote}
              onChange={(event) => setNewSubNote(event.target.value)}
            />
          </div>
          <button type="submit" disabled={disabled} className={btnGhost}>
            <Plus className="size-4" aria-hidden="true" />
            Agregar subcategoría
          </button>
        </form>
      </div>
    </article>
  );
}

function SubcategoryBlock({
  subcategory,
  categoryId,
  isFirst,
  isLast,
  disabled,
  perform,
}: {
  subcategory: AdminSubcategory;
  categoryId: string;
  isFirst: boolean;
  isLast: boolean;
  disabled: boolean;
  perform: Perform;
}) {
  const [name, setName] = useState(subcategory.name);
  const [note, setNote] = useState(subcategory.note ?? "");
  const dirty =
    (name.trim() !== "" && name.trim() !== subcategory.name) || note.trim() !== (subcategory.note ?? "");
  const [adding, setAdding] = useState(false);

  return (
    <div className="space-y-3 rounded-xl border border-line bg-surface-2/40 p-3">
      <div className="flex flex-wrap items-start gap-2">
        <div className="min-w-0 flex-1 space-y-2">
          <input
            className={field}
            value={name}
            maxLength={80}
            aria-label="Nombre de la subcategoría"
            onChange={(event) => setName(event.target.value)}
          />
          <input
            className={field}
            value={note}
            maxLength={300}
            placeholder="Nota (opcional)"
            aria-label="Nota de la subcategoría"
            onChange={(event) => setNote(event.target.value)}
          />
        </div>
        <IconActions
          disabled={disabled}
          isFirst={isFirst}
          isLast={isLast}
          label="subcategoría"
          active={subcategory.isActive}
          onUp={() => perform(() => moveSubcategory(subcategory.id, categoryId, "up"))}
          onDown={() => perform(() => moveSubcategory(subcategory.id, categoryId, "down"))}
          onToggle={() => perform(() => setSubcategoryActive(subcategory.id, !subcategory.isActive))}
          onDelete={() => {
            if (confirm(`¿Borrar la subcategoría "${subcategory.name}" y sus productos?`)) {
              perform(() => deleteSubcategory(subcategory.id));
            }
          }}
        />
      </div>

      {dirty && (
        <button
          type="button"
          disabled={disabled}
          className={btnPrimary}
          onClick={() => perform(() => updateSubcategory(subcategory.id, name.trim(), note.trim()))}
        >
          Guardar subcategoría
        </button>
      )}
      {!subcategory.isActive && (
        <p className="text-xs text-amber-300">Oculta: no aparece en el menú público.</p>
      )}

      <ul className="space-y-2">
        {subcategory.products.map((product, index) => (
          <ProductRow
            key={product.id}
            product={product}
            isFirst={index === 0}
            isLast={index === subcategory.products.length - 1}
            disabled={disabled}
            perform={perform}
          />
        ))}
      </ul>

      {adding ? (
        <div className="rounded-xl border border-dashed border-line p-3">
          <ProductForm
            submitLabel="Agregar producto"
            disabled={disabled}
            onCancel={() => setAdding(false)}
            onSubmit={(input) => {
              perform(() => createProduct(subcategory.id, input));
              setAdding(false);
            }}
          />
        </div>
      ) : (
        <button type="button" disabled={disabled} onClick={() => setAdding(true)} className={btnGhost}>
          <Plus className="size-4" aria-hidden="true" />
          Agregar producto
        </button>
      )}
    </div>
  );
}

function IconActions({
  disabled,
  isFirst,
  isLast,
  label,
  active,
  onUp,
  onDown,
  onToggle,
  onDelete,
}: {
  disabled: boolean;
  isFirst: boolean;
  isLast: boolean;
  label: string;
  active: boolean;
  onUp: () => void;
  onDown: () => void;
  onToggle: () => void;
  onDelete: () => void;
}) {
  return (
    <div className="flex shrink-0 items-center gap-1.5">
      <button type="button" className={iconBtn} disabled={disabled || isFirst} aria-label={`Subir ${label}`} onClick={onUp}>
        <ChevronUp className="size-4" aria-hidden="true" />
      </button>
      <button type="button" className={iconBtn} disabled={disabled || isLast} aria-label={`Bajar ${label}`} onClick={onDown}>
        <ChevronDown className="size-4" aria-hidden="true" />
      </button>
      <button
        type="button"
        className={iconBtn}
        disabled={disabled}
        aria-label={active ? `Ocultar ${label}` : `Mostrar ${label}`}
        aria-pressed={active}
        onClick={onToggle}
      >
        {active ? <Eye className="size-4" aria-hidden="true" /> : <EyeOff className="size-4" aria-hidden="true" />}
      </button>
      <button type="button" className={iconBtn} disabled={disabled} aria-label={`Borrar ${label}`} onClick={onDelete}>
        <Trash2 className="size-4" aria-hidden="true" />
      </button>
    </div>
  );
}
