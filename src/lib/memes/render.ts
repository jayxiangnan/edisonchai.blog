import { GIFEncoder, quantize, applyPalette } from "gifenc";

export type CaptionStyle = { size: number; color: string; position: "top" | "center" | "bottom" };
export const defaultCaptionStyle: CaptionStyle = { size: 36, color: "#e51c23", position: "bottom" };

export function drawMeme(ctx: CanvasRenderingContext2D, image: CanvasImageSource, caption: string, motion = 0, embedded = false, style: CaptionStyle = defaultCaptionStyle) {
  const w = ctx.canvas.width, h = ctx.canvas.height;
  ctx.clearRect(0, 0, w, h);
  const scale = 1 + .035 * (1 - Math.cos(motion)) / 2;
  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.scale(scale, scale);
  ctx.drawImage(image, -w / 2, -h / 2, w, h);
  ctx.restore();
  if (embedded || !caption.trim()) return;
  ctx.font = `bold ${style.size}px "PingFang SC", "Microsoft YaHei", sans-serif`;
  const lines: string[] = [];
  for (const paragraph of caption.split("\n")) {
    let line = "";
    for (const char of paragraph) {
      if (line && ctx.measureText(line + char).width > w - 50) { lines.push(line); line = ""; }
      line += char;
    }
    lines.push(line);
  }
  const visible = lines.slice(-8);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.lineWidth = 5;
  ctx.strokeStyle = "#fff";
  ctx.fillStyle = style.color;
  visible.forEach((line, i) => {
    const spacing = style.size * 1.2;
    const start = style.position === "top" ? style.size : style.position === "center"
      ? h / 2 - (visible.length - 1) * spacing / 2 : h - 28 - (visible.length - 1) * spacing;
    const y = start + i * spacing;
    ctx.strokeText(line, w / 2, y);
    ctx.fillText(line, w / 2, y);
  });
}

export function exportGif(image: CanvasImageSource, caption: string, embedded: boolean, style: CaptionStyle = defaultCaptionStyle): Blob {
  const canvas = document.createElement("canvas");
  canvas.width = 480; canvas.height = 330;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("画布不可用");
  const gif = GIFEncoder();
  for (let i = 0; i < 12; i++) {
    drawMeme(ctx, image, caption, i / 12 * Math.PI * 2, embedded, style);
    const rgba = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    const palette = quantize(rgba, 256);
    gif.writeFrame(applyPalette(rgba, palette), canvas.width, canvas.height, { palette, delay: 100, repeat: 0 });
  }
  gif.finish();
  return new Blob([new Uint8Array(gif.bytes())], { type: "image/gif" });
}
