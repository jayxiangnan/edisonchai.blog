import { PostEditor } from "@/components/admin/post-editor";
import { type Article } from "@/lib/content/types";
export const dynamic = "force-dynamic";
export default function NewNews() {
  const initial: Article = { title: "", slug: "", description: "", date: new Date().toISOString().slice(0, 10), category: "资讯", tags: [], featured: false, draft: true, readingTime: 1, media: [], body: "" };
  return <div className="admin"><div className="admin-head"><h1>新建资讯</h1></div><PostEditor initial={initial} categories={["资讯", "技术", "生活"]} isNew section="news" /></div>;
}
