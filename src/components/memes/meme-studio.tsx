"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { memeTemplates, searchMemes, type MemeTemplate } from "@/lib/memes/templates";

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const lines: string[] = [];
  for (const paragraph of text.split("\n")) {
    let line = "";
    for (const char of paragraph) {
      if (line && ctx.measureText(line + char).width > maxWidth) {
        lines.push(line);
        line = "";
      }
      line += char;
    }
    lines.push(line);
  }
  return lines;
}

export function MemeStudio() {
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<MemeTemplate>(memeTemplates[0]);
  const [caption, setCaption] = useState(memeTemplates[0].caption);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const canvas = useRef<HTMLCanvasElement>(null);
  const results = searchMemes(search);

  useEffect(() => {
    let cancelled = false;
    const image = new Image();
    image.onload = () => {
      if (cancelled || !canvas.current) return;
      const ctx = canvas.current.getContext("2d");
      if (!ctx) { setError("浏览器不支持画布。"); return; }
      ctx.clearRect(0, 0, 640, 440);
      ctx.drawImage(image, 0, 0, 640, 440);
      if (selected.embeddedCaption && caption === selected.caption) {
        setReady(true);
        return;
      }
      ctx.font = 'bold 36px "PingFang SC", "Microsoft YaHei", sans-serif';
      const lines = wrapText(ctx, caption, 590);
      const lineHeight = 44;
      const band = Math.min(440, lines.length * lineHeight + 24);
      const top = 440 - band;
      const gradient = ctx.createLinearGradient(0, Math.max(0, top - 24), 0, 440);
      gradient.addColorStop(0, "rgba(0,0,0,0)");
      gradient.addColorStop(.25, "rgba(0,0,0,.72)");
      gradient.addColorStop(1, "rgba(0,0,0,.85)");
      ctx.fillStyle = gradient;
      ctx.fillRect(0, Math.max(0, top - 24), 640, band + 24);
      ctx.fillStyle = "#fff";
      ctx.strokeStyle = "#181818";
      ctx.lineWidth = 3;
      ctx.lineJoin = "round";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      lines.slice(-9).forEach((line, i, visible) => {
        const y = 440 - 22 - (visible.length - 1 - i) * lineHeight;
        ctx.strokeText(line, 320, y);
        ctx.fillText(line, 320, y);
      });
      setReady(true);
    };
    image.onerror = () => { if (!cancelled) setError("模板加载失败，请重新选择。"); };
    image.src = selected.image;
    return () => { cancelled = true; };
  }, [selected, caption]);

  function selectTemplate(template: MemeTemplate, text = template.caption) {
    if (selected.id === template.id && caption === text) return;
    setReady(false);
    setError("");
    setSelected(template);
    setCaption(text);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = query.trim();
    setSearch(text);
    if (!text) return;
    const match = searchMemes(text)[0];
    if (match) selectTemplate(match, text.slice(0, 100));
  }

  function download() {
    if (!ready || !canvas.current) return;
    const link = document.createElement("a");
    link.download = `meme-${selected.id}.png`;
    link.href = canvas.current.toDataURL("image/png");
    link.click();
  }

  return <div className="meme-studio">
    <form className="meme-search" onSubmit={submit}>
      <label htmlFor="meme-query">输入台词或关键词</label>
      <div><input id="meme-query" value={query} onChange={e => setQuery(e.target.value)} maxLength={100} placeholder="例如：瘦巴巴的老爷们，一起走啊" />
        <button className="btn btn-primary" type="submit">搜索生成</button></div>
    </form>
    <div className="meme-workspace">
      <section className="meme-library" aria-label="表情包模板库">
        <div className="meme-section-head"><h2>{search ? "搜索结果" : "模板库"}</h2><span>{results.length} 个模板</span></div>
        {results.length ? <div className="meme-grid">{results.map(template =>
          <button type="button" key={template.id} className="meme-tile" aria-pressed={selected.id === template.id} onClick={() => selectTemplate(template)}>
            {/* Local illustrations are served directly. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={template.image} alt="" />
            <span>{template.title}</span>
          </button>
        )}</div> : <div className="meme-empty">没有匹配的模板。试试「丁青」「猫咪」「收到」或「熊猫」。也可以选择下方模板修改字幕。</div>}
        {search && <button type="button" className="text-link meme-reset" onClick={() => { setSearch(""); setQuery(""); }}>查看全部模板</button>}
        {search && !results.length && <div className="meme-grid">{memeTemplates.map(t => <button type="button" className="meme-tile" key={t.id} onClick={() => selectTemplate(t, search)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={t.image} alt="" /><span>{t.title}</span>
        </button>)}</div>}
      </section>
      <section className="meme-editor" aria-label="表情包编辑器">
        <div className="meme-section-head"><h2>生成预览</h2><span>{selected.title}</span></div>
        <canvas ref={canvas} width={640} height={440} role="img" aria-label={`${selected.description}，字幕：${caption}`} />
        {error && <p role="alert">{error}</p>}
        <label htmlFor="meme-caption">编辑字幕</label>
        <textarea id="meme-caption" value={caption} maxLength={100} onChange={e => { setReady(false); setError(""); setCaption(e.target.value); }} />
        <button type="button" className="btn btn-primary" disabled={!ready} onClick={download}>下载 PNG</button>
        <p className="meme-note">{selected.embeddedCaption ? "此模板使用提供的经典画面，原字幕已嵌入图片。修改字幕会在底部叠加新文字。" : "模板为原创风格化插画，可自由修改字幕。"}</p>
      </section>
    </div>
  </div>;
}
