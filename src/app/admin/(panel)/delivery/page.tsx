import type { Metadata } from "next";
import { listZones, getSettings, listPublished } from "@/lib/catalog";
import { FeeCalculator } from "./FeeCalculator";
import { addZone, deleteZone, saveSettings, saveZone } from "../../actions";

export const metadata: Metadata = { title: "Delivery" };

export default async function Delivery({ searchParams }: { searchParams: Promise<{ msg?: string }> }) {
  const [{ msg }, zones, s, live] = await Promise.all([searchParams, listZones(), getSettings(), listPublished()]);
  const avg = live.length ? Math.round(live.reduce((n, p) => n + p.priceKobo, 0) / live.length / 100) : 10000; // a typical item, from your own prices
  return (
    <div className="pg" style={{ maxWidth: 760 }}>
      <h1 className="h">Delivery</h1><p style={{ color: "var(--muted)", marginTop: -8 }}>Set what each area costs. Customers see these at checkout.</p>
      {msg && <p className="flash" role="status">{msg}</p>}
      <div className="list" style={{ marginBottom: 16 }}>
        {zones.map((z) => (
          <form key={z.id} action={saveZone.bind(null, z.id)} className="lrow" data-testid="zone-row">
            <div style={{ flex: "2 1 160px" }}><label className="lab" htmlFor={`n-${z.id}`}>Area</label><input id={`n-${z.id}`} name="name" className="inp" defaultValue={z.name} /></div>
            <div style={{ flex: "1 1 110px" }}><label className="lab" htmlFor={`f-${z.id}`}>Fee (₦)</label><input id={`f-${z.id}`} name="fee" className="inp" inputMode="decimal" defaultValue={z.feeKobo / 100} /></div>
            <label className="chipx" style={{ display: "inline-flex", alignItems: "center", gap: 8, marginTop: 20 }}><input type="checkbox" name="active" defaultChecked={z.active} />Active</label>
            <button className="abtn solid" style={{ marginTop: 20 }}>Save</button>
            <button className="abtn danger" formAction={deleteZone.bind(null, z.id)} style={{ marginTop: 20 }} aria-label={`Remove ${z.name}`}>Remove</button>
          </form>))}
      </div>
      <form action={addZone} className="cardx" style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "flex-end", marginBottom: 28 }}>
        <div style={{ flex: "2 1 160px" }}><label className="lab" htmlFor="nz">New area</label><input id="nz" name="name" className="inp" placeholder="e.g. Abuja" /></div>
        <div style={{ flex: "1 1 110px" }}><label className="lab" htmlFor="nf">Fee (₦)</label><input id="nf" name="fee" className="inp" inputMode="decimal" placeholder="4500" /></div>
        <button className="abtn solid">Add area</button>
      </form>
      <FeeCalculator zones={zones.filter((z) => z.active).map((z) => ({ id: z.id, name: z.name, feeKobo: z.feeKobo }))} defaultItemNaira={avg} />
      <h2 className="h" style={{ fontSize: 24 }}>Store details</h2>
      <form action={saveSettings} className="cardx" style={{ display: "grid", gap: 14 }}>
        <div><label className="lab" htmlFor="pk">Pickup address</label><input id="pk" name="pickupAddress" className="inp" defaultValue={s.pickupAddress} /></div>
        <div><label className="lab" htmlFor="wa">WhatsApp number (international format, digits only)</label><input id="wa" name="whatsapp" className="inp" inputMode="numeric" defaultValue={s.whatsapp} /></div>
        <button className="abtn solid" style={{ justifySelf: "start" }}>Save details</button>
      </form>
    </div>
  );
}
