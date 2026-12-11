<template>
  <q-page class="pb-page">
    <q-linear-progress v-if="carregando" indeterminate color="negative" style="position:sticky;top:0;z-index:200" />

    <!-- ═══════════ FILTROS (mesmo padrão dos demais relatórios) ═══════════ -->
    <div class="filter-bar">
      <div class="filter-fab-wrap">
        <button class="filter-fab" :class="{ 'filter-fab--active': showFilters }" @click="showFilters = !showFilters">
          <q-icon :name="showFilters ? 'mdi-chevron-up' : 'mdi-tune'" size="20px" />
          <span class="filter-fab__label">{{ showFilters ? 'Ocultar filtros' : 'Filtros' }}</span>
        </button>
      </div>
      <div class="filter-collapsible" :class="{ 'is-hidden': !showFilters }">
        <div class="filter-bar__inner">
          <div class="filter-row">
            <div class="fgroup">
              <span class="fgroup__label">Ano</span>
              <div class="pill-group">
                <button v-for="a in anos" :key="a" :class="['pill', filters.ano === a && 'pill--active']" @click="filters.ano = a">{{ a }}</button>
              </div>
            </div>
            <div class="filter-divider" />
            <div class="fgroup">
              <span class="fgroup__label">Mês</span>
              <div class="pill-group">
                <button :class="['pill', !ativo(filters.mes) && 'pill--active']" @click="filters.mes = 'Todos'">Ano todo</button>
                <button
                  v-for="m in meses" :key="m.value"
                  :class="['pill', marcado(filters.mes, String(m.value)) && 'pill--active']"
                  :title="marcado(filters.mes, String(m.value)) ? 'Ctrl+clique para tirar este mês' : 'Ctrl+clique para somar este mês'"
                  @click="filters.mes = alternar(filters.mes, String(m.value), $event)">{{ m.label }}</button>
              </div>
            </div>
          </div>
          <div class="filter-row">
            <div class="fgroup">
              <span class="fgroup__label">Base</span>
              <div class="pill-group">
                <button :class="['pill', !ativo(filters.base) && 'pill--active']" @click="filters.base = 'Todos'">Todos</button>
                <button v-for="b in bases" :key="b" :class="['pill', marcado(filters.base, b) && 'pill--active']" @click="filters.base = alternar(filters.base, b, $event)">{{ b }}</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="pb-wrap">
      <q-banner v-if="erro" class="pb-erro" rounded>
        <template #avatar><q-icon name="mdi-alert-circle-outline" /></template>
        Não foi possível carregar todos os dados: {{ erro }}
      </q-banner>

      <div v-if="!res && carregando" class="pb-carregando">
        <q-spinner-dots size="38px" color="negative" />
        Montando a pirâmide…
      </div>
      <div v-else-if="!res" class="pb-vazio">Sem dados no período escolhido.</div>

      <template v-if="res">
        <!-- ═══════════ MANCHETE ═══════════ -->
        <section class="pb-hero" :class="`pb-hero--${res.tom}`">
          <div class="pb-hero__main">
            <div class="pb-hero__eyebrow"><q-icon name="mdi-triangle-outline" size="16px" /> Pirâmide de Bird · Desvios × Sinistros</div>
            <h1 class="pb-hero__title">{{ res.manchete }}</h1>
            <p class="pb-hero__text">{{ periodo }} · {{ fmtN(res.kpis.desvios) }} desvios em {{ fmtN(observacoes) }} checklists · {{ fmtN(res.kpis.sinistros) }} {{ res.kpis.sinistros === 1 ? 'sinistro' : 'sinistros' }}</p>
          </div>
          <q-btn outline no-caps icon="mdi-printer-outline" label="Imprimir / PDF" class="pb-btn" @click="imprimir" />
        </section>

        <!-- ═══════════ PIRÂMIDE ═══════════ -->
        <section class="pb-card pb-pir">
          <header class="pb-card__head">
            <h2>Pirâmide do período</h2>
            <p>Quantos eventos há em cada nível e quanto isso se afasta da referência de Bird (1 : 10 : 30 : 600).</p>
          </header>
          <div class="pb-pir__grid">
            <svg class="pb-svg" viewBox="0 0 520 400" role="img" :aria-label="altPiramide">
              <defs>
                <linearGradient v-for="n in niveisSvg" :id="`pbg-${n.id}`" :key="n.id" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" :stop-color="n.cor1" />
                  <stop offset="100%" :stop-color="n.cor2" />
                </linearGradient>
                <filter id="pb-sombra" x="-10%" y="-10%" width="120%" height="130%">
                  <feDropShadow dx="0" dy="6" stdDeviation="7" flood-color="#000" flood-opacity=".28" />
                </filter>
              </defs>
              <g filter="url(#pb-sombra)">
                <polygon v-for="n in niveisSvg" :key="n.id" :points="n.pontos" :fill="`url(#pbg-${n.id})`" class="pb-svg__faixa" />
              </g>
              <g class="pb-svg__brilho">
                <polyline v-for="n in niveisSvg" :key="`b-${n.id}`" :points="n.brilho" fill="none" />
              </g>
              <g text-anchor="middle">
                <text v-for="n in niveisSvg" :key="`t-${n.id}`" x="260" :y="n.yTexto" class="pb-svg__num" :class="{ 'pb-svg__num--topo': n.id === 'grave' }">{{ fmtN(n.valor) }}</text>
              </g>
            </svg>

            <div class="pb-lvls">
              <article v-for="(n, i) in res.niveis" :key="n.id" class="pb-lvl" :class="`pb-lvl--${n.id}`">
                <div class="pb-lvl__corpo">
                  <div class="pb-lvl__tag">Nível {{ i + 1 }}</div>
                  <div class="pb-lvl__nome">{{ n.nome }}</div>
                  <div class="pb-lvl__desc">{{ n.descricao }}</div>
                </div>
                <div class="pb-lvl__num">
                  <div class="pb-lvl__real"><span>Real</span><b>{{ textoRazao(n) }}</b></div>
                  <div class="pb-lvl__ref"><span>Bird</span><b>1 : {{ n.referencia }}</b></div>
                  <span v-if="n.id !== 'grave'" class="pb-chip" :class="`pb-chip--${n.situacao}`">{{ rotuloSituacao(n.situacao) }}</span>
                </div>
              </article>
            </div>
          </div>
          <p class="pb-nota">
            <q-icon name="mdi-information-outline" size="15px" />
            {{ res.niveis[0]!.valor > 0
              ? 'Razão real = quantos eventos de cada nível ocorreram para cada lesão grave. "Acima" de Bird significa base mais larga que a referência: mais sinais observados por lesão grave (favorável).'
              : 'Sem lesão grave no período, não há como calcular a razão: a pirâmide fica sem topo e o resultado é positivo.' }}
          </p>
        </section>

        <!-- ═══════════ KPIs ═══════════ -->
        <section class="pb-kpis">
          <div v-for="k in kpis" :key="k.rotulo" class="pb-kpi" :class="`pb-kpi--${k.tom}`">
            <q-icon :name="k.icone" size="22px" class="pb-kpi__ic" />
            <div>
              <div class="pb-kpi__lbl">{{ k.rotulo }}</div>
              <div class="pb-kpi__val">{{ k.valor }}</div>
              <div class="pb-kpi__det">{{ k.detalhe }}</div>
            </div>
          </div>
        </section>

        <!-- ═══════════ CRUZAMENTOS ═══════════ -->
        <section class="pb-duo">
          <div class="pb-card">
            <header class="pb-card__head">
              <h2>Desvios × sinistros mês a mês</h2>
              <p>Barras: desvios observados. Linhas: sinistros e lesões graves.</p>
            </header>
            <v-chart class="pb-chart" :option="opMensal" autoresize />
          </div>
          <div class="pb-card">
            <header class="pb-card__head">
              <h2>Onde o risco acontece × onde ele é observado</h2>
              <p>Cada tema: participação nos sinistros (esquerda) e nos desvios (direita).</p>
            </header>
            <v-chart class="pb-chart" :option="opTemas" autoresize />
            <ul class="pb-leg">
              <li v-for="t in res.temas.filter((x) => x.leitura !== 'neutro')" :key="t.id" :class="`pb-leg__${t.leitura}`">
                <b>{{ t.nome }}:</b> {{ legendaTema(t.leitura) }}
              </li>
            </ul>
          </div>
        </section>

        <section class="pb-card">
          <header class="pb-card__head">
            <h2>Por base</h2>
            <p>Desvios observados e sinistros de cada base; quanto menor a razão de desvios por sinistro, menos o risco está sendo visto.</p>
          </header>
          <div class="pb-tab" role="table">
            <div class="pb-tab__row pb-tab__row--head" role="row">
              <span>Base</span><span>Desvios</span><span class="pb-n">Incidente</span><span class="pb-n">Lesão leve</span><span class="pb-n">Lesão grave</span><span class="pb-n">Sinistros</span><span class="pb-n">Desvios / sinistro</span>
            </div>
            <div v-for="b in res.bases" :key="b.base" class="pb-tab__row" role="row">
              <span class="pb-tab__base">{{ b.base }}</span>
              <span class="pb-tab__barra">
                <span class="pb-tab__fill" :style="{ width: `${maxDesvios ? (b.desvios / maxDesvios) * 100 : 0}%` }" />
                <b>{{ fmtN(b.desvios) }}</b>
              </span>
              <span class="pb-n"><i class="pb-pt pb-pt--incidente" v-if="b.incidente">{{ b.incidente }}</i><em v-else>–</em></span>
              <span class="pb-n"><i class="pb-pt pb-pt--leve" v-if="b.leve">{{ b.leve }}</i><em v-else>–</em></span>
              <span class="pb-n"><i class="pb-pt pb-pt--grave" v-if="b.grave">{{ b.grave }}</i><em v-else>–</em></span>
              <span class="pb-n"><b>{{ b.sinistros }}</b></span>
              <span class="pb-n">{{ b.desviosPorSinistro === null ? '–' : fmtN(Math.round(b.desviosPorSinistro)) }}</span>
            </div>
            <div v-if="!res.bases.length" class="pb-vazio">Nenhuma base com dados.</div>
          </div>
        </section>

        <!-- ═══════════ INSIGHTS ═══════════ -->
        <section class="pb-sec">
          <header class="pb-card__head pb-card__head--solto">
            <h2>Insights</h2>
            <p>Leituras automáticas do cruzamento entre desvios e sinistros, da mais urgente para a menos.</p>
          </header>
          <div v-if="res.insights.length" class="pb-ins">
            <article v-for="i in res.insights" :key="i.id" class="pb-ins__card" :class="`pb-ins__card--${i.severidade}`">
              <div class="pb-ins__topo">
                <span class="pb-badge" :class="`pb-badge--${i.severidade}`">{{ rotuloSev[i.severidade] }}</span>
                <span class="pb-ins__eixo">{{ i.eixo }}</span>
              </div>
              <h3>{{ i.titulo }}</h3>
              <ul><li v-for="(ev, k) in i.evidencias" :key="k">{{ ev }}</li></ul>
              <div class="pb-ins__acao"><q-icon name="mdi-arrow-right-circle-outline" size="16px" /> {{ i.acao }}</div>
            </article>
          </div>
          <div v-else class="pb-vazio">Dados insuficientes para gerar insights neste período.</div>
        </section>

        <!-- ═══════════ METODOLOGIA ═══════════ -->
        <details class="pb-metodo">
          <summary><q-icon name="mdi-book-open-variant" size="16px" /> Como ler este relatório</summary>
          <div class="pb-metodo__corpo">
            <p><b>Pirâmide de Bird.</b> Em 1969, Frank Bird analisou cerca de 1,7 milhão de ocorrências e propôs a razão 1 : 10 : 30 : 600: para cada lesão grave existem em média 10 lesões leves, 30 incidentes com dano e 600 quase-acidentes. A ideia é que agir sobre a base reduz o topo.</p>
            <ul>
              <li><b>Lesão grave:</b> acidentes com gravidade fatal ou lesão "com afastamento".</li>
              <li><b>Lesão leve:</b> acidentes "sem afastamento".</li>
              <li><b>Incidente:</b> ocorrências classificadas como incidente (sem lesão).</li>
              <li><b>Desvio:</b> cada não conformidade registrada em checklist (aprovados e pendentes de validação; reprovados não entram).</li>
            </ul>
            <p><b>Fontes.</b> Sinistros: tabela de acidentes do painel (planilha "Acidentes - POC"). Desvios: checklists do app, com os mesmos filtros de ano, mês e base das demais telas. A base do desvio é a da equipe no cadastro.</p>
            <p class="pb-metodo__nota">Os temas ligam a categoria do checklist à natureza do sinistro: Regras de Ouro → eletricidade; Trabalho em Altura → quedas; Veículos e Equipamentos → trânsito; EPI, EPC e Ferramentas → impacto; APR, Procedimento e Padrinho → planejamento. É uma aproximação para orientar a priorização, não uma análise de causa raiz.</p>
          </div>
        </details>
      </template>
    </div>
  </q-page>
