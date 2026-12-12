import { sanitizeNextPath } from "./safe-next-path";

function extractBotId(botToken: string): string | null {
  const [botId] = botToken.split(":");
  return botId && /^\d+$/.test(botId) ? botId : null;
}

export function buildTelegramLoginUrl(params: {
  botToken: string;
  appUrl: string;
  locale: string;
  nextPath?: string | null;
}): string | null {
  const botId = extractBotId(params.botToken);
  if (!botId) return null;

  const origin = params.appUrl.replace(/\/+$/, "");
  const safeNext = sanitizeNextPath(params.nextPath);
  const returnTo = safeNext
    ? `${origin}/${params.locale}/auth/telegram?next=${encodeURIComponent(safeNext.fullPath)}`
    : `${origin}/${params.locale}/auth/telegram`;
  const query = new URLSearchParams({
    bot_id: botId,
    origin,
    request_access: "write",
    return_to: returnTo,
  });

  return `https://oauth.telegram.org/auth?${query.toString()}`;
}
