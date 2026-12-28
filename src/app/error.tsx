"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[error]", error.digest ?? error.message);
  }, [error]);

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 px-6 text-center">
      <h1 className="text-2xl font-extrabold">Algo salió mal</h1>
      <p className="text-muted">No pudimos cargar esta parte. Probá de nuevo en unos segundos.</p>
      <div className="flex gap-3">
        <button
          type="button"
          onClick={reset}
          className="h-11 rounded-xl bg-brand px-5 font-semibold text-ink hover:bg-brand-hover"
        >
          Reintentar
        </button>
        <Link href="/" className="flex h-11 items-center rounded-xl border border-line px-5 font-semibold">
          Volver al menú
        </Link>
      </div>
    </main>
  );
}
