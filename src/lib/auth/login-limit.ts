import "server-only";

// Per-process protection for the single-instance deployment. Use a shared limiter for multiple replicas.
const attempts = new Map<string, { count: number; until: number }>();
const windowMs = 15 * 60 * 1000;

export function loginAllowed(key: string) {
  const now = Date.now();
  for (const [entry, value] of attempts) if (value.until <= now) attempts.delete(entry);
  const current = attempts.get(key);
  return !current || current.count < 10;
}

export function loginFailed(key: string) {
  if (attempts.size >= 10000 && !attempts.has(key)) return;
  const current = attempts.get(key);
  attempts.set(key, { count: (current?.count ?? 0) + 1, until: current?.until ?? Date.now() + windowMs });
}

export function loginSucceeded(key: string) { attempts.delete(key); }