</template>

<script setup lang="ts">
import { reactive, ref, shallowRef, computed, watch, onMounted } from "vue";
import { use } from "echarts/core";
import { CanvasRenderer } from "echarts/renderers";
import { BarChart, LineChart } from "echarts/charts";
import { GridComponent, TooltipComponent, LegendComponent } from "echarts/components";
import VChart from "vue-echarts";
import { chartInk } from "@/lib/chart-ink";
import { useChecklistData, fmtN } from "@/composables/useChecklistData";
import { useHierarquiaEquipe } from "@/composables/useHierarquiaEquipe";
import { fetchAcidentes, mesQueConta, type AcidenteRow } from "@/lib/dashboard";
import { ocorrenciasTz } from "@/lib/tolerancia-zero";
import { valores, alternar, marcado, ativo, casa } from "@/lib/multi-filtro";
import { persistirFiltros } from "@/lib/filtros-persistentes";
import {
  calcularBird, nivelDoSinistro, temaDoSinistro, temaDoDesvio,
  type DesvioN, type SinistroN, type NivelBird, type Severidade, type TemaLinha,
} from "@/lib/piramide-bird";

use([CanvasRenderer, BarChart, LineChart, GridComponent, TooltipComponent, LegendComponent]);

// ─── Filtros ──────────────────────────────────────────────────────────────────
const showFilters = ref(false);
const anos = [2024, 2025, 2026];
const meses = [
  { value: 1, label: "jan" }, { value: 2, label: "fev" }, { value: 3, label: "mar" }, { value: 4, label: "abr" },
  { value: 5, label: "mai" }, { value: 6, label: "jun" }, { value: 7, label: "jul" }, { value: 8, label: "ago" },
  { value: 9, label: "set" }, { value: 10, label: "out" }, { value: 11, label: "nov" }, { value: 12, label: "dez" },
];
const bases = ["BCB", "BDC", "ITM", "PDS", "PDT", "STI"];

