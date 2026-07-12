/**
 * Minimal client for the Telegram Bot API's sendMessage method.
 * Setup: message @BotFather on Telegram to create a bot and get a token,
 * then message your new bot once and hit
 * https://api.telegram.org/bot<token>/getUpdates to find your chat_id.
 */
export async function sendTelegramMessage(
  botToken: string,
  chatId: string,
  text: string
): Promise<void> {
  const resp = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      chat_id: chatId,
      text,
      parse_mode: "HTML",
      disable_web_page_preview: true,
    }),
  });

  if (!resp.ok) {
    const errText = await resp.text();
    throw new Error(`Telegram sendMessage failed (${resp.status}): ${errText}`);
  }
}

export function escapeTelegramHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
