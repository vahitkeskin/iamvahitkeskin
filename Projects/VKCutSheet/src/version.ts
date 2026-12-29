import versionInfo from "../version.json";

// Sürüm her güncellemede 1 artar. Bir basamak 99 olunca sonraki artışta 0'a döner ve soldaki basamak 1 artar:
// v1.0.0, v1.0.1, v1.0.2 ... v1.0.99, v1.1.0 ... v1.99.99, v2.0.0
export const APP_VERSION = `v${versionInfo.version}`;
