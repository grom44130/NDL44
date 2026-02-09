import { readHistory } from "@/lib/history";
import { getSession } from "@/lib/session";

export default async function HistoryPage() {
  const session = await getSession();
  const isAuthenticated = Boolean(session.sessionId && session.account);

  if (!isAuthenticated) {
    return (
      <main className="shell">
        <div className="auth-card">
          <img className="auth-logo" src="/brand/aurelia-badge.svg" alt="Assign Profil" />
          <h1>Connexion requise</h1>
          <p>Connectez-vous pour consulter l'historique des assignations.</p>
          <a href="/auth/login">
            <button className="primary" type="button">Se connecter</button>
          </a>
        </div>
      </main>
    );
  }

  const history = await readHistory();

  return (
    <main className="shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark">
            <img
              className="brand-logo"
              src="/brand/aurelia-badge.svg"
              alt="Aurelia Badge"
            />
          </div>
          <div className="brand-text">
            <div className="brand-title">Assign Profil</div>
            <div className="brand-sub">Historique des assignations</div>
          </div>
        </div>
        <div className="hero-actions">
          <a href="/">
            <button className="ghost" type="button">Retour</button>
          </a>
          <form action="/api/logout" method="post">
            <button className="ghost" type="submit">Se déconnecter</button>
          </form>
        </div>
      </header>

      <section className="log">
        <div className="section-title">Historique</div>
        <div className="log-panel">
          {history.length === 0 && (
            <div className="log-line">
              <span>Info</span>
              <strong>Aucune assignation enregistrée.</strong>
            </div>
          )}
          {history.map((entry) => (
            <div className="log-line" key={entry.id}>
              <span>{new Date(entry.timestamp).toLocaleString("fr-FR")}</span>
              <strong>
                {entry.status === "success" ? "OK" : "ERREUR"} · {entry.profileName} · {entry.deviceSerial ?? entry.deviceId} · {entry.groupTag}
              </strong>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
