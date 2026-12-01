import { defineBoot } from "#q-app";
import { supabase } from "@/lib/supabase";

// O link do portal chega como #access_token=…&refresh_token=…. O cliente é PKCE e o roteador
// usa o hash (#/rota), então a sessão é gravada aqui, antes do roteador ler o hash.
export default defineBoot(async () => {
  const hash = window.location.hash;
  if (!hash.includes("access_token=")) return;
  const params = new URLSearchParams(hash.replace(/^#\/?/, ""));
  const access_token = params.get("access_token");
  const refresh_token = params.get("refresh_token");
  if (access_token && refresh_token) {
    await supabase.auth.setSession({ access_token, refresh_token }).catch(() => {});
  }
  window.history.replaceState(null, "", window.location.pathname + window.location.search + "#/");
});
