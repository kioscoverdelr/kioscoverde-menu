import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Kiosco Verde",
    short_name: "Kiosco Verde",
    description: "Armá tu pedido y envialo por WhatsApp. Retiro en el local.",
    start_url: "/",
    display: "standalone",
    lang: "es-AR",
    background_color: "#0a0a0a",
    theme_color: "#0a0a0a",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
