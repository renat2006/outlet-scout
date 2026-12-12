export function isValidTimeZone(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: trimmed });
    return true;
  } catch {
    return false;
  }
}

export function formatMarketDateTime(
  iso: string,
  locale: string,
  timeZone = "Asia/Jakarta",
  options?: { includeYear?: boolean },
): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso.slice(0, 16).replace("T", " ");
  }

  const resolvedTz = isValidTimeZone(timeZone) ? timeZone.trim() : "UTC";
  try {
    return new Intl.DateTimeFormat(locale, {
      day: "numeric",
      month: "short",
      ...(options?.includeYear ? { year: "numeric" } : {}),
      hour: "2-digit",
      minute: "2-digit",
      timeZone: resolvedTz,
      timeZoneName: "short",
    }).format(date);
  } catch {
    return iso.slice(0, 16).replace("T", " ");
  }
}
