import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { exigerStaff, lireRole } from "@/lib/roles.server";

export interface ProduitCatalogue {
  id: string;
  reference: string;
  designation: string;
  profil_code: string;
  type_ouvrage: "fenetre" | "porte" | "baie_coulissante";
  vitrage: "simple" | "double" | null;
  traverse: "avec_couvre_joint" | "sans_couvre_joint" | null;
  unite_mesure: "m_lineaire" | "m_carre";
  actif: boolean;
  /** Absent pour les sessions poseur : jamais envoyé sur le réseau. */
  prix_base_unitaire?: number;
}

export const listerCatalogue = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        page: z.number().int().min(1).default(1),
        taille: z.number().int().min(5).max(100).default(50),
        actifsSeulement: z.boolean().default(false),
      })
      .parse(input ?? {}),
  )
  .handler(async ({ data, context }) => {
    const role = await lireRole(context.supabase, context.userId);
    if (!role) throw new Error("Compte sans rôle actif.");

    // Un poseur ne reçoit jamais les prix : la sélection de colonnes est
    // décidée côté serveur, pas masquée dans l'interface.
    const colonnes =
      role === "worker"
        ? "id, reference, designation, profil_code, type_ouvrage, vitrage, traverse, unite_mesure, actif"
        : "id, reference, designation, profil_code, type_ouvrage, vitrage, traverse, unite_mesure, actif, prix_base_unitaire";

    const from = (data.page - 1) * data.taille;
    let requete = context.supabase
      .from("catalogue_produits")
      .select(colonnes, { count: "exact" })
      .order("reference", { ascending: true })
      .range(from, from + data.taille - 1);
    if (data.actifsSeulement) requete = requete.eq("actif", true);

    const { data: lignes, count, error } = await requete;
    if (error) throw new Error(error.message);
    return { lignes: (lignes ?? []) as unknown as ProduitCatalogue[], total: count ?? 0 };
  });

const produitSchema = z.object({
  reference: z.string().trim().min(2).max(40),
  designation: z.string().trim().max(200).default(""),
  profil_code: z.string().trim().min(1).max(10),
  type_ouvrage: z.enum(["fenetre", "porte", "baie_coulissante"]),
  vitrage: z.enum(["simple", "double"]).nullable().default(null),
  traverse: z.enum(["avec_couvre_joint", "sans_couvre_joint"]).nullable().default(null),
  prix_base_unitaire: z.number().min(0).max(99999999),
  unite_mesure: z.enum(["m_lineaire", "m_carre"]),
  actif: z.boolean().default(true),
});

export const creerProduit = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => produitSchema.parse(input))
  .handler(async ({ data, context }) => {
    await exigerStaff(context.supabase, context.userId);
    const { data: produit, error } = await context.supabase
      .from("catalogue_produits")
      .insert(data)
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    return produit;
  });

export const modifierProduit = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => produitSchema.extend({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    await exigerStaff(context.supabase, context.userId);
    const { id, ...champs } = data;
    const { error } = await context.supabase
      .from("catalogue_produits")
      .update(champs)
      .eq("id", id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
