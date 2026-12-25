import { NextResponse } from "next/server";
import { confirmPayment, isMock, verifySignature } from "@/lib/paystack";
import { notifyPaid } from "@/lib/notify";
import { markFailed } from "@/lib/orders";

export async function POST(req: Request) {
  if (isMock()) return new NextResponse("Not found", { status: 404 });
  const raw = await req.text(); // the signature is computed over the exact raw bytes
  const sig = req.headers.get("x-paystack-signature");
  // Newer dashboards show a separate "webhook signing secret"; accept it, or the secret key (classic behaviour).
  const secrets = [process.env.PAYSTACK_WEBHOOK_SECRET, process.env.PAYSTACK_SECRET_KEY].filter(Boolean) as string[];
  if (!secrets.some((k) => verifySignature(raw, sig, k))) return new NextResponse("Invalid signature", { status: 401 });
  let evt: { event?: string; data?: { reference?: string } };
  try { evt = JSON.parse(raw); } catch { return new NextResponse("Bad request", { status: 400 }); }
  const ref = evt.data?.reference;
  if (!ref) return NextResponse.json({ received: true });
  try {
    if (evt.event === "charge.success") {
      const r = await confirmPayment(ref); // ask Paystack directly; never trust the body alone
      if (r.ok && !r.already) await notifyPaid(r.order);
    } else if (evt.event === "charge.failed") await markFailed(ref);
    return NextResponse.json({ received: true });
  } catch (e) { console.error("[webhook]", e); return new NextResponse("Error", { status: 500 }); } // 5xx makes Paystack retry
}
