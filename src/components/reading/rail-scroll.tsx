"use client";

import { createPortal } from "react-dom";
import { useEffect, useRef, useState, type ReactNode } from "react";

export function RailScroll({ children, activeId }: { children: ReactNode; activeId?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const frame = useRef(0);
  const pointer = useRef<number | null>(null);
  const [tip, setTip] = useState<{ text: string; top: number } | null>(null);
  const [overflow, setOverflow] = useState(false);
  const [edges, setEdges] = useState({ before: false, after: false });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => {
      setOverflow(el.scrollHeight > el.clientHeight + 1);
      setEdges({ before: el.scrollTop > 1, after: el.scrollTop + el.clientHeight < el.scrollHeight - 1 });
      setTip(null);
    };
    const observer = new ResizeObserver(update);
    observer.observe(el);
    el.addEventListener("scroll", update, { passive: true });
    update();
    return () => { observer.disconnect(); el.removeEventListener("scroll", update); cancelAnimationFrame(frame.current); frame.current = 0; };
  }, []);
  useEffect(() => {
    const el = ref.current;
    if (!el || !activeId || !overflow) return;
    const active = Array.from(el.querySelectorAll<HTMLElement>("[data-rail-id]"))
      .find((item) => item.dataset.railId === activeId);
    if (!active) return;
    const top = active.offsetTop;
    if (top < el.scrollTop || top + active.offsetHeight > el.scrollTop + el.clientHeight)
      el.scrollTop = top - (el.clientHeight - active.offsetHeight) / 2;
  }, [activeId, overflow]);

  function reset() {
    pointer.current = null;
    cancelAnimationFrame(frame.current);
    frame.current = 0;
    ref.current?.querySelectorAll<HTMLElement>("[data-rail-id]").forEach(link => link.style.removeProperty("--proximity"));
    setTip(null);
  }
  function preview(target: EventTarget | null) {
    if (!(target instanceof Element)) return;
    const link = target.closest<HTMLAnchorElement>("a[data-rail-id]");
    if (!link) { setTip(null); return; }
    const rect = link.getBoundingClientRect();
    setTip({ text: link.getAttribute("aria-label") || "", top: Math.max(32, Math.min(window.innerHeight - 32, rect.top + rect.height / 2)) });
  }
  function move(y: number) {
    pointer.current = y;
    if (frame.current) return;
    frame.current = requestAnimationFrame(() => {
      frame.current = 0;
      const y = pointer.current;
      if (y === null) return;
      ref.current?.querySelectorAll<HTMLElement>("[data-rail-id]").forEach(link => {
        const rect = link.getBoundingClientRect();
        const distance = Math.abs(rect.top + rect.height / 2 - y);
        const strength = Math.max(0, 1 - distance / 88);
        link.style.setProperty("--proximity", String(strength * strength));
      });
    });
  }
  return <div className={`reading-rail-window${overflow ? " has-overflow" : ""}`}
    data-before={edges.before} data-after={edges.after}
    onPointerMove={(event) => move(event.clientY)}
    onPointerOver={(event) => preview(event.target)}
    onPointerLeave={reset}
    onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) reset(); }}
    onFocus={(event) => preview(event.target)}
    onScrollCapture={reset}>
    <div className="reading-rail-links" ref={ref}>{children}</div>
    {tip && typeof document !== "undefined" && createPortal(
      <span className="reading-rail-preview" style={{ top: tip.top }} aria-hidden="true">{tip.text}</span>, document.body)}
  </div>;
}
