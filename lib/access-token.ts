import { promises as fs } from "fs";
import path from "path";

const TOKEN_DIR = path.join(process.cwd(), "data", "access-tokens");

interface StoredToken {
  accessToken: string;
  expiresAt: number;
}

async function ensureTokenDir() {
  await fs.mkdir(TOKEN_DIR, { recursive: true });
}

function tokenPath(sessionId: string) {
  return path.join(TOKEN_DIR, `${sessionId}.json`);
}

export async function writeAccessToken(sessionId: string, accessToken: string, expiresAt?: number) {
  if (!sessionId || !accessToken) return;
  await ensureTokenDir();
  const ttl = expiresAt ?? Date.now() + 55 * 60 * 1000;
  const payload: StoredToken = { accessToken, expiresAt: ttl };
  await fs.writeFile(tokenPath(sessionId), JSON.stringify(payload), "utf-8");
}

export async function readAccessToken(sessionId: string): Promise<string | null> {
  if (!sessionId) return null;
  try {
    const raw = await fs.readFile(tokenPath(sessionId), "utf-8");
    const parsed = JSON.parse(raw) as StoredToken;
    if (!parsed?.accessToken || !parsed?.expiresAt) return null;
    if (Date.now() >= parsed.expiresAt) return null;
    return parsed.accessToken;
  } catch {
    return null;
  }
}

export async function clearAccessToken(sessionId: string) {
  if (!sessionId) return;
  try {
    await fs.unlink(tokenPath(sessionId));
  } catch {
    // ignore
  }
}
