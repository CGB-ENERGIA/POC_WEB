import { defineBoot } from "#q-app";

/**
 * Acessibilidade transversal (vale para todas as telas, sem mexer em cada página):
 *  1) Botões de filtro (pills/chips) informam o estado a leitores de tela (aria-pressed) e o botão "Filtros" informa se está aberto.
 *  2) Botões só com ícone (fechar, buscar, remover…) ganham nome acessível.
 *  3) Gráficos (canvas) ganham texto alternativo a partir do título do card.
 *  4) Cada tela atualiza o título da aba e leva o foco ao conteúdo ao navegar (leitor de tela e teclado).
 */

const TITULOS: Record<string, string> = {
  "/": "Dashboard",
  "/insights": "Insights de Segurança",
  "/piramide-bird": "Pirâmide de Bird",
  "/acompanhamento-semanal": "Acompanhamento Semanal",
  "/acompanhamento-mensal": "Acompanhamento Mensal",
  "/indice-conformidade": "Índice de Inconformidades",
  "/icit": "ICIT",
  "/historico-icit": "Histórico ICIT",
  "/relatorio-equipes": "Relatório de Equipes",
  "/tolerancia-zero": "Tolerância Zero",
  "/indicadores-categoria": "Indicadores por Categoria",
  "/observadores": "Observadores",
  "/mapa-calor-base": "Mapa de Calor por Base",
  "/mapa-calor-mensal": "Mapa de Calor Acompanhamento Mensal",
  "/matriz-responsabilidade": "Matriz de Responsabilidade",
  "/banco-observacoes": "Banco de Observações",
  "/banco-inconformidades": "Banco de Inconformidades",
  "/analise-nc": "Validação",
  "/config-metas": "Configurar Metas",
  "/aprovacoes": "Acessos",
  "/cadastro-pwa": "Banco de Dados PWA",
  "/registro-temporario": "Registro Temporário",
  "/login": "Entrar",
};

export function tituloDaRota(path: string): string {
  return TITULOS[path] ?? "";
}

/** Nome acessível pelo ícone, para botões que só têm o desenho. */
const NOMES_ICONE: [RegExp, string][] = [
  [/mdi-close|^close$/, "Fechar"],
  [/mdi-magnify|^search$/, "Buscar"],
  [/mdi-delete|mdi-trash/, "Excluir"],
  [/mdi-pencil|mdi-edit/, "Editar"],
  [/mdi-chevron-left|mdi-arrow-left/, "Voltar"],
  [/mdi-chevron-right|mdi-arrow-right/, "Avançar"],
  [/mdi-menu|^menu$/, "Menu"],
  [/mdi-refresh|mdi-reload/, "Atualizar"],
  [/mdi-download|mdi-file-download/, "Baixar"],
  [/mdi-content-copy/, "Copiar"],
  [/mdi-information/, "Mais informações"],
  [/mdi-fullscreen/, "Tela cheia"],
  [/mdi-plus/, "Adicionar"],
  [/mdi-minus/, "Remover"],
  [/mdi-whatsapp/, "Compartilhar no WhatsApp"],
  [/mdi-zoom|mdi-magnify-plus/, "Ampliar"],
  [/mdi-logout/, "Sair"],
  [/mdi-weather/, "Alternar modo claro/escuro"],
];

function nomeDoIcone(btn: Element): string {
  const ic = btn.querySelector("i.q-icon, .q-icon");
  if (!ic) return "";
  const chave = `${ic.className} ${ic.textContent ?? ""}`.toLowerCase();
  return NOMES_ICONE.find(([re]) => re.test(chave))?.[1] ?? "";
}

function ajustarBotoes(raiz: ParentNode) {
  // pills e chips de filtro: estado pressionado
  raiz.querySelectorAll<HTMLElement>("button.pill, button.ins-chip, button.fchip").forEach((b) => {
    const ativo = b.classList.contains("pill--active") || b.classList.contains("ins-chip--on") || b.classList.contains("fchip--on");
    const v = String(ativo);
    if (b.getAttribute("aria-pressed") !== v) b.setAttribute("aria-pressed", v);
  });
  // botão "Filtros": aberto/fechado
  raiz.querySelectorAll<HTMLElement>("button.filter-fab").forEach((b) => {
    const aberto = b.classList.contains("filter-fab--active");
    if (b.getAttribute("aria-expanded") !== String(aberto)) b.setAttribute("aria-expanded", String(aberto));
  });
  // botões só com ícone
  raiz.querySelectorAll<HTMLElement>("button.q-btn").forEach((b) => {
    if (b.hasAttribute("aria-label") || b.hasAttribute("aria-labelledby")) return;
    // botão com texto visível já tem nome acessível
    const texto = (b.querySelector(".block")?.textContent ?? "").trim();
    if (texto) return;
    const nome = nomeDoIcone(b);
    if (nome) b.setAttribute("aria-label", nome);
  });
}

function ajustarGraficos(raiz: ParentNode) {
  raiz.querySelectorAll<HTMLElement>("x-vue-echarts").forEach((g) => {
    if (g.getAttribute("role") === "img" && g.getAttribute("aria-label")) return;
    const card = g.closest(".q-card, .dash-card, .cat-card");
    const titulo = card?.querySelector(".text-subtitle1, .dash-card__title, .chart-card-title, .heatmap-card-title, .heat-card-title, .matriz-card-title, .cat-title")?.textContent?.trim() ?? "";
    const legenda = card?.querySelector(".text-caption, .dash-card__sub, .chart-caption, .heatmap-card-sub, .heat-card-sub, .cat-caption")?.textContent?.trim() ?? "";
    g.setAttribute("role", "img");
    g.setAttribute("aria-label", titulo ? `Gráfico: ${titulo}${legenda ? `. ${legenda}` : ""}. Os valores também aparecem ao passar o mouse e nos demais relatórios.` : "Gráfico");
  });
}

export default defineBoot(({ router }) => {
  // título da aba + foco no conteúdo a cada tela
  router.afterEach((to) => {
    const t = tituloDaRota(to.path);
    document.title = t ? `${t} · CGB - POC` : "CGB - POC";
    // espera a tela montar antes de mover o foco
    window.setTimeout(() => {
      const alvo = document.getElementById("conteudo-principal");
      if (alvo && to.path !== "/login") alvo.focus({ preventScroll: true });
    }, 60);
  });

  let agendado = false;
  const rodar = () => {
    agendado = false;
    ajustarBotoes(document);
    ajustarGraficos(document);
  };
  const agendar = () => {
    if (agendado) return;
    agendado = true;
    window.requestAnimationFrame(rodar);
  };
  new MutationObserver(agendar).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["class"] });
  agendar();
});
