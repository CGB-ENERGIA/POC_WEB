import { reactive } from "vue";

/** Ink for ECharts — tracks Quasar dark mode. */
export const chartInk = reactive({
  axis: "#334155",
  muted: "#64748b",
  faint: "#94a3b8",
  split: "#e2e8f0",
  title: "#0f172a",
  halo: "#f5f7fb",
  ok: "#16a34a",
  okHi: "#22c55e",
  miss: "#be123c",
  missHi: "#e11d48",
  missBar: "#9f1239",
  metaTick: "#9f1239",
  /** Linha/valor da meta: tinta de alto contraste + halo, legível sobre barra verde, barra vermelha e fundo. */
  meta: "#0f172a",
  metaHalo: "rgba(255, 255, 255, 0.95)",
  tipBg: "#ffffff",
  tipBorder: "#e2e8f0",
  tipText: "#0f172a",
  tipMuted: "#64748b",
});

export function applyChartInk(dark: boolean) {
  if (dark) {
    chartInk.axis = "#f1f5f9";
    chartInk.muted = "#e2e8f0";
    chartInk.faint = "#cbd5e1";
    chartInk.split = "#64748b";
    chartInk.title = "#f8fafc";
    chartInk.halo = "#0b0d12";
    chartInk.ok = "#4ade80";
    chartInk.okHi = "#86efac";
    chartInk.miss = "#fb7185";
    chartInk.missHi = "#fda4af";
    chartInk.missBar = "#f43f5e";
    chartInk.metaTick = "#fecdd3";
    chartInk.meta = "#f8fafc";
    chartInk.metaHalo = "rgba(0, 0, 0, 0.9)";
    chartInk.tipBg = "#0d1016";
    chartInk.tipBorder = "#232a38";
    chartInk.tipText = "#f8fafc";
    chartInk.tipMuted = "#94a3b8";
    return;
  }
  chartInk.axis = "#334155";
  chartInk.muted = "#64748b";
  chartInk.faint = "#94a3b8";
  chartInk.split = "#e2e8f0";
  chartInk.title = "#0f172a";
  chartInk.halo = "#f5f7fb";
  chartInk.ok = "#16a34a";
  chartInk.okHi = "#22c55e";
  chartInk.miss = "#be123c";
  chartInk.missHi = "#e11d48";
  chartInk.missBar = "#9f1239";
  chartInk.metaTick = "#9f1239";
  chartInk.meta = "#0f172a";
  chartInk.metaHalo = "rgba(255, 255, 255, 0.95)";
  chartInk.tipBg = "#ffffff";
  chartInk.tipBorder = "#e2e8f0";
  chartInk.tipText = "#0f172a";
  chartInk.tipMuted = "#64748b";
}

if (typeof localStorage !== "undefined") {
  applyChartInk(localStorage.getItem("darkMode") === "true");
}

/**
 * Esmaece só a cor (a opacidade do item também apagaria o rótulo ao lado, que vira cinza ilegível no fundo branco).
 * Aceita #rrggbb e rgba(...); qualquer outro formato volta como veio.
 */
export function withAlpha(cor: string, a: number): string {
  const hex = /^#([0-9a-f]{6})$/i.exec(cor);
  if (hex) {
    const n = parseInt(hex[1]!, 16);
    return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
  }
  const rgba = /^rgba\((\d+),\s*(\d+),\s*(\d+),\s*([\d.]+)\)$/.exec(cor);
  if (rgba) return `rgba(${rgba[1]},${rgba[2]},${rgba[3]},${(Number(rgba[4]) * a).toFixed(3)})`;
  return cor;
}

/**
 * Estilo ÚNICO de rótulo para todos os gráficos.
 * - rotuloValor: número/percentual na ponta da barra ou sobre o ponto (11px, negrito, cor neutra, sem caixa nem contorno).
 * - rotuloEixo: nome da categoria / mês no eixo (11px, peso médio, cor neutra).
 * Use `extra` só para posição, formatter, largura/truncamento ou a cor de alerta (abaixo da meta).
 */
export const FONTE_ROTULO = 11;

export function rotuloValor(extra: Record<string, unknown> = {}) {
  return {
    show: true,
    fontSize: FONTE_ROTULO,
    fontWeight: "bold" as const,
    color: chartInk.axis,
    backgroundColor: "transparent",
    padding: 0,
    textBorderWidth: 0,
    opacity: 1, // o número não esmaece junto com a barra
    ...extra,
  };
}

export function rotuloEixo(extra: Record<string, unknown> = {}) {
  return {
    fontSize: FONTE_ROTULO,
    fontWeight: 500 as const,
    color: chartInk.axis,
    ...extra,
  };
}

const CONECTORES = new Set(["E", "DE", "DO", "DA", "DOS", "DAS", "EM", "NO", "NA", "COM", "PARA", "POR"]);

/**
 * Nome de categoria legível: o banco mistura "PROCEDIMENTO" e "Estruturas e Instalações Prediais".
 * Palavras todas em maiúsculas viram "Procedimento"; siglas curtas (EPI, EPC, APR) e textos já em caixa mista ficam como estão.
 * Só para exibição: os dados e os filtros continuam com o nome original.
 */
export function nomeCategoria(txt: string): string {
  return String(txt ?? "").replace(/[A-ZÀ-ÖØ-Ý]+(?=[,.;:)]?(?:\s|$))/g, (w) => {
    if (CONECTORES.has(w)) return w.toLowerCase();
    if (w.length <= 3) return w;
    return w.charAt(0) + w.slice(1).toLowerCase();
  });
}
