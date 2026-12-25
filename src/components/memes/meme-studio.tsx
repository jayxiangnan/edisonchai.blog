"use client";

import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { memeTemplates, searchMemes, type MemeTemplate } from "@/lib/memes/templates";
import { localMemes, type LocalMeme } from "@/lib/memes/local-library";
import { searchGiphy, type GiphyItem } from "@/lib/memes/giphy";
import { drawMeme, defaultCaptionStyle, type CaptionStyle } from "@/lib/memes/render";

export function MemeStudio({ managed, initialId }: { managed: MemeTemplate[]; initialId?: string }) {
  const initial = [...memeTemplates, ...managed].find(item => item.id === initialId) ?? memeTemplates[0];
  const [giphyKey, setGiphyKey] = useState("");
  const [online, setOnline] = useState(false);
  const [onlineQuery, setOnlineQuery] = useState("");
  const [onlineItems, setOnlineItems] = useState<GiphyItem[]>([]);
  const [onlineStatus, setOnlineStatus] = useState("");
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<MemeTemplate>(initial);
  const [caption, setCaption] = useState(initial.caption);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [category, setCategory] = useState("全部");
  const [style, setStyle] = useState<CaptionStyle>(defaultCaptionStyle);
  const [motion, setMotion] = useState(false);
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [saved, setSaved] = useState<LocalMeme[]>([]);
  const [localTemplates, setLocalTemplates] = useState<MemeTemplate[]>([]);
  const [busy, setBusy] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);
  const urls = useRef<string[]>([]);
  const upload = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/memes/config", { signal: controller.signal }).then(r => r.json())
      .then(data => setGiphyKey(typeof data.giphyKey === "string" ? data.giphyKey : ""))
      .catch(() => {});
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!online || !giphyKey) return;
    const controller = new AbortController();

    searchGiphy(giphyKey, onlineQuery, controller.signal).then(items => {
      if (!controller.signal.aborted) { setOnlineItems(items); setOnlineStatus(items.length ? "" : "没有找到结果"); }
    }).catch(() => { if (!controller.signal.aborted) { setOnlineItems([]); setOnlineStatus("在线搜索暂不可用，请稍后重试。"); } });
    return () => controller.abort();
  }, [online, giphyKey, onlineQuery]);

  function updateLibrary(items: LocalMeme[]) {
    setSaved(items);
    setLocalTemplates(items.map(item => {
      const image = URL.createObjectURL(item.image);
      urls.current.push(image);
      return { id: item.id, title: item.title, caption: item.caption, aliases: item.tags, image, description: item.title };
    }));
  }

  useEffect(() => {
    let active = true;
    const objectUrls = urls.current;
    localMemes("list").then(items => { if (active) updateLibrary(items); }).catch(() => { if (active) setError("本地表情库无法打开。"); });
    return () => { active = false; objectUrls.forEach(url => URL.revokeObjectURL(url)); };
  }, []);

  useEffect(() => {
    let cancelled = false;
    let frame = 0;
    const image = new Image();
    image.onload = () => {
      if (cancelled || !canvas.current) return;
      const ctx = canvas.current.getContext("2d");
      if (!ctx) { setError("浏览器不支持画布。"); return; }
      imageRef.current = image;
      const embedded = selected.editable === false || (!!selected.embeddedCaption && caption === selected.caption);
      const render = (time: number) => {
        if (cancelled) return;
        drawMeme(ctx, image, caption, motion ? time / 1000 * Math.PI * 2 : 0, embedded, style);
        if (motion) frame = requestAnimationFrame(render);
      };
      render(0);
      setReady(true);
    };
    image.onerror = () => { if (!cancelled) { setReady(false); setError("模板加载失败，请重新选择。"); } };
    image.src = selected.image;
    return () => { cancelled = true; cancelAnimationFrame(frame); };
  }, [selected, caption, motion, style]);

  function selectTemplate(template: MemeTemplate, text = template.caption) {
    setError(""); setNotice("");
    if (selected.id === template.id && caption === text) return;
    setReady(false); setSelected(template); setCaption(text);
  }

  const all = [...memeTemplates, ...managed, ...localTemplates];
  const matches = search ? searchMemes(search, [...memeTemplates, ...managed]) : [...memeTemplates, ...managed];
  const normalized = (s: string) => s.toLowerCase().replace(/[\s\p{P}\p{S}]/gu, "");
  const localMatches = localTemplates.filter(t => !search || [t.title, t.caption, ...t.aliases].some(s => normalized(s).includes(normalized(search))));
  const results = (favoritesOnly ? localMatches : [...matches, ...localMatches])
    .filter(t => category === "全部" || t.category === category);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = query.trim();
    setOnline(false); setSearch(text); setCategory("全部"); setNotice(""); setError("");
    if (!text) return;
    const local = localTemplates.find(t => [t.title, t.caption, ...t.aliases].some(s => normalized(s).includes(normalized(text))));
    const match = searchMemes(text, [...memeTemplates, ...managed])[0] || local;
    if (match) selectTemplate(match, text);
  }

  async function saveBlob(blob: Blob, title: string, tags: string[]) {
    const item: LocalMeme = { id: crypto.randomUUID(), title: title.slice(0, 40), caption: title, tags, image: blob, createdAt: Date.now() };
    updateLibrary(await localMemes("save", item));
  }

  async function importImage(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setError(""); setNotice("");
    if (!["image/png", "image/jpeg", "image/webp", "image/gif"].includes(file.type) || file.size > 5 * 1024 * 1024) {
      setError("请选择不超过 5 MB 的 PNG、JPG、WebP 或 GIF 图片。"); return;
    }
    try {
      const image = await createImageBitmap(file);
      const thumb = document.createElement("canvas");
      thumb.width = 1; thumb.height = 1;
      image.close();
      await saveBlob(file, file.name.replace(/\.[^.]+$/, ""), ["上传"]);
      setFavoritesOnly(true); setCategory("全部"); setSearch(""); setQuery(""); setNotice("素材已保存到此浏览器的本地表情库。");
    } catch { setError("图片导入失败，请检查文件或浏览器存储空间。"); }
  }

  function canvasBlob(): Promise<Blob> {
    return new Promise((resolve, reject) => canvas.current?.toBlob(blob => blob ? resolve(blob) : reject(new Error("导出失败")), "image/png") ?? reject(new Error("画布不可用")));
  }

  async function saveFavorite() {
    if (!ready || selected.downloadable === false) return;
    try {
      await saveBlob(await canvasBlob(), caption || selected.title, [selected.title, "生成"]);
      setNotice("已收藏生成的 PNG，可在本地表情库查看。"); setError("");
    } catch { setError("收藏失败，请检查浏览器存储空间。"); }
  }

  async function download(format: "png" | "gif") {
    if (!ready || !imageRef.current || selected.downloadable === false) return;
    setBusy(true); setError("");
    try {
      let blob: Blob;
      if (format === "gif") {
        const { exportGif } = await import("@/lib/memes/render");
        blob = exportGif(imageRef.current, caption, !!selected.embeddedCaption && caption === selected.caption, style);
      } else {
        if (motion) {
          const ctx = canvas.current?.getContext("2d");
          if (ctx) drawMeme(ctx, imageRef.current, caption, 0, !!selected.embeddedCaption && caption === selected.caption, style);
        }
        blob = await canvasBlob();
      }
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url; link.download = `meme-${selected.id}.${format}`; link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch { setError("导出失败，请重试。"); }
    finally { setBusy(false); }
  }

  async function copyImage() {
    if (selected.downloadable === false) return;
    try {
      const blob = await canvasBlob();
      await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
      setNotice("已复制图片。"); setError("");
    } catch { setError("浏览器未允许复制图片，请使用下载 PNG。"); }
  }

  async function removeLocal(id: string) {
    try {
      if (selected.id === id) selectTemplate(memeTemplates[0]);
      updateLibrary(await localMemes("delete", id));
      setNotice("已从本地表情库移除。");
    } catch { setError("移除失败。"); }
  }

  return <div className="meme-studio">
    <form className="meme-search" onSubmit={submit}>
      <label htmlFor="meme-query">输入台词或关键词</label>
      <div><input id="meme-query" value={query} onChange={e => setQuery(e.target.value)} maxLength={100} placeholder="例如：瘦巴巴的老爷们，一起走啊" />
        <button className="btn btn-primary" type="submit" onClick={() => setFavoritesOnly(false)}>搜索生成</button></div>
    </form>
    {error && <p role="alert">{error}</p>}
    {notice && <p role="status">{notice}</p>}
    <div className="meme-workspace">
      <section className="meme-library" aria-label="表情包模板库">
        <div className="meme-section-head"><h2>{favoritesOnly ? "本地表情库" : search ? "搜索结果" : "模板库"}</h2><span>{results.length} 个模板</span></div>
        <div className="meme-actions">
          <button type="button" aria-pressed={!favoritesOnly} onClick={() => { setOnline(false); setFavoritesOnly(false); setCategory("全部"); setSearch(""); setQuery(""); }}>全部模板</button>
          <button type="button" aria-pressed={favoritesOnly} onClick={() => { setOnline(false); setFavoritesOnly(true); setCategory("全部"); setSearch(""); setQuery(""); }}>本地收藏 {saved.length}</button>
          <button type="button" aria-pressed={online} onClick={() => setOnline(true)}>在线 GIF</button>
          <button type="button" onClick={() => upload.current?.click()}>上传图片</button>
          <input ref={upload} type="file" accept="image/png,image/jpeg,image/webp,image/gif" hidden onChange={importImage} />
        </div>
        {online ? <div className="meme-online">
          <a href="https://giphy.com/" target="_blank" rel="noreferrer">Powered By GIPHY</a>
          {!giphyKey ? <p>在线搜索尚未配置 GIPHY Web API Key。</p> : <>
            <form onSubmit={e => { e.preventDefault(); setOnlineQuery(String(new FormData(e.currentTarget).get("q") || "").trim()); }}>
              <input name="q" placeholder="搜索 GIF，留空查看热门" maxLength={100} defaultValue={onlineQuery} />
              <button className="btn btn-secondary">搜索</button>
            </form>
            {<p role="status">{onlineStatus || (onlineItems.length ? "" : "正在加载…")}</p>}
            <div className="meme-grid">{onlineItems.map(item => <a key={item.id} className="meme-tile" href={item.url} target="_blank" rel="noreferrer">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={item.preview} alt={item.title} loading="lazy" /><span>{item.title} ↗</span>
            </a>)}</div>
          </>}
        </div> : <>
        {!favoritesOnly && <div className="meme-filters" aria-label="模板分类">
          {["全部", "影视", "动物", "情绪", "日常", "原创"].map(c => <button key={c} type="button" aria-pressed={category === c} onClick={() => setCategory(c)}>{c}</button>)}
        </div>}
        {results.length ? <div className="meme-grid">{results.map(template =>
          <div key={template.id}>
            <button type="button" className="meme-tile" aria-pressed={selected.id === template.id} onClick={() => selectTemplate(template)}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={template.image} alt="" /><span>{template.title}<small>{template.category || "本地"}</small></span>
            </button>
            {localTemplates.some(t => t.id === template.id) && <button className="meme-remove" type="button" onClick={() => void removeLocal(template.id)}>移除本地素材</button>}
          </div>
        )}</div> : <p className="meme-empty">{favoritesOnly ? "还没有本地收藏，可上传图片或收藏生成结果。" : "没有匹配的模板，请选择下方素材编辑字幕。"}</p>}
        {!favoritesOnly && search && !results.length && <div className="meme-grid">{all.map(t => <button type="button" className="meme-tile" key={t.id} onClick={() => selectTemplate(t, search)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={t.image} alt="" /><span>{t.title}</span>
        </button>)}</div>}
        </>}
      </section>
      <section className="meme-editor" aria-label="表情包编辑器">
        <div className="meme-section-head"><h2>生成预览</h2><span>{selected.title}</span></div>
        <canvas ref={canvas} width={640} height={440} role="img" aria-label={`${selected.description}，字幕：${caption}`} />
        {selected.attribution && <p className="meme-note">{selected.attribution}</p>}
        {selected.editable !== false && <>
        <label htmlFor="meme-caption">编辑字幕</label>
        <textarea id="meme-caption" value={caption} maxLength={100} onChange={e => { setReady(false); setError(""); setCaption(e.target.value); }} />
        <div className="meme-controls">
          <label>字幕位置
            <select value={style.position} onChange={e => setStyle({ ...style, position: e.target.value as CaptionStyle["position"] })}>
              <option value="top">顶部</option><option value="center">居中</option><option value="bottom">底部</option>
            </select>
          </label>
          <label>字号 {style.size}px
            <input type="range" min="20" max="56" value={style.size} onChange={e => setStyle({ ...style, size: Number(e.target.value) })} />
          </label>
          <label>文字颜色
            <input type="color" value={style.color} onChange={e => setStyle({ ...style, color: e.target.value })} />
          </label>
        </div>
        </>}
        {selected.editable !== false && <label className="meme-motion"><input type="checkbox" checked={motion} onChange={e => { setReady(false); setMotion(e.target.checked); }} /> 动态预览</label>}
        <div className="meme-actions">
          <button type="button" className="btn btn-primary" disabled={!ready || busy || selected.downloadable === false} onClick={() => void download("png")}>下载 PNG</button>
          <button type="button" className="btn btn-secondary" disabled={!ready || busy || selected.downloadable === false} onClick={() => void download("gif")}>下载 GIF</button>
          <button type="button" className="btn btn-secondary" disabled={!ready || selected.downloadable === false} onClick={() => void copyImage()}>复制图片</button>
          <button type="button" className="btn btn-secondary" disabled={!ready || selected.downloadable === false} onClick={() => void saveFavorite()}>收藏</button>
        </div>
        <p className="meme-note">{selected.embeddedCaption ? "经典画面包含原字幕，修改后会在底部叠加新文字。" : "素材与收藏保存在当前浏览器。GIF 使用循环缩放生成动态效果。"}</p>
      </section>
    </div>
  </div>;
}
