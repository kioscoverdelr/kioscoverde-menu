"use client";

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="es-AR">
      <body style={{ background: "#0a0a0a", color: "#fff", fontFamily: "system-ui, sans-serif" }}>
        <main style={{ minHeight: "100dvh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 16, padding: 24, textAlign: "center" }}>
          <h1 style={{ fontSize: 24, fontWeight: 800 }}>Algo salió mal</h1>
          <p style={{ color: "#a3a3a3" }}>Recargá la página para volver a intentar.</p>
          <button type="button" onClick={reset} style={{ height: 44, padding: "0 20px", borderRadius: 12, border: 0, background: "#22c55e", color: "#0a0a0a", fontWeight: 600 }}>
            Reintentar
          </button>
        </main>
      </body>
    </html>
  );
}