const filters = reactive({ ano: new Date().getFullYear(), mes: "Todos", base: "Todos" });
persistirFiltros("piramide-bird", filters);

// ─── Dados ────────────────────────────────────────────────────────────────────
const { loading, load, submissions, responses, employees, mapaTz } = useChecklistData();
const { baseDaSub } = useHierarquiaEquipe(employees);
const acidentes = shallowRef<AcidenteRow[]>([]);
const carregandoExtras = ref(false);
const erro = ref<string | null>(null);
const carregando = computed(() => loading.value || carregandoExtras.value);
// Só desenha quando TUDO terminou: com dados pela metade a pirâmide enganaria (ex.: topo sem os sinistros).
const jaCarregou = ref(false);

const mesesEscolhidos = computed(() => valores(filters.mes).map(Number).filter(Boolean).sort((a, b) => a - b));

let seq = 0;
async function carregar() {
  const meu = ++seq;
  erro.value = null;
  const ms = mesesEscolhidos.value;
  await load(
    ms.length === 0 ? { ano: filters.ano, contarMeta: true } : ms.length === 1 ? { ano: filters.ano, mes: ms[0]!, contarMeta: true } : { ano: filters.ano, meses: ms, contarMeta: true },
    false, false, "nc",
  );
  if (meu !== seq) return;
  carregandoExtras.value = true;
  try {
    const acid = await fetchAcidentes(filters.ano);
    if (meu !== seq) return;
    acidentes.value = acid;
  } catch (e) {
    if (meu === seq) { erro.value = `sinistros indisponíveis (${(e as Error).message})`; acidentes.value = []; }
  } finally {
    if (meu === seq) { carregandoExtras.value = false; jaCarregou.value = true; }
  }
}

