import type { OrderStatus } from "./constants";

const NEXT: Record<OrderStatus, OrderStatus[]> = {
  new: ["packed", "cancelled"],
  packed: ["out", "cancelled"],
  out: ["delivered", "cancelled"],
  delivered: [],
  cancelled: [],
};
export const canTransition = (from: OrderStatus, to: OrderStatus) => NEXT[from].includes(to);
export const nextStatus = (s: OrderStatus): OrderStatus | null => (s === "new" ? "packed" : s === "packed" ? "out" : s === "out" ? "delivered" : null);
export const nextLabel = (s: OrderStatus) => ({ new: "Mark as packed", packed: "Send out for delivery", out: "Mark as delivered", delivered: "", cancelled: "" })[s];
