"use client";

import Image from "next/image";
import { useId, useState } from "react";
import { ImagePlus, Trash2 } from "lucide-react";
import { setProductImage } from "@/app/admin/actions";
import type { Perform } from "@/components/admin/AdminDashboard";
import { btnGhost, btnDanger } from "@/components/admin/styles";
import { createClient } from "@/lib/supabase/client";
import { compressImage } from "@/utils/compressImage";

const BUCKET = "menu-images";
const MAX_INPUT_BYTES = 20 * 1024 * 1024;

type ImageFieldProps = {
  productId: string;
  imageUrl: string | null;
  disabled: boolean;
  perform: Perform;
};

/**
 * Sube la foto desde galería o cámara. La comprime en el navegador, la guarda en
 * el bucket y después registra la URL en el producto (el servidor borra la anterior).
 */
export function ImageField({ productId, imageUrl, disabled, perform }: ImageFieldProps) {
  const inputId = useId();
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  async function onFile(file: File) {
    setStatus(null);
    if (!file.type.startsWith("image/")) {
      setStatus("Elegí un archivo de imagen.");
      return;
    }
    if (file.size > MAX_INPUT_BYTES) {
      setStatus("La imagen es demasiado pesada (máximo 20 MB).");
      return;
    }

    setBusy(true);
    try {
      const blob = await compressImage(file);
      const extension = blob.type === "image/webp" ? "webp" : "jpg";
      const path = `products/${productId}-${Date.now()}.${extension}`;

      const supabase = createClient();
      const { error } = await supabase.storage.from(BUCKET).upload(path, blob, {
        contentType: blob.type,
        cacheControl: "31536000",
        upsert: false,
      });
      if (error) {
        setStatus("No se pudo subir la imagen. Revisá la conexión e intentá de nuevo.");
        return;
      }

      const { data } = supabase.storage.from(BUCKET).getPublicUrl(path);
      perform(() => setProductImage(productId, data.publicUrl));
    } catch {
      setStatus("No se pudo procesar la imagen. Probá con otra.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <div className="relative size-24 shrink-0 overflow-hidden rounded-xl border border-line bg-surface-2">
        {imageUrl ? (
          <Image src={imageUrl} alt="Foto del producto" fill sizes="96px" className="object-cover" />
        ) : (
          <div className="flex size-full items-center justify-center text-xs text-muted">Sin foto</div>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <label
          htmlFor={inputId}
          aria-disabled={disabled || busy}
          className={`${btnGhost} cursor-pointer ${disabled || busy ? "pointer-events-none opacity-50" : ""}`}
        >
          <ImagePlus className="size-4" aria-hidden="true" />
          {busy ? "Procesando…" : imageUrl ? "Cambiar foto" : "Subir foto"}
        </label>
        <input
          id={inputId}
          type="file"
          accept="image/*"
          className="sr-only"
          disabled={disabled || busy}
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file) void onFile(file);
          }}
        />
        {imageUrl && (
          <button
            type="button"
            disabled={disabled || busy}
            onClick={() => perform(() => setProductImage(productId, null))}
            className={`${btnDanger} h-9 px-3`}
          >
            <Trash2 className="size-4" aria-hidden="true" />
            Quitar foto
          </button>
        )}
        {status && (
          <p role="alert" className="text-xs text-red-300">
            {status}
          </p>
        )}
      </div>
    </div>
  );
}
