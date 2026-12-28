"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useState,
  type ReactNode,
} from "react";
import type { MenuProduct, PaymentMethod } from "@/lib/types";

export const MAX_QUANTITY = 20;
export const MAX_NOTE_LENGTH = 200;
export const MAX_GENERAL_NOTE_LENGTH = 300;
export const MAX_NAME_LENGTH = 60;

const STORAGE_KEY = "kiosco-verde:pedido:v1";

export type CartLine = {
  id: string;
  productId: string;
  quantity: number;
  note: string;
};

export type SentLine = {
  quantity: number;
  name: string;
  note: string | null;
  drink: string | null;
  subtotal: number;
};

export type SentOrder = {
  orderNumber: number;
  customerName: string;
  paymentMethod: PaymentMethod;
  total: number;
  lines: SentLine[];
  saved: boolean;
  whatsappUrl: string;
  transferAlias: string | null;
  createdAt: string;
};

type CartState = {
  lines: CartLine[];
  paymentMethod: PaymentMethod | null;
  generalNote: string;
  customerName: string;
  sentOrder: SentOrder | null;
  ready: boolean;
};

type CartAction =
  | { type: "hydrate"; state: Partial<CartState> }
  | { type: "addLine"; productId: string; quantity: number; note: string }
  | { type: "adjust"; productId: string; delta: number }
  | { type: "setQuantity"; lineId: string; quantity: number }
  | { type: "setNote"; lineId: string; note: string }
  | { type: "removeLine"; lineId: string }
  | { type: "setPayment"; value: PaymentMethod }
  | { type: "setGeneralNote"; value: string }
  | { type: "setCustomerName"; value: string }
  | { type: "markSent"; order: SentOrder }
  | { type: "newOrder" };

const initialState: CartState = {
  lines: [],
  paymentMethod: null,
  generalNote: "",
  customerName: "",
  sentOrder: null,
  ready: false,
};

function newId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

function clampQuantity(value: number) {
  return Math.min(MAX_QUANTITY, Math.max(0, Math.round(value)));
}

function cartReducer(state: CartState, action: CartAction): CartState {
  switch (action.type) {
    case "hydrate":
      return { ...state, ...action.state, ready: true };

    case "addLine": {
      const note = action.note.trim().slice(0, MAX_NOTE_LENGTH);
      const quantity = clampQuantity(action.quantity);
      if (quantity === 0) return state;
      const index = state.lines.findIndex(
        (line) => line.productId === action.productId && line.note === note,
      );
      if (index >= 0) {
        const lines = state.lines.slice();
        lines[index] = {
          ...lines[index],
          quantity: clampQuantity(lines[index].quantity + quantity),
        };
        return { ...state, lines };
      }
      return {
        ...state,
        lines: [...state.lines, { id: newId(), productId: action.productId, quantity, note }],
      };
    }

    case "adjust": {
      if (action.delta > 0) {
        const index = state.lines.findIndex((line) => line.productId === action.productId);
        if (index >= 0) {
          const lines = state.lines.slice();
          lines[index] = {
            ...lines[index],
            quantity: clampQuantity(lines[index].quantity + 1),
          };
          return { ...state, lines };
        }
        return {
          ...state,
          lines: [...state.lines, { id: newId(), productId: action.productId, quantity: 1, note: "" }],
        };
      }
      const index = findLastIndex(state.lines, (line) => line.productId === action.productId);
      if (index < 0) return state;
      const line = state.lines[index];
      if (line.quantity <= 1) {
        return { ...state, lines: state.lines.filter((_, i) => i !== index) };
      }
      const lines = state.lines.slice();
      lines[index] = { ...line, quantity: line.quantity - 1 };
      return { ...state, lines };
    }

    case "setQuantity": {
      const quantity = clampQuantity(action.quantity);
      if (quantity === 0) {
        return { ...state, lines: state.lines.filter((line) => line.id !== action.lineId) };
      }
      return {
        ...state,
        lines: state.lines.map((line) =>
          line.id === action.lineId ? { ...line, quantity } : line,
        ),
      };
    }

    case "setNote":
      return {
        ...state,
        lines: state.lines.map((line) =>
          line.id === action.lineId
            ? { ...line, note: action.note.slice(0, MAX_NOTE_LENGTH) }
            : line,
        ),
      };

    case "removeLine":
      return { ...state, lines: state.lines.filter((line) => line.id !== action.lineId) };

    case "setPayment":
      return { ...state, paymentMethod: action.value };

    case "setGeneralNote":
      return { ...state, generalNote: action.value.slice(0, MAX_GENERAL_NOTE_LENGTH) };

    case "setCustomerName":
      return { ...state, customerName: action.value.slice(0, MAX_NAME_LENGTH) };

    case "markSent":
      return { ...state, sentOrder: action.order };

    case "newOrder":
      return {
        ...state,
        lines: [],
        paymentMethod: null,
        generalNote: "",
        sentOrder: null,
      };
  }
}

function findLastIndex<T>(items: T[], predicate: (item: T) => boolean) {
  for (let i = items.length - 1; i >= 0; i -= 1) {
    if (predicate(items[i])) return i;
  }
  return -1;
}

