import type { Metadata } from "next";
import { site } from "@/lib/site";
import { OrbitPortrait } from "@/components/home/orbit-portrait";

export const metadata: Metadata = { title: "关于" };

export default function About() {
  return (
    <>
      <header className="page-head">
        <p className="eyebrow"><i aria-hidden="true" />ABOUT / 关于</p>
        <h1>关于我</h1>
        <p>写代码，也写下那些在工作与生活里慢慢变清楚的事。</p>
      </header>
      <div className="about-layout">
        <div className="prose">
          <h2>此刻</h2>
          <p>我在银川，关心产品如何变得更有用，也关心工具是否为人留出了呼吸的空间。比起追逐每一个新名词，我更愿意在真实的问题前多停留一会儿。</p>
          <h2>写什么</h2>
          <p>这里会有软件开发、产品设计、学习方法与平常生活。它们看似分散，却都和同一个问题有关：如何更清醒地生活与创造。</p>
          <h2>联系</h2>
          <p>欢迎写信到 <a href={`mailto:${site.email}`}>{site.email}</a>。我会认真读完。</p>
        </div>
        <aside>
          <div className="about-card">
            <div className="about-avatar">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/avatar.jpg" alt="Edison 的照片" />
            </div>
            <h3>Edison Chai</h3>
            <p>银川 · 写代码，也写下长期思考</p>
          </div>
          <dl className="fact-list">
            <div><dt>所在地</dt><dd>银川</dd></div>
            <div><dt>关注</dt><dd>产品 · 工具 · 写作</dd></div>
            <div><dt>邮箱</dt><dd><a href={`mailto:${site.email}`}>联系</a></dd></div>
            <div><dt>GitHub</dt><dd><a href={site.github} target="_blank" rel="noreferrer">jayxiangnan ↗</a></dd></div>
          </dl>
        </aside>
      </div>
    </>
  );
}
