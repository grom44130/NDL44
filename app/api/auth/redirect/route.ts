import { NextResponse } from "next/server";
import { handleAuthCode } from "@/lib/msal";

function extractParams(request: Request) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const state = searchParams.get("state");
  return { code, state };
}

export async function GET(request: Request) {
  const { code, state } = extractParams(request);
  if (!code || !state) {
    return NextResponse.json({ error: "Missing code or state" }, { status: 400 });
  }

  try {
    await handleAuthCode(code, state);
    return NextResponse.redirect(new URL("/", request.url));
  } catch (error) {
    return NextResponse.json({ error: (error as Error).message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  return GET(request);
}
