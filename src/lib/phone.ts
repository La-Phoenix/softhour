/** Normalise a Nigerian phone number to 234XXXXXXXXXX, or return null if it is not valid. */
export function normalizePhone(input: string): string | null {
  const digits = input.replace(/[\s\-()]/g, "").replace(/^\+/, "");
  if (/^234\d{10}$/.test(digits)) return digits;
  if (/^0\d{10}$/.test(digits)) return "234" + digits.slice(1);
  return null;
}
export const formatPhone = (n: string) => (n.startsWith("234") ? "0" + n.slice(3) : n);
export const whatsappLink = (text: string, number = "2349041567901") => `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
