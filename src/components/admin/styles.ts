export const field =
  "h-11 w-full rounded-xl border border-line bg-ink px-3 text-base outline-none placeholder:text-zinc-600 focus:border-brand";

const button = "inline-flex h-11 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50";

export const btnPrimary = `${button} bg-brand text-ink hover:bg-brand-hover`;
export const btnGhost = `${button} border border-line bg-surface-2 text-white hover:bg-line`;
export const btnDanger = `${button} border border-red-900 text-red-300 hover:bg-red-950/40`;

export const iconBtn =
  "flex size-11 shrink-0 items-center justify-center rounded-xl border border-line bg-surface-2 text-white transition-colors hover:bg-line disabled:cursor-not-allowed disabled:opacity-40";

export const card = "rounded-2xl border border-line bg-surface p-4 sm:p-5";
