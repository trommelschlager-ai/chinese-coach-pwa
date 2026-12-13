import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";
import { CALL_RUNTIME, CALL_RUNTIME_DIR } from "./call-runtime.mjs";

const pinned = new URL("https://raw.githubusercontent.com/trommelschlager-ai/chinese-coach-pwa/e4dcdd9af7b690b85a991961773daa5f56628e1d/");
const destination = fileURLToPath(new URL("../" + CALL_RUNTIME_DIR, import.meta.url));
await mkdir(destination, { recursive: true });
for (const [name, expected] of Object.entries(CALL_RUNTIME)) {
  const bytes = process.argv[2]
    ? await readFile(resolve(process.argv[2], name))
    : await fetch(new URL(name, pinned), { redirect: "error", signal: AbortSignal.timeout(90000) }).then(async response => {
      if (!response.ok) throw Error("Runtime download rejected: " + response.status);
      return Buffer.from(await response.arrayBuffer());
    });
  if (createHash("sha256").update(bytes).digest("hex") !== expected) throw Error("Runtime checksum mismatch: " + name);
  await writeFile(resolve(destination, name), bytes);
  console.log("Verified " + name);
}
