import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { storeFallback } from "@/config/store";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  display: "swap",
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;

export const metadata: Metadata = {
  ...(siteUrl ? { metadataBase: new URL(siteUrl) } : {}),
  title: {
    default: storeFallback.storeName,
    template: `%s · ${storeFallback.storeName}`,
  },
  description: "Armá tu pedido y envialo por WhatsApp. Retiro en el local.",
  applicationName: storeFallback.storeName,
  openGraph: {
    title: storeFallback.storeName,
    description: "Armá tu pedido y envialo por WhatsApp. Retiro en el local.",
    siteName: storeFallback.storeName,
    locale: "es_AR",
    type: "website",
  },
  appleWebApp: {
    capable: true,
    title: storeFallback.storeName,
    statusBarStyle: "black-translucent",
  },
};

export const viewport: Viewport = {
  themeColor: "#0a0a0a",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es-AR" className={`${jakarta.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-ink text-white">{children}</body>
    </html>
  );
}