onMounted(carregar);
watch(() => [filters.ano, filters.mes], carregar);

// ─── Entrada do cálculo ───────────────────────────────────────────────────────
const eGrave = (g: string) => /alt|cr[ií]t|grav|fatal/i.test(g);

const subsFiltradas = computed(() => {
  if (!jaCarregou.value || carregando.value) return [];
  return submissions.value.filter((s) => !ativo(filters.base) || casa(filters.base, baseDaSub(s)));
});
const observacoes = computed(() => subsFiltradas.value.length);

const entrada = computed(() => {
  if (!jaCarregou.value || carregando.value) return null;
  const porId = new Map(subsFiltradas.value.map((s) => [s.id, { mes: mesQueConta(s).mes, base: baseDaSub(s) }]));
  const ncRows = responses.value.filter((r) => r.resposta === "nao_conforme" && porId.has(r.submission_id));

  const desvios: DesvioN[] = ncRows.map((r) => {
    const s = porId.get(r.submission_id)!;
    return { mes: s.mes, base: s.base, tema: temaDoDesvio(r.categoria, r.pergunta), grave: eGrave(r.gravidade ?? "") };
  });
  const tzOcorrencias = ocorrenciasTz(ncRows, mapaTz.value).map((r) => r.pergunta);

  const ms = mesesEscolhidos.value;
  const sinistros: SinistroN[] = acidentes.value
    .map((a) => {
      const { nivel, fatal } = nivelDoSinistro(a.gravidade ?? "", a.lesao ?? "");
      return {
        data: a.data, mes: Number(a.data.slice(5, 7)), base: (a.base ?? "").toUpperCase(),
        nivel, fatal, tema: temaDoSinistro(a.caracteristica ?? ""), caracteristica: a.caracteristica ?? "",
      } satisfies SinistroN;
    })
    .filter((s) => (!ms.length || ms.includes(s.mes)) && (!ativo(filters.base) || casa(filters.base, s.base)));

  const hoje = new Date();
  return {
    sinistros, desvios, tzOcorrencias,
    observacoes: porId.size,
    meses: ms,
    ultimoMes: filters.ano === hoje.getFullYear() ? hoje.getMonth() + 1 : 12,
  };
});

const res = computed(() => (entrada.value ? calcularBird(entrada.value) : null));

const periodo = computed(() => {
  const ms = mesesEscolhidos.value;
  const base = ativo(filters.base) ? ` · base ${valores(filters.base).join(", ")}` : "";
  return (ms.length ? `${ms.map((m) => meses[m - 1]!.label).join(", ")}/${filters.ano}` : `Ano ${filters.ano}`) + base;
});

// ─── Pirâmide (SVG) ───────────────────────────────────────────────────────────
const COR: Record<NivelBird["id"], [string, string]> = {
  grave: ["#ef4444", "#7f1d1d"],
  leve: ["#fb923c", "#c2410c"],
  incidente: ["#fbbf24", "#b45309"],
  desvio: ["#38bdf8", "#0369a1"],
};
const LARG = 520, ALT = 400, FAIXA = ALT / 4;
const meia = (y: number) => (y / ALT) * (LARG / 2);

const niveisSvg = computed(() =>
  (res.value?.niveis ?? []).map((n, i) => {
    const y0 = i * FAIXA, y1 = (i + 1) * FAIXA;
    const c = LARG / 2;
    const pontos = i === 0
      ? `${c},${y0 + 2} ${c - meia(y1) + 3},${y1 - 2} ${c + meia(y1) - 3},${y1 - 2}`
      : `${c - meia(y0) + 2},${y0 + 2} ${c + meia(y0) - 2},${y0 + 2} ${c + meia(y1) - 3},${y1 - 2} ${c - meia(y1) + 3},${y1 - 2}`;
    const brilho = i === 0
      ? `${c - 18},${y0 + 30} ${c},${y0 + 4} ${c + 18},${y0 + 30}`
      : `${c - meia(y0) + 6},${y0 + 4} ${c + meia(y0) - 6},${y0 + 4}`;
    return { id: n.id, valor: n.valor, cor1: COR[n.id][0], cor2: COR[n.id][1], pontos, brilho, yTexto: i === 0 ? y0 + 76 : y0 + 60 };
  }),
);

