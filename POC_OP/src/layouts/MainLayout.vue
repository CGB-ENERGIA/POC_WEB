<template>
  <q-layout view="lHh Lpr lFf" class="app-layout">
    <a href="#conteudo-principal" class="skip-link" @click.prevent="irParaConteudo">Ir para o conteúdo</a>
    <q-header elevated class="app-header">
      <q-toolbar class="app-header__toolbar">
        <q-btn
          flat
          dense
          round
          icon="menu"
          aria-label="Menu"
          color="white"
          class="lt-md"
          @click.stop="toggleLeftDrawer"
        />

        <BrandLogo
          compact
          inverse
          :size="36"
          :title="BRAND.name"
          :subtitle="BRAND.product"
          class="q-ml-xs gt-xs"
        />

        <q-toolbar-title class="text-weight-bold text-white lt-sm">
          {{ BRAND.name }}
        </q-toolbar-title>

        <q-space />

        <div v-if="validacaoTexto" class="header-validacao" title="Última validação feita em Validação">
          <q-icon name="mdi-check-decagram" size="16px" />
          <span class="header-validacao__rotulo gt-xs">Última validação:</span>
          <strong>{{ validacaoTexto }}</strong>
        </div>

        <q-space />

        <q-btn
          v-if="fullscreenSupported"
          flat
          dense
          round
          :icon="isFullscreen ? 'mdi-fullscreen-exit' : 'mdi-fullscreen'"
          color="white"
          aria-label="Tela cheia"
          class="gt-sm"
          @click.stop="toggleFullscreen"
        >
          <q-tooltip>{{ isFullscreen ? "Sair da tela cheia" : "Tela cheia" }}</q-tooltip>
        </q-btn>

        <q-btn
          flat
          dense
          round
          :icon="$q.dark.isActive ? 'mdi-weather-sunny' : 'mdi-weather-night'"
          color="white"
          @click.stop="toggleDarkMode"
        >
          <q-tooltip>{{ $q.dark.isActive ? "Modo claro" : "Modo escuro" }}</q-tooltip>
        </q-btn>

        <span v-if="user" class="text-white text-caption gt-sm q-mx-sm" style="opacity:.7">{{ user.email }}</span>
        <q-btn flat dense round icon="mdi-logout" color="white" @click.stop="logout">
          <q-tooltip>Sair</q-tooltip>
        </q-btn>
      </q-toolbar>
    </q-header>

    <q-drawer v-model="leftDrawerOpen" show-if-above bordered :width="DRAWER_W" class="app-drawer">
      <div class="sidebar-brand">
        <BrandLogo stacked :size="72" :title="BRAND.name" :subtitle="BRAND.tagline" />
      </div>

      <q-list padding class="sidebar-nav">
        <EssentialLink
          v-for="link in linksList"
          :key="link.label"
          v-bind="link"
        />

        <q-separator class="q-my-md" />

        <q-item-label header class="sidebar-section-label">
          Acesso em Campo
        </q-item-label>

        <EssentialLink
          v-for="link in fieldLinks"
          :key="link.label"
          v-bind="link"
        />

        <template v-if="!isMember">
          <q-separator class="q-my-md" />
          <q-item-label header class="sidebar-section-label">
            Administração
          </q-item-label>
          <EssentialLink
            v-for="link in restrictedLinks.filter(l => isFullAdmin || !l.adminOnly)"
            :key="link.label"
            v-bind="link"
          />
          <EssentialLink
            v-if="isFullAdmin"
            label="Acessos"
            icon="mdi-shield-account"
            link="/aprovacoes"
          />
          <EssentialLink
            v-if="isFullAdmin"
            label="Banco de Observações"
            icon="mdi-database-eye"
            link="/banco-observacoes"
          />
          <EssentialLink
            v-if="isFullAdmin"
            label="Banco de Dados PWA"
            icon="mdi-database-edit-outline"
            link="/cadastro-pwa"
          />
        </template>
      </q-list>

      <div class="sidebar-credit">
        <a
          href="https://www.instagram.com/italofontes__?utm_source=qr&igsh=NmUwbnVwZWE2ems2"
          target="_blank"
          rel="noopener noreferrer"
          class="sidebar-credit__link"
        >
          <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/>
          </svg>
          <span>Desenvolvido por <strong>Italo Fontes</strong></span>
        </a>
      </div>
    </q-drawer>

    <!-- Botão de recolher/expandir o menu: preso à borda externa superior do menu lateral -->
    <button
      type="button"
      class="drawer-toggle"
      :class="{ 'drawer-toggle--closed': !leftDrawerOpen }"
      :style="{ left: leftDrawerOpen ? `${DRAWER_W - 14}px` : '0px' }"
      :aria-label="leftDrawerOpen ? 'Recolher menu' : 'Expandir menu'"
      :aria-expanded="leftDrawerOpen"
      @click="toggleLeftDrawer"
    >
      <q-icon :name="leftDrawerOpen ? 'mdi-chevron-left' : 'mdi-chevron-right'" size="20px" />
      <q-tooltip anchor="center right" self="center left" :offset="[8, 0]">
        {{ leftDrawerOpen ? "Recolher menu" : "Expandir menu" }}
      </q-tooltip>
    </button>

    <q-page-container id="conteudo-principal" tabindex="-1" class="conteudo-principal">
      <h1 v-if="tituloPagina" class="sr-only">{{ tituloPagina }}</h1>
      <router-view />
    </q-page-container>
  </q-layout>
