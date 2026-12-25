export const metadata = { title: "Offline" };
export default function Offline() {
  return (
    <div className="center" style={{ padding: "96px 24px", minHeight: "100vh" }}>
      <p className="sc" style={{ fontSize: 64, margin: 0, lineHeight: 1 }}>Offline</p>
      <h1 className="h" style={{ fontSize: 28, margin: "8px 0 12px" }}>You&apos;re offline right now</h1>
      <p className="muted">Check your connection and try again. Your bag is saved on this phone.</p>
    </div>
  );
}
