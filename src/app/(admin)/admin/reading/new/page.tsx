import { SeriesEditor } from "@/components/admin/series-editor";

export const metadata = { title: "新建系列" };

export default function NewReadingSeriesPage() {
  return (
    <div className="admin">
      <div className="admin-head">
        <div>
          <h1>新建连载系列</h1>
          <p className="admin-subtitle">先建立目录，再添加章节或导入 Markdown 文件。</p>
        </div>
      </div>
      <SeriesEditor isNew />
    </div>
  );
}
