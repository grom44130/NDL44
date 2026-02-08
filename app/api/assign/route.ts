import { NextResponse } from "next/server";
import { getAutopilotProfile, updateDeviceGroupTag } from "@/lib/graph";
import { appendHistory } from "@/lib/history";
import { getSession } from "@/lib/session";
import { canWrite } from "@/lib/permissions";

export async function POST(request: Request) {
  const session = await getSession();
  const user = session.account?.username ?? "unknown";
  if (!canWrite(session.account?.username)) {
    return NextResponse.json({ error: "Permission insuffisante (lecture seule)." }, { status: 403 });
  }
  let safeBody: Record<string, unknown> = {};

  try {
    const raw = await request.text();
    if (!raw) {
      return NextResponse.json({ error: "Requête vide." }, { status: 400 });
    }
    let body: Record<string, unknown>;
    try {
      body = JSON.parse(raw) as Record<string, unknown>;
    } catch {
      return NextResponse.json({ error: "JSON invalide." }, { status: 400 });
    }
    safeBody = typeof body === "object" && body ? body : {};
    const deviceId = String(body.deviceId ?? "").trim();
    const groupTag = String(body.groupTag ?? "").trim();
    const profileId = String(body.profileId ?? "").trim();
    const profileName = String(body.profileName ?? "").trim();
    const deviceSerial = String(body.deviceSerial ?? "").trim();

    if (!deviceId || !groupTag || !profileId) {
      return NextResponse.json(
        { error: "deviceId, groupTag and profileId are required" },
        { status: 400 }
      );
    }

    const profile = await getAutopilotProfile(profileId);
    if (!profile?.preprovisioningAllowed) {
      await appendHistory({
        id: crypto.randomUUID(),
        timestamp: new Date().toISOString(),
        user,
        profileId,
        profileName: profileName || profile?.displayName || profileId,
        deviceId,
        deviceSerial: deviceSerial || undefined,
        groupTag,
        status: "error",
        error: "preprovisioningAllowed=false"
      });
      return NextResponse.json(
        { error: "Le profil ne permet pas le pre-provisionnement (White Glove)." },
        { status: 400 }
      );
    }

    await updateDeviceGroupTag(deviceId, groupTag);

    await appendHistory({
      id: crypto.randomUUID(),
      timestamp: new Date().toISOString(),
      user,
      profileId,
      profileName: profileName || profile?.displayName || profileId,
      deviceId,
      deviceSerial: deviceSerial || undefined,
      groupTag,
      status: "success"
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    try {
      await appendHistory({
        id: crypto.randomUUID(),
        timestamp: new Date().toISOString(),
        user,
        profileId: String(safeBody.profileId ?? ""),
        profileName: String(safeBody.profileName ?? ""),
        deviceId: String(safeBody.deviceId ?? ""),
        deviceSerial: String(safeBody.deviceSerial ?? ""),
        groupTag: String(safeBody.groupTag ?? ""),
        status: "error",
        error: (error as Error).message
      });
    } catch {
      // ignore logging failures
    }
    return NextResponse.json({ error: (error as Error).message }, { status: 500 });
  }
}
