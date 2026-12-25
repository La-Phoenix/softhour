import type { OrderStatus } from "@/lib/constants";
const STEPS = ["Order placed", "Packed", "On the way", "Delivered"];
const IDX: Record<OrderStatus, number> = { new: 0, packed: 1, out: 2, delivered: 3, cancelled: -1 };

export function Timeline({ status }: { status: OrderStatus }) {
  if (status === "cancelled") return <p className="alert" style={{ margin: 0 }}>This order was cancelled.</p>;
  const at = IDX[status];
  return <ol className="timeline" style={{ listStyle: "none", padding: 0, margin: 0 }} aria-label="Order progress">{STEPS.map((s, i) => <li key={s} className={i < at ? "done" : ""} aria-current={i === at ? "step" : undefined}><i className={i <= at ? "on" : ""} /><span style={{ fontWeight: i === at ? 600 : 400 }}>{s}</span></li>)}</ol>;
}