const altPiramide = computed(() =>
  "Pirâmide de Bird: " + (res.value?.niveis ?? []).map((n) => `${n.nome} ${n.valor}`).join(", "),
);

function textoRazao(n: NivelBird): string {
  if (n.id === "grave") return n.valor > 0 ? "1" : "–";
  return n.razao === null ? "–" : `1 : ${n.razao.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}`;
}
function rotuloSituacao(s: NivelBird["situacao"]): string {
  return s === "acima" ? "Acima de Bird" : s === "proxima" ? "Próximo de Bird" : s === "abaixo" ? "Abaixo de Bird" : "Sem lesão grave";
}
function legendaTema(l: TemaLinha["leitura"]): string {
  return l === "ponto-cego" ? "muito sinistro e pouco desvio observado (ponto cego)"
    : l === "foco" ? "sinistros e desvios altos (foco prioritário)"
    : l === "preventivo" ? "desvios sem sinistro (a prevenção está atuando)" : "";
}
const rotuloSev: Record<Severidade, string> = { critico: "Crítico", alto: "Alto", medio: "Atenção", positivo: "Positivo", info: "Info" };

// ─── KPIs ─────────────────────────────────────────────────────────────────────
const kpis = computed(() => {
  const r = res.value;
  if (!r) return [];
  const k = r.kpis;
  const pctGrave = k.desvios ? Math.round((k.desviosGraves / k.desvios) * 100) : 0;
  return [
    { rotulo: "Desvios observados", valor: fmtN(k.desvios), detalhe: k.desviosPorObservacao === null ? "Sem checklists" : `${k.desviosPorObservacao.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} por checklist`, icone: "mdi-eye-check-outline", tom: "neutro" },
    { rotulo: "Desvios graves", valor: fmtN(k.desviosGraves), detalhe: `${pctGrave}% dos desvios`, icone: "mdi-alert-outline", tom: k.desviosGraves ? "alerta" : "ok" },
    { rotulo: "Tolerância Zero", valor: fmtN(k.tz), detalhe: "Itens que não admitem falha", icone: "mdi-cancel", tom: k.tz ? "risco" : "ok" },
    { rotulo: "Sinistros", valor: fmtN(k.sinistros), detalhe: `${fmtN(r.niveis[0]!.valor)} grave · ${fmtN(r.niveis[1]!.valor)} leve · ${fmtN(r.niveis[2]!.valor)} incidente`, icone: "mdi-medical-bag", tom: r.niveis[0]!.valor ? "risco" : k.sinistros ? "alerta" : "ok" },
    { rotulo: "Desvios por sinistro", valor: k.desviosPorSinistro === null ? "–" : fmtN(Math.round(k.desviosPorSinistro)), detalhe: "Quanto maior, mais o risco é visto", icone: "mdi-scale-balance", tom: "neutro" },
  ];
});

// ─── Tabela por base ──────────────────────────────────────────────────────────
const maxDesvios = computed(() => Math.max(0, ...(res.value?.bases ?? []).map((b) => b.desvios)));

// ─── Gráficos ─────────────────────────────────────────────────────────────────
const nomeMes = (m: number) => meses[m - 1]?.label ?? String(m);
const tip = () => ({
  backgroundColor: chartInk.tipBg, borderColor: chartInk.tipBorder, textStyle: { color: chartInk.tipText, fontSize: 12 },
});

const opMensal = computed(() => {
  const m = res.value?.mensal ?? [];
  return {
    animationDuration: 500,
    tooltip: { trigger: "axis", axisPointer: { type: "shadow" }, ...tip() },
    legend: { top: 0, textStyle: { color: chartInk.muted, fontSize: 11 }, itemWidth: 12, itemHeight: 8 },
    grid: { left: 8, right: 8, top: 40, bottom: 4, containLabel: true },
    xAxis: { type: "category", data: m.map((x) => nomeMes(x.mes)), axisLine: { lineStyle: { color: chartInk.split } }, axisTick: { show: false }, axisLabel: { color: chartInk.muted, fontSize: 11 } },
    yAxis: [
      { type: "value", axisLabel: { show: false }, splitLine: { show: false } },
      { type: "value", minInterval: 1, axisLabel: { show: false }, splitLine: { show: false } },
    ],
    series: [
      {
        name: "Desvios", type: "bar", yAxisIndex: 0, data: m.map((x) => x.desvios), barMaxWidth: 34,
        itemStyle: { borderRadius: [6, 6, 0, 0], color: { type: "linear", x: 0, y: 0, x2: 0, y2: 1, colorStops: [{ offset: 0, color: "#38bdf8" }, { offset: 1, color: "#0369a1" }] } },
        label: { show: true, position: "top", color: chartInk.muted, fontSize: 10.5, formatter: (p: { value: number }) => (p.value ? fmtN(p.value) : "") },
      },
      {
        name: "Sinistros", type: "line", yAxisIndex: 1, data: m.map((x) => x.sinistros), smooth: true, symbolSize: 8,
        lineStyle: { width: 3, color: "#f59e0b" }, itemStyle: { color: "#f59e0b", borderColor: "#fff", borderWidth: 1.5 },
        label: { show: true, position: "top", color: "#d97706", fontWeight: 700, fontSize: 11, formatter: (p: { value: number }) => (p.value ? String(p.value) : "") },
      },
      {
        name: "Lesões graves", type: "line", yAxisIndex: 1, data: m.map((x) => x.graves), symbol: "diamond", symbolSize: 11,
        lineStyle: { width: 2, color: "#dc2626", type: "dashed" }, itemStyle: { color: "#dc2626", borderColor: "#fff", borderWidth: 1.5 },
        label: { show: true, position: "bottom", color: "#dc2626", fontWeight: 700, fontSize: 11, formatter: (p: { value: number }) => (p.value ? String(p.value) : "") },
      },
    ],
  };
});

