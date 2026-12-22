import { PostEditor } from "@/components/admin/post-editor";
import { articleSchema, type Article } from "@/lib/content/types";
import { categories } from "@/lib/content";

export const dynamic = "force-dynamic";
export const metadata = { title: "新建文章" };

export default function NewPostPage() {
  const initial: Article = {
    ...articleSchema.parse({
      title: "Untitled",
      slug: "untitled-post",
      description: "在这里填写文章摘要",
      date: new Date().toISOString().slice(0, 10),
      category: "技术",
      tags: [],
      featured: false,
      draft: true,
      readingTime: 1,
    }),
    body: "## 开始写作\n\n",
  };
  return (
    <div className="admin">
      <div className="admin-head"><h1>新建文章</h1></div>
      <PostEditor initial={initial} categories={categories()} isNew />
    </div>
  );
}