function isValidLine(value: unknown): value is CartLine {
  if (!value || typeof value !== "object") return false;
  const line = value as Record<string, unknown>;
  return (
    typeof line.id === "string" &&
    typeof line.productId === "string" &&
    typeof line.note === "string" &&
    typeof line.quantity === "number" &&
    Number.isInteger(line.quantity) &&
    line.quantity >= 1 &&
    line.quantity <= MAX_QUANTITY
  );
}

function readStoredCart(): Partial<CartState> | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as Record<string, unknown>;
    const sent = data.sentOrder as SentOrder | null | undefined;
    return {
      lines: Array.isArray(data.lines) ? data.lines.filter(isValidLine).slice(0, 60) : [],
      paymentMethod:
        data.paymentMethod === "efectivo" || data.paymentMethod === "transferencia"
          ? data.paymentMethod
          : null,
      generalNote:
        typeof data.generalNote === "string" ? data.generalNote.slice(0, MAX_GENERAL_NOTE_LENGTH) : "",
      customerName:
        typeof data.customerName === "string" ? data.customerName.slice(0, MAX_NAME_LENGTH) : "",
      sentOrder:
        sent && typeof sent === "object" && typeof sent.orderNumber === "number" && typeof sent.whatsappUrl === "string"
          ? sent
          : null,
    };
  } catch {
    return null;
  }
}

export type CartItem = {
  line: CartLine;
  product: MenuProduct | null;
  unavailable: boolean;
  subtotal: number;
};

type CartContextValue = {
  items: CartItem[];
  availableCount: number;
  total: number;
  hasUnavailable: boolean;
  paymentMethod: PaymentMethod | null;
  generalNote: string;
  customerName: string;
  sentOrder: SentOrder | null;
  ready: boolean;
  drawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
  quantityOf: (productId: string) => number;
  productById: (productId: string) => MenuProduct | undefined;
  addLine: (productId: string, quantity: number, note: string) => void;
  adjust: (productId: string, delta: number) => void;
  setQuantity: (lineId: string, quantity: number) => void;
  setNote: (lineId: string, note: string) => void;
  removeLine: (lineId: string) => void;
  setPayment: (value: PaymentMethod) => void;
  setGeneralNote: (value: string) => void;
  setCustomerName: (value: string) => void;
  markSent: (order: SentOrder) => void;
  newOrder: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({
  products,
  children,
}: {
  products: MenuProduct[];
  children: ReactNode;
}) {
  const [state, dispatch] = useReducer(cartReducer, initialState);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const catalog = useMemo(() => {
    const map = new Map<string, MenuProduct>();
    for (const product of products) map.set(product.id, product);
    return map;
  }, [products]);

  // Carga inicial desde localStorage. Antes de esto no se guarda nada,
  // así no se pisa el pedido guardado con el estado vacío del servidor.
  useEffect(() => {
    const stored = readStoredCart();
    dispatch({ type: "hydrate", state: stored ?? {} });
  }, []);

  useEffect(() => {
    if (!state.ready) return;
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          lines: state.lines,
          paymentMethod: state.paymentMethod,
          generalNote: state.generalNote,
          customerName: state.customerName,
          sentOrder: state.sentOrder,
        }),
      );
    } catch {
      // Storage lleno o bloqueado: el pedido sigue en memoria.
    }
  }, [state]);

  const items = useMemo<CartItem[]>(
    () =>
      state.lines.map((line) => {
        const product = catalog.get(line.productId) ?? null;
        const unavailable = !product || product.isAgotado;
        return {
          line,
          product,
          unavailable,
          subtotal: product && !unavailable ? product.price * line.quantity : 0,
        };
      }),
    [state.lines, catalog],
  );

  const value = useMemo<CartContextValue>(() => {
    const available = items.filter((item) => !item.unavailable);
    const quantities = new Map<string, number>();
    for (const item of items) {
      quantities.set(item.line.productId, (quantities.get(item.line.productId) ?? 0) + item.line.quantity);
    }
    return {
      items,
      availableCount: available.reduce((sum, item) => sum + item.line.quantity, 0),
      total: available.reduce((sum, item) => sum + item.subtotal, 0),
      hasUnavailable: items.some((item) => item.unavailable),
      paymentMethod: state.paymentMethod,
      generalNote: state.generalNote,
      customerName: state.customerName,
      sentOrder: state.sentOrder,
      ready: state.ready,
      drawerOpen,
      setDrawerOpen,
      quantityOf: (productId) => quantities.get(productId) ?? 0,
      productById: (productId) => catalog.get(productId),
      addLine: (productId, quantity, note) =>
        dispatch({ type: "addLine", productId, quantity, note }),
      adjust: (productId, delta) => dispatch({ type: "adjust", productId, delta }),
      setQuantity: (lineId, quantity) => dispatch({ type: "setQuantity", lineId, quantity }),
      setNote: (lineId, note) => dispatch({ type: "setNote", lineId, note }),
      removeLine: (lineId) => dispatch({ type: "removeLine", lineId }),
      setPayment: (val) => dispatch({ type: "setPayment", value: val }),
      setGeneralNote: (val) => dispatch({ type: "setGeneralNote", value: val }),
      setCustomerName: (val) => dispatch({ type: "setCustomerName", value: val }),
      markSent: (order) => dispatch({ type: "markSent", order }),
      newOrder: () => dispatch({ type: "newOrder" }),
    };
  }, [items, state, catalog, drawerOpen]);

  return <CartContext value={value}>{children}</CartContext>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error("useCart debe usarse dentro de CartProvider");
  return context;
}
