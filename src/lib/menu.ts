import { cacheTag } from "next/cache";
import { fallbackCategories, fallbackSettings } from "@/data/catalog";
import type { MenuCategory, MenuPayload, MenuProduct, StoreSettings } from "@/lib/types";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createPublicClient } from "@/lib/supabase/public";

type ProductRow = {
  id: string;
  name: string;
  description: string | null;
  price: number;
  image_url: string | null;
  includes_drink: boolean;
  drink_label: string | null;
  is_promo: boolean;
  is_agotado: boolean;
  is_available: boolean;
  sort_order: number;
};

type SubcategoryRow = {
  id: string;
  name: string;
  note: string | null;
  sort_order: number;
  is_active: boolean;
  products: ProductRow[] | null;
};

type CategoryRow = {
  id: string;
  name: string;
  slug: string;
  sort_order: number;
  is_active: boolean;
  subcategories: SubcategoryRow[] | null;
};

type SettingsRow = {
  store_name: string;
  whatsapp_number: string;
  transfer_alias: string;
  opening_time: string;
  closing_time: string;
};

function mapProduct(row: ProductRow): MenuProduct {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    price: row.price,
    imageUrl: row.image_url,
    includesDrink: row.includes_drink,
    drinkLabel: row.drink_label,
    isPromo: row.is_promo,
    isAgotado: row.is_agotado,
  };
}

function mapCategories(rows: CategoryRow[]): MenuCategory[] {
  return rows
    .filter((category) => category.is_active)
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((category) => ({
      id: category.id,
      name: category.name,
      slug: category.slug,
      subcategories: (category.subcategories ?? [])
        .filter((subcategory) => subcategory.is_active)
        .sort((a, b) => a.sort_order - b.sort_order)
        .map((subcategory) => ({
          id: subcategory.id,
          name: subcategory.name,
          note: subcategory.note,
          products: (subcategory.products ?? [])
            .filter((product) => product.is_available)
            .sort((a, b) => a.sort_order - b.sort_order)
            .map(mapProduct),
        }))
        .filter((subcategory) => subcategory.products.length > 0),
    }))
    .filter((category) => category.subcategories.length > 0);
}

function mapSettings(row: SettingsRow | null): StoreSettings {
  const fallback = fallbackSettings();
  if (!row) return fallback;
  return {
    storeName: row.store_name || fallback.storeName,
    whatsappNumber: row.whatsapp_number || fallback.whatsappNumber,
    transferAlias: row.transfer_alias || fallback.transferAlias,
    openingTime: row.opening_time || fallback.openingTime,
    closingTime: row.closing_time || fallback.closingTime,
  };
}

/**
 * Menú para mostrar y para validar pedidos. Si Supabase no responde o no está
 * configurado, usa el catálogo local para que la tienda siga funcionando.
 */
export async function loadMenu(): Promise<MenuPayload> {
  try {
    return await getPublicMenu();
  } catch (error) {
    console.error("[menu] Supabase no respondió; se usa el catálogo local.", error);
    return {
      settings: fallbackSettings(),
      categories: fallbackCategories(),
      source: "fallback",
    };
  }
}

export async function getPublicMenu(): Promise<MenuPayload> {
  "use cache";
  cacheTag("menu");

  if (!isSupabaseConfigured()) {
    return {
      settings: fallbackSettings(),
      categories: fallbackCategories(),
      source: "fallback",
    };
  }

  const supabase = createPublicClient();
  const [settingsResult, menuResult] = await Promise.all([
    supabase
      .from("store_settings")
      .select("store_name, whatsapp_number, transfer_alias, opening_time, closing_time")
      .limit(1)
      .maybeSingle(),
    supabase
      .from("categories")
      .select(
        `
        id, name, slug, sort_order, is_active,
        subcategories (
          id, name, note, sort_order, is_active,
          products (
            id, name, description, price, image_url, includes_drink, drink_label,
            is_promo, is_agotado, is_available, sort_order
          )
        )
      `,
      ),
  ]);

  if (menuResult.error) {
    throw new Error(menuResult.error.message);
  }

  return {
    settings: mapSettings((settingsResult.data as SettingsRow | null) ?? null),
    categories: mapCategories((menuResult.data ?? []) as CategoryRow[]),
    source: "supabase",
  };
}
