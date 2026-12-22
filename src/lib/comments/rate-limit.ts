import "server-only";

const WINDOW_MS = 30_000;
const MAX_PER_WINDOW = 4;
const buckets = new Map<string, number[]>();

/** 轻量内存限流：单实例部署下防止刷屏，多实例部署可替换为 Redis。 */
export function allowComment(ip: string, body: string): boolean {
  const now = Date.now();
  const recent = (buckets.get(ip) ?? []).filter((time) => now - time < WINDOW_MS);
  if (recent.length >= MAX_PER_WINDOW) return false;

  const key = `${ip}:${body}`;
  const last = buckets.get(key)?.[0] ?? 0;
  if (now - last < 5_000) return false;

  recent.push(now);
  buckets.set(ip, recent);
  buckets.set(key, [now]);

  if (buckets.size > 2000) {
    for (const [k, times] of buckets) {
      if (!times.some((time) => now - time < WINDOW_MS)) buckets.delete(k);
    }
  }
  return true;
}

export function clientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim().slice(0, 64);
  return headers.get("x-real-ip")?.trim().slice(0, 64) || "local";
}
