import { storeFallback } from "@/config/store";
import type { MenuCategory, MenuProduct, StoreSettings } from "@/lib/types";
import { seedCatalog } from "@/data/seed-data.mjs";

export { seedCatalog };

type SeedProduct = {
  id: string;
  name: string;
  price: number;
  includesDrink?: boolean;
  drinkLabel?: string;
  isPromo?: boolean;
};

type SeedCategory = {
  id: string;
  name: string;
  slug: string;
  subcategories: {
    id: string;
    name: string;
    note?: string;
    products: SeedProduct[];
  }[];
};

function toProduct(product: SeedProduct): MenuProduct {
  return {
    id: product.id,
    name: product.name,
    description: null,
    price: product.price,
    imageUrl: null,
    includesDrink: Boolean(product.includesDrink),
    drinkLabel: product.drinkLabel ?? null,
    isPromo: Boolean(product.isPromo),
    isAgotado: false,
  };
}

export function fallbackSettings(): StoreSettings {
  return {
    storeName: storeFallback.storeName,
    whatsappNumber: storeFallback.whatsappNumber,
    transferAlias: storeFallback.transferAlias,
    openingTime: storeFallback.openingTime,
    closingTime: storeFallback.closingTime,
  };
}

export function fallbackCategories(): MenuCategory[] {
  return (seedCatalog as SeedCategory[]).map((category) => ({
    id: category.id,
    name: category.name,
    slug: category.slug,
    subcategories: category.subcategories.map((subcategory) => ({
      id: subcategory.id,
      name: subcategory.name,
      note: subcategory.note ?? null,
      products: subcategory.products.map(toProduct),
    })),
  }));
}

export function findSeedProduct(productId: string): MenuProduct | null {
  for (const category of fallbackCategories()) {
    for (const subcategory of category.subcategories) {
      const product = subcategory.products.find((item) => item.id === productId);
      if (product) return product;
    }
  }
  return null;
}
