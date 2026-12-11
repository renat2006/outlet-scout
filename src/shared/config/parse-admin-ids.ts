export function parseAdminTelegramIds(raw?: string): Set<string> {
  if (!raw) return new Set();
  const ids = raw
    .split(",")
    .map((entry) => entry.trim())
    .filter((entry) => /^\d+$/.test(entry));
  return new Set(ids);
}
