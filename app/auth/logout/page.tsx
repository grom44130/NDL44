export default function LogoutPage() {
  return (
    <main className="shell">
      <div className="auth-card">
        <img className="auth-logo" src="/brand/aurelia-badge.svg" alt="Assign Profil" />
        <h1>Déconnecté</h1>
        <p>Vous avez été déconnecté avec succès.</p>
        <a href="/auth/login">
          <button className="primary" type="button">Se reconnecter</button>
        </a>
      </div>
    </main>
  );
}
