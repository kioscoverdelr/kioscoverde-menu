import { writeFileSync } from "node:fs";
import { seedCatalog } from "../src/data/seed-data.mjs";

function sqlString(value) {
  if (value == null) return "null";
  return `'${String(value).replaceAll("'", "''")}'`;
}

const lines = [
  "-- Catálogo inicial de Kiosco Verde. Regenerar con: node scripts/generate-seed.mjs",
  "insert into store_settings (id, store_name, whatsapp_number, transfer_alias, opening_time, closing_time)",
  "values (",
  "  'd1000000-0000-4000-8000-000000000001',",
  "  'Kiosco Verde',",
  "  '5493804926864',",
  "  'KIOSCOVERDE.MP',",
  "  '19:00',",
  "  '01:30'",
  ")",
  "on conflict (id) do update set",
  "  store_name = excluded.store_name,",
  "  whatsapp_number = excluded.whatsapp_number,",
  "  transfer_alias = excluded.transfer_alias,",
  "  opening_time = excluded.opening_time,",
  "  closing_time = excluded.closing_time,",
  "  updated_at = now();",
  "",
];

seedCatalog.forEach((category, categoryIndex) => {
  lines.push(
    `insert into categories (id, name, slug, sort_order, is_active) values (${sqlString(category.id)}, ${sqlString(category.name)}, ${sqlString(category.slug)}, ${categoryIndex}, true) on conflict (id) do update set name = excluded.name, slug = excluded.slug, sort_order = excluded.sort_order, is_active = excluded.is_active;`,
  );
  category.subcategories.forEach((subcategory, subcategoryIndex) => {
    lines.push(
      `insert into subcategories (id, category_id, name, note, sort_order, is_active) values (${sqlString(subcategory.id)}, ${sqlString(category.id)}, ${sqlString(subcategory.name)}, ${sqlString(subcategory.note ?? null)}, ${subcategoryIndex}, true) on conflict (id) do update set category_id = excluded.category_id, name = excluded.name, note = excluded.note, sort_order = excluded.sort_order, is_active = excluded.is_active;`,
    );
    subcategory.products.forEach((product, productIndex) => {
      lines.push(
        `insert into products (id, subcategory_id, name, description, price, image_url, includes_drink, drink_label, is_promo, is_available, is_agotado, sort_order, options) values (${sqlString(product.id)}, ${sqlString(subcategory.id)}, ${sqlString(product.name)}, null, ${product.price}, null, ${product.includesDrink ? "true" : "false"}, ${sqlString(product.drinkLabel ?? null)}, ${product.isPromo ? "true" : "false"}, true, false, ${productIndex}, null) on conflict (id) do update set subcategory_id = excluded.subcategory_id, name = excluded.name, price = excluded.price, includes_drink = excluded.includes_drink, drink_label = excluded.drink_label, is_promo = excluded.is_promo, sort_order = excluded.sort_order;`,
      );
    });
  });
  lines.push("");
});

writeFileSync(new URL("../supabase/seed.sql", import.meta.url), `${lines.join("\n")}\n`);
console.log("supabase/seed.sql actualizado");
