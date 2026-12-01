/**
 * Motor de Insights de Segurança — "Rumo ao Zero".
 *
 * Lê os dados do programa (checklists, não conformidades, tolerância zero, cobertura, metas e acidentes) e aplica regras de
 * um especialista em SST para apontar ONDE está o risco, POR QUE ele importa e O QUE fazer. Tudo é calculado na hora, com os
 * dados e os filtros da tela; nada aqui é texto fixo sobre números: cada insight traz as evidências do período.
 *
 * Os limiares (ex.: 1,25x a média para "foco de risco") são parâmetros de apoio à decisão, não normas: ficam todos aqui,
 * no objeto LIMIARES, para serem ajustados com a gestão do programa.
 */

// ─── Tipos de entrada (a página normaliza os dados do banco para estes formatos) ─────────────────────────────

export interface SubN {
  id: string;
  mes: number;
  dia: number;
  semana: number;
  /** 0 = domingo … 6 = sábado */
  dow: number;
  base: string;
  gerencia: string;
  /** Chave da equipe (prefixo em maiúsculas). */
  equipe: string;
  observador: string;
  matricula: string;
}

export interface NcN {
  subId: string;
  mes: number;
  semana: number;
  dow: number;
  base: string;
  gerencia: string;
  equipe: string;
  observador: string;
  categoria: string;
  pergunta: string;
  gravidade: string;
  /** true/false = resolvida (ou não) no ato da auditoria; null = registro antigo, sem esse dado. */
  resolvido: boolean | null;
  atribuido: string | null;
}

export interface AcidenteN {
  id: string;
  /** AAAA-MM-DD */
  data: string;
  equipe: string;
  gravidade: string;
  lesao: string;
  caracteristica: string;
  descricao: string;
}

export interface MetaObsN {
  nome: string;
  base: string;
  realizado: number;
  meta: number;
  /** Realizado limitado à meta (mesma regra do BI). */
  real: number;
}

export interface EntradaInsights {
  periodo: string;
  ano: number;
  /** Meses selecionados (1-12); vazio = ano todo. */
  meses: number[];
  subs: SubN[];
  ncs: NcN[];
  /** Ocorrências de tolerância zero (subconjunto das não conformidades, pela lista oficial). */
  tzs: NcN[];
  itensConformes: number;
  itensNaoConformes: number;
  /** Itens verificados e não conformes por categoria (denominadores). */
  categoriasTot: { categoria: string; itens: number; nc: number }[];
  /** Equipes cadastradas (para medir cobertura). */
  roster: { equipe: string; base: string; gerencia: string }[];
  /** null = o registro de acidentes não pôde ser carregado. */
  acidentes: AcidenteN[] | null;
  /** null = metas indisponíveis. */
  metas: MetaObsN[] | null;
  hoje?: Date;
}

// ─── Tipos de saída ──────────────────────────────────────────────────────────────────────────────────

export type Severidade = "critico" | "alto" | "medio" | "positivo" | "info";
export type Prazo = "Imediato (até 7 dias)" | "Curto prazo (30 dias)" | "Médio prazo (90 dias)" | "Estrutural (6 a 12 meses)";

export interface Insight {
  id: string;
  severidade: Severidade;
  eixo: string;
  titulo: string;
  /** O que os dados mostram (números do período). */
  evidencias: string[];
  /** Leitura do especialista: por que isso importa para chegar ao zero. */
  leitura: string;
  /** Estratégia recomendada. */
  acoes: string[];
  prazo: Prazo;
  responsavel: string;
  /** Como saberemos que funcionou. */
  indicador: string;
  rota?: { path: string; rotulo: string };
  score: number;
}

export interface Kpi {
  rotulo: string;
  valor: string;
  detalhe: string;
  tom: "ok" | "alerta" | "risco" | "neutro";
  icone: string;
}

export interface Pilar {
  nome: string;
  score: number | null;
  tom: "ok" | "alerta" | "risco" | "neutro";
  leitura: string;
}

export interface SerieMes {
  mes: number;
  rotulo: string;
  checklists: number;
  nc: number;
  taxa: number;
  parcial: boolean;
}

export interface ParetoItem {
  categoria: string;
  nc: number;
  pct: number;
  acumulado: number;
  taxaItens: number;
}

export interface RiscoEquipe {
  equipe: string;
  base: string;
  gerencia: string;
  visitas: number;
  nc: number;
  tz: number;
  graves: number;
  taxa: number;
  score: number;
}

export interface AcaoPlano {
  prazo: Prazo;
  titulo: string;
  origem: string;
  responsavel: string;
  severidade: Severidade;
}

export interface ResultadoInsights {
  resumo: string;
  nivel: "critico" | "atencao" | "controlado" | "indefinido";
  scoreGeral: number | null;
  kpis: Kpi[];
  pilares: Pilar[];
  insights: Insight[];
  serie: SerieMes[];
  pareto: ParetoItem[];
  riscoEquipes: RiscoEquipe[];
  plano: AcaoPlano[];
  limitacoes: string[];
}

// ─── Parâmetros (ajustáveis) ─────────────────────────────────────────────────────────────────────────

export const LIMIARES = {
  /** Volume mínimo de checklists para comparar grupos (evita concluir com poucos dados). */
  minChecklistsGrupo: 30,
  /** Foco de risco: taxa de NC do grupo >= X vezes a média geral. */
  focoRisco: 1.25,
  focoRiscoCritico: 1.6,
  /** Concentração: a maior categoria passa desse percentual das NC. */
  concentracaoCategoria: 0.35,
  /** Desvios sistêmicos: as 5 perguntas mais frequentes passam desse percentual. */
  concentracaoPerguntas: 0.3,
  /** Pergunta sistêmica = aparece em pelo menos esse percentual das equipes que tiveram NC. */
  espalhamentoSistemico: 0.4,
  /** Variação da taxa de NC (últimos meses x anteriores) que vira alerta. */
  variacaoTendencia: 0.15,
  /** Índice de conformidade a partir do qual a sensibilidade da observação é questionada. */
  tetoConformidade: 0.995,
  /** Fechamento do ciclo: resolvidas no ato abaixo disso = alerta. */
  fechamentoMinimo: 0.6,
  fechamentoAtencao: 0.8,
  /** Cobertura de equipes visitadas abaixo disso = alerta. */
  coberturaMinima: 0.85,
  /** Observadores com checklists suficientes para a análise de "zero NC". */
  minChecklistsObservador: 20,
  /** Aderência às metas de observação abaixo disso = alerta. */
  aderenciaMeta: 0.8,
  /** Janela (dias) sem observação antes de um acidente para considerar "equipe sem acompanhamento". */
  janelaPreAcidenteDias: 30,
} as const;

// ─── Utilidades ──────────────────────────────────────────────────────────────────────────────────────

const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const DIAS = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];

const fmtN = (n: number, casas = 0) => n.toLocaleString("pt-BR", { maximumFractionDigits: casas, minimumFractionDigits: casas });
const fmtPct = (v: number, casas = 1) => `${fmtN(v * 100, casas)}%`;
const div = (a: number, b: number) => (b > 0 ? a / b : 0);
const soma = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const clamp = (v: number, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, v));
const eGrave = (g: string) => /alt|cr[ií]t|grav|fatal/i.test(g);

function contar<T>(rows: T[], chave: (r: T) => string): Map<string, number> {
  const m = new Map<string, number>();
  for (const r of rows) {
    const k = chave(r);
    m.set(k, (m.get(k) ?? 0) + 1);
  }
  return m;
}

function top<K>(m: Map<K, number>, n: number): [K, number][] {
  return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, n);
}

/** "PROCEDIMENTO" e "Procedimento" viram a mesma categoria; siglas ficam em maiúsculas. */
export function nomeCategoria(txt: string | null | undefined): string {
  const palavras = (txt ?? "").trim().split(/\s+/).filter(Boolean);
  if (!palavras.length) return "Sem categoria";
  return palavras
    .map((w, i) => {
      const base = w.replace(/[^\p{L}]/gu, "").toLowerCase();
      if (["apr", "epi", "epc"].includes(base)) return w.toUpperCase();
      if (i > 0 && ["de", "e", "em", "da", "do", "das", "dos"].includes(base)) return w.toLowerCase();
      return w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();
    })
    .join(" ");
}

const curto = (t: string, n = 96) => (t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t);
const lista = (itens: string[]) => (itens.length <= 1 ? itens.join("") : `${itens.slice(0, -1).join(", ")} e ${itens[itens.length - 1]}`);

// ─── Estratégias por categoria (conhecimento de especialista) ────────────────────────────────────────

interface Playbook {
  chave: RegExp;
  foco: string;
  acoes: string[];
  indicador: string;
}

