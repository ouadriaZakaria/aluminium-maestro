import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database } from "@/integrations/supabase/types";
import { exigerStaff } from "@/lib/roles.server";
import { calculerLigne } from "@/lib/pricing";

export const listerDevis = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        page: z.number().int().min(1).default(1),
        taille: z.number().int().min(5).max(100).default(25),
        statut: z
          .enum(["brouillon", "envoye", "signe", "expire", "converti"])
          .nullable()
          .default(null),
      })
      .parse(input ?? {}),
  )
  .handler(async ({ data, context }) => {
    await exigerStaff(context.supabase, context.userId);
    const from = (data.page - 1) * data.taille;
    let requete = context.supabase
      .from("devis")
      .select("id, numero, statut, total_ht, date_validite, created_at, clients(id, nom, code_client)", {
        count: "exact",
      })
      .order("created_at", { ascending: false })
      .range(from, from + data.taille - 1);
    if (data.statut) requete = requete.eq("statut", data.statut);
    const { data: lignes, count, error } = await requete;
    if (error) throw new Error(error.message);
    return { lignes: lignes ?? [], total: count ?? 0 };
  });

export const lireDevis = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    await exigerStaff(context.supabase, context.userId);
    const { data: devis, error } = await context.supabase
      .from("devis")
      .select("*, clients(id, nom, code_client, adresse, wilaya, telephone)")
      .eq("id", data.id)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!devis) throw new Error("Devis introuvable.");

    const { data: lignes, error: lErr } = await context.supabase
      .from("devis_lignes")
      .select(
        "id, largeur_mm, hauteur_mm, quantite, interieur_exterieur, position_fixe, main_oeuvre, consommables, remarque, prix_calcule, created_at, catalogue_produits(id, reference, designation, unite_mesure, prix_base_unitaire, type_ouvrage)",
      )
      .eq("devis_id", data.id)
      .order("created_at", { ascending: true });
    if (lErr) throw new Error(lErr.message);

    const { data: bc } = await context.supabase
      .from("bons_commande")
      .select("id, numero, statut")
      .eq("devis_id", data.id)
      .maybeSingle();

    return { devis, lignes: lignes ?? [], bonCommande: bc ?? null };
  });

export const creerDevis = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        clientId: z.string().uuid(),
        fauxFraisPct: z.number().min(0).max(100).default(0),
        dateValidite: z.string().nullable().default(null),
        remarque: z.string().trim().max(1000).nullable().default(null),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    await exigerStaff(context.supabase, context.userId);
    const { data: numeroRow, error: numErr } = await context.supabase.rpc("prochain_numero_devis");
    if (numErr) throw new Error(numErr.message);

    const { data: devis, error } = await context.supabase
      .from("devis")
      .insert({
        numero: numeroRow as unknown as string,
        client_id: data.clientId,
        faux_frais_pct: data.fauxFraisPct,
        date_validite: data.dateValidite,
        remarque: data.remarque,
        created_by: context.userId,
        total_ht: 0,
      })
      .select("id, numero")
      .single();
    if (error) throw new Error(error.message);
    return devis;
  });

async function recalculerTotal(
  supabase: SupabaseClient<Database>,
  devisId: string,
): Promise<number> {
  const { data: lignes, error } = await supabase
    .from("devis_lignes")
    .select("prix_calcule")
    .eq("devis_id", devisId);
  if (error) throw new Error(error.message);
  const total =
    Math.round((lignes ?? []).reduce((s, l) => s + Number(l.prix_calcule), 0) * 100) / 100;
  const { error: upErr } = await supabase
    .from("devis")
    .update({ total_ht: total })
    .eq("id", devisId);
  if (upErr) throw new Error(upErr.message);
  return total;
}

const ligneSchema = z.object({
  devisId: z.string().uuid(),
  catalogueProduitId: z.string().uuid(),
  largeurMm: z.number().int().min(1).max(20000),
  hauteurMm: z.number().int().min(1).max(20000),
  quantite: z.number().int().min(1).max(9999),
  interieurExterieur: z.enum(["interieur", "exterieur"]).nullable().default(null),
  positionFixe: z.enum(["haut", "bas", "gauche", "droit"]).nullable().default(null),
  mainOeuvre: z.number().min(0).max(9999999).default(0),
  consommables: z.number().min(0).max(9999999).default(0),
  remarque: z.string().trim().max(500).nullable().default(null),
});

