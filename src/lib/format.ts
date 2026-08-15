export function formatDzd(value: number | string | null | undefined): string {
  const n = typeof value === "string" ? Number(value) : (value ?? 0);
  if (!Number.isFinite(n)) return "—";
  return (
    new Intl.NumberFormat("fr-DZ", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(n) + " DA"
  );
}

export function formatNombre(value: number | string | null | undefined, decimals = 2): string {
  const n = typeof value === "string" ? Number(value) : (value ?? 0);
  if (!Number.isFinite(n)) return "—";
  return new Intl.NumberFormat("fr-DZ", {
    minimumFractionDigits: 0,
    maximumFractionDigits: decimals,
  }).format(n);
}

export function formatDate(value: string | Date | null | undefined): string {
  if (!value) return "—";
  const d = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(d.getTime())) return "—";
  const jj = String(d.getUTCDate()).padStart(2, "0");
  const mm = String(d.getUTCMonth() + 1).padStart(2, "0");
  return `${jj}/${mm}/${d.getUTCFullYear()}`;
}

export function formatDateHeure(value: string | Date | null | undefined): string {
  if (!value) return "—";
  const d = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(d.getTime())) return "—";
  const hh = String(d.getUTCHours()).padStart(2, "0");
  const mi = String(d.getUTCMinutes()).padStart(2, "0");
  return `${formatDate(d)} ${hh}:${mi}`;
}

export const LIBELLE_DEVIS_STATUT: Record<string, string> = {
  brouillon: "Brouillon",
  envoye: "Envoyé",
  signe: "Signé",
  expire: "Expiré",
  converti: "Converti",
};

export const LIBELLE_COMMANDE_STATUT: Record<string, string> = {
  en_attente: "En attente",
  en_production: "En production",
  termine: "Terminé",
  livre: "Livré",
};

export const LIBELLE_OUVRAGE: Record<string, string> = {
  fenetre: "Fenêtre",
  porte: "Porte",
  baie_coulissante: "Baie coulissante",
};

export const LIBELLE_UNITE: Record<string, string> = {
  m_lineaire: "ml",
  m_carre: "m²",
};

export const LIBELLE_PAIEMENT: Record<string, string> = {
  espece: "Espèce",
  cheque: "Chèque",
};
