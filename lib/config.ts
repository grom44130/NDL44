export const config = {
  tenantId: process.env.AZURE_TENANT_ID ?? "",
  clientId: process.env.AZURE_CLIENT_ID ?? "",
  clientSecret: process.env.AZURE_CLIENT_SECRET ?? "",
  redirectUri: process.env.AZURE_REDIRECT_URI ?? "http://localhost:3000/auth/redirect",
  sessionPassword: process.env.SESSION_PASSWORD ?? "",
  profileGroupTagMap: process.env.PROFILE_GROUPTAG_MAP ?? "{}",
  adminUpns: process.env.ADMIN_UPNS ?? "",
  readOnlyUpns: process.env.READ_ONLY_UPNS ?? ""
};

export function assertConfig() {
  const missing: string[] = [];
  if (!config.tenantId) missing.push("AZURE_TENANT_ID");
  if (!config.clientId) missing.push("AZURE_CLIENT_ID");
  if (!config.clientSecret) missing.push("AZURE_CLIENT_SECRET");
  if (!config.sessionPassword || config.sessionPassword.length < 32) {
    missing.push("SESSION_PASSWORD (>= 32 chars)");
  }
  if (missing.length) {
    throw new Error(`Missing required environment variables: ${missing.join(", ")}`);
  }
}

export function getProfileGroupTagMap(): Record<string, string> {
  try {
    return JSON.parse(config.profileGroupTagMap) as Record<string, string>;
  } catch {
    return {};
  }
}
