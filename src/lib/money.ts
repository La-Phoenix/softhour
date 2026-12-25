/** Money is stored as integer kobo everywhere. Never use floats for amounts. */
export const toKobo = (naira: number): number => Math.round(naira * 100);

export function formatNaira(kobo: number): string {
  const naira = kobo / 100;
  const hasFraction = Math.round(kobo) % 100 !== 0;
  return "₦" + naira.toLocaleString("en-NG", { minimumFractionDigits: hasFraction ? 2 : 0, maximumFractionDigits: 2 });
}