const PLAYBOOKS: Playbook[] = [
  {
    chave: /regras? de ouro|seccion|aterr|tens[aã]o|energ|el[eé]tric/i,
    foco: "risco elétrico / Regras de Ouro",
    acoes: [
      "Instituir o 'portão das 5 regras': nenhuma intervenção começa sem a chamada em voz alta (seccionamento, impedimento de reenergização, constatação de ausência de tensão, aterramento temporário e proteção de partes vivas), com registro por foto ou rádio.",
      "Regra de parada obrigatória: ausência de tensão não testada ou aterramento não visível = serviço não inicia, sem exceção e sem depender de aprovação superior.",
      "Auditoria surpresa semanal de uma intervenção por coordenador, com foco nas 5 etapas e devolutiva na hora.",
      "Treinamento prático (não só sala) para quem tem não conformidade nas etapas, com avaliação de campo antes de voltar à atividade crítica.",
      "Separar erro de execução de violação deliberada, com consequência clara e justa para cada caso (cultura justa).",
    ],
    indicador: "0 ocorrência nas Regras de Ouro e 100% das intervenções auditadas com as 5 etapas cumpridas.",
  },
  {
    chave: /altura|escada|andaime|cinto|trava/i,
    foco: "trabalho em altura",
    acoes: [
      "Liberar a atividade em altura somente após o líder checar cinto, talabarte duplo, trava-quedas e ponto de ancoragem no local (checklist com foto no PWA).",
      "Inspeção pré-uso com rastreabilidade por lacre: equipamento vencido ou sem inspeção sai de circulação no mesmo dia.",
      "Plano de resgate ensaiado por equipe e kit de resgate disponível na base e no veículo (NR-35).",
      "Reciclagem prática e avaliação de campo para quem reincide, no lugar de nova aula teórica.",
      "Isolar e sinalizar a área sob a atividade (queda de objetos) e usar ferramentas amarradas.",
    ],
    indicador: "100% das atividades em altura com checklist fotográfico e 0 equipamento vencido em uso.",
  },
  {
    chave: /\bapr\b|an[aá]lise preliminar|risco/i,
    foco: "qualidade da APR",
    acoes: [
      "APR feita no local, com a equipe, antes de iniciar a tarefa — nunca preenchida de véspera ou copiada.",
      "O líder valida em campo os 3 riscos críticos específicos da tarefa (qualidade acima de quantidade de campos preenchidos).",
      "Auditar por amostragem se a APR corresponde à tarefa realizada e se as medidas de controle estão presentes no local.",
      "Manter um acervo de APRs-modelo das atividades recorrentes, revisado com as lições dos desvios do período.",
    ],
    indicador: "Percentual de APRs auditadas com riscos críticos corretamente identificados (meta acima de 95%).",
  },
  {
    chave: /epi|epc|ferramenta|prote[cç][aã]o|isola|luva|capacete/i,
    foco: "EPI, EPC e ferramentas",
    acoes: [
      "Kit nominal por colaborador, com validade e CA controlados; troca com prazo máximo de 48 horas (NC por falta de material é falha de gestão, não do colaborador).",
      "Inspeção diária pré-uso com padrão visual 'certo x errado' no PWA e bloqueio do item danificado.",
      "Regra única: sem EPI/EPC completo e íntegro, a atividade não inicia.",
      "Testes e etiquetas de ferramentas isoladas e equipamentos com periodicidade definida e rastreável.",
    ],
    indicador: "0 NC por EPI/EPC ausente ou vencido e prazo de reposição abaixo de 48 horas.",
  },
  {
    chave: /ve[ií]culo|equipamento|motorista|frota|dire[cç][aã]o|tr[aâ]nsito|colis[aã]o|velocidade/i,
    foco: "veículos e equipamentos",
    acoes: [
      "Inspeção diária de partida com bloqueio de saída quando houver item crítico (freio, pneus, cinto, sinalização).",
      "Usar a telemetria (velocidade, frenagem brusca) para conversa semanal individual e acompanhada de coaching de direção defensiva prática.",
      "Manutenção preventiva com prazo de atendimento definido e veículo reserva para não pressionar a saída com defeito.",
      "Kit de sinalização completo (cones, calços, triângulo) conferido na inspeção.",
    ],
    indicador: "0 veículo liberado com item crítico em desvio e queda contínua de eventos de telemetria.",
  },
  {
    chave: /padrinho/i,
    foco: "Padrinho de Segurança",
    acoes: [
      "Critérios claros de escolha e formação do Padrinho (mentor), com carga de trabalho compatível para que ele consiga acompanhar de fato.",
      "Plano de acompanhamento das 12 primeiras semanas do novato, com registros e avaliação de integração.",
      "O gestor da equipe revisa mensalmente o plano e reconhece Padrinhos com bons resultados.",
    ],
    indicador: "100% dos novatos com plano ativo e reavaliação mensal; queda de NC nos 90 primeiros dias.",
  },
  {
    chave: /procedimento|instru[cç][aã]o|treinamento/i,
    foco: "procedimentos e treinamento",
    acoes: [
      "Rever com quem executa os procedimentos de maior reincidência: simplificar, ilustrar e retirar o que leva a contornos.",
      "Treinamento no posto de trabalho, com demonstração e verificação de entendimento (o colaborador explica de volta).",
      "O líder acompanha a primeira execução após qualquer mudança de procedimento.",
      "Investigar o que faz a equipe contornar (pressão de prazo, falta de recurso, procedimento impraticável) e tratar a causa.",
    ],
    indicador: "Queda de 50% nas perguntas de procedimento mais frequentes em 90 dias.",
  },
  {
    chave: /estrutura|instala[cç]|predial|alojamento|organiza/i,
    foco: "estruturas e instalações",
    acoes: [
      "Plano de correção por local com responsável e prazo; priorizar o que expõe a risco de queda, choque ou incêndio.",
      "Rotina de 5S e inspeção predial mensal com foto antes e depois.",
      "Sinalização e rotas de fuga conferidas em toda inspeção.",
    ],
    indicador: "100% dos desvios estruturais com plano e prazo; reincidência por local abaixo de 10%.",
  },
];

const PLAYBOOK_GERAL: Playbook = {
  chave: /./,
  foco: "controles de risco",
  acoes: [
    "Aplicar a hierarquia de controles: eliminar ou substituir o risco antes de depender de comportamento e EPI.",
    "Transformar o desvio mais frequente em padrão visual de campo (foto 'certo x errado') e rever com a equipe no DDS.",
    "Líder acompanha presencialmente a atividade de maior risco da semana e registra a conversa.",
  ],
  indicador: "Queda da taxa de NC da categoria por 3 meses seguidos.",
};

export function playbookDaCategoria(categoria: string): Playbook {
  return PLAYBOOKS.find((p) => p.chave.test(categoria)) ?? PLAYBOOK_GERAL;
}

// ─── Estratégias estruturantes (sempre presentes no plano) ───────────────────────────────────────────

export const ESTRATEGIAS_ESTRUTURANTES: { titulo: string; descricao: string; acoes: string[]; prazo: Prazo; responsavel: string }[] = [
  {
    titulo: "Liderança visível em campo",
    descricao: "Segurança se constrói pela presença de quem decide. Gestor em campo, com conversa de qualidade, muda mais comportamento que cobrança por relatório.",
    acoes: [
      "Meta de horas em campo para gerentes e coordenadores, com agenda de visitas priorizada pelo mapa de risco deste relatório.",
      "Conversa de segurança em 4 passos (observar, reconhecer, perguntar, combinar) registrada no checklist.",
    ],
    prazo: "Curto prazo (30 dias)",
    responsavel: "Gerência e coordenação",
  },
  {
    titulo: "Observação com qualidade e calibração",
    descricao: "Observação só protege se enxergar o risco real. Índices muito próximos de 100% costumam indicar olhar condescendente ou rotina mecânica.",
    acoes: [
      "Calibrar observadores: sessão trimestral com os mesmos casos e comparação de respostas; auditoria cruzada por amostragem.",
      "Dar prioridade às atividades críticas e não rotineiras, que são onde os acidentes graves acontecem.",
    ],
    prazo: "Médio prazo (90 dias)",
    responsavel: "SESMT e coordenação",
  },
  {
    titulo: "Fechamento do ciclo com prazo (SLA)",
    descricao: "Desvio que não é tratado ensina a equipe que apontar não adianta. Fechar o ciclo é o que dá credibilidade ao programa.",
    acoes: [
      "SLA de tratativa: 24 horas para crítico/tolerância zero, 72 horas para grave e 7 dias para os demais, com escalonamento automático ao gestor.",
      "Gestão à vista semanal dos desvios abertos por equipe e coordenação.",
    ],
    prazo: "Curto prazo (30 dias)",
    responsavel: "Coordenação e SESMT",
  },
  {
    titulo: "Gestão dos riscos críticos (potencial fatal)",
    descricao: "Poucos tipos de atividade concentram os acidentes graves: energia elétrica, altura e veículos. Eles merecem controles críticos verificados, não apenas observados.",
    acoes: [
      "Para cada risco crítico, definir os 3 a 5 controles que não podem falhar e verificá-los antes do início da tarefa.",
      "Regra de parada: qualquer colaborador pode e deve parar a atividade, sem retaliação.",
    ],
    prazo: "Médio prazo (90 dias)",
    responsavel: "SESMT e gerências",
  },
  {
    titulo: "Aprender com quase-acidentes",
    descricao: "Para cada acidente grave existem muitos eventos sem lesão que avisam antes. Quem registra e investiga o quase-acidente evita o acidente.",
    acoes: [
      "Canal simples de registro de quase-acidentes (pelo PWA) e análise de causa em até 5 dias, com alerta de lição aprendida em 48 horas.",
      "Reunião mensal de aprendizado por gerência: 1 caso, 1 causa, 1 mudança.",
    ],
    prazo: "Estrutural (6 a 12 meses)",
    responsavel: "SESMT",
  },
  {
    titulo: "Cultura justa e reconhecimento",
    descricao: "Quem teme punição esconde o desvio. Distinguir erro, descuido e violação, e reconhecer o bom desempenho, mantém a informação fluindo.",
    acoes: [
      "Critérios públicos para tratar erro humano (aprender), comportamento de risco (orientar) e violação deliberada (consequência).",
      "Reconhecimento mensal das equipes com melhor ICIT e maior melhora, com compartilhamento da prática.",
    ],
    prazo: "Estrutural (6 a 12 meses)",
    responsavel: "Diretoria e RH",
  },
];

