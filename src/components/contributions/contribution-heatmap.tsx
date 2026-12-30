"use client";

import { useEffect, useRef, useState } from "react";
import type { ContributionCalendar } from "@/lib/github-contributions";

type Cell = {
  key: string;
  level?: 0 | 1 | 2 | 3 | 4;
  count?: number;
  future?: boolean;
  today?: boolean;
};

type Tooltip = {
  x: number;
  y: number;
  below: boolean;
  date: string;
  count?: number;
  placeholder: boolean;
};

const MONTHS = [
  "1月",
  "2月",
  "3月",
  "4月",
  "5月",
  "6月",
  "7月",
  "8月",
  "9月",
  "10月",
  "11月",
  "12月",
];
const WEEKDAYS = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];

const dateFormatter = new Intl.DateTimeFormat("zh-CN", {
  year: "numeric",
  month: "long",
  day: "numeric",
  timeZone: "UTC",
});

function day(date: string) {
  return new Date(`${date}T00:00:00Z`);
}

function weekIndex(date: Date, firstDay: Date) {
  return Math.floor((date.getTime() - firstDay.getTime()) / (7 * 24 * 60 * 60 * 1000));
}

function labelFor(date: string) {
  const d = day(date);
  return `${dateFormatter.format(d)} · ${WEEKDAYS[d.getUTCDay()]}`;
}

export function ContributionHeatmap({ calendar }: { calendar: ContributionCalendar }) {
  const [tip, setTip] = useState<Tooltip | null>(null);
  const [fullYear, setFullYear] = useState(false);
  const scrollArea = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (fullYear && scrollArea.current) {
      scrollArea.current.scrollLeft = scrollArea.current.scrollWidth;
    }
  }, [fullYear]);

  const start = day(calendar.days[0].date);
  const firstDay = new Date(start);
  firstDay.setUTCDate(firstDay.getUTCDate() - firstDay.getUTCDay());
  const today = calendar.endDate;

  const months: Array<{ label: string; column: number }> = [];
  let lastMonth = -1;
  for (const item of calendar.days) {
    const date = day(item.date);
    if (date.getUTCMonth() === lastMonth) continue;
    lastMonth = date.getUTCMonth();
    const col = weekIndex(date, firstDay);
    if (months.length && col - months[months.length - 1].column < 3) continue;
    months.push({ label: MONTHS[lastMonth], column: col });
  }

  // 补齐到整周，Today 之后的日期用占位格
  const totalWeeks = Math.ceil((calendar.days.length + start.getUTCDay()) / 7);
  const recentStart = Math.max(0, totalWeeks - 13);
  const byDate = new Map(calendar.days.map((d) => [d.date, d]));
  const cells: Cell[] = [];
  const cursor = new Date(firstDay);
  for (let i = 0; i < totalWeeks * 7; i += 1) {
    const iso = cursor.toISOString().slice(0, 10);
    const item = byDate.get(iso);
    if (item) {
      cells.push({ key: iso, level: item.level, count: item.count, today: iso === today });
    } else if (iso > today) {
      cells.push({ key: iso, future: true });
    } else {
      cells.push({ key: iso });
    }
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }

  function showTip(element: HTMLElement, cell: Cell) {
    if (cell.future || cell.count === undefined) {
      setTip(null);
      return;
    }
    const rect = element.getBoundingClientRect();
    const below = rect.top < 92;
    const x = Math.min(Math.max(rect.left + rect.width / 2, 90), window.innerWidth - 90);
    setTip({
      x,
      y: below ? rect.bottom + 10 : rect.top - 10,
      below,
      date: labelFor(cell.key),
      count: cell.count,
      placeholder: cell.count === undefined,
    });
  }

  useEffect(() => {
    if (!tip) return;
    const hide = () => setTip(null);
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") hide();
    };
    window.addEventListener("scroll", hide, true);
    window.addEventListener("resize", hide);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("scroll", hide, true);
      window.removeEventListener("resize", hide);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [tip]);

  return (
    <div className="contribution-calendar" data-full-year={fullYear} onClick={() => setTip(null)}>
      <div className="heat-mobile-toolbar">
        <span>{fullYear ? "过去一年" : "最近 13 周"}</span>
        <button type="button" aria-pressed={fullYear} onClick={() => setFullYear(!fullYear)}>
          {fullYear ? "收起" : "查看全年"}
        </button>
      </div>
    <div className="heat-wrap">
      <div className="heat-days" aria-hidden="true">
        <span>周一</span>
        <span>周三</span>
        <span>周五</span>
      </div>
        <div className="heat-body" ref={scrollArea}>
        <div className="heat-months heat-months-full" aria-hidden="true">
          {months.map((m) => (
            <span
              key={`${m.label}-${m.column}`}
              style={{ left: `calc(${m.column} * (var(--cell) + var(--gap)))` }}
            >
              {m.label}
            </span>
          ))}
        </div>
        <div className="heat-months heat-months-recent" aria-hidden="true">
          {months.filter(m => m.column >= recentStart).map(m => (
            <span key={`${m.label}-${m.column}`} style={{ left: `calc(${m.column - recentStart} * (var(--cell) + var(--gap)))` }}>{m.label}</span>
          ))}
        </div>
        <div
          className="heat"
          role="group"
          aria-label={`过去一年 GitHub 贡献热力图，共 ${calendar.totalContributions} 次贡献`}
        >
          {cells.map((c, index) => (
            <button
              key={c.key}
              type="button"
              disabled={c.count === undefined}
              tabIndex={c.key === today ? 0 : -1}
              data-level={c.level ?? undefined}
              data-week={Math.floor(index / 7) < recentStart ? "earlier" : "recent"}
              className={
                [c.today ? "is-today" : "", c.future ? "is-future" : ""]
                  .filter(Boolean)
                  .join(" ") || undefined
              }
              aria-label={
                c.count === undefined ? undefined : `${labelFor(c.key)}，${c.count} 次贡献`
              }
              onKeyDown={(event) => {
                const step = { ArrowLeft: -7, ArrowRight: 7, ArrowUp: -1, ArrowDown: 1 }[event.key];
                if (!step) return;
                event.preventDefault();
                const buttons = event.currentTarget.parentElement?.querySelectorAll("button");
                const next = buttons?.[index + step];
                if (next && !next.disabled) {
                  event.currentTarget.tabIndex = -1;
                  next.tabIndex = 0;
                  next.focus();
                }
              }}
              onMouseEnter={(event) => showTip(event.currentTarget, c)}
              onMouseLeave={() => setTip(null)}
              onFocus={(event) => showTip(event.currentTarget, c)}
              onBlur={() => setTip(null)}
              onClick={(event) => {
                event.stopPropagation();
                showTip(event.currentTarget, c);
              }}
            />
          ))}
        </div>
      </div>

      {tip && (
        <div
          className={`heat-tooltip${tip.below ? " is-below" : ""}`}
          style={{ left: tip.x, top: tip.y }}
          role="tooltip"
          aria-hidden="true"
        >
          <span className="heat-tooltip-date">{tip.date}</span>
          <strong className="heat-tooltip-count">{`${tip.count ?? 0} 次贡献`}</strong>
        </div>
      )}
    </div>
    </div>
  );
}
