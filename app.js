const profiles = [
  {
    id: "corp-standard",
    title: "Corporate Standard",
    description: "Provisionnement classique avec sécurité basique et applications Office.",
    tags: ["Baseline", "Office", "BitLocker"],
    duration: "25-35 min",
    steps: [
      "Validation du matériel compatible Windows 11",
      "Application des politiques de sécurité de base",
      "Installation Office + Teams",
      "Préparation du compte utilisateur final",
    ],
  },
  {
    id: "secure-plus",
    title: "Secure Plus",
    description: "Profil durci pour postes sensibles avec chiffrement avancé.",
    tags: ["MFA", "Zero Trust", "Defender"],
    duration: "35-45 min",
    steps: [
      "Enrôlement Defender for Endpoint",
      "Activation MFA et politiques d'accès conditionnel",
      "Chiffrement BitLocker avancé",
      "Chargement des scripts de conformité",
    ],
  },
  {
    id: "field-ops",
    title: "Field Ops",
    description: "Optimisé pour équipes terrain avec apps métier et VPN.",
    tags: ["VPN", "Line-of-business", "Offline"],
    duration: "30-40 min",
    steps: [
      "Chargement clients VPN",
      "Configuration réseau hors site",
      "Déploiement applications métier",
      "Optimisation énergie mobilité",
    ],
  },
  {
    id: "kiosk-mode",
    title: "Kiosk Mode",
    description: "Construction limitée pour postes dédiés et usages publics.",
    tags: ["Kiosk", "Restricted", "Auto-login"],
    duration: "20-30 min",
    steps: [
      "Installation du profil kiosque",
      "Restriction des applications non autorisées",
      "Configuration auto-login",
      "Validation du mode assigné",
    ],
  },
];

const grid = document.getElementById("profiles-grid");
const summaryProfile = document.getElementById("summary-profile");
const summaryStatus = document.getElementById("summary-status");
const startBtn = document.getElementById("start-btn");
const logPanel = document.getElementById("log-panel");

let activeId = null;

function renderProfiles() {
  grid.innerHTML = "";
  profiles.forEach((profile) => {
    const card = document.createElement("article");
    card.className = "profile-card";
    card.setAttribute("data-id", profile.id);
    card.innerHTML = `
      <div class="profile-title">${profile.title}</div>
      <div class="profile-meta">${profile.description}</div>
      <div class="profile-meta">Durée estimée: <strong>${profile.duration}</strong></div>
      <div class="profile-tags">
        ${profile.tags.map((tag) => `<span class="tag">${tag}</span>`).join("")}
      </div>
    `;
    card.addEventListener("click", () => selectProfile(profile.id));
    grid.appendChild(card);
  });
}

function selectProfile(id) {
  activeId = id;
  const profile = profiles.find((item) => item.id === id);
  document.querySelectorAll(".profile-card").forEach((card) => {
    card.classList.toggle("active", card.dataset.id === id);
  });

  summaryProfile.textContent = profile.title;
  summaryStatus.textContent = "Profil validé";
  startBtn.disabled = false;

  logPanel.innerHTML = "";
  profile.steps.forEach((step, index) => {
    const line = document.createElement("div");
    line.className = "log-line";
    line.innerHTML = `<span>Étape ${index + 1}</span><strong>${step}</strong>`;
    logPanel.appendChild(line);
  });
}

startBtn.addEventListener("click", () => {
  if (!activeId) return;
  const profile = profiles.find((item) => item.id === activeId);
  summaryStatus.textContent = "Construction en cours";
  startBtn.textContent = "Construction démarrée";
  startBtn.disabled = true;

  const line = document.createElement("div");
  line.className = "log-line";
  line.innerHTML = `<span>Action</span><strong>Lancement Autopilot White Glove: ${profile.title}</strong>`;
  logPanel.appendChild(line);
});

renderProfiles();
