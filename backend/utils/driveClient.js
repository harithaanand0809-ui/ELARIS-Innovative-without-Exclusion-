const fs = require('fs');
const path = require('path');
const { google } = require('googleapis');

const DRIVE_CRED_PATH = path.resolve(__dirname, '../credentials/elaris-isl-reader.json');
const METADATA_TTL_MS = 30 * 60 * 1000;
const MAX_BUFFER_BYTES = 24 * 1024 * 1024; // Buffer up to 24MB MP4s once so 14 seeks don't hit Drive 14x
const MAX_CACHED_VIDEOS = 10;

let cachedDrive = null;
const metadataCache = new Map();
const videoBufferCache = new Map();
const inFlightDownloads = new Map();

function hasDriveCredentials() {
  return fs.existsSync(DRIVE_CRED_PATH);
}

/**
 * Returns a shared authenticated Google Drive v3 client without exposing credentials.
 */
function getDriveClient() {
  if (cachedDrive) return cachedDrive;
  if (!hasDriveCredentials()) {
    throw new Error('Google Drive reader credentials file is missing.');
  }
  const cred = JSON.parse(fs.readFileSync(DRIVE_CRED_PATH, 'utf8'));
  const auth = new google.auth.JWT({
    email: cred.client_email,
    key: cred.private_key,
    scopes: ['https://www.googleapis.com/auth/drive.readonly'],
  });
  cachedDrive = google.drive({ version: 'v3', auth });
  return cachedDrive;
}

/**
 * Fetches and caches lightweight Drive file metadata (size, mimeType, trashed, duration).
 */
async function getDriveFileMetadata(driveFileId) {
  const cached = metadataCache.get(driveFileId);
  if (cached && Date.now() - cached.cachedAt < METADATA_TTL_MS) {
    return cached.data;
  }

  const drive = getDriveClient();
  const res = await drive.files.get({
    fileId: driveFileId,
    fields: 'id,name,size,mimeType,trashed,videoMediaMetadata',
    supportsAllDrives: true,
  });

  const data = {
    id: res.data.id,
    name: res.data.name || '',
    size: Number(res.data.size || 0),
    mimeType: res.data.mimeType || 'video/mp4',
    trashed: Boolean(res.data.trashed),
    videoWidth: Number(res.data.videoMediaMetadata?.width || 0),
    videoHeight: Number(res.data.videoMediaMetadata?.height || 0),
    durationMs: Number(res.data.videoMediaMetadata?.durationMillis || 0),
  };

  if (metadataCache.size > 4000) {
    const firstKey = metadataCache.keys().next().value;
    if (firstKey) metadataCache.delete(firstKey);
  }
  metadataCache.set(driveFileId, { data, cachedAt: Date.now() });
  return data;
}

/**
 * Fetches and temporarily caches a compact Drive MP4 buffer (<=24MB) in an LRU map
 * so multiple HTML5 `<video>` Range seeks execute in <5ms locally without hammering Drive API.
 */
async function getOrDownloadVideoBuffer(driveFileId, expectedSize = 0) {
  if (expectedSize > MAX_BUFFER_BYTES) return null;
  const cached = videoBufferCache.get(driveFileId);
  if (cached) {
    videoBufferCache.delete(driveFileId);
    videoBufferCache.set(driveFileId, cached);
    return cached;
  }

  if (inFlightDownloads.has(driveFileId)) {
    return inFlightDownloads.get(driveFileId);
  }

  const p = (async () => {
    const drive = getDriveClient();
    const res = await drive.files.get(
      { fileId: driveFileId, alt: 'media', supportsAllDrives: true },
      { responseType: 'arraybuffer', timeout: 25000 }
    );
    const buf = Buffer.from(res.data);
    while (videoBufferCache.size >= MAX_CACHED_VIDEOS) {
      const oldest = videoBufferCache.keys().next().value;
      if (oldest) videoBufferCache.delete(oldest);
      else break;
    }
    videoBufferCache.set(driveFileId, buf);
    return buf;
  })().finally(() => {
    inFlightDownloads.delete(driveFileId);
  });

  inFlightDownloads.set(driveFileId, p);
  return p;
}

module.exports = {
  hasDriveCredentials,
  getDriveClient,
  getDriveFileMetadata,
  getOrDownloadVideoBuffer,
};
