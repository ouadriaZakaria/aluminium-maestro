import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { lireRole } from "@/lib/roles.server";

/**
 * Appelé juste après une inscription ou une connexion : garantit qu'un profil
 * et un rôle existent. Le tout premier compte de l'atelier devient
 * propriétaire, les suivants sont créés en poseur et doivent être promus par
 * le propriétaire.
 */
export const initialiserCompte = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ nom: z.string().trim().max(120).optional() }).parse(input))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const userId = context.userId;
    const email = (context.claims as { email?: string } | null)?.email ?? "";

    const { data: profil } = await supabaseAdmin
      .from("profiles")
      .select("id")
      .eq("id", userId)
      .maybeSingle();

    if (!profil) {
      const { error } = await supabaseAdmin.from("profiles").insert({
        id: userId,
        nom: data.nom?.trim() || email.split("@")[0] || "Utilisateur",
        email,
      });
      if (error) throw new Error(error.message);
    }

    const { data: role } = await supabaseAdmin
      .from("user_roles")
      .select("role")
      .eq("user_id", userId)
      .maybeSingle();

    if (!role) {
      const { count, error: countErr } = await supabaseAdmin
        .from("user_roles")
        .select("user_id", { count: "exact", head: true });
      if (countErr) throw new Error(countErr.message);
      const { error } = await supabaseAdmin
        .from("user_roles")
        .insert({ user_id: userId, role: (count ?? 0) === 0 ? "owner" : "worker" });
      if (error) throw new Error(error.message);
    }

    return { ok: true };
  });

export const monCompte = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const role = await lireRole(context.supabase, context.userId);
    const { data: profil } = await context.supabase
      .from("profiles")
      .select("nom, email")
      .eq("id", context.userId)
      .maybeSingle();
    return {
      userId: context.userId,
      role,
      nom: profil?.nom ?? "",
      email: profil?.email ?? "",
    };
  });

export const listerUtilisateurs = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { exigerProprietaire } = await import("@/lib/roles.server");
    await exigerProprietaire(context.supabase, context.userId);
    const { data: profils, error } = await context.supabase
      .from("profiles")
      .select("id, nom, email, created_at")
      .order("created_at", { ascending: true });
    if (error) throw new Error(error.message);
    const { data: roles, error: rErr } = await context.supabase
      .from("user_roles")
      .select("user_id, role, actif");
    if (rErr) throw new Error(rErr.message);
    const parId = new Map(roles?.map((r) => [r.user_id, r]) ?? []);
    return (profils ?? []).map((p) => ({
      ...p,
      role: parId.get(p.id)?.role ?? null,
      actif: parId.get(p.id)?.actif ?? false,
    }));
  });

export const definirRole = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        userId: z.string().uuid(),
        role: z.enum(["owner", "office", "worker"]),
        actif: z.boolean(),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    const { exigerProprietaire } = await import("@/lib/roles.server");
    await exigerProprietaire(context.supabase, context.userId);
    const { error } = await context.supabase
      .from("user_roles")
      .upsert({ user_id: data.userId, role: data.role, actif: data.actif });
    if (error) throw new Error(error.message);
    return { ok: true };
  });
