import { config } from "./config";

function parseList(value: string): Set<string> {
  return new Set(
    value
      .split(",")
      .map((item) => item.trim().toLowerCase())
      .filter(Boolean)
  );
}

const adminSet = parseList(config.adminUpns);
const readOnlySet = parseList(config.readOnlyUpns);

export function canWrite(userUpn?: string) {
  const upn = userUpn?.toLowerCase() ?? "";
  if (!upn) return false;
  if (readOnlySet.has(upn)) return false;
  if (adminSet.size === 0) return true;
  return adminSet.has(upn);
}

export function permissionLabel(userUpn?: string) {
  return canWrite(userUpn) ? "Écriture" : "Lecture seule";
}
