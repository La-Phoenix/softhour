"use client";
import { useActionState } from "react";
import { trackOrder, type TrackState } from "./actions";
import { Timeline } from "@/components/Timeline";
import { STATUS_LABEL } from "@/lib/constants";
import { formatNaira } from "@/lib/money";

export function TrackForm() {
  const [s, action, pending] = useActionState<TrackState, FormData>(trackOrder, {});
  return (
    <>
      <form action={action} style={{ display: "grid", gap: 14 }}>
        <div className="two"><div className="field" style={{ margin: 0 }}><label className="lab" htmlFor="t-no">Order number</label><input id="t-no" name="no" className="inp" placeholder="SH-1042" autoCapitalize="characters" required /></div>
          <div className="field" style={{ margin: 0 }}><label className="lab" htmlFor="t-phone">Phone used at checkout</label><input id="t-phone" name="phone" type="tel" inputMode="tel" className="inp" placeholder="0801 234 5678" required /></div></div>
        <button className="btn" disabled={pending}>{pending ? "Looking…" : "Track order"}</button>
      </form>
      {s.error && <p className="alert" role="alert" style={{ marginTop: 20 }} data-testid="track-error">{s.error}</p>}
      {s.found && <div className="summary pop" style={{ marginTop: 28 }} data-testid="track-result">
        <p className="t muted" style={{ margin: "0 0 6px" }}>Order {s.found.no}</p>
        <p className="h" style={{ margin: "0 0 20px", fontSize: 28 }}>{s.found.paid ? STATUS_LABEL[s.found.status] : "Waiting for payment"}</p>
        {s.found.paid && <Timeline status={s.found.status} />}
        <div style={{ marginTop: 18 }}>{s.found.items.map((i, n) => <div className="sline" key={n}><span style={{ flex: 1 }}>{i.qty} × {i.name} <span className="muted">({i.size})</span></span></div>)}
          <div className="sum-t big"><span>Total</span><span>{formatNaira(s.found.totalKobo)}</span></div></div></div>}
    </>
  );
}
