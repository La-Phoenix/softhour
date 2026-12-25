import Image from "next/image";
import Link from "next/link";
import { HeroImage } from "@/components/HeroImage";
import { ProductCard } from "@/components/ProductCard";
import { Reveal } from "@/components/Reveal";
import { WhatsApp } from "@/components/icons";
import { getSettings, listPublished } from "@/lib/catalog";
import { whatsappLink } from "@/lib/phone";

const MARQUEE = "Comfy ♥ Cute ♥ Affordable ♥ Thrift pyjamas ♥ Booty shorts ♥ Checkered lounge trousers ♥ Singlets ♥ Long & short pyjama sets ♥";

export default async function Home() {
  const [featured, s] = await Promise.all([listPublished({ limit: 6 }), getSettings()]);
  return (
    <>
      <section className="wrap hero">
        <div>
          <p className="t eyebrow rise" style={{ "--d": ".1s" } as React.CSSProperties}>Thrift sleepwear &amp; loungewear</p>
          <h1 className="h"><span className="ln"><span style={{ "--d": ".2s" } as React.CSSProperties}>Good outfits</span></span><span className="ln"><span style={{ "--d": ".32s" } as React.CSSProperties}>for <em style={{ fontWeight: 500 }}>lazy</em></span></span><span className="ln"><span style={{ "--d": ".44s" } as React.CSSProperties}>days<span className="pk">.</span></span></span></h1>
          <p className="lede muted rise" style={{ "--d": ".8s" } as React.CSSProperties}>Softness you can feel, comfort you can live in. Pyjamas, booty shorts and checkered lounge pants, thrifted and sent to your door.</p>
          <div className="ctas rise" style={{ "--d": ".95s" } as React.CSSProperties}><Link href="/shop" className="btn">Shop the edit</Link><a className="btn-o" href={whatsappLink("Hi Soft Hour! I have a question.", s.whatsapp)}><WhatsApp size={18} />Chat on WhatsApp</a></div>
        </div>
        <HeroImage />
      </section>
      <div className="band" aria-hidden><div className="mq"><span>{MARQUEE}</span><span>{MARQUEE}</span></div></div>

      <section className="wrap sec" aria-labelledby="new">
        <div className="sechead"><div><p className="t muted" style={{ margin: "0 0 14px" }}>The lounge edit</p><h2 id="new" className="h">Just landed<span className="pk">.</span></h2></div><Link href="/shop" className="btn-o">View all</Link></div>
        <div className="grid">
          {featured.map((p, i) => <Reveal key={p.id} delay={i * 0.06}><ProductCard p={p} priority={i < 2} /></Reveal>)}
          <Reveal><div className="cta-card"><div><span className="beat pk" style={{ fontSize: 26 }}>♥</span><h3 className="h" style={{ margin: "12px 0 8px", fontSize: 24 }}>Singlets &amp; pyjama sets</h3><p className="muted" style={{ margin: 0, fontSize: 14 }}>New pieces land often. Ask what&apos;s in right now.</p></div>
            <a className="btn" href={whatsappLink("Hi Soft Hour! What singlets and pyjama sets do you have right now?", s.whatsapp)} style={{ marginTop: 20 }}>Ask on WhatsApp</a></div></Reveal>
        </div>
      </section>

      <section className="story"><div className="wrap">
        <div><p className="t" style={{ margin: "0 0 18px" }}>Our story</p><Reveal><blockquote className="h">Softness you can feel, comfort you can live in.</blockquote></Reveal></div>
        <div style={{ alignSelf: "flex-end" }}>
          <Reveal><div className="vrow"><span className="sc">Comfy</span><p>Pyjamas, shorts, lounge pants and singlets picked for how they feel on a slow day.</p></div></Reveal>
          <Reveal delay={0.08}><div className="vrow"><span className="sc">Cute</span><p>Satin pinks, gingham checks, tiny heart details.</p></div></Reveal>
          <Reveal delay={0.16}><div className="vrow"><span className="sc">Affordable</span><p>Thrift means good fabric without the full-price tag.</p></div></Reveal>
        </div></div></section>

      <section className="wrap sec"><div className="steps">
        <Reveal style={{ display: "flex", justifyContent: "center" }}><Image className="mailer" src="/brand/mailer.jpg" alt="The black Soft Hour delivery mailer that says: Your package is here!" width={724} height={1080} sizes="340px" /></Reveal>
        <div><p className="t muted" style={{ margin: "0 0 14px" }}>How it works</p><h2 className="h" style={{ margin: "0 0 28px", fontSize: "clamp(38px,8vw,62px)", lineHeight: 1 }}>Your package<br />is here<span className="pk">!</span></h2>
          <Reveal><div className="step"><span className="sc">1</span><div><h3>Pick your pieces</h3><p className="muted">No account needed. Just add to bag.</p></div></div></Reveal>
          <Reveal delay={0.08}><div className="step"><span className="sc">2</span><div><h3>Pay securely</h3><p className="muted">Card, bank transfer or USSD, or chat to us on WhatsApp.</p></div></div></Reveal>
          <Reveal delay={0.16}><div className="step"><span className="sc">3</span><div><h3>Unwrap something soft</h3><p className="muted">Packed in our black mailer from Sagamu.</p></div></div></Reveal></div>
      </div></section>
    </>
  );
}
