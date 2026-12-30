"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";

const ASSETS = "/projects/cihuishiguang";

type ZoomImage = { src: string; alt: string; width: number; height: number };

const COPY = {
  chat: {
    title: "输入一句，立刻读懂",
    desc: "首页胶囊「英汉互译」进入，中英互译即输即得，附带释义与用法提示，适合把阅读里遇到的表达就地查清。",
  },
  poster: {
    title: "把一句话，做成一张能分享的长图",
    desc: "白底排版、内容自适应，右下角自带指向首页的小程序码；发给朋友后，对方点开即可回到词汇时光继续阅读。",
  },
};

export function CihuiShowcase() {
  const [tab, setTab] = useState<"chat" | "poster">("chat");
  const [qrOpen, setQrOpen] = useState(false);
  const [zoom, setZoom] = useState<ZoomImage | null>(null);

  useEffect(() => {
    if (!qrOpen && !zoom) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setQrOpen(false);
        setZoom(null);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [qrOpen, zoom]);

  const openZoom = (src: string, alt: string, width: number, height: number) =>
    setZoom({ src, alt, width, height });

  return (
    <>
      <section className="cihui-hero" aria-label="项目宣传头图">
        <div className="cihui-hero-inner">
          <p className="cihui-kicker">VOCAB · TIME / WECHAT MINI PROGRAM</p>
          <h2>
            不只是背单词，
            <br />
            而是在<em>真实内容里</em>遇见它。
          </h2>
          <p className="cihui-hero-desc">
            每天凌晨备好新鲜英文素材，打开就有一篇值得读的内容。点词即查、逐段译文、全文朗读，遇到想分享的句子还能一键译解成白底长图，带着首页小程序码发给朋友。
          </p>
          <div className="cihui-hero-tags">
            <span className="tag">
              <i aria-hidden="true" />
              真实内容
            </span>
            <span className="tag">
              <i aria-hidden="true" />
              分级词库
            </span>
            <span className="tag">
              <i aria-hidden="true" />
              英汉互译
            </span>
            <span className="tag violet">
              <i aria-hidden="true" />
              每日更新
            </span>
          </div>
          <div className="cihui-hero-cta">
            <button className="btn cihui-primary" type="button" onClick={() => setQrOpen(true)}>
              <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 18h2v2h-2zM14 20h2" />
              </svg>
              扫码体验小程序
            </button>
            <a className="btn btn-secondary" href="#cihui-features">
              了解功能 ↓
            </a>
          </div>
        </div>
        <div className="cihui-visual">
          <div className="cihui-orbit" aria-hidden="true" />
          <div className="cihui-phone-stack">
            <div className="cihui-phone-frame">
              <Image
                src={`${ASSETS}/shot-home.webp`}
                alt="词汇时光小程序首页"
                width={612}
                height={1088}
                unoptimized
              />
            </div>
            <button
              className="cihui-qr-float"
              type="button"
              onClick={() => setQrOpen(true)}
              aria-label="查看小程序码"
            >
              <Image
                src={`${ASSETS}/wxacode.jpg`}
                alt="词汇时光小程序码"
                width={430}
                height={430}
                unoptimized
              />
              <span>微信扫一扫</span>
            </button>
          </div>
        </div>
      </section>

      <nav className="cihui-metrics" aria-label="产品关键数字">
        <div className="cihui-metric">
          <b>4 栏目</b>
          <span className="m-label">每天凌晨更新</span>
          <span className="m-sub">AI · BBC · 百科 · 资讯</span>
        </div>
        <div className="cihui-metric">
          <b>10 分钟</b>
          <span className="m-label">碎片时间刚好</span>
          <span className="m-sub">打开即读 · 0 广告</span>
        </div>
        <div className="cihui-metric">
          <b>1·3·7 天</b>
          <span className="m-label">间隔复习节奏</span>
          <span className="m-sub">原句回顾 · 主动提醒</span>
        </div>
        <div className="cihui-metric">
          <b>译解长图</b>
          <span className="m-label">一图分享给别人</span>
          <span className="m-sub">白底排版 · 首页小程序码</span>
        </div>
      </nav>

      <div className="cihui-body" id="cihui-features">
        <div className="cihui-main">
          <section>
            <h2 className="caption">
              <b>项目概览</b>
              <span>OVERVIEW</span>
            </h2>
            <p className="cihui-lead">
              「词汇时光」源于一个很小的观察：
              <strong>一个你以为自己会的词，往往才是最容易读错的那个</strong>。比如
              &quot;That&apos;s
              sick!&quot;，在真实语境里是夸赞，而不是抱怨。孤立地背释义，很难真正读懂一句英文。
            </p>
            <p className="cihui-lead" style={{ marginTop: 12 }}>
              所以这个小程序把学习放回内容里：用每日更新的短篇英文提供语境，把查词、朗读、译文和复习嵌进阅读动线，再用「英汉互译
              · 译解」把值得记住的表达沉淀成可分享的长图。不用下载
              App，不用注册，微信里打开，每天十分钟。
            </p>
          </section>

          <section>
            <h2 className="caption">
              <b>每天有值得读的英文</b>
              <span>01 / CONTENT</span>
            </h2>
            <div className="cihui-panel">
              <div className="cihui-panel-head">
                <h3>四大每日栏目 · 内容工厂自动备稿</h3>
                <span>DAILY FRESH</span>
              </div>
              <div className="cihui-channels">
                <article className="cihui-channel c1">
                  <div className="cihui-ch-mark">智</div>
                  <h4>AI 前沿深读</h4>
                  <p className="cihui-ch-en">AI FRONTIER</p>
                  <p>1200 词原创深读，英文原文配逐段译文，把技术语境里的词一次读懂。</p>
                </article>
                <article className="cihui-channel c2">
                  <div className="cihui-ch-mark">英</div>
                  <h4>BBC 每日英语</h4>
                  <p className="cihui-ch-en">BBC LEARNING</p>
                  <p>地道表达，跟着新闻学英文，在真实句式里积累搭配。</p>
                </article>
                <article className="cihui-channel c3">
                  <div className="cihui-ch-mark">百</div>
                  <h4>每日百科</h4>
                  <p className="cihui-ch-en">DAILY WIKI</p>
                  <p>一个知识点，顺手记住一串词，把好奇心变成词汇量。</p>
                </article>
                <article className="cihui-channel c4">
                  <div className="cihui-ch-mark">讯</div>
                  <h4>世界资讯</h4>
                  <p className="cihui-ch-en">WORLD NEWS</p>
                  <p>读懂正在发生的事，用词不再脱离语境。</p>
                </article>
              </div>
            </div>
            <p className="cihui-note top">
              另有连载故事、按题材探索与书架目录，按难度、状态和收藏筛选，总有一篇适合当下。
            </p>
          </section>

          <section>
            <h2 className="caption">
              <b>读得懂，才记得住</b>
              <span>02 / READING</span>
            </h2>
            <div className="cihui-two-col">
              <div className="cihui-shot-card">
                <div className="cihui-shot-frame">
                  <Image
                    src={`${ASSETS}/04.webp`}
                    alt="阅读体验：逐段译文、点词即查、全文朗读"
                    width={1080}
                    height={1440}
                    unoptimized
                    style={{ cursor: "zoom-in" }}
                    onClick={() =>
                      openZoom(
                        `${ASSETS}/04.webp`,
                        "阅读体验：逐段译文、点词即查、全文朗读",
                        1080,
                        1440,
                      )
                    }
                  />
                </div>
                <p className="cihui-note">
                  英文原文分段对照，哪里不懂点哪里；查词就地弹出，不打断阅读节奏。
                </p>
              </div>
              <div className="cihui-shot-card pad">
                <div className="cihui-bullets">
                  <div className="cihui-bullet">
                    <span className="cihui-bullet-ico">译</span>
                    <div>
                      <h4>逐段译文</h4>
                      <p>需要时按需揭晓中文译文，先读原文，再看对照。</p>
                    </div>
                  </div>
                  <div className="cihui-bullet">
                    <span className="cihui-bullet-ico b2">词</span>
                    <div>
                      <h4>点词即查</h4>
                      <p>正文点词查看释义、词性、搭配与原句，一键加入生词本。</p>
                    </div>
                  </div>
                  <div className="cihui-bullet">
                    <span className="cihui-bullet-ico b3">听</span>
                    <div>
                      <h4>全文朗读与单词发音</h4>
                      <p>朗读与发音异常时优雅降级，原文阅读与已获得内容始终可用。</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section>
            <h2 className="caption">
              <b>英汉互译「译解」</b>
              <span>03 / TRANSLATE</span>
            </h2>
            <div className="cihui-translate">
              <div className="cihui-copy">
                <div className="cihui-tabs" role="tablist" aria-label="译解预览切换">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={tab === "chat"}
                    onClick={() => setTab("chat")}
                  >
                    译文卡片
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={tab === "poster"}
                    onClick={() => setTab("poster")}
                  >
                    分享长图
                  </button>
                </div>
                <h3>{COPY[tab].title}</h3>
                <p>{COPY[tab].desc}</p>
                <div className="cihui-bullets">
                  <div className="cihui-bullet">
                    <span className="cihui-bullet-ico">译</span>
                    <div>
                      <h4>先给结果，不让人等</h4>
                      <p>精简提示与流式返回，缩短首字等待；结果缓存让重复查询近乎瞬时。</p>
                    </div>
                  </div>
                  <div className="cihui-bullet">
                    <span className="cihui-bullet-ico b2">享</span>
                    <div>
                      <h4>分享动作排好优先级</h4>
                      <p>「发送给朋友（推荐）→ 生成长图 → 复制译文」，生成后明确知道下一步。</p>
                    </div>
                  </div>
                  <div className="cihui-bullet">
                    <span className="cihui-bullet-ico b3">码</span>
                    <div>
                      <h4>长图自带首页小程序码</h4>
                      <p>随包内置小程序码零等待绘制；白底排版，超长自动分页，点开即回首页。</p>
                    </div>
                  </div>
                </div>
              </div>
              <div>
                {tab === "chat" ? (
                  <div className="cihui-mini-phone">
                    <div className="cihui-mp-bar">
                      译解 <span className="cihui-mp-capsule" />
                    </div>
                    <div className="cihui-mp-body">
                      <span className="cihui-mp-pill">英汉互译 · 即输即得</span>
                      <div className="cihui-mp-label">INPUT</div>
                      <div className="cihui-mp-input">That&apos;s sick!</div>
                      <div className="cihui-mp-label">TRANSLATION</div>
                      <div className="cihui-mp-result">
                        <div className="en">超赞，太酷了！</div>
                        <div className="zh">sick 在口语里可表示「很棒、带劲」，并非身体不适。</div>
                      </div>
                      <div className="cihui-mp-actions">
                        <span>发送给朋友</span>
                        <span>生成长图</span>
                        <span>复制译文</span>
                      </div>
                      <div className="cihui-mp-qr">
                        <span className="qr-note">
                          长按识别
                          <br />
                          回到词汇时光首页
                        </span>
                        <Image
                          src={`${ASSETS}/wxacode.jpg`}
                          alt="首页小程序码"
                          width={430}
                          height={430}
                          unoptimized
                        />
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="cihui-poster">
                    <div className="cihui-poster-brand">VOCAB · TIME / 译解</div>
                    <div className="cihui-poster-title">That&apos;s sick!</div>
                    <div className="cihui-poster-sub">
                      超赞，太酷了！
                      <br />
                      sick 在口语里表示「很棒、带劲」，
                      <br />
                      不是身体不舒服。
                    </div>
                    <div className="cihui-poster-qr">
                      <span>
                        Words grow on stories
                        <br />
                        词汇时光 · 每天十分钟
                      </span>
                      <Image
                        src={`${ASSETS}/wxacode.jpg`}
                        alt="长图上的首页小程序码"
                        width={430}
                        height={430}
                        unoptimized
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          </section>

          <section>
            <h2 className="caption">
              <b>学过的词，真的留在脑子里</b>
              <span>04 / VOCABULARY</span>
            </h2>
            <div className="cihui-two-col">
              <div className="cihui-shot-card pad">
                <div className="cihui-bullets">
                  <div className="cihui-bullet">
                    <span className="cihui-bullet-ico">词</span>
                    <div>
                      <h4>分级词库</h4>
                      <p>测出当前词汇量，匹配适合自己的起点与学习计划。</p>
                    </div>
                  </div>
                  <div className="cihui-bullet">
                    <span className="cihui-bullet-ico b2">复习</span>
                    <div>
                      <h4>1 / 3 / 7 天间隔复习</h4>
                      <p>到期的词主动提醒，趁忘之前再记一次；复习卡带着原句，不背孤立释义。</p>
                    </div>
                  </div>
                  <div className="cihui-bullet">
                    <span className="cihui-bullet-ico b3">迹</span>
                    <div>
                      <h4>成长看得见</h4>
                      <p>打卡月历、探索线索、连续天数，一点点攒出稳定的习惯。</p>
                    </div>
                  </div>
                </div>
              </div>
              <div className="cihui-shot-card">
                <div className="cihui-shot-frame">
                  <Image
                    src={`${ASSETS}/05.webp`}
                    alt="词汇计划：分级词库、间隔复习与成长轨迹"
                    width={1080}
                    height={1440}
                    unoptimized
                    style={{ cursor: "zoom-in" }}
                    onClick={() =>
                      openZoom(
                        `${ASSETS}/05.webp`,
                        "词汇计划：分级词库、间隔复习与成长轨迹",
                        1080,
                        1440,
                      )
                    }
                  />
                </div>
                <p className="cihui-note">
                  低压力回归：中断后给的是 1–3 分钟可完成的恢复任务，而不是断签惩罚。
                </p>
              </div>
            </div>
          </section>

          <section>
            <h2 className="caption">
              <b>工程与可靠性</b>
              <span>05 / ENGINEERING</span>
            </h2>
            <div className="cihui-eng">
              <div className="cihui-eng-card">
                <p className="cihui-eng-code">01 / CONTENT FACTORY</p>
                <h4>全自动内容链路</h4>
                <p>
                  定时采集、翻译、审核与发布，正文、词数、难度、来源与生词均可核验；失败可追踪、可重试。
                </p>
              </div>
              <div className="cihui-eng-card">
                <p className="cihui-eng-code">02 / AI &amp; SAFETY</p>
                <h4>云端 AI 与内容合规</h4>
                <p>
                  翻译与内容安检并行执行，配额、缓存与超时分层兜底，异常时保留原文与已获得内容。
                </p>
              </div>
              <div className="cihui-eng-card">
                <p className="cihui-eng-code">03 / SHARING PIPELINE</p>
                <h4>离屏 Canvas 与随包小程序码</h4>
                <p>
                  白底长图按内容自适应、超 4096
                  自动分页；首页码随包内置，常规分享零云调用，极速操作也有码。
                </p>
              </div>
              <div className="cihui-eng-card">
                <p className="cihui-eng-code">04 / QUALITY</p>
                <h4>可验证的质量边界</h4>
                <p>748 项自动化测试覆盖核心状态与页面契约；代码包媒体总量控制在 200 KB 以内。</p>
              </div>
            </div>
          </section>

          <section>
            <h2 className="caption">
              <b>界面一览</b>
              <span>06 / GALLERY</span>
            </h2>
            <div className="cihui-gallery">
              <Image
                src={`${ASSETS}/03.webp`}
                alt="四大栏目介绍"
                width={1080}
                height={1440}
                unoptimized
                onClick={() => openZoom(`${ASSETS}/03.webp`, "四大栏目介绍", 1080, 1440)}
              />
              <Image
                src={`${ASSETS}/06.webp`}
                alt="小程序码引导"
                width={1080}
                height={1440}
                unoptimized
                onClick={() => openZoom(`${ASSETS}/06.webp`, "小程序码引导", 1080, 1440)}
              />
              <Image
                src={`${ASSETS}/share-cover-friend.webp`}
                alt="分享卡片预览"
                width={1000}
                height={800}
                unoptimized
                onClick={() =>
                  openZoom(`${ASSETS}/share-cover-friend.webp`, "分享卡片预览", 1000, 800)
                }
              />
            </div>
          </section>
        </div>

        <aside className="cihui-aside" aria-label="项目信息">
          <div className="cihui-fact">
            <span>TYPE / 类型</span>
            <b>产品</b>
          </div>
          <div className="cihui-fact">
            <span>STATUS / 状态</span>
            <b className="cihui-badge published">持续维护</b>
          </div>
          <div className="cihui-fact">
            <span>PLATFORM / 平台</span>
            <b>微信小程序</b>
          </div>
          <div className="cihui-fact">
            <span>TECH STACK / 技术栈</span>
            <div className="cihui-techs">
              <span>WeChat MP</span>
              <span>CloudBase</span>
              <span>AI</span>
              <span>Canvas</span>
            </div>
          </div>
          <div className="cihui-fact">
            <span>QR CODE / 体验</span>
            <div className="cihui-aside-qr">
              <Image
                src={`${ASSETS}/wxacode.jpg`}
                alt="词汇时光小程序码"
                width={430}
                height={430}
                unoptimized
              />
              <div>
                <b>词汇时光</b>微信扫一扫
                <br />
                或长按识别
              </div>
            </div>
          </div>
          <div className="cihui-fact">
            <span>LINKS / 链接</span>
            <div className="cihui-links">
              <button
                className="text-link cihui-link-btn"
                type="button"
                onClick={() => setQrOpen(true)}
              >
                放大小程序码 →
              </button>
              <Link className="text-link" href="/projects">
                ← 返回全部项目
              </Link>
            </div>
          </div>
        </aside>
      </div>

      <section className="cihui-final">
        <div>
          <h3>今天就从一个词开始，读懂世界。</h3>
          <p>
            不用下载
            App，不用注册。微信里打开「词汇时光」，每天十分钟，读一篇、记几个词，慢慢把碎片时间攒成看得见的进步。
          </p>
        </div>
        <div className="cihui-final-qr">
          <Image
            src={`${ASSETS}/wxacode.jpg`}
            alt="词汇时光小程序码"
            width={430}
            height={430}
            unoptimized
          />
          <span>
            SCAN TO OPEN
            <br />
            词汇时光
          </span>
        </div>
      </section>

      {qrOpen && (
        <div
          className="cihui-modal"
          role="dialog"
          aria-modal="true"
          aria-label="词汇时光小程序码"
          onClick={() => setQrOpen(false)}
        >
          <div className="cihui-modal-card" onClick={(event) => event.stopPropagation()}>
            <button
              className="cihui-modal-close"
              type="button"
              aria-label="关闭"
              onClick={() => setQrOpen(false)}
            >
              ✕
            </button>
            <Image
              src={`${ASSETS}/wxacode.jpg`}
              alt="词汇时光小程序码"
              width={430}
              height={430}
              unoptimized
            />
            <h4>微信扫一扫 · 打开词汇时光</h4>
            <p>也可在微信中长按识别小程序码，直接进入首页开始今天的内容。</p>
          </div>
        </div>
      )}

      {zoom && (
        <div
          className="cihui-modal lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={zoom.alt}
          onClick={() => setZoom(null)}
        >
          <div className="cihui-modal-card" onClick={(event) => event.stopPropagation()}>
            <button
              className="cihui-modal-close"
              type="button"
              aria-label="关闭"
              onClick={() => setZoom(null)}
            >
              ✕
            </button>
            <Image
              src={zoom.src}
              alt={zoom.alt}
              width={zoom.width}
              height={zoom.height}
              unoptimized
            />
          </div>
        </div>
      )}
    </>
  );
}
