export function parseClock(value: string): number | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(value.trim());
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours > 23 || minutes > 59) return null;
  return hours * 60 + minutes;
}

export function isKitchenOpen(
  nowMinutes: number,
  openingTime: string,
  closingTime: string,
): boolean {
  const opening = parseClock(openingTime);
  const closing = parseClock(closingTime);
  if (opening === null || closing === null) return true;
  if (opening === closing) return true;
  if (opening < closing) {
    return nowMinutes >= opening && nowMinutes < closing;
  }
  return nowMinutes >= opening || nowMinutes < closing;
}

export function minutesInTimeZone(date: Date, timeZone: string): number {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const hour = Number(parts.find((part) => part.type === "hour")?.value ?? "0");
  const minute = Number(parts.find((part) => part.type === "minute")?.value ?? "0");
  return hour * 60 + minute;
}

/** Corte del día de negocio: antes de esta hora cuenta como el día anterior (la cocina cierra 01:30). */
const BUSINESS_DAY_CUTOFF_HOURS = 6;

/** Día de negocio (YYYY-MM-DD). Un pedido de 00:30 pertenece al turno de la noche anterior. */
export function businessDay(date: Date, timeZone = "America/Argentina/Buenos_Aires"): string {
  const shifted = new Date(date.getTime() - BUSINESS_DAY_CUTOFF_HOURS * 60 * 60 * 1000);
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(shifted);
}

export const STORE_TIME_ZONE = "America/Argentina/Buenos_Aires";
