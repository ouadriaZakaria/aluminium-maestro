import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { exigerStaff } from "@/lib/roles.server";

export const listerStock = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        page: z.number().int().min(1).default(1),
        taille: z.number().int().min(5).max(100).default(50),
        recherche: z.string().trim().max(120).nullable().default(null),
      })
      .parse(input ?? {}),
  )
  .handler(async ({ data, context }) => {
    await exigerStaff(context.supabase, context.userId);
    const from = (data.page - 1) * data.taille;
    let requete = context.supabase
      .from("matiere_premiere")
      .select("id, nom, unite, quantite_stock, prix_unitaire, seuil_alerte", { count: "exact" })
      .order("nom", { ascending: true })
      .range(from, from + data.taille - 1);
    if (data.recherche) {
      requete = requete.ilike("nom", `%${data.recherche.replace(/[%,]/g, " ")}%`);
    }
    const { data: lignes, count, error } = await requete;
    if (error) throw new Error(error.message);
    return { lignes: lignes ?? [], total: count ?? 0 };
  });

export const listerMouvements = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({ matierePremiereId: z.string().uuid().nullable().default(null), limite: z.number().int().min(1).max(200).default(50) }).parse(input ?? {}),
  )
  .handler(async ({ data, context }) => {
    await exigerStaff(context.supabase, context.userId);
    let requete = context.supabase
      .from("mouvements_stock")
      .select("id, quantite, motif, created_at, matiere_premiere_id, bon_commande_id, matiere_premiere(nom, unite)")
      .order("created_at", { ascending: false })
      .limit(data.limite);
    if (data.matierePremiereId) requete = requete.eq("matiere_premiere_id", data.matierePremiereId);
    const { data: lignes, error } = await requete;
    if (error) throw new Error(error.message);
    return lignes ?? [];
  });

const matiereSchema = z.object({
  nom: z.string().trim().min(2).max(160),
  unite: z.string().trim().min(1).max(20),
  quantite_stock: z.number().min(0).max(99999999),
  prix_unitaire: z.number().min(0).max(99999999),
  seuil_alerte: z.number().min(0).max(99999999),
});

export const creerMatiere = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => matiereSchema.parse(input))
  .handler(async ({ data, context }) => {
    await exigerStaff(context.supabase, context.userId);
    const { data: mp, error } = await context.supabase
      .from("matiere_premiere")
      .insert(data)
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    return mp;
  });

export const modifierMatiere = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => matiereSchema.extend({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    await exigerStaff(context.supabase, context.userId);
    const { id, ...champs } = data;
    const { error } = await context.supabase.from("matiere_premiere").update(champs).eq("id", id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

/** Entrée de stock (réapprovisionnement) ou correction d'inventaire. */
export const enregistrerMouvement = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        matierePremiereId: z.string().uuid(),
        quantite: z.number().refine((v) => v !== 0, "La quantité ne peut pas être nulle."),
        motif: z.enum(["reappro", "correction"]),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    await exigerStaff(context.supabase, context.userId);
    const { data: mp, error: mpErr } = await context.supabase
      .from("matiere_premiere")
      .select("id, nom, quantite_stock")
      .eq("id", data.matierePremiereId)
      .maybeSingle();
    if (mpErr) throw new Error(mpErr.message);
    if (!mp) throw new Error("Matière première introuvable.");

    const nouvelle = Number(mp.quantite_stock) + data.quantite;
    if (nouvelle < 0) {
      throw new Error(
        `Stock insuffisant pour ${mp.nom} : disponible ${mp.quantite_stock}, retrait demandé ${Math.abs(data.quantite)}.`,
      );
    }

    const { error: updErr } = await context.supabase
      .from("matiere_premiere")
      .update({ quantite_stock: nouvelle })
      .eq("id", mp.id);
    if (updErr) throw new Error(updErr.message);

    const { error: movErr } = await context.supabase.from("mouvements_stock").insert({
      matiere_premiere_id: mp.id,
      quantite: data.quantite,
      motif: data.motif,
      created_by: context.userId,
    });
    if (movErr) throw new Error(movErr.message);

    return { ok: true, quantite_stock: nouvelle };
  });
