// Her güncellemede sürümü 1 artırır. Her basamak 99'a ulaşınca soldaki basamak 1 artar:
// v1.0.0, v1.0.1 ... v1.0.99, v1.1.0 ... v1.99.99, v2.0.0
import { execSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, realpathSync, statSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const versionFile = join(root, "version.json");
const sources = ["src", "public", "index.html", "vite.config.ts", "package.json", "package-lock.json"];

export function nextVersion(version) {
  let [major, minor, patch] = version.split(".").map(Number);
  patch += 1;
  if (patch > 99) {
    patch = 0;
    minor += 1;
  }
  if (minor > 99) {
    minor = 0;
    major += 1;
  }
  return `${major}.${minor}.${patch}`;
}

function listFiles(path) {
  if (!statSync(path).isDirectory()) {
    return [path];
  }
  return readdirSync(path)
    .sort()
    .flatMap((name) => listFiles(join(path, name)));
}

function hashSources() {
  const hash = createHash("sha256");
  for (const file of sources.flatMap((source) => listFiles(join(root, source)))) {
    hash.update(relative(root, file));
    hash.update(readFileSync(file));
  }
  return hash.digest("hex");
}

function currentCommit() {
  try {
    return execSync("git log -1 --format=%H -- .", { cwd: root, stdio: ["ignore", "pipe", "ignore"] })
      .toString()
      .trim();
  } catch {
    return "";
  }
}

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  const state = JSON.parse(readFileSync(versionFile, "utf8"));
  const sourceHash = hashSources();
  const baseCommit = currentCommit();

  if (state.sourceHash !== sourceHash) {
    // Aynı commit üzerinde tekrar derlemek sürümü yeniden artırmaz.
    const sameUpdate = baseCommit !== "" && baseCommit === state.baseCommit;
    const version = state.sourceHash === "" || sameUpdate ? state.version : nextVersion(state.version);
    writeFileSync(versionFile, `${JSON.stringify({ version, baseCommit, sourceHash }, null, 2)}\n`);
    console.log(`VKCutSheet v${version}`);
  }
}
