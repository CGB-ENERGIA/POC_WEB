/**
 * Pirâmide de Bird: cruza os DESVIOS observados nos checklists (não conformidades) com os SINISTROS registrados (tabela acidentes).
 *
 * Referência clássica de Frank Bird (1969): para cada 1 lesão grave ou incapacitante há cerca de 10 lesões leves,
 * 30 incidentes com dano material e 600 quase-acidentes/desvios sem perda. Aqui os níveis são:
 *   1. Lesão grave  = acidente fatal ou com afastamento;
 *   2. Lesão leve   = acidente sem afastamento;
 *   3. Incidente    = ocorrência sem lesão (dano material, quase-acidente com perda);
 *   4. Desvio       = não conformidade registrada em checklist (a base da pirâmide).
 *
 * Tudo aqui é cálculo puro (sem tela nem banco), para a página só desenhar o resultado.
 */

export type IdNivel = "grave" | "leve" | "incidente" | "desvio";
export type IdTema = "eletricidade" | "quedas" | "transito" | "impacto" | "gestao" | "outros";
export type Severidade = "critico" | "alto" | "medio" | "positivo" | "info";

export const REFERENCIA_BIRD: Record<IdNivel, number> = { grave: 1, leve: 10, incidente: 30, desvio: 600 };

export interface SinistroN {
  data: string; // AAAA-MM-DD
  mes: number;
  base: string;
  nivel: Exclude<IdNivel, "desvio">;
  fatal: boolean;
  tema: IdTema;
  caracteristica: string;
}

export interface DesvioN {
  mes: number;
  base: string;
  tema: IdTema;
  /** Gravidade alta da pergunta. */
  grave: boolean;
}

export interface EntradaBird {
  sinistros: SinistroN[];
  desvios: DesvioN[];
  /** Ocorrências de Tolerância Zero do período (mesma contagem da página Tolerância Zero): texto da pergunta de cada uma. */
  tzOcorrencias: string[];
  /** Checklists do período (denominador de "desvios por observação"). */
  observacoes: number;
  /** Meses escolhidos no filtro (vazio = ano todo). */
  meses: number[];
  /** Último mês com dados do ano (o gráfico mensal para aí). */
  ultimoMes: number;
}

/** Bloco do resumo que aparece ao passar o mouse sobre um nível da pirâmide. */
export interface ItemDetalhe { texto: string; qtd?: string }
export interface DetalheBird {
  resumo: string;
  blocos: { rotulo: string; itens: ItemDetalhe[] }[];
}

export interface NivelBird {
  id: IdNivel;
  nome: string;
  descricao: string;
  valor: number;
  referencia: number;
  /** Quantos deste nível para cada lesão grave (null sem lesão grave no período). */
  razao: number | null;
  situacao: "acima" | "proxima" | "abaixo" | "sem-topo";
  detalhe: DetalheBird;
}

export interface TemaLinha {
  id: IdTema;
  nome: string;
  sinistros: number;
  desvios: number;
  pctSinistros: number;
  pctDesvios: number;
  leitura: "ponto-cego" | "foco" | "preventivo" | "neutro";
}

export interface BaseLinha {
  base: string;
  desvios: number;
  grave: number;
  leve: number;
  incidente: number;
  sinistros: number;
  desviosPorSinistro: number | null;
}

export interface MesLinha { mes: number; desvios: number; sinistros: number; graves: number }

export interface InsightBird {
  id: string;
  severidade: Severidade;
  eixo: string;
  titulo: string;
  evidencias: string[];
  acao: string;
}

export interface ResultadoBird {
  niveis: NivelBird[];
  manchete: string;
  tom: "ok" | "alerta" | "risco";
  temas: TemaLinha[];
  bases: BaseLinha[];
  mensal: MesLinha[];
  insights: InsightBird[];
  kpis: { sinistros: number; desvios: number; desviosGraves: number; tz: number; desviosPorSinistro: number | null; desviosPorObservacao: number | null };
}

// ─── Classificação ───────────────────────────────────────────────────────────────

export const NOME_TEMA: Record<IdTema, string> = {
  eletricidade: "Eletricidade",
  quedas: "Quedas e trabalho em altura",
  transito: "Trânsito e veículos",
  impacto: "Impacto, EPI e ferramentas",
  gestao: "Planejamento (APR e procedimento)",
  outros: "Outros",
};

