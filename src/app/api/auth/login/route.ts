import crypto from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { createSessionToken, isAdminConfigured, SESSION_COOKIE, sessionCookieOptions } from "@/lib/auth/session";
import { loginAllowed, loginFailed, loginSucceeded } from "@/lib/auth/login-limit";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  // The deployment proxy must overwrite forwarded headers with the real client address.
  const key = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (!loginAllowed(key)) return NextResponse.json({ error: "尝试次数过多，请稍后重试" }, { status: 429, headers: { "Retry-After": "900" } });
  if (!isAdminConfigured()) {
    return NextResponse.json({ error: "后台未配置 ADMIN_PASSWORD" }, { status: 503 });
  }

  let body: { password?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const password = typeof body?.password === "string" ? body.password : "";
  const expected = process.env.ADMIN_PASSWORD ?? "";
  // 恒定时间比较，避免通过响应耗时推断密码长度/内容
  const a = crypto.createHash("sha256").update(password).digest();
  const b = crypto.createHash("sha256").update(expected).digest();
  if (!crypto.timingSafeEqual(a, b)) {
    loginFailed(key);
    return NextResponse.json({ error: "密码错误" }, { status: 401 });
  }

  loginSucceeded(key);

  const response = NextResponse.json({ ok: true });
  response.cookies.set(SESSION_COOKIE, createSessionToken(), sessionCookieOptions);
  return response;
}
