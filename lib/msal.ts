import {
  ConfidentialClientApplication,
  CryptoProvider,
  type AuthenticationResult,
  type Configuration,
  type TokenCache
} from "@azure/msal-node";
import { config, assertConfig } from "./config";
import { getMutableSession, getSession } from "./session";
import { readTokenCache, writeTokenCache } from "./token-cache";
import { readAccessToken, writeAccessToken } from "./access-token";

const SCOPES = [
  "openid",
  "profile",
  "offline_access",
  "https://graph.microsoft.com/DeviceManagementServiceConfig.ReadWrite.All"
];

function buildMsalConfig(): Configuration {
  assertConfig();
  return {
    auth: {
      clientId: config.clientId,
      authority: `https://login.microsoftonline.com/${config.tenantId}`,
      clientSecret: config.clientSecret
    }
  };
}

function loadTokenCache(serialized: string | undefined, cache: TokenCache) {
  if (serialized) {
    cache.deserialize(serialized);
  }
}

function saveTokenCache(cache: TokenCache): string {
  return cache.serialize();
}

function extractAccessToken(serialized: string | undefined) {
  if (!serialized) return null;
  try {
    const parsed = JSON.parse(serialized) as {
      AccessToken?: Record<string, { secret?: string; expires_on?: string }>;
    };
    const entries = parsed.AccessToken ?? {};
    const firstKey = Object.keys(entries)[0];
    if (!firstKey) return null;
    const entry = entries[firstKey];
    if (!entry?.secret) return null;
    const expiresOnRaw = entry.expires_on ? Number(entry.expires_on) : undefined;
    const expiresOnMs =
      expiresOnRaw && expiresOnRaw < 1e12 ? expiresOnRaw * 1000 : expiresOnRaw;
    return { accessToken: entry.secret, expiresOn: expiresOnMs };
  } catch {
    return null;
  }
}

export async function getAuthUrl(): Promise<string> {
  const session = await getMutableSession();
  const msal = new ConfidentialClientApplication(buildMsalConfig());
  const cryptoProvider = new CryptoProvider();
  const { verifier, challenge } = await cryptoProvider.generatePkceCodes();
  const state = cryptoProvider.createNewGuid();

  session.pkceVerifier = verifier;
  session.authState = state;
  await session.save();

  const authCodeUrl = await msal.getAuthCodeUrl({
    scopes: SCOPES,
    redirectUri: config.redirectUri,
    codeChallenge: challenge,
    codeChallengeMethod: "S256",
    state
  });

  return authCodeUrl;
}

export async function handleAuthCode(code: string, state: string) {
  const session = await getMutableSession();
  if (!session.authState || session.authState !== state || !session.pkceVerifier) {
    throw new Error("Invalid auth state");
  }

  const msal = new ConfidentialClientApplication(buildMsalConfig());
  const result = await msal.acquireTokenByCode({
    code,
    scopes: SCOPES,
    redirectUri: config.redirectUri,
    codeVerifier: session.pkceVerifier
  });

  if (!result?.account) {
    throw new Error("Missing account information");
  }

  const cache = msal.getTokenCache();
  const tokenCache = saveTokenCache(cache);
  await writeTokenCache(session.sessionId ?? "", tokenCache);
  const tokenFromCache = extractAccessToken(tokenCache);
  await writeAccessToken(
    session.sessionId ?? "",
    result.accessToken ?? tokenFromCache?.accessToken ?? "",
    result.expiresOn?.getTime() ?? tokenFromCache?.expiresOn
  );
  session.account = {
    homeAccountId: result.account.homeAccountId,
    username: result.account.username ?? "",
    name: result.account.name
  };
  session.pkceVerifier = undefined;
  session.authState = undefined;
  await session.save();

  return result;
}

export async function acquireAccessToken(): Promise<AuthenticationResult | null> {
  const session = await getSession();
  if (!session.sessionId || !session.account?.homeAccountId) {
    return null;
  }

  const cachedToken = await readAccessToken(session.sessionId);
  if (cachedToken) {
    return { accessToken: cachedToken } as AuthenticationResult;
  }

  const msal = new ConfidentialClientApplication(buildMsalConfig());
  const cache = msal.getTokenCache();
  const serialized = await readTokenCache(session.sessionId);
  loadTokenCache(serialized ?? undefined, cache);

  const accounts = await cache.getAllAccounts();
  const account = accounts.find((item) => item.homeAccountId === session.account?.homeAccountId);
  if (!account) {
    return null;
  }

  try {
    const result = await msal.acquireTokenSilent({
      account,
      scopes: SCOPES
    });
    if (result) {
      const tokenCache = saveTokenCache(cache);
      await writeTokenCache(session.sessionId, tokenCache);
      await session.save();
    }
    return result ?? null;
  } catch {
    const tokenFromCache = extractAccessToken(serialized ?? undefined);
    if (tokenFromCache?.accessToken) {
      await writeAccessToken(
        session.sessionId,
        tokenFromCache.accessToken,
        tokenFromCache.expiresOn
      );
      return { accessToken: tokenFromCache.accessToken } as AuthenticationResult;
    }
    return null;
  }
}