export const ajouterLigne = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => ligneSchema.parse(input))
  .handler(async ({ data, context }) => {
    await exigerStaff(context.supabase, context.userId);

    const { data: devis, error: dErr } = await context.supabase
      .from("devis")
      .select("id, statut, faux_frais_pct")
      .eq("id", data.devisId)
      .maybeSingle();
    if (dErr) throw new Error(dErr.message);
    if (!devis) throw new Error("Devis introuvable.");
    if (devis.statut === "converti" || devis.statut === "signe") {
      throw new Error("Un devis signé ou converti ne peut plus être modifié.");
    }

    const { data: produit, error: pErr } = await context.supabase
      .from("catalogue_produits")
      .select("id, prix_base_unitaire, unite_mesure, actif")
      .eq("id", data.catalogueProduitId)
      .maybeSingle();
    if (pErr) throw new Error(pErr.message);
    if (!produit || !produit.actif) throw new Error("Produit catalogue introuvable ou inactif.");

    // Prix recalculé côté serveur à partir du catalogue : aucun montant
    // transmis par le client n'est accepté.
    const detail = calculerLigne({
      largeurMm: data.largeurMm,
      hauteurMm: data.hauteurMm,
      quantite: data.quantite,
      prixBaseUnitaire: Number(produit.prix_base_unitaire),
      uniteMesure: produit.unite_mesure,
      mainOeuvre: data.mainOeuvre,
      consommables: data.consommables,
      fauxFraisPct: Number(devis.faux_frais_pct),
    });

    const { error } = await context.supabase.from("devis_lignes").insert({
      devis_id: data.devisId,
      catalogue_produit_id: data.catalogueProduitId,
      largeur_mm: data.largeurMm,
      hauteur_mm: data.hauteurMm,
      quantite: data.quantite,
      interieur_exterieur: data.interieurExterieur,
      position_fixe: data.positionFixe,
      main_oeuvre: data.mainOeuvre,
      consommables: data.consommables,
      remarque: data.remarque,
      prix_calcule: detail.total,
    });
    if (error) throw new Error(error.message);

    const total = await recalculerTotal(context.supabase, data.devisId);
    return { total };
  });

export const supprimerLigne = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({ ligneId: z.string().uuid(), devisId: z.string().uuid() }).parse(input),
  )
  .handler(async ({ data, context }) => {
    await exigerStaff(context.supabase, context.userId);
    const { data: devis } = await context.supabase
      .from("devis")
      .select("statut")
      .eq("id", data.devisId)
      .maybeSingle();
    if (devis && (devis.statut === "signe" || devis.statut === "converti")) {
      throw new Error("Un devis signé ou converti ne peut plus être modifié.");
    }
    const { error } = await context.supabase.from("devis_lignes").delete().eq("id", data.ligneId);
    if (error) throw new Error(error.message);
    const total = await recalculerTotal(context.supabase, data.devisId);
    return { total };
  });

export const changerStatutDevis = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        devisId: z.string().uuid(),
        statut: z.enum(["brouillon", "envoye", "signe", "expire"]),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    await exigerStaff(context.supabase, context.userId);
    const { data: devis, error: dErr } = await context.supabase
      .from("devis")
      .select("statut, total_ht")
      .eq("id", data.devisId)
      .maybeSingle();
    if (dErr) throw new Error(dErr.message);
    if (!devis) throw new Error("Devis introuvable.");
    if (devis.statut === "converti") {
      throw new Error("Ce devis est déjà converti en bon de commande.");
    }
    if (data.statut === "signe" && Number(devis.total_ht) <= 0) {
      throw new Error("Impossible de signer un devis sans ligne chiffrée.");
    }

    const { error } = await context.supabase
      .from("devis")
      .update({
        statut: data.statut,
        signe_at: data.statut === "signe" ? new Date().toISOString() : null,
      })
      .eq("id", data.devisId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

/** Conversion en bon de commande : uniquement depuis un devis signé, total figé. */
export const convertirDevis = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ devisId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    await exigerStaff(context.supabase, context.userId);
    const { data: bc, error } = await context.supabase.rpc("convertir_devis", {
      _devis_id: data.devisId,
    });
    if (error) throw new Error(error.message);
    return bc as unknown as { id: string; numero: string };
  });
