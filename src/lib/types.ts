export type MenuProduct = {
  id: string;
  name: string;
  description: string | null;
  price: number;
  imageUrl: string | null;
  includesDrink: boolean;
  drinkLabel: string | null;
  isPromo: boolean;
  isAgotado: boolean;
};

export type MenuSubcategory = {
  id: string;
  name: string;
  note: string | null;
  products: MenuProduct[];
};

export type MenuCategory = {
  id: string;
  name: string;
  slug: string;
  subcategories: MenuSubcategory[];
};

export type StoreSettings = {
  storeName: string;
  whatsappNumber: string;
  transferAlias: string;
  openingTime: string;
  closingTime: string;
};

export type MenuPayload = {
  settings: StoreSettings;
  categories: MenuCategory[];
  source: "supabase" | "fallback";
};

export type AdminProduct = MenuProduct & {
  subcategoryId: string;
  isAvailable: boolean;
  sortOrder: number;
};

export type AdminSubcategory = {
  id: string;
  categoryId: string;
  name: string;
  note: string | null;
  sortOrder: number;
  isActive: boolean;
  products: AdminProduct[];
};

export type AdminCategory = {
  id: string;
  name: string;
  slug: string;
  sortOrder: number;
  isActive: boolean;
  subcategories: AdminSubcategory[];
};

export type OrderItemRecord = {
  id: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  note: string | null;
  drinkLabel: string | null;
};

export type OrderRecord = {
  id: string;
  orderNumber: number;
  customerName: string;
  paymentMethod: "efectivo" | "transferencia";
  transferAlias: string | null;
  generalNote: string | null;
  total: number;
  createdAt: string;
  items: OrderItemRecord[];
};

export type PaymentMethod = "efectivo" | "transferencia";
