/**
 * Calcul de prix d'une ligne de devis.
 *
 * prix = (consommation_matiere x prix_unitaire) + main d'oeuvre + consommables
 *        + (sous_total x faux_frais_pct / 100)
 *
 * La consommation matière dépend de l'unité de mesure du produit catalogue :
 *  - m_carre    : surface   = largeur x hauteur
 *  - m_lineaire : périmètre = 2 x (largeur + hauteur)
 *
 * Ce module est isomorphe mais le prix retenu est TOUJOURS celui recalculé
 * côté serveur : aucun prix envoyé par le client n'est enregistré.
 */

export type UniteMesure = "m_lineaire" | "m_carre";

export interface EntreeCalculLigne {
  largeurMm: number;
  hauteurMm: number;
  quantite: number;
  prixBaseUnitaire: number;
  uniteMesure: UniteMesure;
  mainOeuvre: number;
  consommables: number;
  fauxFraisPct: number;
}

export interface DetailPrixLigne {
  consommation: number;
  matiere: number;
  mainOeuvre: number;
  consommables: number;
  sousTotal: number;
  fauxFrais: number;
  total: number;
}

export function consommationLigne(
  largeurMm: number,
  hauteurMm: number,
  unite: UniteMesure,
): number {
  if (unite === "m_carre") return (largeurMm / 1000) * (hauteurMm / 1000);
  return (2 * (largeurMm + hauteurMm)) / 1000;
}

function arrondi(n: number): number {
  return Math.round(n * 100) / 100;
}

export function calculerLigne(e: EntreeCalculLigne): DetailPrixLigne {
  const consommationUnitaire = consommationLigne(e.largeurMm, e.hauteurMm, e.uniteMesure);
  const consommation = consommationUnitaire * e.quantite;
  const matiere = consommation * e.prixBaseUnitaire;
  const mainOeuvre = e.mainOeuvre * e.quantite;
  const consommables = e.consommables * e.quantite;
  const sousTotal = matiere + mainOeuvre + consommables;
  const fauxFrais = (sousTotal * e.fauxFraisPct) / 100;
  return {
    consommation: Math.round(consommation * 1000) / 1000,
    matiere: arrondi(matiere),
    mainOeuvre: arrondi(mainOeuvre),
    consommables: arrondi(consommables),
    sousTotal: arrondi(sousTotal),
    fauxFrais: arrondi(fauxFrais),
    total: arrondi(sousTotal + fauxFrais),
  };
}
