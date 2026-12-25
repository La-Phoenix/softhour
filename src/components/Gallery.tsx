"use client";
import Image from "next/image";
import { useRef, useState } from "react";
import { Play } from "./icons";

export function Gallery({ images, video, name }: { images: string[]; video?: string | null; name: string }) {
  const track = useRef<HTMLDivElement>(null); const [i, setI] = useState(0);
  const slides = images.length + (video ? 1 : 0);
  const go = (n: number) => track.current?.scrollTo({ left: n * track.current.clientWidth, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  return (
    <div className="gal" data-testid="gallery">
      <div className="gal-track" ref={track} tabIndex={0} aria-label={`${name} photos`} onScroll={(e) => setI(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
        onKeyDown={(e) => { if (e.key === "ArrowRight") go(Math.min(i + 1, slides - 1)); if (e.key === "ArrowLeft") go(Math.max(i - 1, 0)); }}>
        {images.map((src, n) => (
          <div className="slide" key={src}><Image src={src} alt={`${name}, photo ${n + 1} of ${images.length}`} fill priority={n === 0} sizes="(max-width: 760px) 100vw, 640px" className={src.startsWith("/brand/") ? "feather" : ""} /></div>))}
        {video && <div className="slide"><video src={video} controls playsInline preload="none" poster={images[0]} aria-label={`${name} video`} /></div>}
      </div>
      {slides > 1 && <div className="dots" role="group" aria-label="Choose photo">
        {Array.from({ length: slides }, (_, n) => <button key={n} className="dot" aria-label={n < images.length ? `Photo ${n + 1}` : "Video"} aria-current={n === i} onClick={() => go(n)} />)}
      </div>}
      {video && <button className="chip" style={{ marginTop: 6 }} onClick={() => go(slides - 1)}><Play size={14} />&nbsp;Watch video</button>}
    </div>
  );
}
