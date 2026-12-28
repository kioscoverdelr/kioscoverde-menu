const MAX_SIDE = 1200;
const QUALITY = 0.82;

function toBlob(canvas: HTMLCanvasElement, type: string): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, QUALITY));
}

/**
 * Reduce la foto en el navegador antes de subirla: lado máximo 1200 px, WebP
 * (o JPEG si el navegador no puede codificar WebP).
 */
export async function compressImage(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  try {
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));

    const context = canvas.getContext("2d");
    if (!context) throw new Error("El navegador no permite procesar imágenes.");
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

    const webp = await toBlob(canvas, "image/webp");
    if (webp && webp.type === "image/webp") return webp;

    const jpeg = await toBlob(canvas, "image/jpeg");
    if (!jpeg) throw new Error("No se pudo comprimir la imagen.");
    return jpeg;
  } finally {
    bitmap.close();
  }
}
