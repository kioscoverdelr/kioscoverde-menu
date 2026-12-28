"use client";

import { useRouter } from "next/navigation";
import { RefreshCw } from "lucide-react";
import { btnGhost, card } from "@/components/admin/styles";
import type { OrderRecord } from "@/lib/types";
import { formatCurrency } from "@/utils/formatCurrency";
import { STORE_TIME_ZONE } from "@/utils/hours";

const timeFormat = new Intl.DateTimeFormat("es-AR", {
  timeZone: STORE_TIME_ZONE,
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

export function OrdersToday({ day, orders }: { day: string; orders: OrderRecord[] }) {
  const router = useRouter();
  const total = orders.reduce((sum, order) => sum + order.total, 0);

  return (
    <section aria-labelledby="orders-title" className={card}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="orders-title" className="text-lg font-bold">
            Pedidos de hoy
          </h2>
          <p className="text-sm text-muted">
            {day} · {orders.length} {orders.length === 1 ? "pedido" : "pedidos"} · {formatCurrency(total)}
          </p>
        </div>
        <button type="button" onClick={() => router.refresh()} className={btnGhost}>
          <RefreshCw className="size-4" aria-hidden="true" />
          Actualizar
        </button>
      </div>

      {orders.length === 0 ? (
        <p className="mt-4 text-sm text-muted">Todavía no hay pedidos guardados para hoy.</p>
      ) : (
        <ul className="mt-4 divide-y divide-line">
          {orders.map((order) => (
            <li key={order.id} className="space-y-2 py-4 first:pt-0 last:pb-0">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="font-bold">
                  #{order.orderNumber} · {order.customerName}
                </p>
                <p className="text-sm text-muted">
                  {timeFormat.format(new Date(order.createdAt))} ·{" "}
                  {order.paymentMethod === "transferencia" ? "Transferencia" : "Efectivo"} ·{" "}
                  <span className="font-semibold text-white">{formatCurrency(order.total)}</span>
                </p>
              </div>
              <ul className="space-y-0.5 text-sm">
                {order.items.map((item) => (
                  <li key={item.id}>
                    <span className="font-semibold">{item.quantity}×</span> {item.productName}
                    {item.note && <span className="text-muted"> — {item.note}</span>}
                    {item.drinkLabel && <span className="block text-xs text-brand-text">{item.drinkLabel}</span>}
                  </li>
                ))}
              </ul>
              {order.generalNote && (
                <p className="text-sm text-muted">Aclaración: {order.generalNote}</p>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
