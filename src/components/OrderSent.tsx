"use client";

import { ExternalLink } from "lucide-react";
import type { SentOrder } from "@/context/CartContext";
import { copyToClipboard } from "@/utils/clipboard";
import { formatCurrency } from "@/utils/formatCurrency";
import { haptic } from "@/utils/haptic";
import { useToast } from "@/components/Toast";

type OrderSentProps = {
  order: SentOrder;
  onNewOrder: () => void;
};

export function OrderSent({ order, onNewOrder }: OrderSentProps) {
  const toast = useToast();

  async function copyAlias() {
    if (!order.transferAlias) return;
    const ok = await copyToClipboard(order.transferAlias);
    haptic();
    toast.show(ok ? "¡Alias copiado!" : `No pudimos copiarlo. Alias: ${order.transferAlias}`);
  }

  return (
    <div className="space-y-5 p-5">
      <div className="rounded-2xl border border-brand/30 bg-brand-soft p-4">
        <p className="text-sm text-brand-text">¡Pedido generado!</p>
        <p className="text-3xl font-extrabold tracking-tight">#{order.orderNumber}</p>
        <p className="mt-1 text-sm text-muted">
          {order.customerName} · {order.paymentMethod === "transferencia" ? "Transferencia" : "Efectivo"}
        </p>
      </div>

      {!order.saved && (
        <p role="alert" className="rounded-xl border border-amber-900 bg-amber-950/40 px-4 py-3 text-sm text-amber-200">
          Este pedido no quedó registrado en el sistema, pero WhatsApp se abrió igual. Asegurate de enviar el mensaje.
        </p>
      )}

      <ul className="divide-y divide-line rounded-2xl border border-line">
        {order.lines.map((line, index) => (
          <li key={index} className="flex items-start justify-between gap-3 px-4 py-3 text-sm">
            <div className="min-w-0">
              <p>
                <span className="font-semibold">{line.quantity}×</span> {line.name}
              </p>
              {line.note && <p className="text-xs text-muted">Nota: {line.note}</p>}
              {line.drink && <p className="text-xs text-brand-text">{line.drink}</p>}
            </div>
            <span className="shrink-0 tabular-nums">{formatCurrency(line.subtotal)}</span>
          </li>
        ))}
      </ul>

      <div className="flex items-center justify-between">
        <span className="text-muted">Total estimado</span>
        <span className="text-xl font-extrabold tabular-nums">{formatCurrency(order.total)}</span>
      </div>

      {order.transferAlias && (
        <button
          type="button"
          onClick={copyAlias}
          className="flex h-12 w-full items-center justify-center rounded-2xl border border-line bg-surface-2 text-sm font-semibold hover:bg-line"
        >
          Copiar alias {order.transferAlias}
        </button>
      )}

      <div className="space-y-2.5">
        <button
          type="button"
          onClick={() => window.open(order.whatsappUrl, "_blank", "noopener")}
          className="flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-brand text-base font-bold text-ink hover:bg-brand-hover"
        >
          <ExternalLink className="size-5" aria-hidden="true" />
          Volver a abrir WhatsApp
        </button>
        <button
          type="button"
          onClick={onNewOrder}
          className="flex h-12 w-full items-center justify-center rounded-2xl border border-line text-sm font-semibold text-muted hover:text-white"
        >
          Empezar un pedido nuevo
        </button>
      </div>
    </div>
  );
}
