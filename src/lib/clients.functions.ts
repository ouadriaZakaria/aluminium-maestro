import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { exigerStaff } from "@/lib/roles.server";

const paginationSchema = z.object({
  page: z.number().int().min(1).default(1),
  taille: z.number().int().min(5).max(100).default(25),
  recherche: z.string().trim().max(120).optional(),
});

export const listerClients = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => paginationSchema.parse(input ?? {}))
  .handler(async ({ data, context }) => {
    await exigerStaff(context.supabase, context.userId);
    const from = (data.page - 1) * data.taille;
    let requete = context.supabase
      .from("clients")
      .select("id, code_client, nom, telephone, wilaya, adresse, mode_paiement_defaut, created_at", {
        count: "exact",
      })
      .order("created_at", { ascending: false })
      .range(from, from + data.taille - 1);

    if (data.recherche) {
      const q = data.recherche.replace(/[%,]/g, " ");
      requete = requete.or(`nom.ilike.%${q}%,code_client.ilike.%${q}%,telephone.ilike.%${q}%`);
    }

    const { data: lignes, count, error } = await requete;
    if (error) throw new Error(error.message);
    return { lignes: lignes ?? [], total: count ?? 0, page: data.page, taille: data.taille };
  });

export const lireClient = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    await exigerStaff(context.supabase, context.userId);
    const { data: client, error } = await context.supabase
      .from("clients")
      .select("*")
      .eq("id", data.id)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!client) throw new Error("Client introuvable.");

    const { data: devis, error: dErr } = await context.supabase
      .from("devis")
      .select("id, numero, statut, total_ht, created_at")
      .eq("client_id", data.id)
      .order("created_at", { ascending: false })
      .limit(20);
    if (dErr) throw new Error(dErr.message);

    return { client, devis: devis ?? [] };
  });

const clientSchema = z.object({
  nom: z.string().trim().min(2).max(160),
  adresse: z.string().trim().max(500).nullable().default(null),
  wilaya: z.string().trim().max(60).nullable().default(null),
  telephone: z.string().trim().max(20).nullable().default(null),
  gps_lat: z.number().min(-90).max(90).nullable().default(null),
  gps_lng: z.number().min(-180).max(180).nullable().default(null),
  mode_paiement_defaut: z.enum(["espece", "cheque"]).nullable().default(null),
});

export const creerClient = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => clientSchema.parse(input))
  .handler(async ({ data, context }) => {
    await exigerStaff(context.supabase, context.userId);
    const { data: client, error } = await context.supabase
      .from("clients")
      .insert({ ...data, created_by: context.userId })
      .select("id, code_client, nom")
      .single();
    if (error) throw new Error(error.message);
    return client;
  });

export const modifierClient = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    clientSchema.extend({ id: z.string().uuid() }).parse(input),
  )
  .handler(async ({ data, context }) => {
    await exigerStaff(context.supabase, context.userId);
    const { id, ...champs } = data;
    const { error } = await context.supabase.from("clients").update(champs).eq("id", id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