</template>

<script setup lang="ts">
import { ref, computed, watch, provide, onMounted, onUnmounted } from "vue";
import { THEME_KEY } from "vue-echarts";
import { useRoute } from "vue-router";
import { tituloDaRota } from "@/boot/acessibilidade";
import { carregarSemanas } from "@/lib/semanas";
import { useQuasar } from "quasar";
import BrandLogo from "@/components/BrandLogo.vue";
import { BRAND } from "@/constants/brand";
import EssentialLink, {
  type EssentialLinkProps
} from "@/components/EssentialLink.vue";
import { useAuth } from "@/composables/useAuth";
import { getRole, type Role } from "@/lib/role";
import { ehAdmin } from "@/lib/admins";
import { applyChartInk } from "@/lib/chart-ink";
import { ultimaValidacao, carregarUltimaValidacao, formatarValidacao } from "@/lib/ultima-validacao";

const $q = useQuasar();

// Mesma família de fonte da interface em todos os gráficos (ECharts desenha em canvas e não herda do CSS)
// Quem pediu menos movimento no sistema operacional não precisa esperar a animação de entrada dos gráficos
const semAnimacao = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

provide(THEME_KEY, {
  animation: !semAnimacao,
  // O balão (tooltip) sai do card e é desenhado no <body>: o fundo rebaixado do gráfico tem overflow escondido e cortava o texto
  tooltip: { appendTo: () => document.body, confine: true, transitionDuration: 0 },
  textStyle: { fontFamily: '"Inter", system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif' },
});

watch(() => $q.dark.isActive, (dark) => applyChartInk(dark), { immediate: true });
const { user, signOut } = useAuth();
const isAdmin = computed(() => ehAdmin(user.value?.email));

const role = ref<Role | null>(null);
watch(
  user,
  async (u) => {
    role.value = u && !ehAdmin(u.email) ? await getRole(u.id, u.app_metadata) : null;
  },
  { immediate: true }
);
const validacaoTexto = computed(() => (ultimaValidacao.value ? formatarValidacao(ultimaValidacao.value) : ""));
let timerValidacao: number | undefined;
const aoVoltarParaAba = () => {
  if (document.visibilityState === "visible") void carregarUltimaValidacao();
};
const isMember = computed(() => role.value === "member");
// Usuários com role "admin" no banco também têm acesso às seções administrativas
const isFullAdmin = computed(() => isAdmin.value || role.value === "admin");

