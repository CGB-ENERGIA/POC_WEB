import { defineRouter } from "#q-app";
import {
  createMemoryHistory,
  createRouter,
  createWebHashHistory,
  createWebHistory
} from "vue-router";

import routes from "./routes";
import { supabase, exchangeRecoveryCodeFromUrl } from "@/lib/supabase";
import { getProfile } from "@/lib/role";
import { ehAdmin } from "@/lib/admins";
import { ehErroDeArquivo, recarregarPorVersaoNova } from "@/boot/versao-nova";

// Páginas de gráficos/visões liberadas para o papel "member" (somente
// leitura). Qualquer outra rota autenticada é bloqueada para esse papel.
const MEMBER_ALLOWED_PATHS = new Set([
  "",
  "acompanhamento-semanal",
  "acompanhamento-mensal",
  "indice-conformidade",
  "icit",
  "historico-icit",
  "relatorio-equipes",
  "tolerancia-zero",
  "indicadores-categoria",
  "observadores",
  "mapa-calor-base",
  "mapa-calor-mensal",
  "matriz-responsabilidade",
  "banco-inconformidades",
]);

/*
 * If not building with SSR mode, you can
 * directly export the Router instantiation;
 *
 * The function below can be async too; either use
 * async/await or return a Promise which resolves
 * with the Router instance.
 */

export default defineRouter((/* { store, ssrContext } */) => {
  const createHistory = import.meta.env.QUASAR_SERVER
    ? createMemoryHistory
    : import.meta.env.QUASAR_VUE_ROUTER_MODE === "history"
      ? createWebHistory
      : createWebHashHistory;

  const Router = createRouter({
    scrollBehavior: () => ({ left: 0, top: 0 }),
    routes,

    // Leave this as is and make changes in quasar.conf.js instead!
    // quasar.conf.js -> build -> vueRouterMode
    // quasar.conf.js -> build -> publicPath
    history: createHistory(import.meta.env.QUASAR_VUE_ROUTER_BASE)
  });

  Router.beforeEach(async (to) => {
    if (to.meta.public) return true;
    const { data } = await supabase.auth.getSession();
    if (!data.session) return "/login";
    const email = data.session.user.email;

    if (!ehAdmin(email)) {
      const profile = await getProfile(data.session.user.id, data.session.user.app_metadata);

      // Força troca de senha antes de qualquer outra página
      if (profile.mustChangePassword && to.path !== "/alterar-senha") {
        return "/alterar-senha";
      }

      // Sem isso, member com troca pendente entra em loop "/" <-> "/alterar-senha"
      if (to.path === "/alterar-senha") return true;

      // Lixeira de fotos: só os administradores mestres
      if (to.meta.requiresMasterAdmin) return "/";

      // Usuários com role "admin" têm acesso às rotas administrativas
      if (to.meta.requiresAdmin && profile.role !== "admin") return "/";

      if (profile.role === "member") {
        const relPath = to.path.replace(/^\/+/, "");
        if (!MEMBER_ALLOWED_PATHS.has(relPath)) return "/";
      }
    } else {
      if (to.meta.requiresAdmin && !ehAdmin(email)) return "/";
    }

    return true;
  });

  // Troca o ?code= do e-mail e manda para a tela de nova senha.
  void exchangeRecoveryCodeFromUrl().then((r) => {
    if (r.ok) Router.replace("/reset-password");
  });

  supabase.auth.onAuthStateChange((event) => {
    if (event === "PASSWORD_RECOVERY") {
      Router.replace("/reset-password");
    }
  });

  // Arquivo da tela inexistente (publicação nova com o painel aberto): recarrega na tela pedida
  Router.onError((err, to) => {
    if (!ehErroDeArquivo(err)) return;
    window.location.hash = to.fullPath;
    recarregarPorVersaoNova();
  });

  return Router;
});
