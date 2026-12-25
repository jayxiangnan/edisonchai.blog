import { isAuthenticated } from "@/lib/auth/session";
export const runtime = "nodejs";
export const maxDuration = 120;
let generating = false;
export async function POST(request: Request) {
  if (!(await isAuthenticated())) return Response.json({ error: "请先登录" }, { status: 401 });
  const key = process.env.OPENAI_API_KEY;
  if (!key || process.env.MEME_AI_ENABLED !== "true")
    return Response.json({ error: "AI 生成功能尚未配置" }, { status: 503 });
  const body = await request.json().catch(() => null) as { prompt?: unknown } | null;
  const prompt = typeof body?.prompt === "string" ? body.prompt.trim() : "";
  if (!prompt || prompt.length > 500) return Response.json({ error: "请输入 1 至 500 字的描述" }, { status: 400 });
  if (generating) return Response.json({ error: "已有生成任务，请稍后重试" }, { status: 429 });
  generating = true;
  try {
    const res = await fetch("https://api.openai.com/v1/images/generations", {
      method: "POST", signal: AbortSignal.timeout(115000),
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ model: "gpt-image-1", size: "1024x1024", n: 1,
        prompt: `Create an original cartoon sticker illustration with no text. Avoid existing characters, logos, brands and real people. Subject: ${prompt}` }),
    });
    if (!res.ok) return Response.json({ error: "图像服务请求失败，请检查额度和配置" }, { status: 502 });
    const result = await res.json() as { data?: { b64_json?: string }[] };
    const encoded = result.data?.[0]?.b64_json;
    if (!encoded) return Response.json({ error: "图像服务未返回图片" }, { status: 502 });
    return new Response(Buffer.from(encoded, "base64"), { headers: { "Content-Type": "image/png", "Cache-Control": "no-store" } });
  } catch { return Response.json({ error: "图像生成失败或超时" }, { status: 502 }); }
  finally { generating = false; }
}
