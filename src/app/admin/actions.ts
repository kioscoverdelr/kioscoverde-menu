"use server";

import { AdminAuthError, requireAdmin } from "@/lib/admin-auth";
import { refreshMenu } from "@/lib/revalidate-menu";
import { supabaseUrl } from "@/lib/supabase/env";
import { parseClock } from "@/utils/hours";
import { slugify } from "@/utils/slug";
import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Todas las acciones del panel pasan por run(): exigen sesión de administrador
 * (además de las policies RLS), ejecutan la escritura y refrescan el menú público.
 */

export type ActionResult = { ok: true } | { ok: false; error: string };

type Db = SupabaseClient;
type Direction = "up" | "down";

const BUCKET = "menu-images";
const IMAGE_MARKER = `/storage/v1/object/public/${BUCKET}/`;

class ValidationError extends Error {}

function fail(message: string): never {
  throw new ValidationError(message);
}

function assertOk(error: { message: string } | null) {
  if (error) throw new Error(error.message);
}

async function run(work: (db: Db) => Promise<void>): Promise<ActionResult> {
  try {
    const db = await requireAdmin();
    await work(db);
    refreshMenu();
    return { ok: true };
  } catch (error) {
    if (error instanceof AdminAuthError) {
      return { ok: false, error: "Tu sesión venció. Volvé a iniciar sesión." };
    }
    if (error instanceof ValidationError) {
      return { ok: false, error: error.message };
    }
    console.error("[admin] acción fallida", error instanceof Error ? error.message : "desconocido");
    return { ok: false, error: "No se pudo guardar. Revisá los datos e intentá de nuevo." };
  }
}

// ----------------------------------------------------------- validaciones

function text(value: unknown, label: string, max: number, required = true): string {
  const clean = typeof value === "string" ? value.trim() : "";
  if (required && !clean) fail(`Completá ${label}.`);
  if (clean.length > max) fail(`${capitalize(label)} es demasiado largo (máximo ${max} caracteres).`);
  return clean;
}

