"use client";

import { useEffect, useRef } from "react";

type CategoryTabsProps = {
  categories: { slug: string; name: string }[];
  activeSlug: string | null;
  onSelect: (slug: string) => void;
};

export function CategoryTabs({ categories, activeSlug, onSelect }: CategoryTabsProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  // Mantiene visible la pestaña activa mientras el usuario baja por el menú.
  useEffect(() => {
    const button = containerRef.current?.querySelector<HTMLButtonElement>(`[data-slug="${activeSlug}"]`);
    button?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
  }, [activeSlug]);

  return (
    <nav
      aria-label="Categorías"
      className="sticky top-0 z-30 border-b border-line bg-ink/95 backdrop-blur supports-[backdrop-filter]:bg-ink/80"
    >
      <div
        ref={containerRef}
        className="no-scrollbar flex gap-2 overflow-x-auto px-4 py-3 scroll-smooth"
      >
        {categories.map((category) => {
          const active = category.slug === activeSlug;
          return (
            <button
              key={category.slug}
              type="button"
              data-slug={category.slug}
              aria-current={active ? "true" : undefined}
              onClick={() => onSelect(category.slug)}
              className={`min-h-11 shrink-0 rounded-full px-5 text-sm font-semibold transition-colors ${
                active
                  ? "bg-brand text-ink"
                  : "border border-line bg-surface text-muted hover:text-white"
              }`}
            >
              {category.name}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
