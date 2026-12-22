import "server-only";
import { articles, type Article } from "@/lib/content";
import { decodeRouteSlug } from "@/lib/content/slug";

export function categoryCounts(): Array<{ name: string; count: number }> {
  const all = articles();
  const map = new Map<string, number>();
  for (const item of all) map.set(item.category, (map.get(item.category) ?? 0) + 1);
  return [
    { name: "全部", count: all.length },
    ...Array.from(map, ([name, count]) => ({ name, count })),
  ];
}

export function relatedPosts(current: Article, limit = 2): Article[] {
  return articles()
    .filter((x) => x.slug !== current.slug)
    .map((x) => ({
      post: x,
      score:
        x.tags.filter((t) => current.tags.includes(t)).length * 2 +
        (x.category === current.category ? 1 : 0),
    }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || b.post.date.localeCompare(a.post.date))
    .slice(0, limit)
    .map((x) => x.post);
}

export function neighbors(slug: string) {
  const all = articles();
  const resolved = decodeRouteSlug(slug);
  const i = all.findIndex((x) => x.slug === resolved);
  return {
    prev: i > 0 ? all[i - 1] : undefined,
    next: i >= 0 && i < all.length - 1 ? all[i + 1] : undefined,
  };
}
