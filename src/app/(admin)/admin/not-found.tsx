import Link from "next/link";
import { EmptyState } from "@/components/ui/empty-state";

/** 后台未找到（如编辑不存在的文章 slug）。 */
export default function AdminNotFound() {
  return (
    <div className="admin">
      <EmptyState
        code="404"
        eyebrow="ADMIN / NOT FOUND"
        title="没有找到这篇文章"
        description="它可能已被删除，或链接有误。回到内容管理看看现有的文章吧。"
        compact
        links={
          <Link className="btn btn-primary" href="/admin">
            <svg className="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11l9-8 9 8M5 10v10h14V10" /></svg>
            返回内容管理
          </Link>
        }
      />
    </div>
  );
}
