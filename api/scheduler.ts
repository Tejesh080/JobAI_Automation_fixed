import cron from "node-cron";
import { runDiscovery } from "./services/discovery-service";
import { resolveAiConfig } from "./services/resolve-ai-config";

declare global {
  var __jobDiscoverySchedulerStarted: boolean | undefined;
}

/**
 * Runs the job-discovery cycle on a fixed interval so new matching jobs get
 * pulled in, scored, and (if configured) tailored + Telegram-notified without
 * anyone opening the dashboard. Interval is configurable via
 * DISCOVERY_INTERVAL_HOURS (default: every 4 hours). Each run is a no-op
 * (and cheap) if discovery isn't enabled in Settings yet.
 *
 * Guarded against Vite's dev-server hot-reload re-importing this module and
 * registering the cron job multiple times.
 */
export function startDiscoveryScheduler() {
  if (globalThis.__jobDiscoverySchedulerStarted) return;
  globalThis.__jobDiscoverySchedulerStarted = true;

  const intervalHours = Math.max(1, parseInt(process.env.DISCOVERY_INTERVAL_HOURS || "4", 10));
  const schedule = `0 */${intervalHours} * * *`;

  cron.schedule(schedule, async () => {
    try {
      const aiConfig = await resolveAiConfig();
      const result = await runDiscovery(aiConfig);
      if (result.ran) {
        console.log(
          `[scheduler] Discovery run: found=${result.jobsFound} inserted=${result.jobsInserted} ` +
            `analyzed=${result.jobsAnalyzed} tailored=${result.jobsTailored} notified=${result.notified}`
        );
      }
    } catch (error) {
      console.error("[scheduler] Discovery run failed:", error);
    }
  });

  console.log(`[scheduler] Job discovery scheduled every ${intervalHours}h (cron: "${schedule}")`);
}
