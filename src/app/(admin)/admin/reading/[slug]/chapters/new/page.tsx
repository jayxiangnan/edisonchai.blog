import Link from "next/link";
import { notFound } from "next/navigation";
import { readingRepository } from "@/lib/reading/repository";
import { ChapterEditor } from "@/components/admin/chapter-editor";

export const dynamic = "force-dynamic";
export const metadata = { title: "新建章节" };

type Props = { params: Promise<{ slug: string }> };

export default async function NewReadingChapterPage({ params }: Props) {
  const { slug } = await params;
  const series = readingRepository.get(slug);
  if (!series) notFound();

  return (
    <div className="admin">
      <div className="admin-head">
        <div>
          <h1>新建章节</h1>
          <p className="admin-subtitle"><Link href={`/admin/reading/${encodeURIComponent(series.slug)}`}>{series.title}</Link> / 新章节</p>
        </div>
      </div>
      <ChapterEditor series={series} isNew />
    </div>
  );
}
