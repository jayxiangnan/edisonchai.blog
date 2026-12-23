"use client";

import { RailScroll } from "./rail-scroll";
import { useState } from "react";

export function SeriesRail({ chapters }: {
  chapters: { slug: string; title: string }[];
}) {
  const [open, setOpen] = useState(false);
  return (
    <nav className={`reading-rail${open ? " is-open" : ""}`} aria-label="连载章节速览"
      onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}
      onKeyDown={(event) => { if (event.key === "Escape") setOpen(false); }}>
      <button type="button" className="reading-rail-toggle" aria-expanded={open}
        onClick={() => setOpen(!open)}>目录</button>
      <RailScroll>
        {chapters.map((chapter) => (
          <button key={chapter.slug} type="button" data-rail-id={chapter.slug} aria-label={chapter.title}
            onClick={() => {
              setOpen(false);
              const row = document.getElementById(`chapter-${chapter.slug}`);
              row?.scrollIntoView({ block: "start", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
            }}>
            <span className="reading-rail-tick" aria-hidden="true" />
            <span className="reading-rail-label">{chapter.title}</span>
          </button>
        ))}
      </RailScroll>
    </nav>
  );
}
