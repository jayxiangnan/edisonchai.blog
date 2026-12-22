/**
 * Slug 规范化与路径安全工具。
 *
 * 双重防线：
 * 1. normalizeSlug —— 创建/编辑时把用户输入收敛为 URL/文件名安全的格式。
 * 2. assertSafeSlug —— 内容仓储层写入/删除前的兜底校验，拒绝路径穿越。
 */

const CONTROL_CHARS = /[\u0000-\u001f\u007f]/;
const MAX_SLUG_LENGTH = 120;
const MAX_FILE_SLUG_LENGTH = 200;

/** 将任意输入规范化为安全 slug；保留中文与字母数字，空白转连字符。 */
export function normalizeSlug(raw: string): string {
  return raw
    .trim()
    .replace(CONTROL_CHARS, "")
    .replace(/[/\\]/g, "-") // 路径分隔符
    .replace(/[<>:"|?*%#&{}]/g, "") // 文件系统 / URL 危险字符
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .replace(/^\.+$/, "") // 纯点
    .toLowerCase() // URL 惯例：统一小写
    .slice(0, MAX_SLUG_LENGTH);
}

/** 校验规范化后的 slug 是否合法。 */
export function isValidSlug(slug: string): boolean {
  return (
    slug.length > 0 &&
    slug.length <= MAX_SLUG_LENGTH &&
    !slug.includes("/") &&
    !slug.includes("\\") &&
    !slug.includes("..") &&
    !CONTROL_CHARS.test(slug)
  );
}

/**
 * 从路由参数解析真实 slug。
 *
 * Next.js 16 的 App Router 不再自动解码动态段的 params：非 ASCII slug（如中文）
 * 会以 percent-encoded 形式传入（「测试测试」→「%E6%B5%8B...」），直接与文件名
 * 比对会失败。此函数先按原值尝试解码还原，解码失败（如含裸 % 的合法 slug）时
 * 安全回退原值。对纯 ASCII slug 无副作用。
 */
export function decodeRouteSlug(slug: string): string {
  try {
    return decodeURIComponent(slug);
  } catch {
    return slug;
  }
}

/**
 * 仓储层兜底：确保 slug 不会逃逸出内容目录。
 * 只校验、不改写，以兼容历史文章中含中文/空格的 slug。
 */
export function assertSafeSlug(slug: string): void {
  if (
    !slug ||
    slug.length > MAX_FILE_SLUG_LENGTH ||
    slug.includes("/") ||
    slug.includes("\\") ||
    slug.includes("..") ||
    CONTROL_CHARS.test(slug)
  ) {
    throw new Error(`Unsafe slug: ${JSON.stringify(slug)}`);
  }
}
