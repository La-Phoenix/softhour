import { NextResponse } from "next/server";
import { abandonOrder, createOrder, getOrderBySeq, OrderError, renewReference } from "@/lib/orders";
import { initializeTransaction } from "@/lib/paystack";
import { checkoutSchema } from "@/lib/validation";
import { clientIp, rateLimit } from "@/lib/rateLimit";
import { orderNo, seqFromNo } from "@/lib/schema";
import { SITE_URL } from "@/lib/constants";

const origin = (req: Request) => process.env.NEXT_PUBLIC_SITE_URL || new URL(req.url).origin || SITE_URL;
const back = (o: { seq: number; accessToken: string }, req: Request) => `${origin(req)}/order/${orderNo(o.seq)}?k=${o.accessToken}`;

export async function POST(req: Request) {
  if (!rateLimit("checkout:" + clientIp(req.headers), 10, 60_000)) return NextResponse.json({ error: "Too many attempts. Please wait a minute." }, { status: 429 });
  const body = await req.json().catch(() => null);
  const parsed = checkoutSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Please check your details.", fields: Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), i.message])) }, { status: 400 });
  if (parsed.data.hp_trap) return NextResponse.json({ error: "Something went wrong." }, { status: 400 });
  try {
    const { order } = await createOrder(parsed.data);
    try {
      const { url } = await initializeTransaction({ email: order.email, amountKobo: order.totalKobo, reference: order.reference, callbackUrl: back(order, req), metadata: { order: orderNo(order.seq), name: order.name } });
      return NextResponse.json({ url });
    } catch (e) {
      await abandonOrder(order.seq);
      console.error("[checkout] payment init failed", e);
      return NextResponse.json({ error: "We couldn't start the payment. Please try again in a moment." }, { status: 502 });
    }
  } catch (e) {
    if (e instanceof OrderError) return NextResponse.json({ error: e.message, code: e.code }, { status: 409 });
    console.error("[checkout]", e);
    return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
}

/** Retry payment for an order that is still waiting or failed (needs the order number and its private link token). */
export async function PUT(req: Request) {
  if (!rateLimit("retry:" + clientIp(req.headers), 10, 60_000)) return NextResponse.json({ error: "Too many attempts." }, { status: 429 });
  const { no, k } = (await req.json().catch(() => ({}))) as { no?: string; k?: string };
  const order = no ? await getOrderBySeq(seqFromNo(no)) : null;
  if (!order || !k || order.accessToken !== k) return NextResponse.json({ error: "Order not found." }, { status: 404 });
  if (order.paymentStatus === "paid") return NextResponse.json({ url: back(order, req) });
  const fresh = await renewReference(order.seq);
  if (!fresh) return NextResponse.json({ error: "This order has expired. Please check out again." }, { status: 409 });
  try { return NextResponse.json({ url: (await initializeTransaction({ email: fresh.email, amountKobo: fresh.totalKobo, reference: fresh.reference, callbackUrl: back(fresh, req) })).url }); }
  catch { return NextResponse.json({ error: "We couldn't start the payment. Please try again." }, { status: 502 }); }
}
