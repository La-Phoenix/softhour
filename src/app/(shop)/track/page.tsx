import type { Metadata } from "next";
import { TrackForm } from "./TrackForm";
export const metadata: Metadata = { title: "Track your order" };
export default function Track() {
  return (
    <div className="wrap" style={{ maxWidth: 720, paddingTop: 28 }}>
      <p className="t muted" style={{ margin: "0 0 14px" }}>No account? No problem.</p>
      <h1 className="h" style={{ margin: "0 0 28px", fontSize: "clamp(38px,8vw,60px)", lineHeight: 1 }}>Track your order<span className="pk">.</span></h1>
      <TrackForm />
    </div>
  );
}
