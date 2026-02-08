import { acquireAccessToken } from "./msal";
import { getSession } from "./session";
import { clearAccessToken } from "./access-token";
import { clearTokenCache } from "./token-cache";

const GRAPH_BASE = "https://graph.microsoft.com";

async function graphFetch(path: string, options: RequestInit = {}) {
  const tokenResult = await acquireAccessToken();
  if (!tokenResult?.accessToken) {
    throw new Error("Not authenticated");
  }

  const res = await fetch(`${GRAPH_BASE}${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${tokenResult.accessToken}`,
      "Content-Type": "application/json",
      ...(options.headers ?? {})
    }
  });

  if (!res.ok) {
    const text = await res.text();
    if (res.status === 401) {
      const session = await getSession();
      await clearAccessToken(session.sessionId ?? "");
      await clearTokenCache(session.sessionId ?? "");
      throw new Error("Session expirée. Reconnectez-vous.");
    }
    throw new Error(`Graph error ${res.status}: ${text}`);
  }

  if (res.status === 204) {
    return null;
  }

  const text = await res.text();
  if (!text.trim()) {
    return null;
  }

  return JSON.parse(text);
}

export async function listAutopilotProfiles() {
  const data = await graphFetch(
    "/beta/deviceManagement/windowsAutopilotDeploymentProfiles?$select=id,displayName,description,preprovisioningAllowed,deviceType,createdDateTime,lastModifiedDateTime"
  );
  return data?.value ?? [];
}

export async function getAutopilotProfile(profileId: string) {
  return graphFetch(
    `/beta/deviceManagement/windowsAutopilotDeploymentProfiles/${profileId}?$select=id,displayName,preprovisioningAllowed`
  );
}

export async function listAutopilotDevices() {
  const data = await graphFetch(
    "/v1.0/deviceManagement/windowsAutopilotDeviceIdentities?$top=50"
  );
  return data?.value ?? [];
}

export async function updateDeviceGroupTag(deviceId: string, groupTag: string) {
  return graphFetch(
    `/v1.0/deviceManagement/windowsAutopilotDeviceIdentities/${deviceId}/updateDeviceProperties`,
    {
      method: "POST",
      body: JSON.stringify({ groupTag })
    }
  );
}