const opTemas = computed(() => {
  const t = [...(res.value?.temas ?? [])].reverse();
  return {
    animationDuration: 500,
    tooltip: {
      trigger: "axis", axisPointer: { type: "shadow" }, ...tip(),
      formatter: (ps: { dataIndex: number }[]) => {
        const l = t[ps[0]?.dataIndex ?? 0];
        if (!l) return "";
        return `<b>${l.nome}</b><br/>Sinistros: ${fmtN(l.sinistros)} (${Math.round(l.pctSinistros * 100)}%)<br/>Desvios: ${fmtN(l.desvios)} (${Math.round(l.pctDesvios * 100)}%)`;
      },
    },
    legend: { top: 0, textStyle: { color: chartInk.muted, fontSize: 11 }, itemWidth: 12, itemHeight: 8 },
    grid: { left: 8, right: 8, top: 34, bottom: 4, containLabel: false },
    xAxis: { type: "value", axisLabel: { show: false }, splitLine: { show: false }, max: 1, min: -1 },
    yAxis: { type: "category", data: t.map((x) => x.nome), axisLine: { show: false }, axisTick: { show: false }, axisLabel: { show: false } },
    series: [
      {
        name: "% dos sinistros", type: "bar", stack: "x", data: t.map((x) => -x.pctSinistros), barWidth: 22,
        itemStyle: { color: "#ef4444", borderRadius: [6, 0, 0, 6] },
        label: { show: true, position: "insideLeft", color: "#fff", fontSize: 11, fontWeight: 700, formatter: (p: { dataIndex: number }) => { const l = t[p.dataIndex]; return l && l.sinistros ? `${Math.round(l.pctSinistros * 100)}%` : ""; } },
      },
      {
        name: "% dos desvios", type: "bar", stack: "x", data: t.map((x) => x.pctDesvios), barWidth: 22,
        itemStyle: { color: "#0ea5e9", borderRadius: [0, 6, 6, 0] },
        label: { show: true, position: "insideRight", color: "#fff", fontSize: 11, fontWeight: 700, formatter: (p: { dataIndex: number }) => { const l = t[p.dataIndex]; return l && l.desvios ? `${Math.round(l.pctDesvios * 100)}%` : ""; } },
      },
      {
        // nome do tema no centro, sobre o eixo
        name: "tema", type: "bar", stack: "x", data: t.map(() => 0), silent: true, tooltip: { show: false }, legendHoverLink: false,
        label: { show: true, position: "top", offset: [0, -2], color: chartInk.muted, fontSize: 11, fontWeight: 600, formatter: (p: { dataIndex: number }) => t[p.dataIndex]?.nome ?? "" },
      },
    ],
  };
});

function imprimir() { window.print(); }
</script>

<style scoped lang="scss">
$brand: #8B1C2B;

