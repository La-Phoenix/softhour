"use client";
import Image from "next/image";
import { useRef } from "react";

/** The real Soft Hour logo artwork as the hero, with a gentle tilt that follows the pointer. */
export function HeroImage() {
  const ref = useRef<HTMLDivElement>(null);
  const move = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse" || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const el = ref.current!, img = el.querySelector("img")!, r = el.getBoundingClientRect();
    img.style.transform = `rotateY(${((e.clientX - r.left) / r.width - 0.5) * 8}deg) rotateX(${-((e.clientY - r.top) / r.height - 0.5) * 8}deg)`;
  };
  const leave = () => { const img = ref.current?.querySelector("img"); if (img) img.style.transform = ""; };
  return (
    <div className="heroimg" ref={ref} onPointerMove={move} onPointerLeave={leave}>
      <div className="float"><div className="frame reveal">
        <Image src="/brand/logo.jpg" alt="Soft Hour: thrift sleepwear and loungewear. A blush satin pyjama top, black booty shorts and checkered lounge trousers." width={1052} height={1064} priority sizes="(max-width: 760px) 92vw, 620px" /></div></div>
    </div>
  );
}
