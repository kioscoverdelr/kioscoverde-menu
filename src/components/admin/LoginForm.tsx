"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { btnPrimary, card, field } from "@/components/admin/styles";
import { createClient } from "@/lib/supabase/client";

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    const { error: signInError } = await createClient().auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    setBusy(false);
    if (signInError) {
      // Mensaje genérico: no revelamos si el email existe.
      setError("Email o contraseña incorrectos.");
      return;
    }
    router.replace("/admin");
    router.refresh();
  }

  return (
    <form onSubmit={submit} className={`${card} mx-auto mt-10 max-w-sm space-y-4`}>
      <div>
        <h1 className="text-xl font-extrabold">Ingreso administrador</h1>
        <p className="text-sm text-muted">Kiosco Verde</p>
      </div>
      <label className="block space-y-1.5">
        <span className="text-sm font-medium text-muted">Email</span>
        <input
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className={field}
        />
      </label>
      <label className="block space-y-1.5">
        <span className="text-sm font-medium text-muted">Contraseña</span>
        <input
          type="password"
          required
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className={field}
        />
      </label>
      {error && (
        <p role="alert" className="text-sm text-red-300">
          {error}
        </p>
      )}
      <button type="submit" disabled={busy} className={`${btnPrimary} w-full`}>
        {busy ? "Ingresando…" : "Ingresar"}
      </button>
    </form>
  );
}
