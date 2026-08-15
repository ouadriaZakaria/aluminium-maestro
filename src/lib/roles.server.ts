import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

export type RoleUtilisateur = Database["public"]["Enums"]["user_role"];

export async function lireRole(
  supabase: SupabaseClient<Database>,
  userId: string,
): Promise<RoleUtilisateur | null> {
  const { data, error } = await supabase
    .from("user_roles")
    .select("role, actif")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data || !data.actif) return null;
  return data.role;
}

/** Bureau et propriétaire : accès complet aux données commerciales. */
export async function exigerStaff(
  supabase: SupabaseClient<Database>,
  userId: string,
): Promise<RoleUtilisateur> {
  const role = await lireRole(supabase, userId);
  if (role !== "owner" && role !== "office") {
    throw new Error("Accès refusé : réservé au bureau et au propriétaire.");
  }
  return role;
}

/** Propriétaire uniquement : réglages société, rôles, configuration des prix. */
export async function exigerProprietaire(
  supabase: SupabaseClient<Database>,
  userId: string,
): Promise<void> {
  const role = await lireRole(supabase, userId);
  if (role !== "owner") {
    throw new Error("Accès refusé : réservé au propriétaire.");
  }
}