const dobrar = (s: string | null | undefined) =>
  (s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Nível do sinistro na pirâmide, pelos campos gravidade e lesão da planilha de acidentes. */
export function nivelDoSinistro(gravidade: string, lesao: string): { nivel: SinistroN["nivel"]; fatal: boolean } {
  const t = dobrar(`${gravidade} ${lesao}`);
  const fatal = /fatal|obito|morte/.test(t);
  if (fatal || /com afast/.test(t)) return { nivel: "grave", fatal };
  if (/incidente|sem lesao/.test(t)) return { nivel: "incidente", fatal: false };
  return { nivel: "leve", fatal: false };
}

export function temaDoSinistro(caracteristica: string): IdTema {
  const t = dobrar(caracteristica);
  if (/eletric/.test(t)) return "eletricidade";
  if (/transito|colisao|veicul|tombamento/.test(t)) return "transito";
  if (/queda/.test(t)) return "quedas";
  if (/golpead|impacto|prens|pego entre|corte|perfur|esmag/.test(t)) return "impacto";
  return "outros";
}

/** Tema do desvio: pela categoria do checklist; perguntas de tensão/isolação em EPI/EPC contam como eletricidade. */
export function temaDoDesvio(categoria: string, pergunta: string): IdTema {
  const c = dobrar(categoria);
  if (/regras? de ouro/.test(c)) return "eletricidade";
  if (/altura/.test(c)) return "quedas";
  if (/veiculo|equipamento/.test(c)) return "transito";
  if (/epi|epc|ferramenta/.test(c)) return /tensao|isolant|eletric|aterr/.test(dobrar(pergunta)) ? "eletricidade" : "impacto";
  if (/apr|procedimento|padrinho/.test(c)) return "gestao";
  return "outros";
}

// ─── Utilitários de texto ────────────────────────────────────────────────────────

const n0 = (v: number) => v.toLocaleString("pt-BR", { maximumFractionDigits: 0 });
const n1 = (v: number) => v.toLocaleString("pt-BR", { maximumFractionDigits: 1 });
const pct = (v: number) => (v > 0 && v < 0.1 ? `${(v * 100).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%` : `${Math.round(v * 100)}%`);
const plural = (n: number, um: string, varios: string) => (n === 1 ? um : varios);
const ORDEM_SEV: Record<Severidade, number> = { critico: 0, alto: 1, medio: 2, positivo: 3, info: 4 };
const NOME_MES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

/** Os `n` itens mais frequentes, com a quantidade de cada um. */
function maisFrequentes(valores: string[], n = 3): ItemDetalhe[] {
  const m = new Map<string, number>();
  for (const v of valores) if (v) m.set(v, (m.get(v) ?? 0) + 1);
  return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, n).map(([texto, q]) => ({ texto, qtd: q.toLocaleString("pt-BR") }));
}
/** "CONTATO COM ELETRICIDADE" → "Contato com eletricidade". */
const capitalizar = (s: string) => { const t = s.trim().toLowerCase(); return t.charAt(0).toUpperCase() + t.slice(1); };

// ─── Cálculo ─────────────────────────────────────────────────────────────────────

