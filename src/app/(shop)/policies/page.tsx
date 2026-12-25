import type { Metadata } from "next";
export const metadata: Metadata = { title: "Delivery, returns & privacy" };
export default function Policies() {
  const h = { fontSize: 28, margin: "40px 0 10px" } as const;
  return (
    <div className="wrap" style={{ maxWidth: 760, paddingTop: 28 }}>
      <h1 className="h" style={{ fontSize: "clamp(38px,8vw,64px)", margin: "0 0 8px", lineHeight: 1 }}>Delivery &amp; returns<span className="pk">.</span></h1>
      <p className="muted">Everything you need to know before you order.</p>
      <h2 className="h" style={h}>Delivery</h2><p className="muted" style={{ lineHeight: 1.8 }}>We pack every order in a black Soft Hour mailer and send it from Sagamu, Ogun State. Delivery fees depend on where you are and are shown at checkout before you pay. Prefer to collect? Choose pickup at GRA, Sagamu, for free. You&apos;ll get updates on WhatsApp as your order moves.</p>
      <h2 className="h" style={h}>Payment</h2><p className="muted" style={{ lineHeight: 1.8 }}>Pay securely by card, bank transfer or USSD through Paystack. We never see or store your card details. If you would rather talk first, message us on WhatsApp.</p>
      <h2 className="h" style={h}>Exchanges &amp; returns</h2><p className="muted" style={{ lineHeight: 1.8 }}>Wrong size? Message us within 7 days and we&apos;ll arrange an exchange. Thrift pieces are one of a kind, so exchanges depend on availability. Items must be unworn and unwashed.</p>
      <h2 className="h" style={h}>Your information</h2><p className="muted" style={{ lineHeight: 1.8 }}>We only ask for what we need to deliver your order: your name, phone, email and address. We use your phone number to update you about your order and never sell your details.</p>
    </div>
  );
}
