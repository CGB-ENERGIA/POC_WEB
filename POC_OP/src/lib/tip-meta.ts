import { chartInk } from "./chart-ink";

export interface TipMetaDados {
  nome: string;
  funcao?: string | undefined;
  realizado: number;
  meta: number;
  /** Texto do cartão da meta: "Meta" (mensal) ou "Meta da semana". */
  rotuloMeta?: string | undefined;
  /** Texto da caixa do realizado (padrão "Realizado"; no ICIT, "ICIT"). */
  rotuloRealizado?: string | undefined;
  /** Observação pequena sob o realizado (ex.: "conta 5"). */
  notaRealizado?: string | undefined;
  dica?: string | undefined;
  /** "%" para índices (ICIT): mostra 89% e a diferença em p.p. */
  unidade?: string | undefined;
  /** Mostra "N% da meta" no rodapé (desligue em índices que já são porcentagem). */
  mostrarPct?: boolean | undefined;
}

/** Cartão do balão de um observador: realizado x meta, barra de progresso e situação. */
export function tipRealizadoMeta(d: TipMetaDados): string {
  const ok = d.realizado >= d.meta;
  const cor = ok ? chartInk.ok : chartInk.miss;
  const ink = chartInk.tipText;
  const mudo = chartInk.tipMuted;
  const un = d.unidade ?? "";
  const pp = un === "%" ? " p.p." : "";
  const pctReal = d.meta > 0 ? Math.round((d.realizado / d.meta) * 100) : 100;
  // índice em %: a barra é o próprio valor (0 a 100); contagem: realizado sobre a meta
  const barra = Math.max(0, Math.min(100, un === "%" ? d.realizado : pctReal));
  const situacao = !ok
    ? `Faltam ${d.meta - d.realizado}${pp}`
    : d.realizado > d.meta
      ? `+${d.realizado - d.meta}${pp} acima da meta`
      : "Meta atingida";

  const caixa = (rotulo: string, valor: string, corValor: string, nota?: string) =>
    `<div style="background:rgba(148,163,184,.10);border:1px solid rgba(148,163,184,.20);border-radius:10px;padding:8px 12px">`
    + `<div style="font-size:10px;letter-spacing:.07em;text-transform:uppercase;color:${mudo};font-weight:700">${rotulo}</div>`
    + `<div style="font-size:24px;font-weight:800;color:${corValor};line-height:1.1;margin-top:2px;font-variant-numeric:tabular-nums">${valor}</div>`
    + (nota ? `<div style="font-size:10px;color:${mudo};margin-top:2px">${nota}</div>` : "")
    + `</div>`;

  return `<div style="min-width:230px;font-family:inherit;color:${ink}">`
    + `<div style="font-weight:800;font-size:14px;line-height:1.25">${d.nome}</div>`
    + (d.funcao ? `<div style="font-size:11px;color:${mudo};margin-top:2px">${d.funcao}</div>` : "")
    + `<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:12px">`
    + caixa(d.rotuloRealizado ?? "Realizado", `${d.realizado}${un}`, cor, d.notaRealizado)
    + caixa(d.rotuloMeta ?? "Meta", `${d.meta}${un}`, ink)
    + `</div>`
    + `<div style="margin-top:12px;height:6px;border-radius:99px;background:rgba(148,163,184,.25);overflow:hidden">`
    + `<div style="width:${barra}%;height:100%;border-radius:99px;background:${cor}"></div></div>`
    + `<div style="display:flex;justify-content:space-between;align-items:baseline;margin-top:6px;font-size:11px;font-weight:700">`
    + `<span style="color:${cor}">${situacao}</span><span style="color:${mudo}">${d.mostrarPct === false ? "" : `${pctReal}% da meta`}</span></div>`
    + (d.dica ? `<div style="font-size:10px;color:${mudo};margin-top:8px;opacity:.9">${d.dica}</div>` : "")
    + `</div>`;
}
