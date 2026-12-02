const path = require('path');
const fs = require('fs');
const dotenv = require('dotenv');

const backendEnv = path.resolve(__dirname, '../.env');
const rootEnv = path.resolve(__dirname, '../../.env');
if (fs.existsSync(backendEnv)) dotenv.config({ path: backendEnv });
else if (fs.existsSync(rootEnv)) dotenv.config({ path: rootEnv });

const islAssistConn = require('../config/islAssistDb');
const { runIslDatasetPreparation } = require('../services/islDatasetPipeline');

(async () => {
  try {
    console.log('[ISL Prep] Starting dataset grouping, validation & MongoDB dictionary sync...');
    const report = await runIslDatasetPreparation({ importToMongo: true });
    console.log('[ISL Prep] Completed:', JSON.stringify({
      rawVideoRecords: report.sourceDataset.rawVideoRecords,
      groupedUniqueWords: report.sourceDataset.groupedUniqueWords,
      multiVariantWordGroups: report.sourceDataset.multiVariantWordGroups,
      alternateVariantRecordsPreserved: report.sourceDataset.alternateVariantRecordsPreserved,
      mongoImportStatus: report.mongoImportStatus,
      languageCounts: report.dictionaryQuality.languageCounts,
    }, null, 2));
  } catch (err) {
    console.error('[ISL Prep Error]:', err);
    process.exitCode = 1;
  } finally {
    await islAssistConn.close().catch(() => {});
  }
})();
