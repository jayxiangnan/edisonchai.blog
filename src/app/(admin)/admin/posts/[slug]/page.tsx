import { notFound } from "next/navigation";
import { databaseContentRepository } from "@/lib/content/database-repository";
import { categories } from "@/lib/content";
import { PostEditor } from "@/components/admin/post-editor";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ saved?: string }>;
};

export default async function EditPostPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const { saved } = await searchParams;
  const post = databaseContentRepository.draft(slug);
  if (!post) notFound();
  const savedNotice = saved === "draft" || saved === "published" ? saved : null;
  return (
    <div className="admin">
      <div className="admin-head"><h1>编辑文章</h1><span className={`badge ${post.draft ? "draft" : "published"}`}>{post.draft ? "草稿" : "已发布"}</span></div>
      <PostEditor initial={post} categories={categories()} isNew={false} savedNotice={savedNotice} />
    </div>
  );
}
