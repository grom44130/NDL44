import { NextResponse } from "next/server";
import { readHistory } from "@/lib/history";

export async function GET() {
  const history = await readHistory();
  return NextResponse.json({ history });
}