.pb-page { min-height: 100vh; }
.pb-wrap { padding: 8px 20px 40px; max-width: 1480px; margin: 0 auto; display: flex; flex-direction: column; gap: 20px; }
.pb-erro { background: rgba(220, 38, 38, .1); color: #b91c1c; }
.pb-vazio { padding: 28px; text-align: center; color: var(--poc-muted); }
.pb-carregando { padding: 70px 20px; display: flex; flex-direction: column; align-items: center; gap: 10px; font-weight: 700; }

// ── Manchete ──────────────────────────────────────────────────────────────────
.pb-hero {
  display: flex; gap: 24px; align-items: center; justify-content: space-between; flex-wrap: wrap;
  padding: 26px 30px; border-radius: 20px; color: #fff; position: relative; overflow: hidden;
  background: radial-gradient(900px 300px at 90% -20%, rgba(255, 255, 255, .16), transparent 60%), linear-gradient(135deg, #7a1225 0%, #4a0a16 100%);
  box-shadow: 0 20px 44px -18px rgba(122, 18, 37, .55);
  &--ok { background: radial-gradient(900px 300px at 90% -20%, rgba(255,255,255,.14), transparent 60%), linear-gradient(135deg, #14532d 0%, #052e16 100%); box-shadow: 0 20px 44px -18px rgba(20, 83, 45, .55); }
  &--alerta { background: radial-gradient(900px 300px at 90% -20%, rgba(255,255,255,.14), transparent 60%), linear-gradient(135deg, #92400e 0%, #451a03 100%); box-shadow: 0 20px 44px -18px rgba(146, 64, 14, .55); }
  &__main { flex: 1 1 480px; min-width: 0; }
  &__eyebrow { display: inline-flex; align-items: center; gap: 6px; font-size: 11px; letter-spacing: .12em; text-transform: uppercase; font-weight: 700; opacity: .85; }
  &__title { margin: 8px 0 8px; font-size: clamp(22px, 2.4vw, 32px); line-height: 1.2; font-weight: 800; letter-spacing: -.01em; }
  &__text { margin: 0; font-size: 14px; opacity: .9; }
}
.pb-btn { border-radius: 12px; padding: 6px 16px; font-weight: 700; color: #fff; border-color: rgba(255, 255, 255, .45); }

// ── Cartões ───────────────────────────────────────────────────────────────────
.pb-card { padding: 20px 22px; border-radius: var(--card-radius); border: 1px solid var(--card-border); box-shadow: var(--card-shadow); background: var(--pb-card, #fff);
  &__head { margin-bottom: 12px; h2 { margin: 0; font-size: 18px; font-weight: 800; letter-spacing: -.01em; } p { margin: 4px 0 0; font-size: 13px; color: var(--poc-muted); }
    &--solto { margin-bottom: 0; } } }
.pb-sec { display: flex; flex-direction: column; gap: 14px; }

// ── Pirâmide ──────────────────────────────────────────────────────────────────
.pb-pir__grid { display: grid; grid-template-columns: minmax(280px, 1fr) minmax(0, 1.15fr); gap: 24px; align-items: stretch; @media (max-width: 960px) { grid-template-columns: 1fr; } }
.pb-svg { width: 100%; height: auto; display: block; align-self: start;
  &__faixa { stroke: var(--pb-card, #fff); stroke-width: 3; stroke-linejoin: round; }
  &__brilho polyline { stroke: rgba(255, 255, 255, .45); stroke-width: 1.5; stroke-linecap: round; }
  &__num { fill: #fff; font-size: 34px; font-weight: 800; font-variant-numeric: tabular-nums; paint-order: stroke; stroke: rgba(0, 0, 0, .22); stroke-width: 3px;
    &--topo { font-size: 28px; } } }
.pb-lvls { display: grid; grid-template-rows: repeat(4, 1fr); gap: 0; @media (max-width: 960px) { gap: 10px; } }
.pb-lvl { --c: 148, 163, 184; display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 8px 14px; border: 1px solid rgba(var(--c), .35); border-radius: 12px; background: rgba(var(--c), .09); margin: 4px 0; flex-wrap: wrap;
  &::before { content: ""; flex: none; width: 12px; height: 12px; border-radius: 50%; background: rgb(var(--c)); }
  &--grave { --c: 220, 38, 38; } &--leve { --c: 234, 88, 12; } &--incidente { --c: 217, 119, 6; } &--desvio { --c: 2, 132, 199; }
  &__corpo { min-width: 150px; flex: 1 1 160px; }
  &__tag { font-size: 10.5px; font-weight: 800; letter-spacing: .08em; text-transform: uppercase; color: var(--poc-muted); }
  &__nome { font-size: 16px; font-weight: 800; line-height: 1.2; }
  &__desc { font-size: 12px; color: var(--poc-muted); line-height: 1.35; }
  &__num { display: flex; align-items: center; gap: 14px; flex-wrap: wrap; justify-content: flex-end; }
  &__real, &__ref { display: flex; flex-direction: column; align-items: flex-end; line-height: 1.15;
    span { font-size: 10px; font-weight: 700; letter-spacing: .07em; text-transform: uppercase; color: var(--poc-muted); }
    b { font-size: 17px; font-weight: 800; font-variant-numeric: tabular-nums; white-space: nowrap; } }
  &__ref b { color: var(--poc-muted); font-weight: 700; } }
.pb-chip { font-size: 10.5px; font-weight: 800; padding: 4px 9px; border-radius: 999px; white-space: nowrap; color: #fff; background: #64748b;
  &--acima { background: #16a34a; } &--proxima { background: #ca8a04; } &--abaixo { background: #dc2626; } &--sem-topo { background: #64748b; } }
.pb-nota { margin: 14px 0 0; display: flex; gap: 6px; align-items: flex-start; font-size: 12px; color: var(--poc-muted); line-height: 1.5; .q-icon { margin-top: 2px; flex: none; } }

// ── KPIs ──────────────────────────────────────────────────────────────────────
.pb-kpis { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 14px; }
.pb-kpi { display: flex; gap: 12px; align-items: center; padding: 14px 16px; border-radius: var(--card-radius); border: 1px solid var(--card-border); box-shadow: var(--card-shadow); background: var(--pb-card, #fff);
  &__ic { padding: 9px; border-radius: 12px; background: rgba(148, 163, 184, .16); color: var(--poc-muted); box-sizing: content-box; }
  &__lbl { font-size: 11px; text-transform: uppercase; letter-spacing: .07em; font-weight: 700; color: var(--poc-muted); }
  &__val { font-size: 26px; font-weight: 800; line-height: 1.15; font-variant-numeric: tabular-nums; }
  &__det { font-size: 11.5px; color: var(--poc-muted); }
  &--ok &__ic { background: rgba(22, 163, 74, .15); color: #16a34a; } &--ok &__val { color: #16a34a; }
  &--alerta &__ic { background: rgba(217, 119, 6, .15); color: #d97706; } &--alerta &__val { color: #d97706; }
  &--risco &__ic { background: rgba(220, 38, 38, .15); color: #dc2626; } &--risco &__val { color: #dc2626; } }

// ── Gráficos ──────────────────────────────────────────────────────────────────
.pb-duo { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; @media (max-width: 1100px) { grid-template-columns: 1fr; } }
.pb-chart { height: 330px; width: 100%; }
.pb-leg { list-style: none; margin: 10px 0 0; padding: 0; display: flex; flex-direction: column; gap: 5px; font-size: 12.5px; line-height: 1.4;
  li { padding-left: 10px; border-left: 3px solid #94a3b8; }
  &__ponto-cego { border-left-color: #dc2626 !important; } &__foco { border-left-color: #d97706 !important; } &__preventivo { border-left-color: #16a34a !important; } }

// ── Tabela por base ───────────────────────────────────────────────────────────
.pb-tab { display: flex; flex-direction: column; overflow-x: auto;
  &__row { display: grid; grid-template-columns: 70px minmax(180px, 2.2fr) repeat(5, minmax(80px, 1fr)); gap: 12px; align-items: center; padding: 9px 4px; border-bottom: 1px solid var(--card-border); font-size: 13.5px; min-width: 640px;
    &--head { font-size: 10.5px; text-transform: uppercase; letter-spacing: .07em; font-weight: 800; color: var(--poc-muted); } }
  &__base { font-weight: 800; }
  &__barra { position: relative; display: flex; align-items: center; height: 24px; border-radius: 8px; background: rgba(148, 163, 184, .12); overflow: hidden;
    b { position: relative; padding-left: 10px; font-variant-numeric: tabular-nums; } }
  &__fill { position: absolute; inset: 0 auto 0 0; border-radius: 8px; background: linear-gradient(90deg, rgba(56, 189, 248, .55), rgba(3, 105, 161, .55)); } }
.pb-n { text-align: center; font-variant-numeric: tabular-nums; em { color: var(--poc-muted); font-style: normal; } }
.pb-pt { display: inline-grid; place-items: center; min-width: 26px; height: 24px; padding: 0 8px; border-radius: 999px; font-style: normal; font-weight: 800; font-size: 12.5px; color: #fff;
  &--grave { background: #dc2626; } &--leve { background: #ea580c; } &--incidente { background: #d97706; } }

// ── Insights ──────────────────────────────────────────────────────────────────
.pb-ins { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; @media (max-width: 1000px) { grid-template-columns: 1fr; }
  &__card { padding: 16px 18px; border-radius: var(--card-radius); border: 1px solid rgba(var(--c), .45); box-shadow: var(--card-shadow); background: var(--pb-card, #fff); display: flex; flex-direction: column; gap: 8px; --c: 100, 116, 139;
    h3 { margin: 0; font-size: 15.5px; font-weight: 800; line-height: 1.35; }
    ul { margin: 0; padding-left: 18px; display: flex; flex-direction: column; gap: 4px; font-size: 13px; line-height: 1.5; }
    &--critico { --c: 225, 29, 72; } &--alto { --c: 249, 115, 22; } &--medio { --c: 202, 138, 4; } &--positivo { --c: 22, 163, 74; } }
  &__topo { display: flex; align-items: center; gap: 10px; }
  &__eixo { font-size: 11px; text-transform: uppercase; letter-spacing: .07em; font-weight: 700; color: var(--poc-muted); }
  &__acao { display: flex; gap: 6px; align-items: flex-start; margin-top: auto; padding: 10px 12px; border-radius: 12px; font-size: 12.8px; line-height: 1.5; background: rgba(139, 28, 43, .08); .q-icon { margin-top: 2px; flex: none; color: $brand; } } }
.pb-badge { font-size: 10.5px; font-weight: 800; letter-spacing: .06em; text-transform: uppercase; padding: 3px 9px; border-radius: 999px; color: #fff; background: #64748b;
  &--critico { background: #e11d48; } &--alto { background: #f97316; } &--medio { background: #ca8a04; } &--positivo { background: #16a34a; } }

// ── Metodologia ───────────────────────────────────────────────────────────────
.pb-metodo { border: 1px solid var(--card-border); border-radius: var(--card-radius); background: var(--pb-card, #fff); overflow: hidden;
  summary { cursor: pointer; padding: 14px 20px; font-weight: 700; font-size: 14px; display: flex; align-items: center; gap: 8px; }
  &__corpo { padding: 2px 22px 18px; font-size: 13px; line-height: 1.6; p { margin: 8px 0; } ul { padding-left: 20px; display: flex; flex-direction: column; gap: 4px; } }
  &__nota { color: var(--poc-muted); font-style: italic; } }

.body--dark {
  .pb-page { --pb-card: #11141b; }
}

@media print {
  :global(.q-header), :global(.q-drawer), :global(.q-drawer-container), :global(.drawer-toggle), :global(.filter-bar) { display: none !important; }
  :global(.q-page-container) { padding: 0 !important; }
  .pb-wrap { max-width: none; padding: 0; }
  .pb-btn { display: none !important; }
  .pb-metodo { display: block; }
  .pb-card, .pb-kpi, .pb-ins__card { break-inside: avoid; box-shadow: none; }
}
</style>
