import { spawn } from "node:child_process";
import { statSync } from "node:fs";
import { resolve } from "node:path";
import { ALLOWED_FILES } from "./allowed-files.mjs";

const bucket = "panda-go-hsk1-pilot-private";
const source = new URL("../", import.meta.url).pathname;
const files = [...ALLOWED_FILES].filter((key) => key !== "index.html");

function upload(key) {
  return new Promise((ok, fail) => {
    const process = spawn("wrangler", ["r2", "object", "put", bucket + "/" + key, "--remote", "--file", resolve(source, key)], {
      stdio: ["ignore", "ignore", "inherit"],
    });
    process.once("error", fail);
    process.once("exit", (status) => status === 0 ? ok() : fail(new Error(`Upload failed for ${key} (${status})`)));
  });
}

for (const key of files) {
  const file = statSync(resolve(source, key));
  if (!file.isFile() || !file.size) throw new Error(`Missing or empty file: ${key}`);
}

for (let offset = 0; offset < files.length; offset += 12) {
  const batch = files.slice(offset, offset + 12);
  await Promise.all(batch.map(upload));
  console.log(`Uploaded ${offset + batch.length}/${files.length} lesson files`);
}
