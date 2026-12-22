import { notFound } from "next/navigation";
import { PostEditor } from "@/components/admin/post-editor";
import { isAuthenticated } from "@/lib/auth/session";
import { allNews } from "@/lib/news";
import { decodeRouteSlug } from "@/lib/content/slug";
export const dynamic = "force-dynamic";
export default async function EditNews({ params }: { params: Promise<{ slug: string }> }) {
  if (!(await isAuthenticated())) notFound();
  const slug = decodeRouteSlug((await params).slug);
  const item = allNews().find((entry) => entry.slug === slug);
  if (!item) notFound();
  return <div className="admin"><div className="admin-head"><h1>编辑资讯</h1></div><PostEditor initial={item} categories={Array.from(new Set([item.category, "资讯", "技术", "生活"]))} isNew={false} section="news" /></div>;
}