// ─── Motor ───────────────────────────────────────────────────────────────────────────────────────────

const PESO_SEV: Record<Severidade, number> = { critico: 1000, alto: 700, medio: 400, positivo: 100, info: 50 };
/** Pontuação de ordenação: o peso da severidade domina; o bônus (volume, reincidência…) só desempata dentro da faixa. */
const sc = (sev: Severidade, bonus = 0) => PESO_SEV[sev] + Math.max(0, Math.min(bonus, 250));

export function gerarInsights(e: EntradaInsights): ResultadoInsights {
  const hoje = e.hoje ?? new Date();
  const L = LIMIARES;
  const insights: Insight[] = [];
  const limitacoes: string[] = [];

  const C = e.subs.length;
  const N = e.ncs.length;
  const TZ = e.tzs.length;
  const itensTot = e.itensConformes + e.itensNaoConformes;
  const indiceConf = div(e.itensConformes, itensTot);
  const taxaGeral = div(N, C) * 100; // NC por 100 checklists
  const subsComNc = new Set(e.ncs.map((n) => n.subId));
  const icit = C ? 1 - subsComNc.size / C : 0;

  // ── Séries e agrupamentos ────────────────────────────────────────────────────────────────────────
  const subsPorMes = contar(e.subs, (s) => String(s.mes));
  const ncPorMes = contar(e.ncs, (n) => String(n.mes));
  const mesesOrdenados = [...new Set(e.subs.map((s) => s.mes))].sort((a, b) => a - b);
  const mesAtual = hoje.getMonth() + 1;
  const serie: SerieMes[] = mesesOrdenados.map((m) => {
    const checklists = subsPorMes.get(String(m)) ?? 0;
    const nc = ncPorMes.get(String(m)) ?? 0;
    return {
      mes: m,
      rotulo: MESES[m - 1] ?? String(m),
      checklists,
      nc,
      taxa: div(nc, checklists) * 100,
      // o mês corrente ainda em andamento (antes do dia 20) não deve entrar nas comparações
      parcial: e.ano === hoje.getFullYear() && m === mesAtual && hoje.getDate() < 20,
    };
  });

  // Pareto por categoria
  const totCat = new Map(e.categoriasTot.map((c) => [nomeCategoria(c.categoria), c]));
  const ncPorCat = contar(e.ncs, (n) => nomeCategoria(n.categoria));
  let acum = 0;
  const pareto: ParetoItem[] = top(ncPorCat, 50).map(([categoria, nc]) => {
    acum += nc;
    const itens = totCat.get(categoria)?.itens ?? 0;
    return { categoria, nc, pct: div(nc, N), acumulado: div(acum, N), taxaItens: div(nc, itens) };
  });

  // Risco por equipe
  const visitasEq = contar(e.subs, (s) => s.equipe);
  const ncEq = contar(e.ncs, (n) => n.equipe);
  const tzEq = contar(e.tzs, (n) => n.equipe);
  const gravesEq = contar(e.ncs.filter((n) => eGrave(n.gravidade)), (n) => n.equipe);
  const infoEq = new Map<string, { base: string; gerencia: string }>();
  for (const s of e.subs) if (s.equipe && !infoEq.has(s.equipe)) infoEq.set(s.equipe, { base: s.base, gerencia: s.gerencia });
  const equipesRisco: RiscoEquipe[] = [...visitasEq.entries()]
    .filter(([eq]) => eq)
    .map(([eq, visitas]) => {
      const nc = ncEq.get(eq) ?? 0;
      const tz = tzEq.get(eq) ?? 0;
      const graves = gravesEq.get(eq) ?? 0;
      return {
        equipe: eq,
        base: infoEq.get(eq)?.base ?? "",
        gerencia: infoEq.get(eq)?.gerencia ?? "",
        visitas, nc, tz, graves,
        taxa: div(nc, visitas) * 100,
        score: div(nc + 3 * tz + 2 * graves, visitas) * 100,
      };
    });
  const riscoEquipes = equipesRisco
    .filter((r) => r.visitas >= 5 && (r.nc > 0 || r.tz > 0))
    .sort((a, b) => b.score - a.score || b.nc - a.nc)
    .slice(0, 12);

  // ── 1. Tolerância Zero ───────────────────────────────────────────────────────────────────────────
  if (TZ > 0) {
    const porCat = top(contar(e.tzs, (n) => nomeCategoria(n.categoria)), 3);
    const porEq = top(tzEq, 4);
    const reinc = [...tzEq.values()].filter((v) => v >= 2).length;
    const tzMil = div(TZ, C) * 1000;
    const catPrincipal = porCat[0]?.[0] ?? "";
    const pb = playbookDaCategoria(catPrincipal);
    insights.push({
      id: "tz",
      severidade: "critico",
      eixo: "Tolerância Zero",
      titulo: `${fmtN(TZ)} ocorrência${TZ > 1 ? "s" : ""} de Tolerância Zero no período`,
      evidencias: [
        `${fmtN(TZ)} ocorrências em ${fmtN(C)} checklists (${fmtN(tzMil, 1)} por mil checklists), ${fmtPct(div(TZ, N))} de todas as não conformidades.`,
        `Mais frequentes: ${lista(porCat.map(([c, n]) => `${c} (${n})`))}.`,
        `Equipes com mais ocorrências: ${lista(porEq.map(([q, n]) => `${q} (${n})`))}.`,
        reinc > 0 ? `${reinc} equipe${reinc > 1 ? "s" : ""} com 2 ou mais ocorrências (reincidência).` : "Nenhuma equipe reincidente no período.",
      ],
      leitura:
        "Tolerância Zero é o conjunto de comportamentos que, quando falham, aproximam a atividade de um evento grave. Cada ocorrência deve ser tratada como um quase-acidente em potencial: o que importa não é só quantas, mas se a equipe parou, corrigiu e aprendeu. Reincidência na mesma equipe indica que o controle falha por causa do sistema (liderança, recurso, método), não apenas de uma pessoa.",
      acoes: [
        "Tratativa imediata: contato do coordenador com a equipe em até 24 horas, parada da atividade se o risco persistir e registro da causa raiz (5 porquês).",
        ...porCat.slice(0, 2).map(([c]) => `Para ${c}: ${playbookDaCategoria(c).acoes[0] ?? ""}`),
        "Equipes reincidentes entram em acompanhamento semanal pela gerência, com plano de ação escrito e verificação presencial.",
        "Compartilhar cada ocorrência com as demais equipes em até 48 horas (alerta de lição aprendida), sem identificar pessoas.",
      ],
      prazo: "Imediato (até 7 dias)",
      responsavel: "Coordenação, gerência e SESMT",
      indicador: "Zero ocorrência nova de Tolerância Zero e 100% das ocorrências tratadas em até 24 horas.",
      rota: { path: "/tolerancia-zero", rotulo: "Abrir Tolerância Zero" },
      score: sc("critico", TZ * 5 + reinc * 20),
    });
  } else if (C > 0) {
    insights.push({
      id: "tz-zero",
      severidade: "positivo",
      eixo: "Tolerância Zero",
      titulo: "Nenhuma ocorrência de Tolerância Zero no período",
      evidencias: [`0 ocorrências em ${fmtN(C)} checklists.`],
      leitura:
        "Resultado desejado, mas só é confiável se a observação for sensível: validar com auditoria cruzada nas atividades críticas (elétrica, altura e veículos) antes de concluir que o risco está sob controle.",
      acoes: ["Manter a auditoria surpresa nas atividades críticas e reconhecer as equipes que sustentam o resultado."],
      prazo: "Curto prazo (30 dias)",
      responsavel: "Coordenação",
      indicador: "Manter zero ocorrência com auditorias cruzadas confirmando o resultado.",
      score: sc("positivo"),
    });
  }

  // ── 2. Concentração por categoria (Pareto) ───────────────────────────────────────────────────────
  if (N >= 20 && pareto.length) {
    const p1 = pareto[0]!;
    let k = 0;
    while (k < pareto.length && (pareto[k]?.acumulado ?? 0) < 0.8) k++;
    const k80 = Math.min(k + 1, pareto.length);
    const top3 = pareto.slice(0, 3);
    const pb = playbookDaCategoria(p1.categoria);
    const concentrado = p1.pct >= L.concentracaoCategoria;
    insights.push({
      id: "pareto",
      severidade: concentrado ? "alto" : "medio",
      eixo: "Concentração de desvios",
      titulo: concentrado
        ? `${p1.categoria} concentra ${fmtPct(p1.pct, 0)} das não conformidades`
        : `${k80} de ${pareto.length} categorias respondem por 80% das não conformidades`,
      evidencias: [
        `Principais categorias: ${lista(top3.map((c) => `${c.categoria} (${fmtN(c.nc)}; ${fmtPct(c.pct, 0)})`))}.`,
        `${k80} categoria${k80 > 1 ? "s" : ""} somam 80% dos desvios (princípio de Pareto).`,
        p1.taxaItens > 0 ? `Em ${p1.categoria}, ${fmtN(p1.taxaItens * 100, 2)}% dos itens verificados estão não conformes.` : "",
      ].filter(Boolean),
      leitura:
        "Desvios não se distribuem por igual: poucas categorias geram a maior parte do risco. Isso é uma boa notícia para a gestão, pois permite concentrar energia onde o retorno é maior, em vez de campanhas genéricas que diluem o esforço.",
      acoes: [`Foco em ${pb.foco}: ${pb.acoes[0] ?? ""}`, ...pb.acoes.slice(1, 3), "Campanha dirigida de 30 dias na categoria líder, com meta de redução e acompanhamento semanal no relatório Indicadores por Categoria."],
      prazo: "Curto prazo (30 dias)",
      responsavel: "SESMT e coordenações",
      indicador: pb.indicador,
      rota: { path: "/indicadores-categoria", rotulo: "Abrir Indicadores por Categoria" },
      score: sc(concentrado ? "alto" : "medio", p1.pct * 100),
    });
  }

  // ── 3. Desvios sistêmicos (perguntas recorrentes) ────────────────────────────────────────────────
  if (N >= 20) {
    const porPergunta = contar(e.ncs, (n) => n.pergunta);
    const topP = top(porPergunta, 5);
    const share5 = div(soma(topP.map(([, n]) => n)), N);
    const equipesComNc = new Set(e.ncs.map((n) => n.equipe).filter(Boolean)).size;
    const linhas = topP.slice(0, 3).map(([p, n]) => {
      const eqs = new Set(e.ncs.filter((x) => x.pergunta === p).map((x) => x.equipe).filter(Boolean)).size;
      return { p, n, eqs, esp: div(eqs, equipesComNc) };
    });
    const sistemicas = linhas.filter((l) => l.esp >= L.espalhamentoSistemico);
    if (share5 >= L.concentracaoPerguntas || sistemicas.length) {
      insights.push({
        id: "perguntas",
        severidade: sistemicas.length ? "alto" : "medio",
        eixo: "Desvios sistêmicos",
        titulo: sistemicas.length
          ? "Os mesmos desvios se repetem em muitas equipes: o problema é do sistema, não só de pessoas"
          : `Cinco perguntas concentram ${fmtPct(share5, 0)} das não conformidades`,
        evidencias: [
          ...linhas.map((l) => `“${curto(l.p)}” — ${fmtN(l.n)} NC em ${fmtN(l.eqs)} equipes (${fmtPct(l.esp, 0)} das equipes com desvio).`),
          `As 5 perguntas mais frequentes somam ${fmtPct(share5, 0)} de todas as NC.`,
        ],
        leitura:
          "Quando o mesmo desvio aparece em muitas equipes, culpar o indivíduo não resolve: a causa está no método (procedimento difícil de cumprir), no recurso (falta de material), no treinamento ou na pressão de produção. Quando fica restrito a poucas equipes, o foco é liderança local e comportamento.",
        acoes: [
          "Para cada pergunta sistêmica, fazer uma análise de causa raiz com 3 equipes diferentes (5 porquês) e registrar a causa comum.",
          "Corrigir a causa no nível do sistema: rever o procedimento, garantir o recurso ou reforçar a competência, em vez de repetir orientação.",
          "Transformar a pergunta mais frequente em padrão visual de campo (foto 'certo x errado') e revisar no DDS por 4 semanas.",
          "Medir mensalmente a queda das 5 perguntas líderes como indicador do plano.",
        ],
        prazo: "Curto prazo (30 dias)",
        responsavel: "SESMT com coordenações",
        indicador: "Redução de 50% nas 5 perguntas líderes em 90 dias.",
        rota: { path: "/indice-conformidade", rotulo: "Abrir Índice de Inconformidades" },
        score: sc(sistemicas.length ? "alto" : "medio", share5 * 100),
      });
    }
  }

  // ── 4. Focos de risco por base e gerência ────────────────────────────────────────────────────────
  for (const dim of [
    { chave: "base" as const, nome: "Base", plural: "bases" },
    { chave: "gerencia" as const, nome: "Gerência", plural: "gerências" },
  ]) {
    const vis = contar(e.subs, (s) => s[dim.chave]);
    const nc = contar(e.ncs, (n) => n[dim.chave]);
    const grupos = [...vis.entries()]
      .filter(([k, v]) => k && v >= L.minChecklistsGrupo)
      .map(([k, v]) => ({ k, v, nc: nc.get(k) ?? 0, taxa: div(nc.get(k) ?? 0, v) * 100 }))
      .sort((a, b) => b.taxa - a.taxa);
    if (grupos.length < 2 || taxaGeral <= 0) continue;
    const focos = grupos.filter((g) => g.taxa >= taxaGeral * L.focoRisco && g.nc >= 5);
    if (!focos.length) continue;
    const melhor = grupos[grupos.length - 1]!;
    const critico = focos.some((g) => g.taxa >= taxaGeral * L.focoRiscoCritico);
    insights.push({
      id: `foco-${dim.chave}`,
      severidade: critico ? "alto" : "medio",
      eixo: "Focos de risco",
      titulo: `${focos.length > 1 ? dim.plural.charAt(0).toUpperCase() + dim.plural.slice(1) : dim.nome} com taxa de desvios acima da média: ${lista(focos.slice(0, 3).map((f) => f.k))}`,
      evidencias: [
        ...focos.slice(0, 3).map((f) => `${f.k}: ${fmtN(f.taxa, 1)} NC por 100 checklists (${fmtN(f.taxa / taxaGeral, 1)}x a média de ${fmtN(taxaGeral, 1)}), ${fmtN(f.nc)} NC em ${fmtN(f.v)} checklists.`),
        `Melhor desempenho: ${melhor.k} com ${fmtN(melhor.taxa, 1)} por 100 checklists — referência interna para benchmarking.`,
      ],
      leitura:
        "Comparar grupos pela taxa (e não pelo volume absoluto) mostra onde o risco por atividade é maior. A diferença entre grupos da mesma empresa, com as mesmas regras, indica diferença de liderança, mix de atividades ou disciplina de execução — e a melhor prática já existe dentro de casa.",
      acoes: [
        `Reunião de diagnóstico com a liderança de ${focos[0]!.k}: separar o que é mix de atividade, recurso, liderança e comportamento.`,
        `Intercâmbio de práticas: levar a liderança de ${melhor.k} para uma visita técnica e replicar a rotina que funciona.`,
        "Plano de ação com meta de redução de 30% da taxa em 90 dias e revisão quinzenal pelo gerente.",
      ],
      prazo: "Curto prazo (30 dias)",
      responsavel: dim.chave === "base" ? "Gerência da base" : "Gerente da área",
      indicador: `Taxa de NC por 100 checklists abaixo de ${fmtN(taxaGeral, 1)} (média geral) nos focos em 90 dias.`,
      rota: { path: "/mapa-calor-base", rotulo: "Abrir Mapa de Calor por Base" },
      score: sc(critico ? "alto" : "medio", focos[0]!.taxa),
    });
  }

  // ── 5. Equipes de maior risco e reincidência ─────────────────────────────────────────────────────
  if (riscoEquipes.length >= 3) {
    const totalEq = equipesRisco.length;
    const nTop = Math.max(1, Math.ceil(totalEq * 0.1));
    const maisNc = [...equipesRisco].sort((a, b) => b.nc - a.nc).slice(0, nTop);
    const share = div(soma(maisNc.map((x) => x.nc)), N);
    // reincidência: equipes com NC em 3 ou mais meses diferentes
    const mesesPorEq = new Map<string, Set<number>>();
    for (const n of e.ncs) {
      if (!n.equipe) continue;
      const s = mesesPorEq.get(n.equipe) ?? new Set<number>();
      s.add(n.mes);
      mesesPorEq.set(n.equipe, s);
    }
    const reincidentes = [...mesesPorEq.entries()].filter(([, s]) => s.size >= 3);
    const concentrado = share >= 0.35;
    insights.push({
      id: "equipes-risco",
      severidade: concentrado ? "alto" : "medio",
      eixo: "Equipes de maior risco",
      titulo: concentrado
        ? `${nTop} equipe${nTop > 1 ? "s" : ""} (10% do total) concentram ${fmtPct(share, 0)} das não conformidades`
        : `Mapa de risco: ${riscoEquipes.length} equipes com maior pontuação de desvio`,
      evidencias: [
        `Maior risco (pontuação = NC + 3x Tolerância Zero + 2x NC graves, por checklist): ${lista(riscoEquipes.slice(0, 4).map((r) => `${r.equipe} (${fmtN(r.nc)} NC em ${fmtN(r.visitas)} visitas${r.tz ? `, ${r.tz} TZ` : ""})`))}.`,
        reincidentes.length ? `${fmtN(reincidentes.length)} equipe${reincidentes.length > 1 ? "s" : ""} com desvios em 3 ou mais meses diferentes (reincidência crônica).` : "Sem equipe com desvios em 3 ou mais meses diferentes.",
        `${fmtN(totalEq)} equipes visitadas no período.`,
      ],
      leitura:
        "O risco não é uniforme entre equipes. Um pequeno grupo costuma responder por boa parte dos desvios e é nele que o acidente tende a acontecer. Concentrar liderança, treinamento e fiscalização nesse grupo é a forma mais eficiente de reduzir risco com a mesma estrutura.",
      acoes: [
        "Plano individual para as equipes do topo do mapa: coordenador em campo toda semana, DDS focado nos desvios da equipe e acompanhamento da causa raiz.",
        "Para reincidência crônica, trocar a abordagem: avaliar composição da equipe, liderança direta, carga e recursos, em vez de repetir orientações.",
        "Reconhecer e divulgar as equipes com melhora de 3 meses seguidos, para criar referência positiva.",
      ],
      prazo: "Imediato (até 7 dias)",
      responsavel: "Coordenação e gerência",
      indicador: "Redução da pontuação de risco das 10 equipes do topo em 60 dias e nenhuma equipe nova com reincidência.",
      rota: { path: "/relatorio-equipes", rotulo: "Abrir Relatório de Equipes" },
      score: sc(concentrado ? "alto" : "medio", share * 100 + reincidentes.length * 3),
    });
  }

  // ── 6. Tendência ─────────────────────────────────────────────────────────────────────────────────
  const completos = serie.filter((s) => !s.parcial && s.checklists >= L.minChecklistsGrupo);
  if (completos.length >= 2) {
    const n = completos.length >= 6 ? 3 : 1;
    const atual = completos.slice(-n);
    const anterior = completos.slice(-2 * n, -n);
    if (anterior.length === n) {
      const tA = div(soma(atual.map((s) => s.nc)), soma(atual.map((s) => s.checklists))) * 100;
      const tB = div(soma(anterior.map((s) => s.nc)), soma(anterior.map((s) => s.checklists))) * 100;
      const variacao = tB > 0 ? (tA - tB) / tB : 0;
      const janela = n === 3 ? "últimos 3 meses" : `${atual[0]!.rotulo}/${e.ano}`;
      const base = n === 3 ? "3 meses anteriores" : `${anterior[0]!.rotulo}/${e.ano}`;
      if (variacao >= L.variacaoTendencia) {
        insights.push({
          id: "tendencia-alta",
          severidade: variacao >= 0.3 ? "critico" : "alto",
          eixo: "Tendência",
          titulo: `Os desvios estão aumentando: +${fmtPct(variacao, 0)} na taxa de NC`,
          evidencias: [
            `Taxa de NC nos ${janela}: ${fmtN(tA, 1)} por 100 checklists, contra ${fmtN(tB, 1)} nos ${base}.`,
            `Maior taxa mensal: ${[...completos].sort((a, b) => b.taxa - a.taxa)[0]!.rotulo} (${fmtN([...completos].sort((a, b) => b.taxa - a.taxa)[0]!.taxa, 1)}).`,
          ],
          leitura:
            "Tendência de alta é o sinal mais valioso de um programa de segurança, porque aparece antes do acidente. Aumento de desvios pode vir de mais risco (nova frente, mais pressão, rotatividade) ou de melhor observação; é preciso separar os dois antes de agir.",
          acoes: [
            "Reunir gerentes e coordenadores para identificar o que mudou nos últimos 90 dias (frentes, contratações, prazos, sazonalidade, equipamentos).",
            "Verificar se a alta está concentrada em poucas bases, equipes ou categorias (ver os demais insights) antes de uma ação geral.",
            "Reforçar liderança em campo nas frentes onde a alta é maior, com meta de reverter a tendência em 60 dias.",
          ],
          prazo: "Imediato (até 7 dias)",
          responsavel: "Gerências e SESMT",
          indicador: "Taxa de NC por 100 checklists de volta ao patamar anterior em 60 dias.",
          rota: { path: "/acompanhamento-mensal", rotulo: "Abrir Acompanhamento Mensal" },
          score: sc(variacao >= 0.3 ? "critico" : "alto", variacao * 100),
        });
      } else if (variacao <= -L.variacaoTendencia) {
        insights.push({
          id: "tendencia-queda",
          severidade: "positivo",
          eixo: "Tendência",
          titulo: `Os desvios estão caindo: ${fmtPct(variacao, 0)} na taxa de NC`,
          evidencias: [`Taxa de NC nos ${janela}: ${fmtN(tA, 1)} por 100 checklists, contra ${fmtN(tB, 1)} nos ${base}.`],
          leitura:
            "A queda é positiva se vier de mais segurança e não de menos sensibilidade da observação. Confirme com auditoria cruzada antes de comemorar e registre o que funcionou para sustentar.",
          acoes: ["Documentar as práticas que mais contribuíram e padronizá-las.", "Validar com auditoria cruzada que a queda não é efeito de observação mais branda."],
          prazo: "Curto prazo (30 dias)",
          responsavel: "SESMT",
          indicador: "Manutenção da queda por mais 3 meses com auditoria cruzada confirmando.",
          score: sc("positivo", Math.abs(variacao) * 50),
        });
      }
    }
  }

  // ── 7. Padrões de calendário: semana do mês e dia da semana ──────────────────────────────────────
  if (C >= 200 && taxaGeral > 0) {
    const porSemana = [1, 2, 3, 4].map((s) => {
      const v = e.subs.filter((x) => x.semana === s).length;
      const nc = e.ncs.filter((x) => x.semana === s).length;
      return { s, v, nc, taxa: div(nc, v) * 100 };
    }).filter((x) => x.v >= L.minChecklistsGrupo);
    const pior = [...porSemana].sort((a, b) => b.taxa - a.taxa)[0];
    if (pior && pior.taxa >= taxaGeral * 1.3) {
      insights.push({
        id: "semana-mes",
        severidade: "medio",
        eixo: "Padrões de calendário",
        titulo: `A ${pior.s}ª semana do mês concentra mais desvios (${fmtN(pior.taxa / taxaGeral, 1)}x a média)`,
        evidencias: [
          porSemana.map((x) => `${x.s}ª semana: ${fmtN(x.taxa, 1)} NC por 100 checklists`).join(" · "),
        ],
        leitura:
          "Picos em semanas específicas costumam refletir ritmo de produção: fechamento de metas, cortes e religações em lote ou acúmulo de ordens. O desvio sobe quando a pressão sobe — o que é um sinal de risco organizacional, não individual.",
        acoes: [
          `Reforçar a liderança em campo e o DDS na ${pior.s}ª semana, com ritual extra de 'parada para verificar' antes das atividades de maior risco.`,
          "Redistribuir cargas de trabalho ao longo do mês quando possível, para evitar picos que comprometam a execução segura.",
        ],
        prazo: "Médio prazo (90 dias)",
        responsavel: "Gerência operacional",
        indicador: `Taxa da ${pior.s}ª semana igual à média do mês em 90 dias.`,
        rota: { path: "/acompanhamento-semanal", rotulo: "Abrir Acompanhamento Semanal" },
        score: sc("medio", (pior.taxa / taxaGeral) * 10),
      });
    }
    const porDia = [0, 1, 2, 3, 4, 5, 6].map((d) => {
      const v = e.subs.filter((x) => x.dow === d).length;
      const nc = e.ncs.filter((x) => x.dow === d).length;
      return { d, v, nc, taxa: div(nc, v) * 100 };
    }).filter((x) => x.v >= L.minChecklistsGrupo);
    const piorDia = [...porDia].sort((a, b) => b.taxa - a.taxa)[0];
    if (piorDia && piorDia.taxa >= taxaGeral * 1.35) {
      insights.push({
        id: "dia-semana",
        severidade: "medio",
        eixo: "Padrões de calendário",
        titulo: `${DIAS[piorDia.d]!.charAt(0).toUpperCase() + DIAS[piorDia.d]!.slice(1)} concentra mais desvios (${fmtN(piorDia.taxa / taxaGeral, 1)}x a média)`,
        evidencias: [porDia.map((x) => `${DIAS[x.d]}: ${fmtN(x.taxa, 1)}`).join(" · ") + " (NC por 100 checklists)."],
        leitura:
          "Dias da semana com mais desvio podem indicar fadiga acumulada, retomada pós-descanso ou concentração de atividades críticas. Vale entender o que acontece naquele dia antes de generalizar.",
        acoes: [
          `Programar o DDS reforçado e a presença do coordenador ${piorDia.d === 0 || piorDia.d === 6 ? "no" : "na"} ${DIAS[piorDia.d]}, com foco nas atividades de maior risco.`,
          "Verificar a escala e o planejamento do dia: atividades críticas concentradas, deslocamentos longos ou início apressado.",
        ],
        prazo: "Médio prazo (90 dias)",
        responsavel: "Coordenação",
        indicador: `Taxa de ${DIAS[piorDia.d]} alinhada à média semanal em 90 dias.`,
        score: sc("medio", (piorDia.taxa / taxaGeral) * 8),
      });
    }
  }

  // ── 8. Fechamento do ciclo (resolução no ato) ────────────────────────────────────────────────────
  const comDado = e.ncs.filter((n) => n.resolvido !== null);
  if (comDado.length >= 30) {
    const resolvidas = comDado.filter((n) => n.resolvido === true).length;
    const taxaRes = div(resolvidas, comDado.length);
    const gravesAbertas = comDado.filter((n) => eGrave(n.gravidade) && n.resolvido === false).length;
    const catAberta = top(contar(comDado.filter((n) => n.resolvido === false), (n) => nomeCategoria(n.categoria)), 3);
    if (taxaRes < L.fechamentoAtencao) {
      const critico = taxaRes < L.fechamentoMinimo || div(gravesAbertas, N) > 0.15;
      insights.push({
        id: "fechamento",
        severidade: critico ? "alto" : "medio",
        eixo: "Fechamento do ciclo",
        titulo: `Só ${fmtPct(taxaRes, 0)} das não conformidades foram resolvidas no ato`,
        evidencias: [
          `${fmtN(resolvidas)} de ${fmtN(comDado.length)} NC resolvidas durante a própria auditoria; ${fmtN(comDado.length - resolvidas)} seguiram abertas.`,
          gravesAbertas > 0 ? `${fmtN(gravesAbertas)} NC de gravidade alta seguiram sem resolução no ato.` : "",
          catAberta.length ? `Categorias com mais itens abertos: ${lista(catAberta.map(([c, n]) => `${c} (${n})`))}.` : "",
        ].filter(Boolean),
        leitura:
          "Apontar o desvio é metade do trabalho: se ele não é corrigido, a equipe aprende que o programa é burocracia e a observação perde credibilidade. Fechar o ciclo com prazo, responsável e evidência é o que transforma observação em prevenção.",
        acoes: [
          "Instituir SLA de tratativa: 24 horas para crítico e tolerância zero, 72 horas para grave e 7 dias para os demais, com escalonamento automático ao gestor.",
          "Gestão à vista semanal dos desvios abertos por equipe e coordenação, discutida na reunião de resultados.",
          "Exigir evidência (foto) da correção e fazer a validação no relatório de Validação do painel.",
          gravesAbertas > 0 ? "Tratar primeiro as NC graves abertas: mutirão de fechamento em até 7 dias." : "",
        ].filter(Boolean),
        prazo: "Imediato (até 7 dias)",
        responsavel: "Coordenação e SESMT",
        indicador: "Mais de 90% das NC fechadas dentro do SLA e 0 NC grave aberta há mais de 72 horas.",
        rota: { path: "/matriz-responsabilidade", rotulo: "Abrir Matriz de Responsabilidade" },
        score: sc(critico ? "alto" : "medio", (1 - taxaRes) * 50 + gravesAbertas),
      });
    }
  }

  // ── 9. Sensibilidade da observação ───────────────────────────────────────────────────────────────
  if (C >= 100 && itensTot > 0) {
    const vis = contar(e.subs, (s) => s.matricula || s.observador);
    const ncObs = contar(e.ncs, (n) => n.observador);
    const nomePorMat = new Map(e.subs.map((s) => [s.matricula || s.observador, s.observador]));
    const aptos = [...vis.entries()].filter(([, v]) => v >= L.minChecklistsObservador);
    const zero = aptos.filter(([m]) => (ncObs.get(nomePorMat.get(m) ?? m) ?? 0) === 0);
    const chk0 = soma(zero.map(([, v]) => v));
    const tetoAtingido = indiceConf >= L.tetoConformidade;
    if (tetoAtingido || (aptos.length >= 5 && div(zero.length, aptos.length) >= 0.25)) {
      insights.push({
        id: "sensibilidade",
        severidade: tetoAtingido ? "alto" : "medio",
        eixo: "Qualidade da observação",
        titulo: tetoAtingido
          ? `Índice de conformidade de ${fmtPct(indiceConf, 2)}: a observação pode não estar enxergando todo o risco`
          : `${zero.length} observadores não registraram nenhuma não conformidade`,
        evidencias: [
          `Índice de conformidade dos itens verificados: ${fmtPct(indiceConf, 2)} (${fmtN(e.itensNaoConformes)} NC em ${fmtN(itensTot)} itens).`,
          aptos.length ? `${fmtN(zero.length)} de ${fmtN(aptos.length)} observadores com ${L.minChecklistsObservador}+ checklists registraram 0 NC (${fmtN(chk0)} checklists).` : "",
          `ICIT (checklists sem nenhuma NC): ${fmtPct(icit, 1)}.`,
        ].filter(Boolean),
        leitura:
          "Em segurança, 'tudo conforme' quase nunca é a realidade: um índice muito perto de 100% costuma indicar observação rotineira, condescendente ou focada em itens fáceis (efeito teto), e não ausência de risco. Programas de observação maduros registram mais desvios porque olham as atividades críticas e não rotineiras. Se a observação não discrimina, o programa perde o poder de prever o acidente.",
        acoes: [
          "Calibração trimestral de observadores: os mesmos casos reais para todos e comparação das respostas, com devolutiva individual.",
          "Auditoria cruzada por amostragem: um observador de outra base refaz uma parcela dos checklists e compara com o resultado original.",
          "Direcionar a observação para atividades críticas e não rotineiras (elétrica, altura, veículos), onde o risco é maior, em vez de visitas de rotina.",
          "Revisar perguntas que quase nunca têm desvio: se nunca apontam problema, podem estar mal formuladas ou desatualizadas.",
        ],
        prazo: "Médio prazo (90 dias)",
        responsavel: "SESMT",
        indicador: "Parcela de checklists com ao menos 1 NC aumentando de forma consistente e auditoria cruzada com divergência abaixo de 10%.",
        rota: { path: "/observadores", rotulo: "Abrir Observadores" },
        score: sc(tetoAtingido ? "alto" : "medio", (tetoAtingido ? 40 : 0) + zero.length),
      });
    }
  }

  // ── 10. Cobertura de equipes ─────────────────────────────────────────────────────────────────────
  if (e.roster.length >= 5) {
    const visitadas = new Set(e.subs.map((s) => s.equipe).filter(Boolean));
    const semVisita = e.roster.filter((r) => !visitadas.has(r.equipe));
    const cobertura = 1 - div(semVisita.length, e.roster.length);
    if (cobertura < L.coberturaMinima) {
      const porBase = top(contar(semVisita, (r) => r.base || "Sem base"), 3);
      insights.push({
        id: "cobertura",
        severidade: cobertura < 0.6 ? "alto" : "medio",
        eixo: "Cobertura de campo",
        titulo: `${fmtN(semVisita.length)} equipes (${fmtPct(1 - cobertura, 0)}) sem nenhuma observação no período`,
        evidencias: [
          `Cobertura de equipes: ${fmtPct(cobertura, 0)} (${fmtN(e.roster.length - semVisita.length)} de ${fmtN(e.roster.length)} equipes cadastradas).`,
          porBase.length ? `Bases com mais equipes sem visita: ${lista(porBase.map(([b, n]) => `${b} (${n})`))}.` : "",
          `Exemplos: ${lista(semVisita.slice(0, 5).map((r) => r.equipe))}.`,
        ].filter(Boolean),
        leitura:
          "Equipe que não é observada é equipe sem feedback: o risco ali é desconhecido, e o acidente costuma acontecer justamente onde não se olha. Cobertura é um indicador antecedente: se cai, o risco invisível cresce.",
        acoes: [
          "Montar roteiro de visitas priorizado pelo risco (atividade crítica, histórico de desvios, equipes novas) e garantir que nenhuma equipe fique mais de 30 dias sem observação.",
          "Distribuir as visitas por liderança: gerentes e coordenadores assumem as equipes sem cobertura nas próximas 2 semanas.",
          "Acompanhar a cobertura semanalmente no relatório Relatório de Equipes (equipes não visitadas).",
        ],
        prazo: "Imediato (até 7 dias)",
        responsavel: "Coordenação",
        indicador: "Cobertura acima de 95% das equipes ao mês, sem equipe fora do roteiro por mais de 30 dias.",
        rota: { path: "/relatorio-equipes", rotulo: "Abrir Relatório de Equipes" },
        score: sc(cobertura < 0.6 ? "alto" : "medio", (1 - cobertura) * 60),
      });
    }
  }

  // ── 11. Disciplina de observação (metas) ─────────────────────────────────────────────────────────
  if (e.metas && e.metas.length >= 10) {
    const metaTot = soma(e.metas.map((m) => m.meta));
    const realTot = soma(e.metas.map((m) => m.real));
    const aderencia = div(realTot, metaTot);
    const porObs = new Map<string, { meta: number; real: number; nome: string }>();
    for (const m of e.metas) {
      const a = porObs.get(m.nome) ?? { meta: 0, real: 0, nome: m.nome };
      a.meta += m.meta;
      a.real += m.real;
      porObs.set(m.nome, a);
    }
    const abaixo = [...porObs.values()].filter((o) => o.meta > 0 && o.real / o.meta < 0.5);
    if (aderencia < L.aderenciaMeta) {
      insights.push({
        id: "metas",
        severidade: "medio",
        eixo: "Disciplina de observação",
        titulo: `Aderência às metas de observação em ${fmtPct(aderencia, 0)}`,
        evidencias: [
          `${fmtN(realTot)} observações contadas para ${fmtN(metaTot)} previstas nas metas do período.`,
          abaixo.length ? `${fmtN(abaixo.length)} observadores realizaram menos da metade da própria meta.` : "",
        ].filter(Boolean),
        leitura:
          "A meta de observação existe para garantir que todas as equipes sejam vistas com regularidade. Aderência baixa significa menos informação para decidir — e menos feedback chegando ao campo.",
        acoes: [
          "Revisar as metas com as lideranças (carga real, férias e afastamentos) e remover barreiras operacionais para cumpri-las.",
          "Reunião quinzenal de acompanhamento de metas por coordenação, com plano para quem está abaixo de 50%.",
          "Reconhecer os observadores com melhor qualidade e regularidade, e não só quantidade.",
        ],
        prazo: "Curto prazo (30 dias)",
        responsavel: "Coordenação",
        indicador: "Aderência acima de 90% das metas por 3 meses seguidos.",
        rota: { path: "/acompanhamento-semanal", rotulo: "Abrir Acompanhamento Semanal" },
        score: sc("medio", (1 - aderencia) * 40),
      });
    }
  }

  // ── 12. Acidentes ────────────────────────────────────────────────────────────────────────────────
  let acidentesPeriodo: AcidenteN[] = [];
  if (e.acidentes) {
    acidentesPeriodo = e.acidentes.filter((a) => {
      const m = Number(a.data.slice(5, 7));
      return !e.meses.length || e.meses.includes(m);
    });
  }
  if (e.acidentes === null) {
    limitacoes.push("O registro de acidentes não pôde ser carregado; as análises que cruzam acidentes com observação foram ignoradas.");
  } else if (!acidentesPeriodo.length) {
    insights.push({
      id: "acidentes-vazio",
      severidade: "info",
      eixo: "Acidentes",
      titulo: "Nenhum acidente registrado no período",
      evidencias: ["O sistema não possui acidentes registrados para os filtros escolhidos."],
      leitura:
        "Se não houve acidente, é o melhor resultado. Se houve e não foi registrado, o programa perde a chance mais valiosa: cruzar acidentes com observação para ver o que os dados já indicavam antes. Registrar também quase-acidentes e acidentes sem lesão alimenta o aprendizado.",
      acoes: [
        "Garantir que todos os acidentes e quase-acidentes sejam registrados no sistema no prazo de 24 horas.",
        "Quando houver registros, usar este relatório para checar se a equipe tinha desvios ou ficou sem observação antes do evento.",
      ],
      prazo: "Curto prazo (30 dias)",
      responsavel: "SESMT",
      indicador: "100% dos eventos registrados em até 24 horas.",
      score: sc("info"),
    });
  } else {
    const porGrav = top(contar(acidentesPeriodo, (a) => a.gravidade || "Não informada"), 3);
    const porLesao = top(contar(acidentesPeriodo, (a) => a.lesao || "Não informada"), 3);
    const porCaract = top(contar(acidentesPeriodo, (a) => (a.caracteristica || "Não informada")), 3);
    // houve observação nos 30 dias anteriores ao acidente?
    const datas = new Map<string, number[]>();
    for (const s of e.subs) {
      if (!s.equipe) continue;
      const t = new Date(e.ano, s.mes - 1, s.dia).getTime();
      const arr = datas.get(s.equipe) ?? [];
      arr.push(t);
      datas.set(s.equipe, arr);
    }
    const janela = L.janelaPreAcidenteDias * 86_400_000;
    let semObs = 0;
    let comNcAntes = 0;
    let avaliados = 0;
    for (const a of acidentesPeriodo) {
      if (!a.equipe) continue;
      avaliados++;
      const t = new Date(`${a.data}T12:00:00`).getTime();
      const vistas = (datas.get(a.equipe) ?? []).filter((x) => x <= t && t - x <= janela);
      if (!vistas.length) semObs++;
      if ((ncEq.get(a.equipe) ?? 0) > 0) comNcAntes++;
    }
    const fatais = acidentesPeriodo.filter((a) => /fatal|[oó]bito|morte/i.test(`${a.gravidade} ${a.lesao}`)).length;
    const comAfastamento = acidentesPeriodo.filter((a) => /com afast/i.test(a.lesao)).length;
    // as 2 características mais comuns viram estratégias específicas (ex.: trânsito → veículos; eletricidade → Regras de Ouro)
    const perfis = top(contar(acidentesPeriodo, (a) => a.caracteristica || ""), 2).filter(([c]) => c);
    const acoesPerfil = perfis.flatMap(([c]) => {
      const pb = playbookDaCategoria(c);
      return pb === PLAYBOOK_GERAL ? [] : [`Perfil "${curto(c, 50)}" (${pb.foco}): ${pb.acoes[0] ?? ""}`];
    });
    insights.push({
      id: "acidentes",
      severidade: "critico",
      eixo: "Acidentes",
      titulo: `${fmtN(acidentesPeriodo.length)} acidente${acidentesPeriodo.length > 1 ? "s" : ""} registrado${acidentesPeriodo.length > 1 ? "s" : ""}${fatais ? ` (${fatais} fatal)` : ""}: o que a observação já indicava`,
      evidencias: [
        fatais ? `ATENÇÃO: ${fmtN(fatais)} acidente${fatais > 1 ? "s" : ""} com gravidade fatal no período.` : "",
        comAfastamento ? `${fmtN(comAfastamento)} com afastamento.` : "",
        `Gravidade: ${lista(porGrav.map(([g, n]) => `${g} (${n})`))}. Lesão: ${lista(porLesao.map(([g, n]) => `${g} (${n})`))}.`,
        `Características mais comuns: ${lista(porCaract.map(([g, n]) => `${curto(g, 60)} (${n})`))}.`,
        avaliados ? `${fmtN(semObs)} de ${fmtN(avaliados)} acidentes ocorreram em equipes sem nenhuma observação nos ${L.janelaPreAcidenteDias} dias anteriores.` : "",
        avaliados ? `${fmtN(comNcAntes)} de ${fmtN(avaliados)} ocorreram em equipes que já tinham não conformidades registradas no período.` : "",
      ].filter(Boolean),
      leitura:
        "Cada acidente é a oportunidade de testar o programa: se ele ocorreu onde já havia desvios, o sinal existia e faltou ação; se ocorreu onde não havia observação, faltou cobertura. Nos dois casos, o aprendizado deve virar mudança no controle, não só relatório.",
      acoes: [
        fatais ? "Evento fatal: investigação formal (comissão com a CIPA e a liderança, árvore de causas), preservação das evidências e apoio à família; extrair as lições e verificar o mesmo controle em todas as frentes em até 7 dias." : "",
        "Investigação com análise de causa raiz em até 5 dias para cada acidente, incluindo o histórico de observação da equipe nos 90 dias anteriores.",
        ...acoesPerfil,
        "Alerta de lição aprendida em 48 horas para todas as equipes com a mesma atividade.",
        "Revisar o controle crítico que falhou e verificar nas demais equipes se ele está funcionando hoje.",
        semObs > 0 ? "Fechar a lacuna de cobertura: equipes sem observação por mais de 30 dias entram no roteiro prioritário de visitas." : "",
      ].filter(Boolean),
      prazo: "Imediato (até 7 dias)",
      responsavel: "SESMT e gerência",
      indicador: "Zero acidente com afastamento e 100% das investigações concluídas em 5 dias.",
      rota: { path: "/historico-icit", rotulo: "Abrir Histórico ICIT (acidentes)" },
      score: sc("critico", 60 + acidentesPeriodo.length * 10),
    });
  }

  // ── 13. Gravidade das não conformidades ──────────────────────────────────────────────────────────
  if (N >= 30) {
    const graves = e.ncs.filter((n) => eGrave(n.gravidade));
    const shareGraves = div(graves.length, N);
    if (shareGraves >= 0.2) {
      const catG = top(contar(graves, (n) => nomeCategoria(n.categoria)), 3);
      insights.push({
        id: "gravidade",
        severidade: shareGraves >= 0.4 ? "alto" : "medio",
        eixo: "Gravidade",
        titulo: `${fmtPct(shareGraves, 0)} das não conformidades são de gravidade alta`,
        evidencias: [
          `${fmtN(graves.length)} NC de gravidade alta em ${fmtN(N)}.`,
          `Categorias com mais NC graves: ${lista(catG.map(([c, n]) => `${c} (${n})`))}.`,
        ],
        leitura:
          "Nem todo desvio pesa igual: um volume alto de NC graves significa maior potencial de lesão grave por checklist. A prioridade da gestão deve acompanhar a gravidade, não apenas a contagem.",
        acoes: [
          "Priorizar as NC de gravidade alta na tratativa (SLA de 72 horas) e na pauta semanal da gerência.",
          `Atacar primeiro ${catG[0]?.[0] ?? "a categoria líder"}: ${playbookDaCategoria(catG[0]?.[0] ?? "").acoes[0] ?? ""}`,
        ],
        prazo: "Curto prazo (30 dias)",
        responsavel: "SESMT e coordenações",
        indicador: "Parcela de NC de gravidade alta abaixo de 15% e 100% tratadas em 72 horas.",
        score: sc(shareGraves >= 0.4 ? "alto" : "medio", shareGraves * 50),
      });
    }
  }

  // ── 14. Reincidência individual (atribuição) ─────────────────────────────────────────────────────
  const atribuidas = e.ncs.filter((n) => n.atribuido);
  if (atribuidas.length >= 20) {
    const porPessoa = contar(atribuidas, (n) => n.atribuido ?? "");
    const reinc = [...porPessoa.entries()].filter(([, v]) => v >= 3);
    const shareReinc = div(soma(reinc.map(([, v]) => v)), atribuidas.length);
    if (reinc.length >= 3 && shareReinc >= 0.25) {
      insights.push({
        id: "reincidencia-pessoas",
        severidade: "medio",
        eixo: "Reincidência individual",
        titulo: `${fmtN(reinc.length)} colaboradores acumulam ${fmtPct(shareReinc, 0)} das não conformidades atribuídas`,
        evidencias: [
          `${fmtN(reinc.length)} pessoas com 3 ou mais NC atribuídas, responsáveis por ${fmtPct(shareReinc, 0)} das ${fmtN(atribuidas.length)} NC com atribuição.`,
          `${fmtPct(div(atribuidas.length, N), 0)} das NC do período têm atribuição registrada.`,
        ],
        leitura:
          "Poucas pessoas concentrando desvios pedem uma abordagem de apoio, não de punição: pode ser falta de competência, de recurso ou de clareza. O objetivo é entender a causa e proteger a pessoa antes que o desvio vire acidente.",
        acoes: [
          "Conversa individual de coaching com o líder direto, em ambiente respeitoso, para entender a causa (competência, recurso, pressão, saúde, fadiga).",
          "Plano de desenvolvimento com treinamento prático e acompanhamento próximo por 30 dias, com reavaliação.",
          "Rever a alocação em atividades críticas enquanto o plano estiver em andamento, se o risco for relevante.",
        ],
        prazo: "Curto prazo (30 dias)",
        responsavel: "Líder direto e RH",
        indicador: "Redução de 60% das NC dos colaboradores acompanhados em 90 dias.",
        score: sc("medio", shareReinc * 30),
      });
    }
  }

  // ── Dados de qualidade ───────────────────────────────────────────────────────────────────────────
  if (C > 0 && N > 0 && e.ncs.filter((n) => !n.equipe).length / N > 0.1) {
    limitacoes.push("Mais de 10% das não conformidades não têm equipe identificada, o que reduz a precisão dos mapas de risco por equipe.");
  }
  if (N > 0 && comDado.length / N < 0.5) {
    limitacoes.push("Menos da metade das não conformidades traz a informação de resolução no ato; a análise de fechamento do ciclo cobre apenas essa parte.");
  }
  if (!e.metas) limitacoes.push("As metas de observação não puderam ser carregadas; a análise de disciplina de observação foi ignorada.");
  if (C < 100) limitacoes.push("Poucos checklists no período filtrado: as comparações entre grupos ficam menos confiáveis. Amplie o período para conclusões mais firmes.");

  // ── Pilares (termômetro rumo ao zero) ────────────────────────────────────────────────────────────
  const tom = (s: number | null): Pilar["tom"] => (s === null ? "neutro" : s >= 75 ? "ok" : s >= 55 ? "alerta" : "risco");
  const tzMil = div(TZ, C) * 1000;
  const pTz = C ? clamp(100 - tzMil * 1.5) : null;
  const taxaResGlobal = comDado.length >= 30 ? div(comDado.filter((n) => n.resolvido === true).length, comDado.length) : null;
  const pFech = taxaResGlobal === null ? null : clamp(taxaResGlobal * 100);
  const cobertura = e.roster.length >= 5 ? 1 - div(e.roster.filter((r) => !new Set(e.subs.map((s) => s.equipe)).has(r.equipe)).length, e.roster.length) : null;
  const pCob = cobertura === null ? null : clamp(cobertura * 100);
  const trend = insights.find((i) => i.id === "tendencia-alta" || i.id === "tendencia-queda");
  const pTend = completos.length >= 2 ? (trend?.id === "tendencia-alta" ? 35 : trend?.id === "tendencia-queda" ? 85 : 65) : null;
  const zeroObs = insights.find((i) => i.id === "sensibilidade");
  const pQual = C >= 100 ? clamp((indiceConf >= L.tetoConformidade ? 40 : indiceConf >= 0.99 ? 60 : indiceConf >= 0.97 ? 80 : 90) - (zeroObs ? 10 : 0)) : null;
  const pilares: Pilar[] = [
    { nome: "Risco crítico (Tolerância Zero)", score: pTz, tom: tom(pTz), leitura: TZ ? `${fmtN(TZ)} ocorrências (${fmtN(tzMil, 1)} por mil checklists)` : "Sem ocorrências" },
    { nome: "Fechamento do ciclo", score: pFech, tom: tom(pFech), leitura: taxaResGlobal === null ? "Dados insuficientes" : `${fmtPct(taxaResGlobal, 0)} resolvidas no ato` },
    { nome: "Cobertura de campo", score: pCob, tom: tom(pCob), leitura: cobertura === null ? "Cadastro de equipes indisponível" : `${fmtPct(cobertura, 0)} das equipes observadas` },
    { nome: "Tendência dos desvios", score: pTend, tom: tom(pTend), leitura: trend ? trend.titulo : completos.length >= 2 ? "Estável no período" : "Poucos meses para avaliar" },
    { nome: "Qualidade da observação", score: pQual, tom: tom(pQual), leitura: C >= 100 ? `Conformidade ${fmtPct(indiceConf, 2)}` : "Poucos checklists" },
  ];
  const validos = pilares.map((p) => p.score).filter((s): s is number => s !== null);
  const scoreGeral = validos.length >= 3 ? Math.round(soma(validos) / validos.length) : null;
  const nivel: ResultadoInsights["nivel"] = scoreGeral === null ? "indefinido" : scoreGeral >= 75 ? "controlado" : scoreGeral >= 55 ? "atencao" : "critico";

  // ── KPIs ─────────────────────────────────────────────────────────────────────────────────────────
  const kpis: Kpi[] = [
    { rotulo: "Checklists analisados", valor: fmtN(C), detalhe: e.periodo, tom: "neutro", icone: "mdi-clipboard-check-outline" },
    { rotulo: "Índice de conformidade", valor: fmtPct(indiceConf, 2), detalhe: `${fmtN(e.itensNaoConformes)} NC em ${fmtN(itensTot)} itens`, tom: indiceConf >= L.tetoConformidade ? "alerta" : "ok", icone: "mdi-check-decagram-outline" },
    { rotulo: "ICIT", valor: fmtPct(icit, 1), detalhe: "Checklists sem nenhuma NC", tom: icit >= 0.8 ? "ok" : "alerta", icone: "mdi-gauge" },
    { rotulo: "Não conformidades", valor: fmtN(N), detalhe: `${fmtN(taxaGeral, 1)} por 100 checklists`, tom: "neutro", icone: "mdi-alert-circle-outline" },
    { rotulo: "Tolerância Zero", valor: fmtN(TZ), detalhe: TZ ? `${fmtN(tzMil, 1)} por mil checklists` : "Nenhuma ocorrência", tom: TZ ? "risco" : "ok", icone: "mdi-cancel" },
    { rotulo: "Resolvidas no ato", valor: taxaResGlobal === null ? "—" : fmtPct(taxaResGlobal, 0), detalhe: "Fechamento do ciclo", tom: taxaResGlobal === null ? "neutro" : taxaResGlobal >= L.fechamentoAtencao ? "ok" : taxaResGlobal >= L.fechamentoMinimo ? "alerta" : "risco", icone: "mdi-wrench-check-outline" },
    { rotulo: "Cobertura de equipes", valor: cobertura === null ? "—" : fmtPct(cobertura, 0), detalhe: "Equipes com observação", tom: cobertura === null ? "neutro" : cobertura >= L.coberturaMinima ? "ok" : "alerta", icone: "mdi-account-group-outline" },
    { rotulo: "Acidentes", valor: e.acidentes === null ? "—" : fmtN(acidentesPeriodo.length), detalhe: e.acidentes === null ? "Registro indisponível" : "Registrados no período", tom: e.acidentes === null ? "neutro" : acidentesPeriodo.length ? "risco" : "ok", icone: "mdi-ambulance" },
  ];

  // ── Ordenação e plano de ação ────────────────────────────────────────────────────────────────────
  insights.sort((a, b) => b.score - a.score);

  const ordemPrazo: Prazo[] = ["Imediato (até 7 dias)", "Curto prazo (30 dias)", "Médio prazo (90 dias)", "Estrutural (6 a 12 meses)"];
  const plano: AcaoPlano[] = [];
  for (const ins of insights) {
    if (ins.severidade === "positivo" || ins.severidade === "info") continue;
    // a ação-chave de cada insight entra no plano; as demais ficam no detalhe do insight
    plano.push({ prazo: ins.prazo, titulo: ins.acoes[0] ?? ins.titulo, origem: ins.eixo, responsavel: ins.responsavel, severidade: ins.severidade });
    if (ins.acoes[1] && (ins.severidade === "critico" || ins.severidade === "alto")) {
      plano.push({ prazo: ins.prazo, titulo: ins.acoes[1], origem: ins.eixo, responsavel: ins.responsavel, severidade: ins.severidade });
    }
  }
  for (const est of ESTRATEGIAS_ESTRUTURANTES) {
    plano.push({ prazo: est.prazo, titulo: `${est.titulo}: ${est.acoes[0] ?? ""}`, origem: "Estratégia estruturante", responsavel: est.responsavel, severidade: "info" });
  }
  plano.sort((a, b) => ordemPrazo.indexOf(a.prazo) - ordemPrazo.indexOf(b.prazo) || PESO_SEV[b.severidade] - PESO_SEV[a.severidade]);

  // ── Resumo executivo ─────────────────────────────────────────────────────────────────────────────
  const criticos = insights.filter((i) => i.severidade === "critico").length;
  const altos = insights.filter((i) => i.severidade === "alto").length;
  let resumo: string;
  if (!C) {
    resumo = "Não há checklists no período escolhido. Ajuste os filtros para gerar os insights.";
  } else {
    const partes = [
      `No período (${e.periodo}) foram analisados ${fmtN(C)} checklists e ${fmtN(N)} não conformidades (${fmtN(taxaGeral, 1)} por 100 checklists).`,
      TZ ? `Há ${fmtN(TZ)} ocorrência${TZ > 1 ? "s" : ""} de Tolerância Zero, que exigem tratativa imediata.` : "Não há ocorrências de Tolerância Zero registradas.",
      criticos + altos
        ? `Foram identificados ${criticos} ponto${criticos === 1 ? "" : "s"} crítico${criticos === 1 ? "" : "s"} e ${altos} de prioridade alta; os primeiros a atacar estão listados abaixo.`
        : "Não há pontos críticos ou de alta prioridade, mas os de atenção abaixo ajudam a sustentar o resultado.",
      indiceConf >= L.tetoConformidade ? "O índice de conformidade muito próximo de 100% merece cautela: verifique a sensibilidade da observação antes de concluir que o risco está controlado." : "",
    ].filter(Boolean);
    resumo = partes.join(" ");
  }

  return { resumo, nivel, scoreGeral, kpis, pilares, insights, serie, pareto, riscoEquipes, plano, limitacoes };
}
