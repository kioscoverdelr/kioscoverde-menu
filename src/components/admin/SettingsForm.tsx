"use client";

import { useState } from "react";
import type { SettingsInput } from "@/app/admin/actions";
import { btnPrimary, card, field } from "@/components/admin/styles";
import type { StoreSettings } from "@/lib/types";

type SettingsFormProps = {
  settings: StoreSettings;
  disabled: boolean;
  onSave: (input: SettingsInput) => void;
};

// Se monta con key desde el padre cuando cambian los datos guardados.
export function SettingsForm({ settings, disabled, onSave }: SettingsFormProps) {
  const [form, setForm] = useState<SettingsInput>({
    storeName: settings.storeName,
    whatsappNumber: settings.whatsappNumber,
    transferAlias: settings.transferAlias,
    openingTime: settings.openingTime,
    closingTime: settings.closingTime,
  });

  function update<K extends keyof SettingsInput>(key: K, value: SettingsInput[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  return (
    <section aria-labelledby="settings-title" className={card}>
      <h2 id="settings-title" className="text-lg font-bold">
        Configuración del local
      </h2>
      <form
        className="mt-4 grid gap-4 sm:grid-cols-2"
        onSubmit={(event) => {
          event.preventDefault();
          onSave(form);
        }}
      >
        <Field label="Nombre del local">
          <input className={field} value={form.storeName} onChange={(e) => update("storeName", e.target.value)} />
        </Field>
        <Field label="WhatsApp (con código de país)">
          <input
            className={field}
            inputMode="numeric"
            value={form.whatsappNumber}
            onChange={(e) => update("whatsappNumber", e.target.value)}
          />
        </Field>
        <Field label="Alias de transferencia">
          <input className={field} value={form.transferAlias} onChange={(e) => update("transferAlias", e.target.value)} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Abre cocina">
            <input type="time" className={field} value={form.openingTime} onChange={(e) => update("openingTime", e.target.value)} />
          </Field>
          <Field label="Cierra cocina">
            <input type="time" className={field} value={form.closingTime} onChange={(e) => update("closingTime", e.target.value)} />
          </Field>
        </div>
        <div className="sm:col-span-2">
          <button type="submit" disabled={disabled} className={btnPrimary}>
            Guardar configuración
          </button>
        </div>
      </form>
    </section>
  );
}

export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-sm font-medium text-muted">{label}</span>
      {children}
    </label>
  );
}
