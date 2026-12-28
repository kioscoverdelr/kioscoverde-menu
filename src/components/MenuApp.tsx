"use client";

import { useEffect, useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import { CartDrawer } from "@/components/CartDrawer";
import { CategoryTabs } from "@/components/CategoryTabs";
import { Header } from "@/components/Header";
import { ProductCard } from "@/components/ProductCard";
import { ProductModal } from "@/components/ProductModal";
import { StickyCartBar } from "@/components/StickyCartBar";
import { ToastProvider } from "@/components/Toast";
import { CartProvider, useCart } from "@/context/CartContext";
import type { MenuCategory, MenuProduct, StoreSettings } from "@/lib/types";
import { normalizeText } from "@/utils/text";

type MenuAppProps = {
  settings: StoreSettings;
  categories: MenuCategory[];
};

export function MenuApp(props: MenuAppProps) {
  const products = useMemo(
    () =>
      props.categories.flatMap((category) =>
        category.subcategories.flatMap((subcategory) => subcategory.products),
      ),
    [props.categories],
  );

  return (
    <ToastProvider>
      <CartProvider products={products}>
        <MenuView {...props} />
      </CartProvider>
    </ToastProvider>
  );
}

/**
 * Pestaña "Promos" al principio: reúne los productos marcados como promo de cada
 * categoría (hoy, las de hamburguesas y pizzas). Si no hay promos, no aparece.
 */
function withPromosTab(baseCategories: MenuCategory[]): MenuCategory[] {
  const subcategories = baseCategories.flatMap((category) => {
    const products = category.subcategories
      .flatMap((subcategory) => subcategory.products)
      .filter((product) => product.isPromo);
    return products.length > 0
      ? [{ id: `promo-${category.slug}`, name: category.name, note: null, products }]
      : [];
  });
  if (subcategories.length === 0) return baseCategories;
  return [{ id: "promos", name: "Promos", slug: "promos", subcategories }, ...baseCategories];
}

function MenuView({ settings, categories: baseCategories }: MenuAppProps) {
  const cart = useCart();
  const categories = useMemo(() => withPromosTab(baseCategories), [baseCategories]);
  const [query, setQuery] = useState("");
  const [activeSlug, setActiveSlug] = useState<string | null>(categories[0]?.slug ?? null);
  const [selected, setSelected] = useState<MenuProduct | null>(null);

  const search = normalizeText(query);

  const visible = useMemo(() => {
    if (!search) return categories;
    return categories
      .map((category) => ({
        ...category,
        subcategories: category.subcategories
          .map((subcategory) => ({
            ...subcategory,
            products: subcategory.products.filter((product) =>
              normalizeText(product.name).includes(search),
            ),
          }))
          .filter((subcategory) => subcategory.products.length > 0),
      }))
      .filter((category) => category.subcategories.length > 0);
  }, [categories, search]);

  // Scroll spy: marca como activa la categoría que está arriba en pantalla.
  useEffect(() => {
    if (search) return;
    const sections = categories
      .map((category) => document.getElementById(`cat-${category.slug}`))
      .filter((el): el is HTMLElement => el !== null);
    if (sections.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visibleEntries = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        const first = visibleEntries[0];
        if (first) setActiveSlug(first.target.id.replace("cat-", ""));
      },
      { rootMargin: "-120px 0px -60% 0px", threshold: 0 },
    );
    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, [categories, search]);

  function selectCategory(slug: string) {
    setActiveSlug(slug);
    document.getElementById(`cat-${slug}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <div className="flex min-h-dvh flex-col pb-32">
      <Header
        storeName={settings.storeName}
        openingTime={settings.openingTime}
        closingTime={settings.closingTime}
      />

      <div className="px-4 pb-3">
        <label className="relative block">
          <span className="sr-only">Buscar productos</span>
          <Search
            className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Buscar en el menú"
            className="h-12 w-full rounded-2xl border border-line bg-surface pl-11 pr-11 text-base outline-none placeholder:text-zinc-600 focus:border-brand"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Borrar búsqueda"
              className="absolute right-1 top-1/2 flex size-10 -translate-y-1/2 items-center justify-center rounded-full text-muted hover:text-white"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          )}
        </label>
      </div>

      {!search && categories.length > 0 && (
        <CategoryTabs
          categories={categories.map((c) => ({ slug: c.slug, name: c.name }))}
          activeSlug={activeSlug}
          onSelect={selectCategory}
        />
      )}

      <main className="flex-1 space-y-8 px-4 pt-5">
        {visible.length === 0 && (
          <p className="py-16 text-center text-muted">
            {search
              ? "No encontramos productos con ese nombre."
              : "Todavía no hay productos cargados."}
          </p>
        )}

        {visible.map((category) => (
          <section
            key={category.slug}
            id={`cat-${category.slug}`}
            aria-labelledby={`title-${category.slug}`}
            className="scroll-mt-24 space-y-5"
          >
            <h2 id={`title-${category.slug}`} className="text-xl font-extrabold tracking-tight">
              {category.name}
            </h2>

            {category.subcategories.map((subcategory) => (
              <div key={subcategory.id} className="space-y-3">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-muted">
                    {subcategory.name}
                  </h3>
                  {subcategory.note && (
                    <p className="mt-1 text-xs text-muted">{subcategory.note}</p>
                  )}
                </div>
                <div className="grid gap-3">
                  {subcategory.products.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      quantity={cart.quantityOf(product.id)}
                      onOpen={setSelected}
                      onAdjust={(item, delta) => cart.adjust(item.id, delta)}
                    />
                  ))}
                </div>
              </div>
            ))}
          </section>
        ))}
      </main>

      <footer className="px-4 pb-4 pt-10 text-center text-xs text-muted">
        {settings.storeName} · Retiro en el local · {settings.openingTime} a {settings.closingTime} hs
      </footer>

      {selected && <ProductModal key={selected.id} product={selected} onClose={() => setSelected(null)} />}

      <StickyCartBar />
      <CartDrawer settings={settings} />
    </div>
  );
}
