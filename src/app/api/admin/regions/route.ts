import { NextResponse } from "next/server";
import { isAuthenticated } from "@/lib/auth/session";
import divisions from "china-area-data/data.json";

export const dynamic = "force-dynamic";
const data: Record<string, Record<string, string>> = divisions;
export async function GET(request: Request) {
  if (!(await isAuthenticated())) return NextResponse.json({ error: "请重新登录" }, { status: 401 });
  const code = new URL(request.url).searchParams.get("parent") || "86";
  if (!/^(86|\d{6})$/.test(code)) return NextResponse.json({ error: "地区编码无效" }, { status: 400 });
  return NextResponse.json(Object.entries(data[code] || {}).map(([id, name]) => ({ id, name })));
}
