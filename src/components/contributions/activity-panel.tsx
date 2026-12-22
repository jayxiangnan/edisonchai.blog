import Link from "next/link";
import { getGitHubContributions } from "@/lib/github-contributions";
import { site } from "@/lib/site";
import { ContributionHeatmap } from "./contribution-heatmap";

function longestStreak(days: Array<{ date: string; count: number }>) {
  let best = 0;
  let current = 0;
  for (const d of days) {
    current = d.count > 0 ? current + 1 : 0;
    best = Math.max(best, current);
  }
  return best;
}

export async function ActivityPanel({ articleCount }: { articleCount: number }) {
  const calendar = await getGitHubContributions();

  return (
    <section className="activity" aria-labelledby="activity-heading">
      <div className="activity-head">
        <h3 id="activity-heading">活动面板</h3>
        <span className="eyebrow"><i aria-hidden="true" />过去一年</span>
      </div>
      {calendar ? (
        <>
          <ContributionHeatmap calendar={calendar} />
          <div className="activity-foot">
            <dl className="stats">
              <div><dt>贡献</dt><dd id="stat-total">{calendar.totalContributions.toLocaleString("en-US")}</dd></div>
              <div><dt>活跃天数</dt><dd id="stat-days">{calendar.activeDays}</dd></div>
              <div><dt>最长连续</dt><dd>{longestStreak(calendar.days)}<small>天</small></dd></div>
              <div><dt>文章</dt><dd>{articleCount}<small>篇</small></dd></div>
            </dl>
            <div className="heat-legend" aria-label="贡献数量由少到多">
              <span>少</span>
              {[0, 1, 2, 3, 4].map((level) => <i key={level} data-level={level} />)}
              <span>多</span>
            </div>
          </div>
        </>
      ) : (
        <div className="activity-empty">
          <p>暂无 GitHub 活动数据。配置 <code>GITHUB_TOKEN</code> 后会显示过去一年的贡献热力图。</p>
          <Link className="text-link" href={site.github} target="_blank" rel="noreferrer">访问 GitHub ↗</Link>
        </div>
      )}
    </section>
  );
}
