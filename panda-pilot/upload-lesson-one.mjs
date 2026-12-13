import { spawn } from "node:child_process";
import { statSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { setTimeout as delay } from "node:timers/promises";
import { LESSON_FILES } from "./allowed-files.mjs";
import { CALL_FILES } from "./call-files.mjs";
import { HSK1_FILES } from "./hsk1-files.mjs";

const bucket = "panda-go-hsk1-pilot-private";
const source = fileURLToPath(new URL("../", import.meta.url));
const mode = process.argv[2];
const lessonKeys = new Set(LESSON_FILES);
const existingKeys = new Set([...LESSON_FILES, ...CALL_FILES]);
const callPilotAssets = CALL_FILES.filter(key => /^assets\/panda-ai-call-art-2026120[34]\/.*\.(webp|png|jpg)$/.test(key) || /^assets\/panda-ai-call-(portrait|facial-sprites)-20261207\.webp$/.test(key) || key === "assets/panda-ai-call-approved-20261206/call-background-empty-696.png" || key === "assets/panda-ai-call-pilot-v1.css" || key === "panda-tone-lab-v35/assets/panda-phrase-sherpa-v1.mjs" || key === "panda-tone-lab-v35/assets/panda-phrase-sherpa-worker-v1.js");
const files = mode === "--call-art" ? callPilotAssets
  : mode === "--hsk1" ? HSK1_FILES.filter((key) => !existingKeys.has(key))
  : mode === "--call" ? CALL_FILES.filter((key) => !lessonKeys.has(key))
  : LESSON_FILES.filter((key) => key !== "index.html");

function putObject(key) {
  return new Promise((ok, fail) => {
    const process = spawn("wrangler", ["r2", "object", "put", bucket + "/" + key, "--remote", "--file", resolve(source, key)], {
      stdio: ["ignore", "ignore", "inherit"],
    });
    process.once("error", fail);
    process.once("exit", (status) => status === 0 ? ok() : fail(new Error(`Upload failed for ${key} (${status})`)));
  });
}

const start = Number(process.argv.slice(2).find((arg) => arg !== "--call" && arg !== "--hsk1" && arg !== "--call-art") ?? 0);
if (!Number.isSafeInteger(start) || start < 0 || start > files.length) {
  throw new Error("Pass a valid count of previously uploaded lesson files");
}

async function upload(key) {
  for (let attempt = 1; ; attempt++) {
    try {
      await putObject(key);
      return;
    } catch (error) {
      if (attempt === 4) throw error;
      console.warn(`Retry ${attempt} for ${key}`);
      await delay(1000 * 2 ** (attempt - 1));
    }
  }
}

for (const key of files) {
  const file = statSync(resolve(source, key));
  if (!file.isFile() || !file.size) throw new Error(`Missing or empty file: ${key}`);
}

for (let offset = start; offset < files.length; offset += 12) {
  const batch = files.slice(offset, offset + 12);
  await Promise.all(batch.map(upload));
  console.log(`Uploaded ${offset + batch.length}/${files.length} lesson files`);
}
