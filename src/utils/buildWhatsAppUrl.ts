import { drinkText } from "@/utils/drink";
import { formatCurrency } from "@/utils/formatCurrency";

export type WhatsAppLine = {
  quantity: number;
  name: string;
  unitPrice: number;
  note?: string | null;
  includesDrink: boolean;
  drinkLabel?: string | null;
};

export function randomOrderNumber(): number {
  return 100 + Math.floor(Math.random() * 900);
}

export function buildOrderMessage(input: {
  storeName: string;
  orderNumber: number;
  customerName: string;
  items: WhatsAppLine[];
  generalNote?: string | null;
  paymentMethod: "efectivo" | "transferencia";
}): string {
  const name = input.customerName.trim() || "Sin nombre";
  const lines = [
    `Hola *${input.storeName}*`,
    "",
    `*Pedido:* #${input.orderNumber}`,
    `*Mi Nombre:* ${name}`,
    "",
    "*Detalle del pedido:*",
    "",
  ];

  for (const item of input.items) {
    const subtotal = item.unitPrice * item.quantity;
    lines.push(`- *${item.quantity}* - ${item.name} — ${formatCurrency(subtotal)}`);
    const note = item.note?.trim();
    if (note) lines.push(`  _Nota: ${note}_`);
    const drink = drinkText(item);
    if (drink) lines.push(`  _${drink}_`);
    lines.push("");
  }

  const note = input.generalNote?.trim();
  if (note) lines.push(`*Aclaración:* ${note}`);

  const total = input.items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  lines.push(`*Total estimado:* ${formatCurrency(total)}`);
  lines.push(
    input.paymentMethod === "transferencia"
      ? "*Medio de pago:* Transferencia (adjunto comprobante)"
      : "*Medio de pago:* Efectivo",
  );

  return lines.join("\n").replace(/\n{3,}/g, "\n\n");
}

export function buildWhatsAppUrl(whatsappNumber: string, message: string): string {
  const digits = whatsappNumber.replace(/\D/g, "");
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}
