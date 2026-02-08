import { promises as fs } from "fs";
import path from "path";

const CACHE_DIR = path.join(process.cwd(), "data", "msal-cache");

async function ensureCacheDir() {
  await fs.mkdir(CACHE_DIR, { recursive: true });
}

function cachePath(sessionId: string) {
  return path.join(CACHE_DIR, `${sessionId}.json`);
}

export async function readTokenCache(sessionId: string): Promise<string | null> {
  if (!sessionId) return null;
  try {
    await ensureCacheDir();
    return await fs.readFile(cachePath(sessionId), "utf-8");
  } catch {
    return null;
  }
}

export async function writeTokenCache(sessionId: string, cache: string) {
  if (!sessionId) return;
  await ensureCacheDir();
  await fs.writeFile(cachePath(sessionId), cache, "utf-8");
}

export async function clearTokenCache(sessionId: string) {
  if (!sessionId) return;
  try {
    await fs.unlink(cachePath(sessionId));
  } catch {
    // ignore
  }
}
