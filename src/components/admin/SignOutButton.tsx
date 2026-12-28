"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { btnGhost } from "@/components/admin/styles";
import { createClient } from "@/lib/supabase/client";

export function SignOutButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function signOut() {
    setBusy(true);
    await createClient().auth.signOut();
    router.replace("/admin/login");
    router.refresh();
  }

  return (
    <button type="button" onClick={signOut} disabled={busy} className={btnGhost}>
      Salir
    </button>
  );
}
