import { notFound, redirect } from "next/navigation";
import { getOrderByReference, markFailed, markPaid } from "@/lib/orders";
import { isMock } from "@/lib/paystack";
import { notifyPaid } from "@/lib/notify";
import { orderNo } from "@/lib/schema";
import { formatNaira } from "@/lib/money";

export const metadata = { title: "Demo payment", robots: { index: false } };
const allowed = () => isMock() && (process.env.NODE_ENV !== "production" || process.env.ALLOW_MOCK_PAY === "1");

export default async function MockPay({ searchParams }: { searchParams: Promise<{ reference?: string }> }) {
  if (!allowed()) notFound();
  const ref = (await searchParams).reference ?? ""; const order = await getOrderByReference(ref); if (!order) notFound();
  const back = `/order/${orderNo(order.seq)}?k=${order.accessToken}`;
  async function pay() { "use server"; if (!allowed()) return; const r = await markPaid(ref, order!.totalKobo); if (r.ok && !r.already) await notifyPaid(r.order); redirect(back); }
  async function fail() { "use server"; if (!allowed()) return; await markFailed(ref); redirect(back); }
  return (
    <div className="wrap" style={{ maxWidth: 460, paddingTop: 40 }}>
      <div className="summary pop" style={{ background: "#fff", color: "#1a1a1a" }}>
        <p style={{ margin: "0 0 4px", fontSize: 12, color: "#555" }}>Demo payment page (this stands in for Paystack until live keys are added)</p>
        <p style={{ margin: "0 0 20px", fontSize: 24, fontWeight: 600 }}>Pay {formatNaira(order.totalKobo)}</p>
        <form action={pay}><button className="btn full" style={{ background: "#151111", color: "#fff" }} data-testid="mock-pay">Pay now</button></form>
        <form action={fail}><button className="btn-o full" style={{ marginTop: 10, color: "#1a1a1a", borderColor: "#1a1a1a" }} data-testid="mock-fail">Simulate a failed payment</button></form>
      </div>
    </div>
  );
}
