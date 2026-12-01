const { syncEducationalPortals } = require('./educationalPortalImportService');

let schedulerTimer = null;

/**
 * Initializes the background automated sync scheduler.
 * Runs automatically in the Node.js process without requiring any browser session.
 */
function initPortalSyncScheduler() {
  const SYNC_INTERVAL_MS = process.env.PORTAL_SYNC_INTERVAL_MS
    ? parseInt(process.env.PORTAL_SYNC_INTERVAL_MS, 10)
    : 24 * 60 * 60 * 1000; // 24 hours

  console.log(`[SyncScheduler] Initializing automated background portal sync (Interval: ${SYNC_INTERVAL_MS / (60 * 1000)} mins).`);

  // Initial synchronization run 3 seconds after boot
  setTimeout(async () => {
    try {
      console.log('[SyncScheduler] Triggering initial educational portals synchronization...');
      await syncEducationalPortals('scheduler_boot');
      console.log('[SyncScheduler] Initial synchronization completed.');
    } catch (err) {
      console.error('[SyncScheduler] Initial portal synchronization error:', err.message);
    }
  }, 3000);

  // Periodic recurring background job
  if (schedulerTimer) clearInterval(schedulerTimer);
  schedulerTimer = setInterval(async () => {
    try {
      console.log('[SyncScheduler] Running recurring 24h background portal sync...');
      await syncEducationalPortals('scheduler_interval');
    } catch (err) {
      console.error('[SyncScheduler] Periodic portal sync error:', err.message);
    }
  }, SYNC_INTERVAL_MS);
}

module.exports = { initPortalSyncScheduler };
