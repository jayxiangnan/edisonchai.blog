import Link from "next/link";
import { notFound } from "next/navigation";
import { readingRepository } from "@/lib/reading/repository";
import { ChapterEditor } from "@/components/admin/chapter-editor";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string; chapter: string }> };

export default async function EditReadingChapterPage({ params }: Props) {
  const { slug, chapter } = await params;
  const series = readingRepository.get(slug);
  const item = series ? readingRepository.chapter(series.slug, chapter) : undefined;
  if (!series || !item) notFound();

  return (
    <div className="admin">
      <div className="admin-head">
        <div>
          <h1>编辑章节</h1>
          <p className="admin-subtitle"><Link href={`/admin/reading/${encodeURIComponent(series.slug)}`}>{series.title}</Link> / {item.title}</p>
        </div>
      </div>
      <ChapterEditor series={series} chapter={item} isNew={false} />
    </div>
  );
}
