import { RouteButton } from "@/components/ui/route-button";
import type { Article } from "@/lib/content/types";

export function PostCard({ post }: { post: Article }) {
  return (
    <article className="post-card">
      <div className="meta">
        <span className="cat">{post.category}</span>
        <span className="date">{post.date}</span>
      </div>
      <h3><RouteButton className="route-title-button" href={`/blog/${post.slug}`}>{post.title}</RouteButton></h3>
      <p>{post.description}</p>
      <div className="foot">
        <span>{post.readingTime} MIN READ</span>
        <span className="arrow"><svg className="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg></span>
      </div>
    </article>
  );
}
