"use client";
export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="center" style={{ padding: "96px 24px", minHeight: "70vh" }}>
      <p className="sc" style={{ fontSize: 64, margin: 0, lineHeight: 1 }}>Sorry</p>
      <h1 className="h" style={{ fontSize: 30, margin: "8px 0 12px" }}>Something went wrong on our side</h1>
      <p className="muted" style={{ marginBottom: 24 }}>Nothing has been charged. Please try again.</p>
      <button className="btn" onClick={reset}>Try again</button>
    </div>
  );
}
