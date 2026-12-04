import { defineBoot } from "#q-app";
import { supabase } from "@/lib/supabase";

// public/sso-hash.js grava os tokens do link do portal antes do roteador abrir a URL.
export default defineBoot(async () => {
  let guardado: string | null = null;
  try {
    guardado = sessionStorage.getItem("poc-sso");
    sessionStorage.removeItem("poc-sso");
  } catch {
    guardado = null;
  }
  if (!guardado) return;
  const { a, r } = JSON.parse(guardado) as { a: string | null; r: string | null };
  if (a && r) {
    await supabase.auth.setSession({ access_token: a, refresh_token: r }).catch(() => {});
  }
});
