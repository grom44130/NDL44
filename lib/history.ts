import { promises as fs } from "fs";
import path from "path";

export interface AssignmentEntry {
  id: string;
  timestamp: string;
  user: string;
  profileId: string;
  profileName: string;
  deviceId: string;
  deviceSerial?: string;
  groupTag: string;
  status: "success" | "error";
  error?: string;
}

const HISTORY_PATH = path.join(process.cwd(), "data", "assignments.json");

async function ensureHistoryFile() {
  await fs.mkdir(path.dirname(HISTORY_PATH), { recursive: true });
  try {
    await fs.access(HISTORY_PATH);
  } catch {
    await fs.writeFile(HISTORY_PATH, "[]", "utf-8");
  }
}

export async function readHistory(): Promise<AssignmentEntry[]> {
  await ensureHistoryFile();
  const raw = await fs.readFile(HISTORY_PATH, "utf-8");
  try {
    const parsed = JSON.parse(raw) as AssignmentEntry[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function appendHistory(entry: AssignmentEntry) {
  const history = await readHistory();
  history.unshift(entry);
  await fs.writeFile(HISTORY_PATH, JSON.stringify(history, null, 2), "utf-8");
}
