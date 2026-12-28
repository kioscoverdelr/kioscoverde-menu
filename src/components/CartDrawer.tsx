"use client";

import { useRef, useState } from "react";
import { Trash2 } from "lucide-react";
import { placeOrder } from "@/app/actions/order";
import { BottomSheet } from "@/components/BottomSheet";
import { NameDialog } from "@/components/NameDialog";
import { OrderSent } from "@/components/OrderSent";
import { useToast } from "@/components/Toast";
import {
  MAX_GENERAL_NOTE_LENGTH,
  MAX_NOTE_LENGTH,
  useCart,
  type CartItem,
} from "@/context/CartContext";
import type { PaymentMethod, StoreSettings } from "@/lib/types";
import { copyToClipboard } from "@/utils/clipboard";
import { drinkText } from "@/utils/drink";
import { formatCurrency } from "@/utils/formatCurrency";
import { haptic } from "@/utils/haptic";

const PAYMENT_OPTIONS: { value: PaymentMethod; label: string }[] = [
  { value: "efectivo", label: "Efectivo" },
  { value: "transferencia", label: "Transferencia" },
];

export function CartDrawer({ settings }: { settings: StoreSettings }) {
  const cart = useCart();
  const toast = useToast();
  const [nameOpen, setNameOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Bloqueo síncrono: dos toques antes del re-render no pueden crear dos pedidos.
  const sendingRef = useRef(false);

  if (!cart.drawerOpen) return null;

  const close = () => cart.setDrawerOpen(false);

  const blockReason = cart.items.length === 0
    ? "Agregá productos para continuar."
    : cart.hasUnavailable
      ? "Quitá los productos que ya no están disponibles."
      : !cart.paymentMethod
        ? "Elegí un medio de pago para continuar."
        : null;

  async function submit(name: string, website: string) {
    if (sendingRef.current) return;
    sendingRef.current = true;
    setSubmitting(true);
    setError(null);

    // Se abre la pestaña dentro del clic para que el celular no la bloquee.
    const win = window.open("", "_blank");

    try {
      const result = await placeOrder({
        customerName: name,
        paymentMethod: cart.paymentMethod ?? "efectivo",
        generalNote: cart.generalNote,
        website,
        items: cart.items
          .filter((item) => !item.unavailable)
          .map((item) => ({
            productId: item.line.productId,
            quantity: item.line.quantity,
            note: item.line.note,
          })),
      });

      if (!result.ok) {
        win?.close();
        setError(result.error);
        return;
      }

      cart.setCustomerName(name);
      cart.markSent(result.order);
      setNameOpen(false);
      haptic();

      if (win && !win.closed) {
        win.location.href = result.order.whatsappUrl;
      } else {
        // Bloqueador de popups: se navega en la misma pestaña. El pedido ya quedó guardado en el carrito.
        window.location.href = result.order.whatsappUrl;
      }
    } catch {
      win?.close();
      setError("No pudimos enviar el pedido. Revisá tu conexión e intentá de nuevo.");
    } finally {
      sendingRef.current = false;
      setSubmitting(false);
    }
  }

  return (
    <>
      <BottomSheet
        title={cart.sentOrder ? "Pedido generado" : "Tu pedido"}
        onClose={close}
      >
        {cart.sentOrder ? (
          <OrderSent
            order={cart.sentOrder}
            onNewOrder={() => {
              cart.newOrder();
              close();
              toast.show("Listo, empezaste un pedido nuevo");
            }}
          />
        ) : cart.items.length === 0 ? (
          <div className="p-8 text-center text-muted">Todavía no agregaste nada al pedido.</div>
        ) : (
          <div className="space-y-6 p-5">
            <ul className="space-y-3">
              {cart.items.map((item) => (
                <CartLineRow key={item.line.id} item={item} />
              ))}
            </ul>

            {cart.hasUnavailable && (
              <p role="alert" className="rounded-xl border border-amber-900 bg-amber-950/40 px-4 py-3 text-sm text-amber-200">
                Los productos marcados como no disponibles no se van a enviar. Quitalos para seguir.
              </p>
            )}

            <section aria-labelledby="payment-title" className="space-y-2.5">
              <h3 id="payment-title" className="text-sm font-semibold">
                Medio de pago <span className="text-brand-text">*</span>
              </h3>
              <div className="grid grid-cols-2 gap-2">
                {PAYMENT_OPTIONS.map((option) => {
                  const selected = cart.paymentMethod === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => cart.setPayment(option.value)}
                      className={`h-12 rounded-full text-sm font-semibold transition-colors ${
                        selected
                          ? "bg-brand text-ink"
                          : "border border-line bg-surface-2 text-muted hover:text-white"
                      }`}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>

              {cart.paymentMethod === "transferencia" && (
                <TransferCard alias={settings.transferAlias} total={cart.total} />
              )}
            </section>

            <div>
              <label htmlFor="general-note" className="mb-1.5 block text-sm font-medium">
                Aclaración <span className="text-muted">(opcional)</span>
              </label>
              <textarea
                id="general-note"
                rows={2}
                maxLength={MAX_GENERAL_NOTE_LENGTH}
                value={cart.generalNote}
                onChange={(event) => cart.setGeneralNote(event.target.value)}
                placeholder="Ej: sin cubiertos"
                className="w-full resize-none rounded-xl border border-line bg-ink px-3.5 py-3 text-base outline-none placeholder:text-zinc-600 focus:border-brand"
              />
            </div>

            <div className="flex items-center justify-between border-t border-line pt-4">
              <span className="text-muted">Total estimado</span>
              <span className="text-xl font-extrabold tabular-nums">{formatCurrency(cart.total)}</span>
            </div>

            <div className="space-y-2">
              <button
                type="button"
                disabled={blockReason !== null}
                onClick={() => {
                  setError(null);
                  setNameOpen(true);
                }}
                className="flex h-14 w-full items-center justify-center rounded-2xl bg-brand text-base font-bold text-ink transition-colors hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-40"
              >
                Realizar pedido
              </button>
              {blockReason && <p className="text-center text-xs text-muted">{blockReason}</p>}
            </div>
          </div>
        )}
      </BottomSheet>

      {nameOpen && (
        <NameDialog
          initialName={cart.customerName}
          submitting={submitting}
          error={error}
          onCancel={() => {
            if (!submitting) setNameOpen(false);
          }}
          onConfirm={submit}
        />
      )}
    </>
  );
}

function CartLineRow({ item }: { item: CartItem }) {
  const cart = useCart();
  const { line, product, unavailable, subtotal } = item;
  const drink = product && !unavailable ? drinkText(product) : null;

  return (
    <li
      className={`space-y-2.5 rounded-2xl border p-3.5 ${
        unavailable ? "border-amber-900 bg-amber-950/20" : "border-line bg-surface"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-semibold leading-snug">
            {product ? product.name : "Producto no disponible"}
          </p>
          {unavailable && <p className="text-xs text-amber-300">No disponible: no se envía</p>}
          {drink && <p className="mt-0.5 text-xs font-medium text-brand-text">{drink}</p>}
        </div>
        <button
          type="button"
          onClick={() => cart.removeLine(line.id)}
          aria-label="Quitar del pedido"
          className="flex size-11 shrink-0 items-center justify-center rounded-full text-muted hover:bg-surface-2 hover:text-white"
        >
          <Trash2 className="size-4" aria-hidden="true" />
        </button>
      </div>

      <div className="flex items-center justify-between gap-3">
        {!unavailable ? (
          <div className="flex items-center gap-1 rounded-full border border-line bg-surface-2 p-1">
            <button
              type="button"
              onClick={() => cart.setQuantity(line.id, line.quantity - 1)}
              aria-label="Quitar uno"
              className="flex size-9 items-center justify-center rounded-full text-lg hover:bg-line"
            >
              −
            </button>
            <span className="w-7 text-center text-sm font-bold tabular-nums">{line.quantity}</span>
            <button
              type="button"
              onClick={() => cart.setQuantity(line.id, line.quantity + 1)}
              aria-label="Agregar uno"
              className="flex size-9 items-center justify-center rounded-full bg-brand text-lg text-ink hover:bg-brand-hover"
            >
              +
            </button>
          </div>
        ) : (
          <span className="text-sm text-muted">Cantidad: {line.quantity}</span>
        )}
        <span className="font-bold tabular-nums">{unavailable ? "—" : formatCurrency(subtotal)}</span>
      </div>

      <input
        type="text"
        value={line.note}
        maxLength={MAX_NOTE_LENGTH}
        onChange={(event) => cart.setNote(line.id, event.target.value)}
        aria-label={`Nota para ${product?.name ?? "este producto"}`}
        placeholder="Nota (ej: sin cebolla)"
        className="h-11 w-full rounded-xl border border-line bg-ink px-3 text-sm outline-none placeholder:text-zinc-600 focus:border-brand"
      />
    </li>
  );
}

function TransferCard({ alias, total }: { alias: string; total: number }) {
  const toast = useToast();

  async function copy() {
    const ok = await copyToClipboard(alias);
    haptic();
    toast.show(ok ? "¡Alias copiado!" : `No pudimos copiarlo. Alias: ${alias}`);
  }

  return (
    <div className="space-y-3 rounded-2xl border border-brand/30 bg-brand-soft p-4">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-brand-text">Alias</p>
        <p className="mt-0.5 break-all text-xl font-bold tracking-wide">{alias}</p>
      </div>
      <p className="text-sm">
        Total exacto: <span className="font-bold">{formatCurrency(total)}</span>
      </p>
      <button
        type="button"
        onClick={copy}
        className="flex h-11 w-full items-center justify-center rounded-xl bg-brand text-sm font-bold text-ink hover:bg-brand-hover"
      >
        Copiar alias
      </button>
      <p className="text-xs text-muted">Envianos el comprobante por WhatsApp.</p>
    </div>
  );
}
