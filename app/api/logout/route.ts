import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { clearTokenCache } from "@/lib/token-cache";
import { clearAccessToken } from "@/lib/access-token";

export async function POST(request: Request) {
  const session = await getSession();
  await clearTokenCache(session.sessionId ?? "");
  await clearAccessToken(session.sessionId ?? "");
  await session.destroy();
  return NextResponse.redirect(new URL("/auth/logout", request.url));
}
