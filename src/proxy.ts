import { NextResponse, type NextRequest } from "next/server";

/** 后台路由的乐观鉴权；真正的会话校验在页面与 API 内完成。 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (!pathname.startsWith("/admin")) return NextResponse.next();

  const token = request.cookies.get("edison_admin")?.value;
  if (token) return NextResponse.next();

  if (pathname === "/admin/login") return NextResponse.next();

  const url = request.nextUrl.clone();
  url.pathname = "/admin/login";
  // pathname 是百分号编码形式；先解码再放进 next，避免中文 slug 被二次编码导致登录后 404
  let nextPath = pathname;
  try {
    nextPath = decodeURIComponent(pathname);
  } catch {
    // 非法百分号序列时保留原值
  }
  url.searchParams.set("next", nextPath);
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/admin/:path*"],
};
