import { discoverableMemes, memePath } from "@/lib/memes/discovery";
import { seoPage } from "@/lib/seo";
import type { Metadata } from "next";
import Link from "next/link";
import { publicManagedMemes } from "@/lib/memes/repository";
import { MemeSubmission } from "@/components/memes/meme-submission";
import { MemeStudio } from "@/components/memes/meme-studio";

export const metadata = seoPage("/projects/memes", "表情包工坊", "搜索经典台词与表情模板，编辑字幕、制作 PNG 和 GIF，管理授权素材。");

export const dynamic = "force-dynamic";

export default async function MemePage({ searchParams }: { searchParams: Promise<{ template?: string | string[] }> }) {
  const { template } = await searchParams;
  return <>
    <header className="page-head">
      <p className="eyebrow"><i aria-hidden="true" /> PROJECT LAB / 表情包</p>
      <h1>表情包工坊</h1>
      <p>输入台词寻找画面，编辑字幕并下载表情包。</p>
      <Link href="/projects" className="text-link">← 返回项目</Link>
    </header>
    <nav aria-label="可检索的表情包图鉴">
      <h2>表情包图鉴</h2>
      <ul>{discoverableMemes().map(item => <li key={item.id}>
        <Link href={memePath(item.id)}>{item.title} · {item.caption}</Link>
      </li>)}</ul>
    </nav>
    <MemeStudio key={typeof template === "string" ? template : "default"} initialId={typeof template === "string" ? template : undefined} managed={publicManagedMemes()} />
    <MemeSubmission />
  </>;
}
