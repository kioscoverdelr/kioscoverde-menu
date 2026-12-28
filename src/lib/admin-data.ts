import { createClient } from "@/lib/supabase/server";
import type { AdminCategory, OrderRecord, StoreSettings } from "@/lib/types";
import { businessDay } from "@/utils/hours";

type Row = Record<string, unknown>;

export type AdminData = {
  settings: StoreSettings;
  categories: AdminCategory[];
  orders: OrderRecord[];
  day: string;
};

function bySort<T extends { sortOrder: number }>(items: T[]) {
  return items.slice().sort((a, b) => a.sortOrder - b.sortOrder);
}

/** Datos completos para el panel: incluye productos ocultos y agotados. */
export async function loadAdminData(): Promise<AdminData> {
  const supabase = await createClient();
  const day = businessDay(new Date());

  const [settingsResult, categoriesResult, ordersResult] = await Promise.all([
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
          id, category_id, name, note, sort_order, is_active,
          products (
            id, subcategory_id, name, description, price, image_url, includes_drink, drink_label,
            is_promo, is_available, is_agotado, sort_order
          )
        )
      `,
      ),
    supabase
      .from("orders")
      .select(
        "id, order_number, customer_name, payment_method, transfer_alias, general_note, total, created_at, order_items (id, product_name, quantity, unit_price, note, drink_label)",
      )
      .eq("business_day", day)
      .order("created_at", { ascending: false }),
  ]);

  if (settingsResult.error) throw new Error(settingsResult.error.message);
  if (categoriesResult.error) throw new Error(categoriesResult.error.message);
  if (ordersResult.error) throw new Error(ordersResult.error.message);

  const settingsRow = settingsResult.data as Row | null;
  const settings: StoreSettings = {
    storeName: String(settingsRow?.store_name ?? ""),
    whatsappNumber: String(settingsRow?.whatsapp_number ?? ""),
    transferAlias: String(settingsRow?.transfer_alias ?? ""),
    openingTime: String(settingsRow?.opening_time ?? "19:00"),
    closingTime: String(settingsRow?.closing_time ?? "01:30"),
  };

  const categories: AdminCategory[] = bySort(
    ((categoriesResult.data ?? []) as Row[]).map((category) => ({
      id: String(category.id),
      name: String(category.name),
      slug: String(category.slug),
      sortOrder: Number(category.sort_order),
      isActive: Boolean(category.is_active),
      subcategories: bySort(
        ((category.subcategories ?? []) as Row[]).map((subcategory) => ({
          id: String(subcategory.id),
          categoryId: String(subcategory.category_id),
          name: String(subcategory.name),
          note: (subcategory.note as string | null) ?? null,
          sortOrder: Number(subcategory.sort_order),
          isActive: Boolean(subcategory.is_active),
          products: bySort(
            ((subcategory.products ?? []) as Row[]).map((product) => ({
              id: String(product.id),
              subcategoryId: String(product.subcategory_id),
              name: String(product.name),
              description: (product.description as string | null) ?? null,
              price: Number(product.price),
              imageUrl: (product.image_url as string | null) ?? null,
              includesDrink: Boolean(product.includes_drink),
              drinkLabel: (product.drink_label as string | null) ?? null,
              isPromo: Boolean(product.is_promo),
              isAvailable: Boolean(product.is_available),
              isAgotado: Boolean(product.is_agotado),
              sortOrder: Number(product.sort_order),
            })),
          ),
        })),
      ),
    })),
  );

  const orders: OrderRecord[] = ((ordersResult.data ?? []) as Row[]).map((order) => ({
    id: String(order.id),
    orderNumber: Number(order.order_number),
    customerName: String(order.customer_name),
    paymentMethod: order.payment_method as OrderRecord["paymentMethod"],
    transferAlias: (order.transfer_alias as string | null) ?? null,
    generalNote: (order.general_note as string | null) ?? null,
    total: Number(order.total),
    createdAt: String(order.created_at),
    items: ((order.order_items ?? []) as Row[]).map((item) => ({
      id: String(item.id),
      productName: String(item.product_name),
      quantity: Number(item.quantity),
      unitPrice: Number(item.unit_price),
      note: (item.note as string | null) ?? null,
      drinkLabel: (item.drink_label as string | null) ?? null,
    })),
  }));

  return { settings, categories, orders, day };
}
