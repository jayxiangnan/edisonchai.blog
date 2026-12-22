import { NextResponse, type NextRequest } from "next/server";
import { isAuthenticated } from "@/lib/auth/session";
import { parseMarkdownFile } from "@/lib/reading/markdown";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  if (!(await isAuthenticated())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body: { files?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  if (!Array.isArray(body.files) || body.files.length === 0) {
    return NextResponse.json({ error: "请至少选择一个 Markdown 文件" }, { status: 400 });
  }
  if (body.files.length > 50) {
    return NextResponse.json({ error: "单次最多导入 50 个文件" }, { status: 400 });
  }

  const files = body.files
    .filter((item): item is { filename: string; content: string } =>
      Boolean(item) &&
      typeof item === "object" &&
      typeof (item as { filename?: unknown }).filename === "string" &&
      typeof (item as { content?: unknown }).content === "string",
    )
    .filter((item) => /\.(md|markdown)$/i.test(item.filename));

  if (!files.length) {
    return NextResponse.json({ error: "仅支持 .md 或 .markdown 文件" }, { status: 400 });
  }

  const parsed = files.map((file, index) => parseMarkdownFile(file.filename, file.content, index + 1));
  return NextResponse.json({ ok: true, files: parsed });
}
