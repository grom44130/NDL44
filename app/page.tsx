import Dashboard from "@/app/components/Dashboard";
import { listAutopilotDevices, listAutopilotProfiles } from "@/lib/graph";
import { getProfileGroupTagMap } from "@/lib/config";
import { getSession } from "@/lib/session";
import { canWrite, permissionLabel } from "@/lib/permissions";
import { readHistory } from "@/lib/history";

export default async function HomePage() {
  const session = await getSession();
  const isAuthenticated = Boolean(session.sessionId && session.account);

  if (!isAuthenticated) {
    return (
      <main className="shell">
        <div className="auth-card">
          <img className="auth-logo" src="/brand/aurelia-badge.svg" alt="Assign Profil" />
          <h1>Connexion requise</h1>
          <p>
            Connectez-vous avec votre compte Entra ID pour charger les profils Autopilot et
            appliquer les groupTags.
          </p>
          <a href="/auth/login">
            <button className="primary" type="button">Se connecter</button>
          </a>
        </div>
      </main>
    );
  }

  let profiles = [];
  let devices = [];
  try {
    [profiles, devices] = await Promise.all([
      listAutopilotProfiles(),
      listAutopilotDevices()
    ]);
  } catch (error) {
    const message = (error as Error).message ?? "";
    if (message.includes("Session expirée") || message.includes("Not authenticated")) {
      return (
        <main className="shell">
          <div className="auth-card">
            <img className="auth-logo" src="/brand/aurelia-badge.svg" alt="Assign Profil" />
            <h1>Session expirée</h1>
            <p>Reconnectez-vous pour relancer la session Graph.</p>
            <a href="/auth/login">
              <button className="primary" type="button">Se reconnecter</button>
            </a>
          </div>
        </main>
      );
    }
    throw error;
  }

  const profileGroupTagMap = getProfileGroupTagMap();
  const userUpn = session.account?.username ?? "";
  const userCanWrite = canWrite(userUpn);
  let history = [];
  try {
    history = await readHistory();
  } catch {
    history = [];
  }

  return (
    <Dashboard
      userLabel={session.account?.name ?? userUpn ?? "Connecté"}
      permissionLabel={userUpn || "Compte"}
      canWrite={userCanWrite}
      profiles={profiles}
      devices={devices}
      profileGroupTagMap={profileGroupTagMap}
      history={history}
    />
  );
}
