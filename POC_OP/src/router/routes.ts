import type { RouteRecordRaw } from "vue-router";

const routes: RouteRecordRaw[] = [
  {
    path: "/login",
    component: () => import("@/pages/LoginPage.vue"),
    meta: { public: true },
  },
  {
    path: "/",
    component: () => import("@/layouts/MainLayout.vue"),
    children: [
      { path: "", component: () => import("@/pages/DashboardPage.vue") },
      { path: "insights",              component: () => import("@/pages/InsightsPage.vue")             },
      { path: "piramide-bird",         component: () => import("@/pages/PiramideBird.vue")            },
      { path: "acompanhamento-semanal", component: () => import("@/pages/AcompanhamentoSemanal.vue") },
      { path: "acompanhamento-mensal", component: () => import("@/pages/AcompanhamentoMensal.vue") },
      { path: "indice-conformidade",  component: () => import("@/pages/IndiceConformidade.vue")   },
      { path: "icit",                 component: () => import("@/pages/IcitPage.vue")              },
      { path: "historico-icit",       component: () => import("@/pages/HistoricoIcit.vue")         },
      { path: "relatorio-equipes",    component: () => import("@/pages/RelatorioEquipes.vue")      },
      { path: "tolerancia-zero",        component: () => import("@/pages/ToleranciaZero.vue")            },
      { path: "indicadores-categoria", component: () => import("@/pages/IndicadoresCategoria.vue")      },
      { path: "observadores",          component: () => import("@/pages/ObservadoresPage.vue")          },
      { path: "mapa-calor-base",       component: () => import("@/pages/MapaCalorBase.vue")             },
      { path: "mapa-calor-mensal",     component: () => import("@/pages/MapaCalorMensal.vue")           },
      { path: "matriz-responsabilidade", component: () => import("@/pages/MatrizResponsabilidade.vue")  },
      { path: "banco-observacoes",       component: () => import("@/pages/BancoObservacoes.vue"),    meta: { requiresAdmin: true } },
      { path: "banco-inconformidades",   component: () => import("@/pages/BancoInconformidades.vue")      },
      { path: "analise-nc",              component: () => import("@/pages/AnalisePage.vue"),       meta: { requiresAdmin: true } },
      { path: "config-metas",           component: () => import("@/pages/ConfigMetas.vue"),      meta: { requiresAdmin: true } },
      { path: "aprovacoes",             component: () => import("@/pages/AprovacoesPage.vue"),    meta: { requiresAdmin: true } },
      { path: "cadastro-pwa",           component: () => import("@/pages/CadastroPwaPage.vue"),  meta: { requiresAdmin: true } },
      // Fotos do app que passaram de 24 h (7 dias para baixar). Aberta a todos os logados.
      { path: "registro-temporario",    component: () => import("@/pages/RegistroTemporarioPage.vue") },
      { path: "lixeira-fotos",          redirect: "/registro-temporario" }, // endereço antigo
      { path: "second", component: () => import("@/pages/SecondPage.vue") }
    ]
  },

  {
    path: "/alterar-senha",
    component: () => import("@/pages/AlterarSenhaPage.vue"),
  },
  {
    path: "/reset-password",
    component: () => import("@/pages/ResetPasswordPage.vue"),
    meta: { public: true },
  },
  {
    path: "/:catchAll(.*)*",
    component: () => import("@/pages/ErrorNotFound.vue")
  }
];

export default routes;
