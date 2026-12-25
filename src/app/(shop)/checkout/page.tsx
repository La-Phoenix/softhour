import type { Metadata } from "next";
import { CheckoutForm } from "./CheckoutForm";
import { getSettings, listZones } from "@/lib/catalog";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };
export default async function CheckoutPage() {
  const [zones, s] = await Promise.all([listZones(true), getSettings()]);
  return (
    <div className="wrap" style={{ paddingTop: 20 }}>
      <h1 className="h" style={{ margin: "0 0 24px", fontSize: "clamp(38px,8vw,60px)", lineHeight: 1 }}>Checkout<span className="pk">.</span></h1>
      <CheckoutForm zones={zones.map((z) => ({ id: z.id, name: z.name, feeKobo: z.feeKobo }))} pickup={s.pickupAddress} />
    </div>
  );
}
