let lastStamp = "";

function pad(value: number, size: number): string {
  return String(value).padStart(size, "0");
}

export function createExportFilename(extension: "pdf" | "png", now = new Date()): string {
  let stamp = `${pad(now.getHours(), 2)}.${pad(now.getMinutes(), 2)}.${pad(now.getSeconds(), 2)}.${pad(now.getMilliseconds(), 3)}`;

  while (stamp === lastStamp) {
    now = new Date(now.getTime() + 1);
    stamp = `${pad(now.getHours(), 2)}.${pad(now.getMinutes(), 2)}.${pad(now.getSeconds(), 2)}.${pad(now.getMilliseconds(), 3)}`;
  }

  lastStamp = stamp;
  return `image${stamp}.${extension}`;
}

export function createZipFilename(now = new Date()): string {
  const stamp = `${pad(now.getHours(), 2)}.${pad(now.getMinutes(), 2)}.${pad(now.getSeconds(), 2)}.${pad(now.getMilliseconds(), 3)}`;
  return `vkcutsheet${stamp}.zip`;
}
