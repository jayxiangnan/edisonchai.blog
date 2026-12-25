import type { Metadata } from "next";
import Link from "next/link";
import { publicManagedMemes } from "@/lib/memes/repository";
import { MemeSubmission } from "@/components/memes/meme-submission";
import { MemeStudio } from "@/components/memes/meme-studio";

export const metadata: Metadata = { title: "表情包工坊", description: "搜索经典台词，选择插画模板并生成表情包。" };

export const dynamic = "force-dynamic";

export default function MemePage() {
  return <>
    <header className="page-head">
      <p className="eyebrow"><i aria-hidden="true" /> PROJECT LAB / 表情包</p>
      <h1>表情包工坊</h1>
      <p>输入台词寻找画面，编辑字幕并下载表情包。</p>
      <Link href="/projects" className="text-link">← 返回项目</Link>
    </header>
    <MemeStudio managed={publicManagedMemes()} />
    <MemeSubmission />
  </>;
}
