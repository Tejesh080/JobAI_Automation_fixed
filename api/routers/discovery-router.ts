import { userSettings } from "@db/schema";
import { createRouter, publicQuery } from "../middleware";
import { getDb } from "../queries/connection";
import { runDiscovery } from "../services/discovery-service";
import { resolveAiConfig } from "../services/resolve-ai-config";

export const discoveryRouter = createRouter({
  runNow: publicQuery.mutation(async () => {
    const aiConfig = await resolveAiConfig();
    return runDiscovery(aiConfig);
  }),

  status: publicQuery.query(async () => {
    const db = getDb();
    const settings = await db.query.userSettings.findFirst({
      orderBy: [userSettings.id],
    });
    return {
      enabled: settings?.discoveryEnabled ?? false,
      adzunaConfigured: Boolean(settings?.adzunaAppId && settings?.adzunaAppKey),
      telegramConfigured: Boolean(settings?.telegramBotToken && settings?.telegramChatId),
      lastDiscoveryRunAt: settings?.lastDiscoveryRunAt ?? null,
      lastDigestSentAt: settings?.lastDigestSentAt ?? null,
    };
  }),
});