async function logout() {
  try {
    await signOut();
  } catch {
    /* mesmo sem resposta do servidor, segue para o login */
  }
  // Recarrega na tela de login: zera o estado em memória e não depende de arquivos antigos do site
  window.location.hash = "#/login";
  window.location.reload();
}

const linksList: EssentialLinkProps[] = [
  {
    label: "Dashboard",
    icon: "mdi-view-dashboard",
    link: "/"
  },
  {
    label: "Insights de Segurança",
    icon: "mdi-lightbulb-on-outline",
    link: "/insights"
  },
  {
    label: "Pirâmide de Bird",
    icon: "mdi-triangle-outline",
    link: "/piramide-bird"
  },
  {
    label: "Acompanhamento Semanal",
    icon: "mdi-calendar-week",
    link: "/acompanhamento-semanal"
  },
  {
    label: "Acompanhamento Mensal",
    icon: "mdi-calendar-month",
    link: "/acompanhamento-mensal"
  },
  {
    label: "Índice de Inconformidades",
    icon: "mdi-gauge",
    link: "/indice-conformidade"
  },
  {
    label: "ICIT",
    icon: "mdi-chart-bar-stacked",
    link: "/icit"
  },
  {
    label: "Relatório de Equipes",
    icon: "mdi-account-group",
    link: "/relatorio-equipes"
  },
  {
    label: "Tolerância Zero",
    icon: "mdi-cancel",
    link: "/tolerancia-zero"
  },
  {
    label: "Indicadores por Categoria",
    icon: "mdi-chart-multiple",
    link: "/indicadores-categoria"
  },
  {
    label: "Observadores",
    icon: "mdi-eye-check",
    link: "/observadores"
  },
  {
    label: "Mapa de Calor por Base",
    icon: "mdi-map-marker-radius",
    link: "/mapa-calor-base"
  },
  {
    label: "Mapa de Calor Acompanhamento Mensal",
    icon: "mdi-grid",
    link: "/mapa-calor-mensal"
  },
  {
    label: "Matriz de Responsabilidade",
    icon: "mdi-clipboard-list",
    link: "/matriz-responsabilidade"
  },
  {
    label: "Banco de Inconformidades",
    icon: "mdi-database-alert",
    link: "/banco-inconformidades"
  },
  {
    label: "Registro Temporário",
    icon: "mdi-folder-clock-outline",
    link: "/registro-temporario"
  }
];

// Páginas de gestão/escrita — ocultas para o papel "member" (somente visões).
const restrictedLinks: (EssentialLinkProps & { adminOnly?: boolean })[] = [
  {
    label: "Validação",
    icon: "mdi-clipboard-check",
    link: "/analise-nc",
    adminOnly: true
  },
  {
    label: "Configurar Metas",
    icon: "mdi-bullseye-arrow",
    link: "/config-metas",
    adminOnly: true
  }
];

const fieldLinks: EssentialLinkProps[] = [
  {
    label: "Checklist Mobile",
    caption: "Auditagem GOMAN / GSTC",
    icon: "mdi-clipboard-check-outline",
    link: "/mobile/",
    external: true,
  },
];

const route = useRoute();
// Páginas que já têm o próprio título principal (h1) não repetem o do layout
const tituloPagina = computed(() => (["/aprovacoes", "/cadastro-pwa", "/insights"].includes(route.path) ? "" : tituloDaRota(route.path)));
function irParaConteudo() {
  document.getElementById("conteudo-principal")?.focus();
}

const DRAWER_W = 300;
const leftDrawerOpen = ref(false);

function toggleLeftDrawer() {
  leftDrawerOpen.value = !leftDrawerOpen.value;
}

// Tela cheia: o relatório ocupa a tela toda (o menu recolhe e volta ao estado anterior ao sair)
const fullscreenSupported = typeof document !== "undefined" && !!document.documentElement.requestFullscreen;
const isFullscreen = ref(false);
let menuAbertoAntes = false;

