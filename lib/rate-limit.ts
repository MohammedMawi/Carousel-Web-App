const WINDOW_MS = 60_000;
const LIMIT = 15;

const requestLog = new Map<string, number[]>();

export function assertRateLimit(key: string) {
  const now = Date.now();
  const timestamps = requestLog.get(key) ?? [];
  const fresh = timestamps.filter((value) => now - value < WINDOW_MS);

  if (fresh.length >= LIMIT) {
    throw new Error("Rate limit exceeded. Try again in a minute.");
  }

  fresh.push(now);
  requestLog.set(key, fresh);
}
