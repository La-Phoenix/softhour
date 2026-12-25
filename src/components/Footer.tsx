import Link from "next/link";
import { BRAND } from "@/lib/constants";
import { InstallLink } from "./InstallPrompt";

export function Footer({ whatsapp }: { whatsapp: string }) {
  return (
    <footer className="foot"><div className="wrap">
      <div><div className="logo"><span className="sc">Soft</span><span className="h">Hour</span></div><p className="muted" style={{ margin: "8px 0 0", fontSize: 14 }}>Thrift sleepwear &amp; loungewear<br />{BRAND.address}</p></div>
      <div><a href={`https://wa.me/${whatsapp}`}>WhatsApp +{whatsapp.replace(/^(\d{3})(\d{3})(\d{3})(\d{4})$/, "$1 $2 $3 $4")}</a><a href={`https://instagram.com/${BRAND.instagram}`}>Instagram @{BRAND.instagram}</a><a href={`https://tiktok.com/@${BRAND.tiktok}`}>TikTok @{BRAND.tiktok}</a></div>
      <div><Link href="/shop">Shop</Link><Link href="/track">Track your order</Link><Link href="/policies">Delivery &amp; returns</Link><InstallLink /></div>
      <div style={{ alignSelf: "flex-end" }}><span className="hand" style={{ fontSize: 34 }}>Thanks for choosing Soft Hour</span> <span className="beat pk">♥</span></div>
    </div></footer>
  );
}