async function toggleFullscreen() {
  try {
    if (document.fullscreenElement) {
      await document.exitFullscreen();
    } else {
      menuAbertoAntes = leftDrawerOpen.value;
      await document.documentElement.requestFullscreen();
    }
  } catch {
    /* navegador sem permissão para tela cheia: segue normal */
  }
}

function aoMudarTelaCheia() {
  const ativa = !!document.fullscreenElement;
  isFullscreen.value = ativa;
  leftDrawerOpen.value = ativa ? false : menuAbertoAntes;
}

function toggleDarkMode() {
  $q.dark.toggle();
  localStorage.setItem("darkMode", String($q.dark.isActive));
}

onMounted(() => {
  void carregarSemanas();
  void carregarUltimaValidacao();
  timerValidacao = window.setInterval(() => void carregarUltimaValidacao(), 120_000);
  document.addEventListener("visibilitychange", aoVoltarParaAba);
  document.addEventListener("fullscreenchange", aoMudarTelaCheia);
  const saved = localStorage.getItem("darkMode");
  if (saved !== null) {
    $q.dark.set(saved === "true");
  }
});

onUnmounted(() => {
  window.clearInterval(timerValidacao);
  document.removeEventListener("visibilitychange", aoVoltarParaAba);
  document.removeEventListener("fullscreenchange", aoMudarTelaCheia);
});
</script>

<style scoped lang="scss">
.header-validacao {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 4px 12px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.14);
  color: #fff;
  font-size: 12px;
  line-height: 1.2;
  white-space: nowrap;
  min-width: 0;
}
.header-validacao__rotulo { opacity: 0.8; }
.header-validacao strong { font-weight: 700; font-variant-numeric: tabular-nums; }
@media (max-width: 599px) {
  .header-validacao { font-size: 11px; padding: 3px 8px; }
}

// ── Botão de recolher o menu (borda externa superior do menu lateral) ──────────
.drawer-toggle {
  position: fixed;
  top: 74px;
  z-index: 1100;
  display: grid;
  place-items: center;
  width: 28px;
  height: 28px;
  padding: 0;
  border: 1px solid #e2e8f0;
  border-radius: 50%;
  background: #fff;
  color: #7a1225;
  cursor: pointer;
  box-shadow: 0 4px 14px rgba(15, 23, 42, 0.18);
  transition: left .3s cubic-bezier(0.16, 1, 0.3, 1), width .2s ease, height .2s ease,
    border-radius .2s ease, background .18s ease, color .18s ease, box-shadow .18s ease;
  outline: none;

  &:hover { background: #7a1225; color: #fff; border-color: #7a1225; box-shadow: 0 6px 18px rgba(122, 18, 37, 0.35); }
  &:focus-visible { box-shadow: 0 0 0 3px rgba(196, 33, 58, 0.45); }

  // Menu recolhido: vira uma aba colada na borda esquerda da tela
  &--closed {
    width: 14px;
    height: 44px;
    border-left: none;
    border-radius: 0 12px 12px 0;
  }
}
.body--dark .drawer-toggle {
  background: #11141b;
  border-color: #232a38;
  color: #fca5a5;
  &:hover { background: #c4213a; color: #fff; border-color: #c4213a; }
}
@media (prefers-reduced-motion: reduce) {
  .drawer-toggle { transition: none; }
}

.sidebar-section-label {
  font-size: 11px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: #64748b;
  padding-left: 16px;
  font-weight: 700;
}

.sidebar-credit {
  padding: 16px 16px 20px;
  border-top: 1px solid rgba(0,0,0,.07);
  margin-top: 8px;
}
.sidebar-credit__link {
  display: flex;
  align-items: center;
  gap: 7px;
  text-decoration: none;
  color: rgba(100,116,139,.6);
  font-size: 10.5px;
  transition: color .2s;
  svg { opacity: .7; flex-shrink: 0; }
  strong { font-weight: 700; color: rgba(100,116,139,.85); }
  &:hover { color: rgba(100,116,139,1); svg { opacity: 1; } }
}
</style>
