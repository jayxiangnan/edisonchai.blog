"use client";

import { useState } from "react";
import Link from "next/link";

export function SeriesRail({ series, chapters }: {
  series: string;
  chapters: { slug: string; title: string }[];
}) {
  const [open, setOpen] = useState(false);
  return (
    <nav className={`reading-rail${open ? " is-open" : ""}`} aria-label="连载章节速览"
      onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}
      onKeyDown={(event) => { if (event.key === "Escape") setOpen(false); }}>
      <button type="button" className="reading-rail-toggle" aria-expanded={open}
        onClick={() => setOpen(!open)}>目录</button>
      <div className="reading-rail-links">
        {chapters.map((chapter) => (
          <Link key={chapter.slug} href={`/reading/${encodeURIComponent(series)}/${encodeURIComponent(chapter.slug)}`}>
            <span className="reading-rail-tick" aria-hidden="true" />
            <span className="reading-rail-label">{chapter.title}</span>
          </Link>
        ))}
      </div>
    </nav>
  );
}
