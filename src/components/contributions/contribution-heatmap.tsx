import type { ContributionCalendar } from "@/lib/github-contributions";

const MONTHS = ["1月", "2月", "3月", "4月", "5月", "6月", "7月", "8月", "9月", "10月", "11月", "12月"];

function day(date: string) {
  return new Date(`${date}T00:00:00Z`);
}

function weekIndex(date: Date, firstDay: Date) {
  return Math.floor((date.getTime() - firstDay.getTime()) / (7 * 24 * 60 * 60 * 1000));
}

export function ContributionHeatmap({ calendar }: { calendar: ContributionCalendar }) {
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
  const cells: Array<{ key: string; level?: number; future?: boolean; today?: boolean }> = [];
  const byDate = new Map(calendar.days.map((d) => [d.date, d]));
  const cursor = new Date(firstDay);
  for (let i = 0; i < totalWeeks * 7; i += 1) {
    const iso = cursor.toISOString().slice(0, 10);
    const item = byDate.get(iso);
    if (item) {
      cells.push({ key: iso, level: item.level, today: iso === today });
    } else if (iso > today) {
      cells.push({ key: iso, future: true });
    } else {
      cells.push({ key: iso });
    }
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }

  return (
    <div className="heat-wrap">
      <div className="heat-days" aria-hidden="true"><span>周一</span><span>周三</span><span>周五</span></div>
      <div className="heat-body">
        <div className="heat-months" aria-hidden="true">
          {months.map((m) => (
            <span key={`${m.label}-${m.column}`} style={{ left: `calc(${m.column} * (var(--cell) + var(--gap)))` }}>{m.label}</span>
          ))}
        </div>
        <div className="heat" role="img" aria-label={`过去一年 GitHub 贡献热力图，共 ${calendar.totalContributions} 次贡献`}>
          {cells.map((c) => (
            <i
              key={c.key}
              data-level={c.level ?? undefined}
              className={[c.today ? "is-today" : "", c.future ? "is-future" : ""].filter(Boolean).join(" ") || undefined}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
