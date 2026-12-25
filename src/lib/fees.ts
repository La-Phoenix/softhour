/**
 * Paystack's published rate for Nigerian local payments (cards, transfer, USSD): 1.5% + ₦100, with the ₦100
 * waived under ₦2,500 and a ₦2,000 cap. Paystack changes pricing now and then: update here and in the admin note.
 * Source: https://paystack.com/pricing. Informational only; Paystack's own statement is the truth.
 */
export const PAYSTACK_FEE = { rate: 0.015, flatKobo: 10_000, waiveFlatBelowKobo: 250_000, capKobo: 200_000 } as const;

export function paystackFeeKobo(totalKobo: number, f = PAYSTACK_FEE): number {
  if (!(totalKobo > 0)) return 0;
  const fee = Math.round(totalKobo * f.rate) + (totalKobo < f.waiveFlatBelowKobo ? 0 : f.flatKobo);
  return Math.min(fee, f.capKobo);
}

/** What one order looks like once Paystack has taken its cut. */
export function breakdown(itemKobo: number, deliveryKobo: number) {
  const total = itemKobo + deliveryKobo, fee = paystackFeeKobo(total), net = total - fee;
  return { total, fee, net, leftForDelivery: net - itemKobo }; // leftForDelivery: what remains of the delivery fee if you want the full item price
}
