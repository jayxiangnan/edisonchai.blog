import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { discoverableMeme, memePath } from "@/lib/memes/discovery";
import { jsonLd, seoPage, siteUrl } from "@/lib/seo";

export const dynamic = "force-dynamic";
function previewImage(image: string) {
  return image.startsWith("/memes/") && image.endsWith(".svg") ? image.replace(/\.svg$/, ".png") : image;
}
type Props = { params: Promise<{ id: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const item = discoverableMeme(id);
  if (!item) notFound();
  const title = `${item.title} · 表情包`;
  const description = `${item.description}。常用文字：${item.caption}。相关关键词：${item.aliases.join("、")}。`;
  const base = seoPage(memePath(id), title, description);
  return { ...base, openGraph: { ...base.openGraph, images: [{ url: siteUrl(previewImage(item.image)), alt: item.description }] } };
}
export default async function MemeDetail({ params }: Props) {
  const { id } = await params;
  const item = discoverableMeme(id);
  if (!item) notFound();
  const data = { "@context": "https://schema.org", "@type": "ImageObject", name: item.title,
    description: item.description, contentUrl: siteUrl(previewImage(item.image)), url: siteUrl(memePath(id)),
    caption: item.caption, keywords: item.aliases.join(", ") };
  return <article className="page-head">
    <Link href="/projects/memes" className="text-link">← 表情包工坊</Link>
    <h1>{item.title} · 表情包</h1>
    <img src={previewImage(item.image)} alt={item.description} style={{ maxWidth: "100%", width: 480, borderRadius: 16 }} />
    <p>{item.description}</p>
    <p>常用文字：{item.caption}</p>
    <p>相关关键词：{item.aliases.join("、")}</p>
    {item.attribution && <p>来源：{item.attribution}</p>}
    <Link href={`/projects/memes?template=${encodeURIComponent(id)}`}>在工坊中使用 →</Link>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(data) }} />
  </article>;
}
