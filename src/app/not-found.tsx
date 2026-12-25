import Link from "next/link";
export default function NotFound() {
  return (
    <div className="center" style={{ padding: "96px 24px", minHeight: "70vh" }}>
      <p className="sc" style={{ fontSize: 80, margin: 0, lineHeight: 1 }}>Oops</p>
      <h1 className="h" style={{ fontSize: 34, margin: "8px 0 12px" }}>We couldn&apos;t find that page</h1>
      <p className="muted" style={{ marginBottom: 24 }}>It may have moved, or the link might be wrong.</p>
      <div className="ctas" style={{ justifyContent: "center" }}><Link href="/" className="btn">Back home</Link><Link href="/shop" className="btn-o">Shop</Link></div>
    </div>
  );
}
