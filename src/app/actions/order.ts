"use server";

import { headers } from "next/headers";
import { loadMenu } from "@/lib/menu";
import { createServiceClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import type { MenuProduct, PaymentMethod } from "@/lib/types";
import {
  buildOrderMessage,
  buildWhatsAppUrl,
  randomOrderNumber,
  type WhatsAppLine,
} from "@/utils/buildWhatsAppUrl";
import { drinkText } from "@/utils/drink";
import { businessDay } from "@/utils/hours";

const MAX_ITEMS = 30;
const MAX_QUANTITY = 20;
const MAX_NOTE = 200;
const MAX_GENERAL_NOTE = 300;
const MAX_NAME = 60;
const MAX_ID = 64;

const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX_ORDERS = 15;
const MAX_TRACKED_CLIENTS = 5000;

const GENERIC_ERROR = "No pudimos procesar el pedido. Revisalo e intentá de nuevo.";

export type PlaceOrderInput = {
  customerName: string;
  paymentMethod: PaymentMethod;
  generalNote: string;
  /** Campo trampa: lo deja vacío una persona; los bots suelen llenarlo. */
  website: string;
  items: { productId: string; quantity: number; note: string }[];
};

export type PlacedOrder = {
  orderNumber: number;
  customerName: string;
  paymentMethod: PaymentMethod;
  total: number;
  lines: {
    quantity: number;
    name: string;
    note: string | null;
    drink: string | null;
    subtotal: number;
  }[];
  saved: boolean;
  whatsappUrl: string;
  transferAlias: string | null;
  createdAt: string;
};

export type PlaceOrderResult = { ok: true; order: PlacedOrder } | { ok: false; error: string };

// Límite best-effort por instancia del servidor. En Vercel varias instancias
// pueden convivir, así que es una barrera contra spam casual, no una garantía.
const requestLog = new Map<string, number[]>();

function evictStaleClients(now: number) {
  for (const [key, times] of requestLog) {
    if (times.every((t) => now - t >= RATE_WINDOW_MS)) requestLog.delete(key);
  }
  // Si sigue lleno, se descarta el más antiguo en vez de reiniciar el límite de todos.
  while (requestLog.size >= MAX_TRACKED_CLIENTS) {
    const oldest = requestLog.keys().next().value;
    if (oldest === undefined) break;
    requestLog.delete(oldest);
  }
}

function allowRequest(key: string): boolean {
  const now = Date.now();
  const recent = (requestLog.get(key) ?? []).filter((t) => now - t < RATE_WINDOW_MS);
  if (recent.length >= RATE_MAX_ORDERS) {
    requestLog.set(key, recent);
    return false;
  }
  recent.push(now);
  if (!requestLog.has(key)) evictStaleClients(now);
  requestLog.set(key, recent);
  return true;
}

/**
 * IP del cliente según la plataforma. No se usa x-forwarded-for: el primer valor
 * lo puede falsificar cualquiera. x-vercel-forwarded-for lo escribe Vercel.
 */
async function clientKey(): Promise<string> {
  const h = await headers();
  return h.get("x-vercel-forwarded-for") || h.get("x-real-ip") || "desconocido";
}

function text(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

type ParsedItem = { productId: string; quantity: number; note: string };

function parseInput(input: PlaceOrderInput):
  | { ok: true; customerName: string; paymentMethod: PaymentMethod; generalNote: string; items: ParsedItem[] }
  | { ok: false; error: string } {
  if (!input || typeof input !== "object") return { ok: false, error: GENERIC_ERROR };

  if (input.paymentMethod !== "efectivo" && input.paymentMethod !== "transferencia") {
    return { ok: false, error: "Elegí un medio de pago." };
  }
  if (!Array.isArray(input.items) || input.items.length === 0) {
    return { ok: false, error: "Tu pedido está vacío." };
  }
  if (input.items.length > MAX_ITEMS) {
    return { ok: false, error: "El pedido tiene demasiados productos." };
  }

  const items: ParsedItem[] = [];
  for (const raw of input.items) {
    const productId = text(raw?.productId, MAX_ID);
    const quantity = Number(raw?.quantity);
    if (!productId || !Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QUANTITY) {
      return { ok: false, error: "Revisá las cantidades del pedido." };
    }
    items.push({ productId, quantity, note: text(raw?.note, MAX_NOTE) });
  }

  return {
    ok: true,
    customerName: text(input.customerName, MAX_NAME),
    paymentMethod: input.paymentMethod,
    generalNote: text(input.generalNote, MAX_GENERAL_NOTE),
    items,
  };
}

async function saveOrder(args: {
  orderNumber: number;
  createdAt: Date;
  customerName: string;
  paymentMethod: PaymentMethod;
  transferAlias: string | null;
  generalNote: string;
  total: number;
  items: { product: MenuProduct; quantity: number; note: string }[];
}): Promise<{ orderNumber: number; saved: boolean }> {
  const db = createServiceClient();
  if (!db) {
    console.warn("[pedidos] Supabase no configurado: el pedido no se guarda en la base.");
    return { orderNumber: args.orderNumber, saved: false };
  }

  const day = businessDay(args.createdAt);

  // El número es único por día: si choca con uno existente, se prueba otro.
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const orderNumber = attempt === 0 ? args.orderNumber : randomOrderNumber();
    const { data, error } = await db
      .from("orders")
      .insert({
        order_number: orderNumber,
        business_day: day,
        customer_name: args.customerName,
        payment_method: args.paymentMethod,
        transfer_alias: args.transferAlias,
        general_note: args.generalNote || null,
        total: args.total,
      })
      .select("id")
      .single();

    if (error) {
      if (error.code === "23505") continue;
      console.error("[pedidos] no se pudo guardar la orden", error.code);
      return { orderNumber, saved: false };
    }

    const { error: itemsError } = await db.from("order_items").insert(
      args.items.map((item) => ({
        order_id: data.id,
        product_name: item.product.name,
        quantity: item.quantity,
        unit_price: item.product.price,
        note: item.note || null,
        drink_label: drinkText(item.product),
      })),
    );

    if (itemsError) {
      console.error("[pedidos] no se pudieron guardar los ítems", itemsError.code);
      await db.from("orders").delete().eq("id", data.id);
      return { orderNumber, saved: false };
    }

    return { orderNumber, saved: true };
  }

  console.error("[pedidos] no se encontró un número libre para el día");
  return { orderNumber: args.orderNumber, saved: false };
}

export async function placeOrder(input: PlaceOrderInput): Promise<PlaceOrderResult> {
  // El campo trampa: respondemos como error genérico y no guardamos nada.
  if (input && typeof input === "object" && text(input.website, 200)) {
    return { ok: false, error: GENERIC_ERROR };
  }

  const parsed = parseInput(input);
  if (!parsed.ok) return parsed;

  if (!allowRequest(await clientKey())) {
    return {
      ok: false,
      error: "Recibimos muchos pedidos desde tu conexión. Esperá unos minutos e intentá de nuevo.",
    };
  }

  // Los precios salen siempre de la base, nunca del cliente.
  const menu = await loadMenu();
  // Si Supabase está configurado pero la lectura falló, el catálogo local puede
  // tener precios viejos o productos agotados: no se acepta el pedido.
  if (menu.source === "fallback" && isSupabaseConfigured()) {
    return {
      ok: false,
      error: "No podemos confirmar los precios en este momento. Intentá de nuevo en unos minutos.",
    };
  }
  const products = new Map<string, MenuProduct>();
  for (const category of menu.categories) {
    for (const subcategory of category.subcategories) {
      for (const product of subcategory.products) products.set(product.id, product);
    }
  }

  const resolved: { product: MenuProduct; quantity: number; note: string }[] = [];
  for (const item of parsed.items) {
    const product = products.get(item.productId);
    if (!product || product.isAgotado) {
      return {
        ok: false,
        error: "Algún producto ya no está disponible. Quitalo del pedido y volvé a intentar.",
      };
    }
    resolved.push({ product, quantity: item.quantity, note: item.note });
  }

  const total = resolved.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  const createdAt = new Date();
  const transferAlias = parsed.paymentMethod === "transferencia" ? menu.settings.transferAlias : null;

  const stored = await saveOrder({
    orderNumber: randomOrderNumber(),
    createdAt,
    customerName: parsed.customerName || "Sin nombre",
    paymentMethod: parsed.paymentMethod,
    transferAlias,
    generalNote: parsed.generalNote,
    total,
    items: resolved,
  });

  const whatsappLines: WhatsAppLine[] = resolved.map((item) => ({
    quantity: item.quantity,
    name: item.product.name,
    unitPrice: item.product.price,
    note: item.note || null,
    includesDrink: item.product.includesDrink,
    drinkLabel: item.product.drinkLabel,
  }));

  const message = buildOrderMessage({
    storeName: menu.settings.storeName,
    orderNumber: stored.orderNumber,
    customerName: parsed.customerName || "Sin nombre",
    items: whatsappLines,
    generalNote: parsed.generalNote || null,
    paymentMethod: parsed.paymentMethod,
  });

  return {
    ok: true,
    order: {
      orderNumber: stored.orderNumber,
      customerName: parsed.customerName || "Sin nombre",
      paymentMethod: parsed.paymentMethod,
      total,
      lines: resolved.map((item) => ({
        quantity: item.quantity,
        name: item.product.name,
        note: item.note || null,
        drink: drinkText(item.product),
        subtotal: item.product.price * item.quantity,
      })),
      saved: stored.saved,
      whatsappUrl: buildWhatsAppUrl(menu.settings.whatsappNumber, message),
      transferAlias,
      createdAt: createdAt.toISOString(),
    },
  };
}
