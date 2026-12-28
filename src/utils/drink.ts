export function drinkText(product: {
  includesDrink: boolean;
  drinkLabel?: string | null;
}): string | null {
  if (!product.includesDrink) return null;
  const label = product.drinkLabel?.trim();
  return label || "Incluye bebida disponible";
}
