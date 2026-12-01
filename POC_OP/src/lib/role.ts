import { supabase } from "@/lib/supabase";

export type Role = "admin" | "editor" | "member";

interface ProfileCache {
  userId: string;
  role: Role;
  mustChangePassword: boolean;
}

type AppMetadata = Record<string, unknown> | undefined;

let cache: ProfileCache | null = null;

// Papel definido no portal corporativo (SSO): admin → admin, editor → editor, viewer → member
function papelDoPortal(appMetadata: AppMetadata): Role | null {
  const roles = appMetadata?.portal_roles as Record<string, string> | undefined;
  const portal = roles?.["poc-web"];
  if (portal === "admin") return "admin";
  if (portal === "editor") return "editor";
  if (portal === "viewer") return "member";
  return null;
}

export async function getProfile(userId: string, appMetadata?: AppMetadata): Promise<ProfileCache> {
  if (cache && cache.userId === userId) return cache;
  const { data } = await supabase
    .from("profiles")
    .select("role, must_change_password")
    .eq("id", userId)
    .maybeSingle();
  const local = data?.role === "admin" || data?.role === "member" ? (data.role as Role) : null;
  // Sem papel no portal nem no perfil local: editor
  const role = papelDoPortal(appMetadata) ?? local ?? "editor";
  // Quem entra pelo portal tem a senha gerida lá: não força a troca aqui
  const viaPortal = Boolean(appMetadata?.portal_matricula);
  const mustChangePassword = !viaPortal && (data?.must_change_password ?? false);
  cache = { userId, role, mustChangePassword };
  return cache;
}

export async function getRole(userId: string, appMetadata?: AppMetadata): Promise<Role> {
  return (await getProfile(userId, appMetadata)).role;
}

export async function clearMustChangePassword(userId: string): Promise<void> {
  await supabase.from("profiles").update({ must_change_password: false }).eq("id", userId);
  if (cache && cache.userId === userId) cache.mustChangePassword = false;
}

export function clearRoleCache() {
  cache = null;
}
