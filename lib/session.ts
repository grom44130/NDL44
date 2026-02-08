import { getIronSession, type IronSession } from "iron-session";
import { cookies } from "next/headers";
import { config, assertConfig } from "./config";

export interface SessionData {
  sessionId?: string;
  account?: {
    homeAccountId: string;
    username: string;
    name?: string;
  };
  pkceVerifier?: string;
  authState?: string;
}

export const sessionOptions = {
  cookieName: "appwhiteglove_session",
  password: config.sessionPassword,
  cookieOptions: {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/"
  }
};

export async function getSession(): Promise<IronSession<SessionData>> {
  assertConfig();
  return getIronSession<SessionData>(cookies(), sessionOptions);
}

export async function getMutableSession(): Promise<IronSession<SessionData>> {
  const session = await getSession();
  if (!session.sessionId) {
    session.sessionId = crypto.randomUUID();
    await session.save();
  }
  return session;
}
