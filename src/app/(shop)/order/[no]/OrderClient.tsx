"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useCart } from "@/components/Providers";

/** Clears the bag once paid, keeps checking while a payment is confirming, and powers the retry button. */
export function OrderClient({ no, k, state }: { no: string; k: string; state: string }) {
  const router = useRouter(); const { clear } = useCart(); const [msg, setMsg] = useState("");
  useEffect(() => { if (state === "paid") clear(); }, [state]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (state !== "pending") return; let n = 0;
    const t = setInterval(() => { if (++n > 20) clearInterval(t); else router.refresh(); }, 3000); return () => clearInterval(t);
  }, [state, router]);
  useEffect(() => {
    const btn = document.querySelector<HTMLButtonElement>("[data-retry]"); if (!btn) return;
    const go = async () => {
      btn.disabled = true; setMsg("");
      const r = await fetch("/api/checkout", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ no, k }) }); const d = await r.json().catch(() => ({}));
      if (d.url) location.assign(d.url); else { setMsg(d.error || "Please try again."); btn.disabled = false; }
    };
    btn.addEventListener("click", go); return () => btn.removeEventListener("click", go);
  }, [no, k, state]);
  return msg ? <p className="alert" role="alert">{msg}</p> : null;
}