export function calcularBird(e: EntradaBird): ResultadoBird {
  const contagem = (nivel: SinistroN["nivel"]) => e.sinistros.filter((s) => s.nivel === nivel).length;
  const grave = contagem("grave");
  const fatais = e.sinistros.filter((s) => s.fatal).length;
  const leve = contagem("leve");
  const incidente = contagem("incidente");
  const totalDesvios = e.desvios.length;
  const totalSinistros = e.sinistros.length;

  const situacao = (razao: number | null, ref: number): NivelBird["situacao"] => {
    if (razao === null) return "sem-topo";
    const r = razao / ref;
    return r >= 1 ? "acima" : r >= 0.5 ? "proxima" : "abaixo";
  };
  const razaoDe = (v: number) => (grave > 0 ? v / grave : null);

  const detalheSinistro = (nivel: SinistroN["nivel"], rotulo: string): DetalheBird => {
    const lista = e.sinistros.filter((s) => s.nivel === nivel);
    const fatal = lista.filter((s) => s.fatal).length;
    const blocos: DetalheBird["blocos"] = [];
    if (fatal) blocos.push({ rotulo: "Fatais", itens: [{ texto: "Acidentes fatais", qtd: n0(fatal) }] });
    const nat = maisFrequentes(lista.map((s) => capitalizar(s.caracteristica)));
    if (nat.length) blocos.push({ rotulo: "Natureza mais comum", itens: nat });
    const bs = maisFrequentes(lista.map((s) => s.base));
    if (bs.length) blocos.push({ rotulo: "Bases", itens: bs });
    return {
      resumo: lista.length
        ? `${n0(lista.length)} ${rotulo} · ${pct(totalSinistros ? lista.length / totalSinistros : 0)} dos sinistros`
        : `Nenhum registro de ${rotulo} no período`,
      blocos,
    };
  };
  const detalheDesvio = (): DetalheBird => {
    const graves = e.desvios.filter((d) => d.grave).length;
    const blocos: DetalheBird["blocos"] = [];
    if (totalDesvios) {
      blocos.push({ rotulo: "Gravidade", itens: [{ texto: `Gravidade alta (${pct(graves / totalDesvios)} dos desvios)`, qtd: n0(graves) }] });
      if (e.tzOcorrencias.length) blocos.push({ rotulo: "Tolerância Zero", itens: [{ texto: "Itens que não admitem falha", qtd: n0(e.tzOcorrencias.length) }] });
      blocos.push({ rotulo: "Temas com mais desvios", itens: maisFrequentes(e.desvios.map((d) => NOME_TEMA[d.tema])) });
      blocos.push({ rotulo: "Bases", itens: maisFrequentes(e.desvios.map((d) => d.base)) });
    }
    return {
      resumo: totalDesvios
        ? `${n0(totalDesvios)} desvios${e.observacoes ? ` · ${n1(totalDesvios / e.observacoes)} por checklist` : ""}`
        : "Nenhum desvio no período",
      blocos,
    };
  };

  const niveis: NivelBird[] = [
    { id: "grave", nome: "Lesão grave", descricao: "Acidente fatal ou com afastamento", valor: grave, referencia: 1, razao: grave > 0 ? 1 : null, situacao: grave > 0 ? "acima" : "sem-topo", detalhe: detalheSinistro("grave", plural(grave, "lesão grave", "lesões graves")) },
    { id: "leve", nome: "Lesão leve", descricao: "Acidente sem afastamento", valor: leve, referencia: 10, razao: razaoDe(leve), situacao: situacao(razaoDe(leve), 10), detalhe: detalheSinistro("leve", plural(leve, "lesão leve", "lesões leves")) },
    { id: "incidente", nome: "Incidente", descricao: "Ocorrência sem lesão (dano material, quase-acidente)", valor: incidente, referencia: 30, razao: razaoDe(incidente), situacao: situacao(razaoDe(incidente), 30), detalhe: detalheSinistro("incidente", plural(incidente, "incidente", "incidentes")) },
    { id: "desvio", nome: "Desvio", descricao: "Não conformidade observada em checklist", valor: totalDesvios, referencia: 600, razao: razaoDe(totalDesvios), situacao: situacao(razaoDe(totalDesvios), 600), detalhe: detalheDesvio() },
  ];

  // ── Temas (cruzamento desvio × sinistro) ──
  const ordemTemas: IdTema[] = ["eletricidade", "quedas", "transito", "impacto", "gestao", "outros"];
  const temas: TemaLinha[] = ordemTemas.map((id) => {
    const sinistros = e.sinistros.filter((s) => s.tema === id).length;
    const desvios = e.desvios.filter((d) => d.tema === id).length;
    const pctSinistros = totalSinistros ? sinistros / totalSinistros : 0;
    const pctDesvios = totalDesvios ? desvios / totalDesvios : 0;
    let leitura: TemaLinha["leitura"] = "neutro";
    if (id !== "outros" && sinistros >= 2 && pctSinistros >= 0.15) {
      leitura = pctDesvios < pctSinistros * 0.6 ? "ponto-cego" : "foco";
    } else if (sinistros === 0 && desvios > 0 && id !== "outros") {
      leitura = "preventivo";
    }
    return { id, nome: NOME_TEMA[id], sinistros, desvios, pctSinistros, pctDesvios, leitura };
  }).filter((t) => t.sinistros > 0 || t.desvios > 0);

  // ── Bases ──
  const nomesBase = [...new Set([...e.sinistros.map((s) => s.base), ...e.desvios.map((d) => d.base)].filter(Boolean))];
  const bases: BaseLinha[] = nomesBase.map((base) => {
    const sin = e.sinistros.filter((s) => s.base === base);
    const desvios = e.desvios.filter((d) => d.base === base).length;
    return {
      base,
      desvios,
      grave: sin.filter((s) => s.nivel === "grave").length,
      leve: sin.filter((s) => s.nivel === "leve").length,
      incidente: sin.filter((s) => s.nivel === "incidente").length,
      sinistros: sin.length,
      desviosPorSinistro: sin.length ? desvios / sin.length : null,
    };
  }).sort((a, b) => b.sinistros - a.sinistros || b.desvios - a.desvios);

  // ── Mês a mês ──
  const listaMeses = e.meses.length ? [...e.meses].sort((a, b) => a - b) : Array.from({ length: Math.max(e.ultimoMes, 1) }, (_, i) => i + 1);
  const mensal: MesLinha[] = listaMeses.map((mes) => ({
    mes,
    desvios: e.desvios.filter((d) => d.mes === mes).length,
    sinistros: e.sinistros.filter((s) => s.mes === mes).length,
    graves: e.sinistros.filter((s) => s.mes === mes && s.nivel === "grave").length,
  }));

  // ── KPIs ──
  const tz = e.tzOcorrencias.length;
  const desviosGraves = e.desvios.filter((d) => d.grave).length;
  const desviosPorSinistro = totalSinistros ? totalDesvios / totalSinistros : null;
  const desviosPorObservacao = e.observacoes ? totalDesvios / e.observacoes : null;

  // ── Manchete ──
  const razaoBase = niveis[3]!.razao;
  let manchete: string;
  let tom: ResultadoBird["tom"] = "ok";
  if (fatais > 0) {
    manchete = `${n0(fatais)} acidente${fatais > 1 ? "s" : ""} fatal${fatais > 1 ? "is" : ""} no período: prioridade máxima, acima de qualquer indicador.`;
    tom = "risco";
  } else if (grave > 0 && razaoBase !== null) {
    manchete = `Para cada lesão grave, ${n0(razaoBase)} desvios foram observados (referência de Bird: 600).`;
    tom = razaoBase >= 600 ? "ok" : razaoBase >= 300 ? "alerta" : "risco";
  } else if (totalSinistros === 0 && totalDesvios === 0) {
    manchete = "Sem desvios nem sinistros no período escolhido.";
  } else {
    manchete = totalSinistros === 0
      ? `Nenhum sinistro no período: ${n0(totalDesvios)} desvios observados.`
      : `Nenhuma lesão grave no período: ${n0(totalDesvios)} desvios observados e ${n0(totalSinistros)} ${plural(totalSinistros, "sinistro menor", "sinistros menores")}.`;
  }

  // ── Insights ──
  const insights: InsightBird[] = [];

  if (fatais > 0) {
    insights.push({
      id: "fatal", severidade: "critico", eixo: "Lesão grave",
      titulo: `${n0(fatais)} acidente${fatais > 1 ? "s" : ""} fatal${fatais > 1 ? "is" : ""} no período`,
      evidencias: [
        `${n0(grave)} ${plural(grave, "lesão grave", "lesões graves")} no total (fatal ou com afastamento).`,
        razaoBase !== null ? `Havia ${n0(razaoBase)} desvios observados para cada lesão grave.` : "",
      ].filter(Boolean),
      acao: "Investigação formal com análise de causa raiz, preservação das evidências e verificação do mesmo controle em todas as frentes em até 7 dias.",
    });
  } else if (grave > 0) {
    const causas = [...new Set(e.sinistros.filter((s) => s.nivel === "grave").map((s) => s.caracteristica).filter(Boolean))].slice(0, 3);
    insights.push({
      id: "grave", severidade: "alto", eixo: "Lesão grave",
      titulo: `${n0(grave)} ${plural(grave, "lesão grave", "lesões graves")} (com afastamento) no período`,
      evidencias: [
        causas.length ? `Natureza: ${causas.join("; ")}.` : "",
        razaoBase !== null ? `Cada uma pesa sobre ${n0(razaoBase)} desvios observados.` : "",
      ].filter(Boolean),
      acao: "Verificar, nas equipes envolvidas, se desvios da mesma natureza já tinham sido registrados antes e não foram tratados.",
    });
  }

  if (grave > 0 && razaoBase !== null) {
    if (razaoBase < 300) {
      insights.push({
        id: "base-estreita", severidade: "alto", eixo: "Base da pirâmide",
        titulo: "Base estreita: poucos desvios observados para cada lesão grave",
        evidencias: [
          `${n0(razaoBase)} desvios por lesão grave; a referência de Bird é 600.`,
          `${n0(totalDesvios)} desvios em ${n0(e.observacoes)} checklists (${desviosPorObservacao !== null ? n1(desviosPorObservacao) : "0"} por checklist).`,
        ],
        acao: "Ampliar a cobertura e a qualidade da observação nas equipes de maior risco. Base estreita costuma indicar risco que não está sendo visto.",
      });
    } else if (razaoBase < 600) {
      insights.push({
        id: "base-proxima", severidade: "medio", eixo: "Base da pirâmide",
        titulo: "Base próxima da referência de Bird, ainda abaixo",
        evidencias: [`${n0(razaoBase)} desvios por lesão grave; referência: 600.`],
        acao: "Manter o ritmo de observação e concentrar o ganho de cobertura nas bases e temas com mais sinistros.",
      });
    } else {
      insights.push({
        id: "base-larga", severidade: "positivo", eixo: "Base da pirâmide",
        titulo: "Base larga: o programa enxerga muitos desvios para cada lesão grave",
        evidencias: [`${n0(razaoBase)} desvios por lesão grave; referência de Bird: 600.`],
        acao: "O desafio agora é tratar os desvios (prazo e reincidência), não só encontrá-los.",
      });
    }
  } else if (grave === 0 && totalDesvios > 0) {
    insights.push({
      id: "sem-topo", severidade: "positivo", eixo: "Base da pirâmide",
      titulo: "Sem lesão grave no período",
      evidencias: [`${n0(totalDesvios)} desvios observados e nenhuma lesão grave registrada.`],
      acao: "Manter a observação: desvio encontrado e tratado é lesão evitada.",
    });
  }

  if (leve + incidente >= 3 && incidente < leve * 3) {
    insights.push({
      id: "incidentes", severidade: incidente === 0 ? "alto" : "medio", eixo: "Incidentes",
      titulo: "Poucos incidentes sem lesão registrados perto das lesões leves",
      evidencias: [
        `${n0(incidente)} ${plural(incidente, "incidente", "incidentes")} sem lesão para ${n0(leve)} ${plural(leve, "lesão leve", "lesões leves")}.`,
        "Na pirâmide de Bird o esperado são cerca de 3 incidentes sem lesão para cada lesão leve.",
      ],
      acao: "Estimular o relato de quase-acidentes e danos sem lesão: são o aprendizado mais barato e a faixa mais subnotificada.",
    });
  }

  const cegos = temas.filter((t) => t.leitura === "ponto-cego").sort((a, b) => b.sinistros - a.sinistros).slice(0, 2);
  for (const t of cegos) {
    insights.push({
      id: `cego-${t.id}`, severidade: "alto", eixo: "Cruzamento",
      titulo: `${t.nome}: muitos sinistros e poucos desvios observados`,
      evidencias: [
        `${pct(t.pctSinistros)} dos sinistros (${n0(t.sinistros)}) contra ${pct(t.pctDesvios)} dos desvios (${n0(t.desvios)}).`,
        "O risco que mais machuca está recebendo menos observação do que deveria.",
      ],
      acao: "Reforçar no checklist e nas visitas os itens ligados a este tema e priorizar as equipes que mais se expõem a ele.",
    });
  }
  const foco = temas.filter((t) => t.leitura === "foco").sort((a, b) => b.sinistros - a.sinistros)[0];
  if (foco) {
    insights.push({
      id: `foco-${foco.id}`, severidade: "medio", eixo: "Cruzamento",
      titulo: `${foco.nome}: tema com mais sinistros e também com desvios recorrentes`,
      evidencias: [`${pct(foco.pctSinistros)} dos sinistros (${n0(foco.sinistros)}) e ${pct(foco.pctDesvios)} dos desvios (${n0(foco.desvios)}).`],
      acao: "O sinal existe e a observação já o vê. Falta fechar o ciclo: tratar a causa dos desvios deste tema e acompanhar a reincidência.",
    });
  }

  const geralPorSinistro = desviosPorSinistro;
  const baseTop = bases.find((b) => b.sinistros > 0);
  if (baseTop && totalSinistros >= 5) {
    const share = baseTop.sinistros / totalSinistros;
    const fraca = geralPorSinistro !== null && baseTop.desviosPorSinistro !== null && baseTop.desviosPorSinistro < geralPorSinistro * 0.5;
    if (fraca || share >= 0.3) {
      insights.push({
        id: "base-top", severidade: fraca ? "alto" : "medio", eixo: "Base",
        titulo: `${baseTop.base} concentra ${pct(share)} dos sinistros${fraca ? " com pouca observação" : ""}`,
        evidencias: [
          `${n0(baseTop.sinistros)} sinistros (${n0(baseTop.grave)} com afastamento ou fatal) e ${n0(baseTop.desvios)} desvios.`,
          baseTop.desviosPorSinistro !== null && geralPorSinistro !== null
            ? `${n0(baseTop.desviosPorSinistro)} desvios por sinistro, contra ${n0(geralPorSinistro)} na empresa.` : "",
        ].filter(Boolean),
        acao: fraca
          ? "Aumentar a cobertura de observação nesta base, começando pelas equipes que tiveram sinistro."
          : "Plano de ação específico para a base, com acompanhamento mensal dos desvios por sinistro.",
      });
    }
  }

  const comDados = mensal.filter((m) => m.desvios > 0 || m.sinistros > 0);
  if (comDados.length >= 4) {
    const ult = comDados.slice(-3);
    const ant = comDados.slice(-6, -3);
    if (ant.length >= 2) {
      const soma = (l: MesLinha[], k: "desvios" | "sinistros") => l.reduce((t, m) => t + m[k], 0);
      const sinU = soma(ult, "sinistros"), sinA = soma(ant, "sinistros");
      const desU = soma(ult, "desvios") / ult.length, desA = soma(ant, "desvios") / ant.length;
      const rotulo = `${NOME_MES[ult[0]!.mes - 1]}–${NOME_MES[ult[ult.length - 1]!.mes - 1]}`;
      const sinMais = sinU >= sinA + 2 && sinU >= sinA * 1.25;
      const sinMenos = sinA >= sinU + 2 && sinU <= sinA * 0.75;
      const desMais = desU >= desA * 1.1;
      const desMenos = desU <= desA * 0.9;
      if (sinMais && desMenos) {
        insights.push({
          id: "tendencia", severidade: "critico", eixo: "Tendência",
          titulo: "Sinistros subindo enquanto a observação cai",
          evidencias: [`${rotulo}: ${n0(sinU)} sinistros (antes: ${n0(sinA)}); média de desvios/mês ${n0(desU)} (antes: ${n0(desA)}).`],
          acao: "Retomar a cobertura de observação nas equipes com sinistro recente antes que o risco se acumule.",
        });
      } else if (sinMenos && desMais) {
        insights.push({
          id: "tendencia", severidade: "positivo", eixo: "Tendência",
          titulo: "Mais observação e menos sinistros: a prevenção está funcionando",
          evidencias: [`${rotulo}: ${n0(sinU)} sinistros (antes: ${n0(sinA)}); média de desvios/mês ${n0(desU)} (antes: ${n0(desA)}).`],
          acao: "Registrar as práticas das equipes que mais evoluíram e replicar nas demais.",
        });
      } else if (sinMais && desMais) {
        insights.push({
          id: "tendencia", severidade: "medio", eixo: "Tendência",
          titulo: "Sinistros e desvios crescendo juntos",
          evidencias: [`${rotulo}: ${n0(sinU)} sinistros (antes: ${n0(sinA)}); média de desvios/mês ${n0(desU)} (antes: ${n0(desA)}).`],
          acao: "A observação acompanha o aumento do risco, mas ainda não o contém: priorizar o tratamento das causas.",
        });
      }
    }
  }

  if (tz > 0) {
    const porPergunta = new Map<string, number>();
    for (const p of e.tzOcorrencias) porPergunta.set(p, (porPergunta.get(p) ?? 0) + 1);
    const topo = [...porPergunta.entries()].sort((a, b) => b[1] - a[1])[0];
    insights.push({
      id: "tz", severidade: tz >= 10 ? "alto" : "medio", eixo: "Tolerância Zero",
      titulo: `${n0(tz)} ${plural(tz, "desvio de Tolerância Zero", "desvios de Tolerância Zero")} na base da pirâmide`,
      evidencias: [
        `${pct(totalDesvios ? tz / totalDesvios : 0)} dos desvios são de itens que não admitem falha.`,
        topo ? `Mais frequente: "${topo[0]}" (${n0(topo[1])}).` : "",
      ].filter(Boolean),
      acao: "Tratar cada ocorrência no mesmo dia: são os desvios com maior chance de virar lesão grave.",
    });
  }

  insights.sort((a, b) => ORDEM_SEV[a.severidade] - ORDEM_SEV[b.severidade]);

  return {
    niveis, manchete, tom, temas, bases, mensal,
    insights: insights.slice(0, 8),
    kpis: { sinistros: totalSinistros, desvios: totalDesvios, desviosGraves, tz, desviosPorSinistro, desviosPorObservacao },
  };
}
