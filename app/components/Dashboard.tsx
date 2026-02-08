"use client";

import { useMemo, useState } from "react";

interface Profile {
  id: string;
  displayName: string;
  description?: string;
  preprovisioningAllowed?: boolean;
  deviceType?: string;
  createdDateTime?: string;
  lastModifiedDateTime?: string;
}

interface Device {
  id: string;
  serialNumber?: string;
  model?: string;
  manufacturer?: string;
  groupTag?: string;
  enrollmentState?: string;
  lastContactedDateTime?: string;
  deploymentProfileAssignmentStatus?: string;
  purchaseOrderIdentifier?: string;
}

interface DashboardProps {
  userLabel: string;
  permissionLabel: string;
  canWrite: boolean;
  profiles: Profile[];
  devices: Device[];
  profileGroupTagMap: Record<string, string>;
}

export default function Dashboard({
  userLabel,
  permissionLabel,
  canWrite,
  profiles,
  devices,
  profileGroupTagMap
}: DashboardProps) {
  const [selectedProfileId, setSelectedProfileId] = useState<string | null>(null);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string | null>(null);
  const [groupTag, setGroupTag] = useState("");
  const [log, setLog] = useState<string[]>(["Sélectionnez un profil et un device."]);
  const [status, setStatus] = useState("En attente de sélection");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [batchMode, setBatchMode] = useState(false);
  const [deviceSearch, setDeviceSearch] = useState("");
  const [profileSearch, setProfileSearch] = useState("");
  const [customTags, setCustomTags] = useState<string[]>([]);
  const [newGroupTag, setNewGroupTag] = useState("");
  const [deviceTagFilter, setDeviceTagFilter] = useState("");
  const [selectedDeviceIds, setSelectedDeviceIds] = useState<string[]>([]);

  const selectedProfile = useMemo(
    () => profiles.find((profile) => profile.id === selectedProfileId) ?? null,
    [profiles, selectedProfileId]
  );

  const selectedDevice = useMemo(
    () => devices.find((device) => device.id === selectedDeviceId) ?? null,
    [devices, selectedDeviceId]
  );
  const selectedDevices = useMemo(() => {
    const ids = batchMode
      ? selectedDeviceIds
      : selectedDeviceId
        ? [selectedDeviceId]
        : [];
    if (ids.length === 0) return [];
    return devices.filter((device) => ids.includes(device.id));
  }, [devices, selectedDeviceIds, selectedDeviceId, batchMode]);

  const primaryDevice = useMemo(() => {
    if (!batchMode) return selectedDevice;
    return selectedDevices[0] ?? null;
  }, [batchMode, selectedDevice, selectedDevices]);

  function normalizeValue(value?: string) {
    return (value ?? "").toLowerCase();
  }

  function tokenize(query: string) {
    return query
      .split(/\s+/)
      .map((token) => token.trim())
      .filter(Boolean);
  }

  const filteredDevices = useMemo(() => {
    const query = deviceSearch.trim().toLowerCase();
    const baseList = deviceTagFilter
      ? devices.filter(
          (device) => normalizeValue(device.groupTag) === normalizeValue(deviceTagFilter)
        )
      : devices;
    if (!query) return baseList;
    const tokens = tokenize(query);
    return baseList.filter((device) => {
      const serial = normalizeValue(device.serialNumber);
      const model = normalizeValue(device.model);
      const tag = normalizeValue(device.groupTag);
      const id = normalizeValue(device.id);
      return tokens.every((token) => {
        if (token.includes(":")) {
          const [key, ...rest] = token.split(":");
          const value = rest.join(":");
          if (!value) return true;
          switch (key) {
            case "serial":
              return serial.includes(value);
            case "model":
              return model.includes(value);
            case "tag":
              return tag.includes(value);
            case "id":
              return id.includes(value);
            default:
              return (serial + model + tag + id).includes(value);
          }
        }
        return (serial + model + tag + id).includes(token);
      });
    });
  }, [devices, deviceSearch, deviceTagFilter]);

  const filteredProfiles = useMemo(() => {
    const query = profileSearch.trim().toLowerCase();
    if (!query) return profiles;
    const tokens = tokenize(query);
    return profiles.filter((profile) => {
      const name = normalizeValue(profile.displayName);
      const desc = normalizeValue(profile.description);
      const type = normalizeValue(profile.deviceType);
      return tokens.every((token) => {
        if (token.includes(":")) {
          const [key, ...rest] = token.split(":");
          const value = rest.join(":");
          if (!value) return true;
          switch (key) {
            case "name":
              return name.includes(value);
            case "desc":
              return desc.includes(value);
            case "type":
              return type.includes(value);
            case "wg":
              if (["yes", "true", "1"].includes(value)) return Boolean(profile.preprovisioningAllowed);
              if (["no", "false", "0"].includes(value)) return !profile.preprovisioningAllowed;
              return true;
            default:
              return (name + desc + type).includes(value);
          }
        }
        return (name + desc + type).includes(token);
      });
    });
  }, [profiles, profileSearch]);

  const metrics = useMemo(() => {
    const totalProfiles = profiles.length;
    const whiteGloveProfiles = profiles.filter((profile) => profile.preprovisioningAllowed).length;
    const totalDevices = devices.length;
    const devicesWithTag = devices.filter((device) => device.groupTag).length;
    const devicesWithoutTag = totalDevices - devicesWithTag;
    const missingSerial = devices.filter((device) => !device.serialNumber).length;
    const matchingTag = groupTag
      ? devices.filter((device) => normalizeValue(device.groupTag) === normalizeValue(groupTag)).length
      : 0;
    return {
      totalProfiles,
      whiteGloveProfiles,
      totalDevices,
      devicesWithTag,
      devicesWithoutTag,
      missingSerial,
      matchingTag
    };
  }, [profiles, devices, groupTag]);

  const preChecks = useMemo(() => {
    const selectedCount = selectedDevices.length;
    const missingSerialCount = selectedDevices.filter((device) => !device.serialNumber).length;
    const alreadyTaggedCount = groupTag
      ? selectedDevices.filter(
          (device) => normalizeValue(device.groupTag) === normalizeValue(groupTag)
        ).length
      : 0;

    return [
      {
        label: "Droits d'écriture",
        ok: canWrite,
        detail: canWrite ? "Autorisé" : "Lecture seule",
        tip: "Le compte doit avoir les droits d'écriture Intune pour modifier le GroupTag."
      },
      {
        label: "Profil sélectionné",
        ok: Boolean(selectedProfile),
        detail: selectedProfile?.displayName ?? "Aucun profil",
        tip: "Un profil Autopilot doit être choisi pour définir l'expérience OOBE."
      },
      {
        label: "Devices sélectionnés",
        ok: selectedCount > 0,
        detail: batchMode ? `${selectedCount} device(s)` : primaryDevice?.serialNumber ?? "Aucun device",
        tip: "Sélectionnez la machine cible dans la liste Autopilot."
      },
      {
        label: "GroupTag défini",
        ok: Boolean(groupTag),
        detail: groupTag || "Aucun GroupTag",
        tip: "Le GroupTag alimente les groupes dynamiques et l'assignation de profil."
      },
      {
        label: "White Glove autorisé",
        ok: Boolean(selectedProfile?.preprovisioningAllowed),
        detail: selectedProfile
          ? selectedProfile.preprovisioningAllowed
            ? "Autorisé"
            : "Non autorisé"
          : "Profil manquant",
        tip: "Le profil doit autoriser le pré-provisionnement (White Glove)."
      },
      {
        label: "Numéros de série",
        ok: missingSerialCount === 0,
        warn: missingSerialCount > 0,
        detail: missingSerialCount ? `${missingSerialCount} manquant(s)` : "Tous présents",
        tip: "Recommandé pour identifier la machine de façon fiable."
      },
      {
        label: "GroupTag déjà appliqué",
        ok: alreadyTaggedCount === 0,
        warn: alreadyTaggedCount > 0,
        detail: alreadyTaggedCount ? `${alreadyTaggedCount} déjà taggé(s)` : "Aucun doublon",
        tip: "Les devices déjà taggés ne nécessitent pas de modification."
      }
    ];
  }, [selectedProfile, primaryDevice, selectedDevices, groupTag, canWrite, batchMode]);

  const groupTagOptions = useMemo(() => {
    const fromDevices = devices.map((device) => device.groupTag).filter(Boolean) as string[];
    const fromProfiles = Object.values(profileGroupTagMap).filter(Boolean);
    const fromCustom = customTags;
    const all = [...fromDevices, ...fromProfiles, ...fromCustom]
      .map((tag) => tag.trim())
      .filter(Boolean);
    return Array.from(new Set(all)).sort((a, b) => a.localeCompare(b));
  }, [devices, profileGroupTagMap, customTags]);

  const favoriteTags = useMemo(() => {
    const counts = new Map<string, number>();
    devices.forEach((device) => {
      const tag = device.groupTag?.trim();
      if (!tag) return;
      counts.set(tag, (counts.get(tag) ?? 0) + 1);
    });
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([tag, count]) => ({ tag, count }));
  }, [devices]);

  const profileCounts = useMemo(() => {
    const counts = new Map<string, number>();
    profiles.forEach((profile) => {
      const tag = profileGroupTagMap[profile.displayName] ?? profileGroupTagMap[profile.id] ?? "";
      const normalizedTag = tag.trim();
      if (!normalizedTag) {
        counts.set(profile.displayName, 0);
        return;
      }
      const total = devices.filter(
        (device) => normalizeValue(device.groupTag) === normalizeValue(normalizedTag)
      ).length;
      counts.set(profile.displayName, total);
    });
    const max = Math.max(1, ...Array.from(counts.values()));
    const rows = Array.from(counts.entries()).map(([name, count]) => ({
      name,
      count,
      percent: Math.round((count / max) * 100)
    }));
    return rows.sort((a, b) => b.count - a.count);
  }, [profiles, devices, profileGroupTagMap]);

  function handleAddGroupTag() {
    const value = newGroupTag.trim();
    if (!value) return;
    setCustomTags((prev) => (prev.includes(value) ? prev : [...prev, value]));
    setGroupTag(value);
    setNewGroupTag("");
  }

  function handleSelectProfile(profile: Profile) {
    setSelectedProfileId(profile.id);
    const mappedTag = profileGroupTagMap[profile.displayName] ?? profileGroupTagMap[profile.id] ?? "";
    setGroupTag(mappedTag);
    setStatus("Profil sélectionné");
    setLog((prev) => [
      `Profil sélectionné: ${profile.displayName}`,
      ...prev
    ]);
  }

  function handleSelectDevice(device: Device) {
    setSelectedDeviceId(device.id);
    setSelectedDeviceIds([device.id]);
    setStatus("Device sélectionné");
    setLog((prev) => [
      `Device sélectionné: ${device.serialNumber ?? device.id}`,
      ...prev
    ]);
  }

  function handleToggleDevice(device: Device) {
    setSelectedDeviceIds((prev) => {
      const exists = prev.includes(device.id);
      const next = exists ? prev.filter((id) => id !== device.id) : [...prev, device.id];
      setLog((logPrev) => [
        `${exists ? "Device retiré" : "Device ajouté"}: ${device.serialNumber ?? device.id}`,
        ...logPrev
      ]);
      return next;
    });
    setStatus("Devices sélectionnés");
  }

  function handleDeviceClick(device: Device) {
    if (batchMode) {
      handleToggleDevice(device);
      return;
    }
    handleSelectDevice(device);
  }

  function handleBatchToggle(enabled: boolean) {
    setBatchMode(enabled);
    if (enabled) {
      setSelectedDeviceIds((prev) => {
        if (prev.length > 0) return prev;
        return selectedDeviceId ? [selectedDeviceId] : [];
      });
      setStatus("Mode batch activé");
    } else if (!selectedDeviceId && selectedDeviceIds[0]) {
      setSelectedDeviceId(selectedDeviceIds[0]);
    }
  }

  async function handleAssign() {
    if (!selectedProfile || selectedDevices.length === 0 || !groupTag) return;
    if (!selectedProfile.preprovisioningAllowed) {
      setStatus("White Glove non autorisé pour ce profil");
      setLog((prev) => [
        `Refus: ${selectedProfile.displayName} n'autorise pas le pre-provisionnement.`,
        ...prev
      ]);
      return;
    }
    setIsSubmitting(true);
    setStatus("Mise à jour en cours");

    try {
      const normalizedGroupTag = normalizeValue(groupTag);
      const targets = selectedDevices.filter(
        (device) => normalizeValue(device.groupTag) !== normalizedGroupTag
      );
      const skipped = selectedDevices.length - targets.length;

      if (targets.length === 0) {
        setStatus("Aucun changement à appliquer");
        setLog((prev) => [
          "Aucune action: GroupTag déjà appliqué sur la sélection.",
          ...prev
        ]);
        return;
      }

      let successCount = 0;
      const errors: string[] = [];

      for (const device of targets) {
        try {
          const res = await fetch("/api/assign", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              deviceId: device.id,
              groupTag,
              profileId: selectedProfile.id,
              profileName: selectedProfile.displayName,
              deviceSerial: device.serialNumber ?? ""
            })
          });

          if (!res.ok) {
            const text = await res.text();
            if (!text) {
              throw new Error("Erreur Graph (réponse vide)");
            }
            try {
              const data = JSON.parse(text) as { error?: string };
              throw new Error(data.error ?? "Erreur Graph");
            } catch {
              throw new Error(text);
            }
          }

          successCount += 1;
        } catch (error) {
          errors.push(`${device.serialNumber ?? device.id}: ${(error as Error).message}`);
        }
      }

      const totalTargets = targets.length;
      setStatus(
        batchMode
          ? `Batch terminé: ${successCount}/${totalTargets} appliqué(s)`
          : "GroupTag appliqué"
      );
      setLog((prev) => [
        batchMode
          ? `Batch: ${successCount}/${totalTargets} appliqué(s) (ignorés: ${skipped})`
          : `GroupTag appliqué: ${groupTag} sur ${selectedDevices[0]?.serialNumber ?? selectedDevices[0]?.id}`,
        ...errors.map((message) => `Erreur: ${message}`),
        ...prev
      ]);
    } catch (error) {
      setStatus("Erreur lors de l'assignation");
      setLog((prev) => [`Erreur: ${(error as Error).message}`, ...prev]);
    } finally {
      setIsSubmitting(false);
    }
  }

  const canAssign = Boolean(
    selectedProfile &&
      selectedDevices.length > 0 &&
      groupTag &&
      selectedProfile.preprovisioningAllowed &&
      !isSubmitting
  );

  const selectedDeviceLabel = batchMode
    ? `${selectedDevices.length} device(s)`
    : selectedDevice?.serialNumber ?? "Aucun";

  return (
    <main className="shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark">A</div>
          <div className="brand-text">
            <div className="brand-title">Autopilot Builder</div>
            <div className="brand-sub">Windows 11 · White Glove</div>
          </div>
        </div>
        <div className="hero-actions">
          <a href="/history">
            <button className="ghost" type="button">Historique</button>
          </a>
          <div className="status">
            <span className="dot"></span>
            {permissionLabel}
          </div>
          <div className="status">
            <span className="dot"></span>
            {userLabel}
          </div>
        </div>
      </header>

      <section className="hero">
        <div className="hero-text">
          <h1>Choisissez le profil et appliquez le groupTag avant White Glove.</h1>
          <p>
            La mise à jour du groupTag déclenche l'assignation Intune via les groupes dynamiques.
            Ensuite, lancez le pré-provisionnement White Glove sur la machine.
          </p>
          <div className="hero-actions">
            <form action="/api/logout" method="post">
              <button className="ghost" type="submit">Se déconnecter</button>
            </form>
            <button className="ghost" type="button" onClick={() => location.reload()}>
              Rafraîchir les données
            </button>
          </div>
        </div>
        <div className="hero-card">
          <div className="hero-card-header">Résumé</div>
          <div className="hero-card-body">
            <div className="summary-row">
              <span>Profil sélectionné</span>
              <strong>{selectedProfile?.displayName ?? "Aucun"}</strong>
            </div>
            <div className="summary-row">
              <span>Device sélectionné</span>
              <strong>{selectedDeviceLabel}</strong>
            </div>
            <div className="summary-row">
              <span>Mode</span>
              <strong>White Glove</strong>
            </div>
            <div className="divider"></div>
            <div className="summary-row">
              <span>État</span>
              <strong>{status}</strong>
            </div>
          </div>
        </div>
      </section>

      <section className="dashboard">
        <div className="section-title">Tableau de bord</div>
        <div className="dashboard-grid">
          <div className="metric-card">
            <div className="metric-title">Profils Autopilot</div>
            <div className="metric-value">{metrics.totalProfiles}</div>
            <div className="metric-sub">White Glove: {metrics.whiteGloveProfiles}</div>
          </div>
          <div className="metric-card">
            <div className="metric-title">Devices chargés</div>
            <div className="metric-value">{metrics.totalDevices}</div>
            <div className="metric-sub">Sans GroupTag: {metrics.devicesWithoutTag}</div>
          </div>
          <div className="metric-card">
            <div className="metric-title">GroupTags définis</div>
            <div className="metric-value">{metrics.devicesWithTag}</div>
            <div className="metric-sub">Avec tag sélectionné: {metrics.matchingTag}</div>
          </div>
          <div className="metric-card">
            <div className="metric-title">Qualité inventaire</div>
            <div className="metric-value">{metrics.missingSerial}</div>
            <div className="metric-sub">Sans numéro de série</div>
          </div>
        </div>
      </section>

      <section className="chart">
        <div className="section-title">Profils affectés par postes</div>
        <div className="chart-card">
          {profileCounts.length === 0 && <div className="chart-empty">Aucune donnée.</div>}
          {profileCounts.map((row) => (
            <div className="chart-row" key={row.name}>
              <span className="chart-label">{row.name}</span>
              <div className="chart-bar">
                <div className="chart-fill" style={{ width: `${row.percent}%` }}></div>
              </div>
              <span className="chart-value">{row.count}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="profiles">
        <div className="section-title">Profils Autopilot</div>
        <div className="input-row">
          <label htmlFor="profileSearch"><strong>Recherche avancée</strong></label>
          <input
            id="profileSearch"
            type="text"
            value={profileSearch}
            onChange={(event) => setProfileSearch(event.target.value)}
            placeholder="Ex: name:kiosk wg:no type:windows"
          />
        </div>
        <div className="profiles-grid">
          {filteredProfiles.map((profile) => (
            <article
              key={profile.id}
              className={`profile-card ${selectedProfileId === profile.id ? "active" : ""}`}
              onClick={() => handleSelectProfile(profile)}
            >
              <div className="profile-title">{profile.displayName}</div>
              <div className="profile-meta">{profile.description ?? "Aucune description"}</div>
              <div className="profile-meta">
                White Glove: {profile.preprovisioningAllowed ? "Autorisé" : "Non autorisé"}
              </div>
              <div className="profile-meta">Créé: {profile.createdDateTime?.slice(0, 10) ?? "-"}</div>
              <div className="profile-tags">
                <span className="tag">{profile.deviceType ?? "Windows"}</span>
                <span className="tag">{profile.lastModifiedDateTime?.slice(0, 10) ?? ""}</span>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="devices">
        <div className="section-title">Devices Autopilot (Top 50)</div>
        <div className="batch-row">
          <label className="batch-toggle">
            <input
              type="checkbox"
              checked={batchMode}
              onChange={(event) => handleBatchToggle(event.target.checked)}
            />
            <span>Mode batch</span>
          </label>
          <span className="batch-hint">
            Appliquez un GroupTag sur plusieurs devices en une seule action.
          </span>
        </div>
        <div className="input-row">
          <label htmlFor="deviceSearch"><strong>Recherche avancée</strong></label>
          <div className="input-grid">
            <input
              id="deviceSearch"
              type="text"
              value={deviceSearch}
              onChange={(event) => setDeviceSearch(event.target.value)}
              placeholder="Ex: serial:PF2M6Z3 tag:kiosk model:latitude"
            />
            <select
              id="deviceTagFilter"
              value={deviceTagFilter}
              onChange={(event) => setDeviceTagFilter(event.target.value)}
            >
              <option value="">Filtrer par GroupTag (Tous)</option>
              {groupTagOptions.map((tag) => (
                <option key={tag} value={tag}>{tag}</option>
              ))}
            </select>
          </div>
        </div>
        <div className="devices-grid">
          {filteredDevices.map((device) => (
            <article
              key={device.id}
              className={`device-card ${
                batchMode
                  ? selectedDeviceIds.includes(device.id)
                    ? "active"
                    : ""
                  : selectedDeviceId === device.id
                    ? "active"
                    : ""
              }`}
              onClick={() => handleDeviceClick(device)}
            >
              {batchMode && (
                <input
                  className="device-check"
                  type="checkbox"
                  checked={selectedDeviceIds.includes(device.id)}
                  onChange={() => handleToggleDevice(device)}
                  onClick={(event) => event.stopPropagation()}
                />
              )}
              <div className="device-title">{device.serialNumber ?? device.id}</div>
              <div className="device-meta">Modèle: {device.model ?? "-"}</div>
              <div className="device-meta">Fabricant: {device.manufacturer ?? "-"}</div>
              <div className="device-meta">GroupTag actuel: {device.groupTag ?? "-"}</div>
              <div className="device-meta">État: {device.enrollmentState ?? "-"}</div>
            </article>
          ))}
        </div>
      </section>

      <section className="device-details">
        <div className="section-title">Fiche poste</div>
        <div className="detail-card">
          <div className="detail-row">
            <span>Numéro de série</span>
            <strong>{primaryDevice?.serialNumber ?? "-"}</strong>
          </div>
          <div className="detail-row">
            <span>Modèle</span>
            <strong>{primaryDevice?.model ?? "-"}</strong>
          </div>
          <div className="detail-row">
            <span>Fabricant</span>
            <strong>{primaryDevice?.manufacturer ?? "-"}</strong>
          </div>
          <div className="detail-row">
            <span>GroupTag</span>
            <strong>{primaryDevice?.groupTag ?? "-"}</strong>
          </div>
          <div className="detail-row">
            <span>État Autopilot</span>
            <strong>{primaryDevice?.enrollmentState ?? "-"}</strong>
          </div>
          <div className="detail-row">
            <span>Dernier contact</span>
            <strong>{primaryDevice?.lastContactedDateTime?.slice(0, 19) ?? "-"}</strong>
          </div>
          <div className="detail-row">
            <span>Statut d'assignation</span>
            <strong>{primaryDevice?.deploymentProfileAssignmentStatus ?? "-"}</strong>
          </div>
          <div className="detail-row">
            <span>Commande</span>
            <strong>{primaryDevice?.purchaseOrderIdentifier ?? "-"}</strong>
          </div>
          {batchMode && (
            <div className="detail-row">
              <span>Sélection batch</span>
              <strong>{selectedDevices.length} device(s)</strong>
            </div>
          )}
        </div>
      </section>

      <section className="controls">
        <div className="toggle-card">
          <div>
            <div className="toggle-title">Validation pré-check</div>
            <p className="toggle-sub">Vérifications avant application du groupTag.</p>
            <div className="checklist">
              {preChecks.map((check) => (
                <div className="check-item" key={check.label}>
                  <div className="check-text">
                    <span className="check-label">
                      {check.label}
                      <span className="info-dot" title={check.tip}>i</span>
                    </span>
                    {check.detail && <span className="check-detail">{check.detail}</span>}
                  </div>
                  <span className={`check-status ${check.ok ? "ok" : check.warn ? "warn" : "fail"}`}>
                    {check.ok ? "OK" : check.warn ? "À vérifier" : "Bloquant"}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="toggle-card">
          <div>
            <div className="toggle-title">White Glove (Pré-provisionnement)</div>
            <p className="toggle-sub">Le pré-provisionnement est activé au niveau du profil.</p>
            <div className="input-row">
              <label htmlFor="groupTag"><strong>GroupTag à appliquer</strong></label>
              <div className="input-grid">
                <select
                  id="groupTagSelect"
                  value={groupTag}
                  onChange={(event) => setGroupTag(event.target.value)}
                  disabled={!canWrite}
                >
                  <option value="">Sélectionner un GroupTag existant</option>
                  {groupTagOptions.map((tag) => (
                    <option key={tag} value={tag}>{tag}</option>
                  ))}
                </select>
                <div className="input-inline">
                  <input
                    id="groupTag"
                    type="text"
                    value={newGroupTag}
                    onChange={(event) => setNewGroupTag(event.target.value)}
                    placeholder="Ajouter un nouveau GroupTag"
                    disabled={!canWrite}
                  />
                  <button className="ghost" type="button" onClick={handleAddGroupTag} disabled={!canWrite}>
                    Ajouter
                  </button>
                </div>
                <div className="favorite-row">
                  <span>Favoris</span>
                  <div className="favorite-list">
                    {favoriteTags.length === 0 && <span className="favorite-empty">Aucun</span>}
                    {favoriteTags.map((item) => (
                      <button
                        key={item.tag}
                        className="favorite-chip"
                        type="button"
                        onClick={() => setGroupTag(item.tag)}
                        disabled={!canWrite}
                      >
                        {item.tag}
                        <span className="favorite-count">{item.count}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="action-card">
          <div>
            <div className="action-title">Appliquer le GroupTag</div>
            <p className="action-sub">Le device sera rattaché au profil via le groupe dynamique.</p>
            {!canWrite && (
              <p className="action-sub">Mode lecture seule : modification désactivée.</p>
            )}
            {!selectedProfile?.preprovisioningAllowed && selectedProfile && (
              <p className="action-sub">Ce profil n'autorise pas le pré-provisionnement.</p>
            )}
            {batchMode && selectedDevices.length > 0 && (
              <p className="action-sub">Batch actif : {selectedDevices.length} device(s) ciblé(s).</p>
            )}
          </div>
          <button className="primary" type="button" disabled={!canAssign || !canWrite} onClick={handleAssign}>
            {isSubmitting ? "Application en cours" : "Appliquer"}
          </button>
        </div>
      </section>

      <section className="log">
        <div className="section-title">Journal</div>
        <div className="log-panel">
          {log.map((line, index) => (
            <div className="log-line" key={`${line}-${index}`}>
              <span>Log</span>
              <strong>{line}</strong>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
