
const { google } = require("googleapis");
const csv = require("csv-parser");
const fs = require("fs");
const path = require("path");

const CREDENTIALS_PATH = path.join(
  __dirname,
  "credentials",
  "elaris-isl-reader.json"
);

const CSV_PATH = path.join(
  __dirname,
  "data",
  "ISL_Dictionary_words.csv"
);

const OUTPUT_PATH = path.join(
  __dirname,
  "data",
  "isl-discovered-videos.json"
);

const VIDEO_EXTENSIONS = [
  ".mp4",
  ".mov",
  ".avi",
  ".webm",
  ".mkv",
  ".mpeg",
  ".mpg",
  ".m4v"
];

function normalizeHeader(value) {
  return String(value || "")
    .replace(/^\uFEFF/, "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

function extractFolderId(url) {
  if (!url) return null;

  const match = String(url).match(
    /(?:folders\/|[?&]id=)([a-zA-Z0-9_-]+)/
  );

  return match ? match[1] : null;
}

function extractResourceKey(url) {
  if (!url) return null;

  try {
    return new URL(url).searchParams.get("resourcekey");
  } catch {
    return null;
  }
}

function getRowValue(row, possibleNames) {
  const keys = Object.keys(row);

  for (const name of possibleNames) {
    const key = keys.find(
      item => normalizeHeader(item) === normalizeHeader(name)
    );

    if (key && row[key]) {
      return String(row[key]).trim();
    }
  }

  return null;
}

function readCsv() {
  return new Promise((resolve, reject) => {
    const rows = [];

    if (!fs.existsSync(CSV_PATH)) {
      return reject(
        new Error("CSV file not found: " + CSV_PATH)
      );
    }

    fs.createReadStream(CSV_PATH)
      .pipe(
        csv({
          mapHeaders: ({ header }) =>
            String(header || "")
              .replace(/^\uFEFF/, "")
              .trim()
        })
      )
      .on("data", row => rows.push(row))
      .on("end", () => {
        if (!rows.length) {
          return reject(new Error("CSV file is empty"));
        }

        console.log("\nCSV COLUMN NAMES:");
        console.log(Object.keys(rows[0]));

        resolve(rows);
      })
      .on("error", reject);
  });
}

function extractFolders(rows) {
  const folders = [];
  const seen = new Set();

  for (const row of rows) {
    const folderName =
      getRowValue(row, [
        "Folder Name",
        "FolderName",
        "Name",
        "Folder"
      ]) || "Unknown Folder";

    let link = getRowValue(row, [
      "Link",
      "URL",
      "Google Drive Link",
      "Drive Link",
      "Folder Link"
    ]);

    if (!link) {
      link = Object.values(row).find(value =>
        /drive\.google\.com/i.test(String(value))
      );
    }

    const folderId = extractFolderId(link);

    if (!folderId) {
      console.log("Skipping row without valid folder link:", folderName);
      continue;
    }

    if (seen.has(folderId)) {
      continue;
    }

    seen.add(folderId);

    folders.push({
      folderName,
      folderId,
      resourceKey: extractResourceKey(link),
      originalLink: link
    });
  }

  return folders;
}

async function listFolderContents(drive, folderId, resourceKey) {
  const allFiles = [];
  let pageToken = null;

  do {
    const headers = {};

    if (resourceKey) {
      headers["X-Goog-Drive-Resource-Keys"] =
        `${folderId}/${resourceKey}`;
    }

    const response = await drive.files.list({
      q: `'${folderId}' in parents and trashed=false`,
      pageSize: 1000,
      pageToken,
      orderBy: "name",
      fields:
        "nextPageToken,files(id,name,mimeType,webViewLink,webContentLink,parents,size,modifiedTime,resourceKey)",
      supportsAllDrives: true,
      includeItemsFromAllDrives: true,
      headers
    });

    allFiles.push(...(response.data.files || []));
    pageToken = response.data.nextPageToken || null;

  } while (pageToken);

  return allFiles;
}

function isVideo(file) {
  const name = String(file.name || "").toLowerCase();

  return (
    String(file.mimeType || "").startsWith("video/") ||
    VIDEO_EXTENSIONS.some(extension => name.endsWith(extension))
  );
}

function getDisplayWord(filename) {
  return path.parse(filename).name
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

async function scanFolder(
  drive,
  folder,
  results,
  visitedFolders,
  errors
) {
  if (visitedFolders.has(folder.folderId)) {
    return;
  }

  visitedFolders.add(folder.folderId);

  console.log(`\nScanning: ${folder.folderName}`);

  let files;

  try {
    files = await listFolderContents(
      drive,
      folder.folderId,
      folder.resourceKey
    );
  } catch (error) {
    console.log(
      `Cannot access folder ${folder.folderName}:`,
      error.message
    );

    errors.push({
      folderName: folder.folderName,
      folderId: folder.folderId,
      error: error.message
    });

    return;
  }

  console.log(`Files found: ${files.length}`);

  for (const file of files) {
    if (
      file.mimeType === "application/vnd.google-apps.folder"
    ) {
      await scanFolder(
        drive,
        {
          folderName: file.name,
          folderId: file.id,
          resourceKey: file.resourceKey || null
        },
        results,
        visitedFolders,
        errors
      );

      continue;
    }

    if (!isVideo(file)) {
      continue;
    }

    const video = {
      word: getDisplayWord(file.name),
      originalFileName: file.name,
      folderName: folder.folderName,
      folderId: folder.folderId,
      driveFileId: file.id,
      mimeType: file.mimeType,
      videoUrl:
        file.webViewLink ||
        `https://drive.google.com/file/d/${file.id}/view`,
      previewUrl:
        `https://drive.google.com/file/d/${file.id}/preview`,
      modifiedTime: file.modifiedTime || null,
      source: "Google Drive",
      verificationStatus: "pending"
    };

    results.push(video);

    console.log("VIDEO FOUND:", video.word);
  }
}

async function main() {
  try {
    console.log("==================================");
    console.log("ELARIS ISL DICTIONARY SCANNER");
    console.log("==================================");

    if (!fs.existsSync(CREDENTIALS_PATH)) {
      throw new Error(
        "Credentials file not found: " + CREDENTIALS_PATH
      );
    }

    console.log("\nReading CSV...");

    const rows = await readCsv();

    console.log("CSV rows:", rows.length);

    const folders = extractFolders(rows);

    console.log("\nValid folder links:", folders.length);

    if (!folders.length) {
      throw new Error(
        "No valid Google Drive folder links found. Check CSV headers and links."
      );
    }

    const auth = new google.auth.GoogleAuth({
      keyFile: CREDENTIALS_PATH,
      scopes: [
        "https://www.googleapis.com/auth/drive.readonly"
      ]
    });

    const drive = google.drive({
      version: "v3",
      auth
    });

    console.log("\nGoogle Drive authentication configured.");

    const results = [];
    const errors = [];
    const visitedFolders = new Set();

    for (const folder of folders) {
      await scanFolder(
        drive,
        folder,
        results,
        visitedFolders,
        errors
      );
    }

    const uniqueVideos = Array.from(
      new Map(
        results.map(video => [
          video.driveFileId,
          video
        ])
      ).values()
    );

    const report = {
      generatedAt: new Date().toISOString(),
      totalCsvRows: rows.length,
      totalFolderLinks: folders.length,
      scannedFolders: visitedFolders.size,
      totalVideosFound: uniqueVideos.length,
      uniqueWords: new Set(
        uniqueVideos.map(video =>
          video.word.toLowerCase()
        )
      ).size,
      folders,
      videos: uniqueVideos,
      errors
    };

    fs.writeFileSync(
      OUTPUT_PATH,
      JSON.stringify(report, null, 2),
      "utf8"
    );

    console.log("\n==================================");
    console.log("SCANNING COMPLETED");
    console.log("==================================");

    console.log("CSV rows:", rows.length);
    console.log("Folder links:", folders.length);
    console.log("Folders scanned:", visitedFolders.size);
    console.log("Videos discovered:", uniqueVideos.length);
    console.log("Unique filenames:", report.uniqueWords);
    console.log("Folder errors:", errors.length);

    console.log("\nJSON report saved:");
    console.log(OUTPUT_PATH);

    console.log("\nNext: inspect the discovered videos.");

  } catch (error) {
    console.error("\nSCANNER FAILED:");
    console.error(error.message);
    process.exitCode = 1;
  }
}

main();
