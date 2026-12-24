import { lifeTrackRepository } from "@/lib/life-track";
import { SectionHeading } from "@/components/ui/section-heading";
import { SectionEmpty } from "@/components/ui/section-empty";

export const dynamic = "force-dynamic";
export const metadata = { title: "生活轨迹", description: "去过的地方、生活片段与重要事件" };

export default function LifePage() {
  const entries = lifeTrackRepository.published();
  return <section className="section life-page"><SectionHeading index="01 / LIFE LOG" title="生活轨迹" /><p className="life-intro">一些走过的地方，一些值得记下来的日子。</p>{entries.length ? <div className="life-timeline">{entries.map((entry) => <article className="life-entry" key={entry.id}><time dateTime={entry.date}>{entry.date}</time><div className="life-entry-body"><div className="life-entry-meta"><span>{entry.category}</span>{entry.place && <span>{entry.place}</span>}</div><h2>{entry.title}</h2><p>{entry.summary}</p>{entry.detail && <details><summary>展开记录</summary><p>{entry.detail}</p></details>}</div></article>)}</div> : <SectionEmpty eyebrow="LIFE / JOURNAL" title="新的轨迹，等一次真实记录" description="去过的地方、日常片段和重要事件会按时间整理在这里。" />}</section>;
}