function capitalize(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function price(value: unknown): number {
  // Number("") y Number(null) dan 0: se exige texto de solo dígitos para no guardar $0 por error.
  const raw = typeof value === "number" ? String(value) : typeof value === "string" ? value.trim() : "";
  if (!/^\d{1,8}$/.test(raw) || Number(raw) > 10_000_000) {
    fail("El precio tiene que ser un número entero en pesos, sin decimales.");
  }
  return Number(raw);
}

function flag(value: unknown): boolean {
  return value === true;
}

// ------------------------------------------------------------- helpers

async function nextSortOrder(db: Db, table: string, scope?: { column: string; value: string }) {
  let query = db.from(table).select("sort_order").order("sort_order", { ascending: false }).limit(1);
  if (scope) query = query.eq(scope.column, scope.value);
  const { data, error } = await query;
  assertOk(error);
  const last = (data?.[0] as { sort_order: number } | undefined)?.sort_order;
  return (last ?? -1) + 1;
}

/** Intercambia el orden con el vecino y renumera para que queden únicos. */
async function moveItem(
  db: Db,
  table: string,
  id: string,
  direction: Direction,
  scope?: { column: string; value: string },
) {
  let query = db.from(table).select("id").order("sort_order", { ascending: true }).order("id", { ascending: true });
  if (scope) query = query.eq(scope.column, scope.value);
  const { data, error } = await query;
  assertOk(error);

  const ids = (data ?? []).map((row) => (row as { id: string }).id);
  const index = ids.indexOf(id);
  const target = direction === "up" ? index - 1 : index + 1;
  if (index < 0 || target < 0 || target >= ids.length) return;

  [ids[index], ids[target]] = [ids[target], ids[index]];
  for (let position = 0; position < ids.length; position += 1) {
    const { error: updateError } = await db.from(table).update({ sort_order: position }).eq("id", ids[position]);
    assertOk(updateError);
  }
}

function storagePath(url: string | null | undefined): string | null {
  if (!url) return null;
  const index = url.indexOf(IMAGE_MARKER);
  if (index < 0) return null;
  return decodeURIComponent(url.slice(index + IMAGE_MARKER.length));
}

async function removeImages(db: Db, urls: (string | null | undefined)[]) {
  const paths = urls.map(storagePath).filter((path): path is string => Boolean(path));
  if (paths.length === 0) return;
  const { error } = await db.storage.from(BUCKET).remove(paths);
  if (error) console.error("[admin] no se pudieron borrar imágenes viejas", error.message);
}

async function imagesOfSubcategories(db: Db, subcategoryIds: string[]) {
  if (subcategoryIds.length === 0) return [];
  const { data, error } = await db.from("products").select("image_url").in("subcategory_id", subcategoryIds);
  assertOk(error);
  return (data ?? []).map((row) => (row as { image_url: string | null }).image_url);
}

async function uniqueCategorySlug(db: Db, base: string) {
  let slug = base;
  for (let suffix = 2; ; suffix += 1) {
    const { data, error } = await db.from("categories").select("id").eq("slug", slug).maybeSingle();
    assertOk(error);
    if (!data) return slug;
    slug = `${base}-${suffix}`;
  }
}

// ------------------------------------------------------------- settings

export type SettingsInput = {
  storeName: string;
  whatsappNumber: string;
  transferAlias: string;
  openingTime: string;
  closingTime: string;
};

export async function saveSettings(input: SettingsInput): Promise<ActionResult> {
  return run(async (db) => {
    const storeName = text(input.storeName, "el nombre del local", 60);

    const whatsapp = String(input.whatsappNumber ?? "").replace(/\D/g, "");
    if (whatsapp.length < 8 || whatsapp.length > 15) {
      fail("El WhatsApp tiene que tener entre 8 y 15 dígitos, con código de país (ej: 5493804926864).");
    }

    const alias = text(input.transferAlias, "el alias", 40);
    if (!/^[A-Za-z0-9._-]+$/.test(alias)) {
      fail("El alias solo puede tener letras, números, punto, guion y guion bajo.");
    }

    const opening = String(input.openingTime ?? "").trim();
    const closing = String(input.closingTime ?? "").trim();
    if (parseClock(opening) === null || parseClock(closing) === null) {
      fail("Los horarios tienen que tener formato HH:MM (ej: 19:00).");
    }

    const { error } = await db
      .from("store_settings")
      .update({
        store_name: storeName,
        whatsapp_number: whatsapp,
        transfer_alias: alias,
        opening_time: opening,
        closing_time: closing,
        updated_at: new Date().toISOString(),
      })
      .not("id", "is", null);
    assertOk(error);
  });
}

// ----------------------------------------------------------- categorías

export async function createCategory(name: string): Promise<ActionResult> {
  return run(async (db) => {
    const clean = text(name, "el nombre de la categoría", 60);
    const slug = await uniqueCategorySlug(db, slugify(clean));
    const sortOrder = await nextSortOrder(db, "categories");
    const { error } = await db
      .from("categories")
      .insert({ name: clean, slug, sort_order: sortOrder, is_active: true });
    assertOk(error);
  });
}

export async function renameCategory(id: string, name: string): Promise<ActionResult> {
  return run(async (db) => {
    const clean = text(name, "el nombre de la categoría", 60);
    const { error } = await db.from("categories").update({ name: clean }).eq("id", id);
    assertOk(error);
  });
}

export async function moveCategory(id: string, direction: Direction): Promise<ActionResult> {
  return run((db) => moveItem(db, "categories", id, direction));
}

export async function setCategoryActive(id: string, active: boolean): Promise<ActionResult> {
  return run(async (db) => {
    const { error } = await db.from("categories").update({ is_active: active }).eq("id", id);
    assertOk(error);
  });
}

export async function deleteCategory(id: string): Promise<ActionResult> {
  return run(async (db) => {
    const { data, error } = await db.from("subcategories").select("id").eq("category_id", id);
    assertOk(error);
    const subIds = (data ?? []).map((row) => (row as { id: string }).id);
    const images = await imagesOfSubcategories(db, subIds);
    const { error: deleteError } = await db.from("categories").delete().eq("id", id);
    assertOk(deleteError);
    await removeImages(db, images);
  });
}

// --------------------------------------------------------- subcategorías

export async function createSubcategory(categoryId: string, name: string, note: string): Promise<ActionResult> {
  return run(async (db) => {
    const clean = text(name, "el nombre de la subcategoría", 80);
    const cleanNote = text(note, "la nota", 300, false);
    const sortOrder = await nextSortOrder(db, "subcategories", { column: "category_id", value: categoryId });
    const { error } = await db.from("subcategories").insert({
      category_id: categoryId,
      name: clean,
      note: cleanNote || null,
      sort_order: sortOrder,
      is_active: true,
    });
    assertOk(error);
  });
}

export async function updateSubcategory(id: string, name: string, note: string): Promise<ActionResult> {
  return run(async (db) => {
    const clean = text(name, "el nombre de la subcategoría", 80);
    const cleanNote = text(note, "la nota", 300, false);
    const { error } = await db
      .from("subcategories")
      .update({ name: clean, note: cleanNote || null })
      .eq("id", id);
    assertOk(error);
  });
}

export async function moveSubcategory(id: string, categoryId: string, direction: Direction): Promise<ActionResult> {
  return run((db) => moveItem(db, "subcategories", id, direction, { column: "category_id", value: categoryId }));
}

export async function setSubcategoryActive(id: string, active: boolean): Promise<ActionResult> {
  return run(async (db) => {
    const { error } = await db.from("subcategories").update({ is_active: active }).eq("id", id);
    assertOk(error);
  });
}

export async function deleteSubcategory(id: string): Promise<ActionResult> {
  return run(async (db) => {
    const images = await imagesOfSubcategories(db, [id]);
    const { error } = await db.from("subcategories").delete().eq("id", id);
    assertOk(error);
    await removeImages(db, images);
  });
}

// -------------------------------------------------------------- productos

export type ProductInput = {
  name: string;
  description: string;
  price: number;
  includesDrink: boolean;
  drinkLabel: string;
  isPromo: boolean;
};

function productFields(input: ProductInput) {
  const includesDrink = flag(input.includesDrink);
  const drinkLabel = includesDrink ? text(input.drinkLabel, "el texto de bebida", 120, false) : "";
  return {
    name: text(input.name, "el nombre del producto", 120),
    description: text(input.description, "la descripción", 300, false) || null,
    price: price(input.price),
    includes_drink: includesDrink,
    drink_label: drinkLabel || null,
    is_promo: flag(input.isPromo),
  };
}

export async function createProduct(subcategoryId: string, input: ProductInput): Promise<ActionResult> {
  return run(async (db) => {
    const fields = productFields(input);
    const sortOrder = await nextSortOrder(db, "products", { column: "subcategory_id", value: subcategoryId });
    const { error } = await db.from("products").insert({
      ...fields,
      subcategory_id: subcategoryId,
      is_available: true,
      is_agotado: false,
      sort_order: sortOrder,
    });
    assertOk(error);
  });
}

export async function updateProduct(id: string, input: ProductInput): Promise<ActionResult> {
  return run(async (db) => {
    const { error } = await db.from("products").update(productFields(input)).eq("id", id);
    assertOk(error);
  });
}

export async function setProductFlags(
  id: string,
  flags: { isAvailable?: boolean; isAgotado?: boolean },
): Promise<ActionResult> {
  return run(async (db) => {
    const update: Record<string, boolean> = {};
    if (typeof flags.isAvailable === "boolean") update.is_available = flags.isAvailable;
    if (typeof flags.isAgotado === "boolean") update.is_agotado = flags.isAgotado;
    if (Object.keys(update).length === 0) return;
    const { error } = await db.from("products").update(update).eq("id", id);
    assertOk(error);
  });
}

export async function moveProduct(id: string, subcategoryId: string, direction: Direction): Promise<ActionResult> {
  return run((db) => moveItem(db, "products", id, direction, { column: "subcategory_id", value: subcategoryId }));
}

export async function deleteProduct(id: string): Promise<ActionResult> {
  return run(async (db) => {
    const { data, error: readError } = await db.from("products").select("image_url").eq("id", id).maybeSingle();
    assertOk(readError);
    const { error } = await db.from("products").delete().eq("id", id);
    assertOk(error);
    await removeImages(db, [(data as { image_url: string | null } | null)?.image_url]);
  });
}

/**
 * La foto se sube desde el navegador al bucket; acá solo se valida la URL
 * y se borra la imagen anterior para no dejar archivos huérfanos.
 */
export async function setProductImage(id: string, imageUrl: string | null): Promise<ActionResult> {
  return run(async (db) => {
    const expectedPrefix = `${supabaseUrl()}${IMAGE_MARKER}products/`;
    if (imageUrl !== null && !imageUrl.startsWith(expectedPrefix)) {
      fail("La imagen no es válida. Volvé a subirla.");
    }

    const { data, error: readError } = await db.from("products").select("image_url").eq("id", id).maybeSingle();
    assertOk(readError);
    const previous = (data as { image_url: string | null } | null)?.image_url ?? null;

    const { error } = await db.from("products").update({ image_url: imageUrl }).eq("id", id);
    assertOk(error);

    if (previous && previous !== imageUrl) await removeImages(db, [previous]);
  });
}
