"use client";
import { useEffect, useRef, type ReactNode, type CSSProperties } from "react";

/** Fades content up as it scrolls into view. Content is visible without JavaScript and under reduced motion. */
export function Reveal({ children, delay = 0, className = "", as: Tag = "div", style }: { children: ReactNode; delay?: number; className?: string; as?: "div" | "section" | "li" | "article" | "p"; style?: CSSProperties }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    if (!("IntersectionObserver" in window)) { el.classList.add("in"); return; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { el.classList.add("in"); io.disconnect(); } }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    io.observe(el); return () => io.disconnect();
  }, []);
  const T = Tag as "div";
  return <T ref={ref as never} className={`rv ${className}`} style={{ "--d": `${delay}s`, ...style } as CSSProperties}>{children}</T>;
}
