export const storeFallback = {
  storeName: "Kiosco Verde",
  whatsappNumber: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "5493804926864",
  transferAlias: "KIOSCOVERDE.MP",
  openingTime: "19:00",
  closingTime: "01:30",
} as const;
