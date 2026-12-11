<template>
  <q-page class="insights-page">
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
              <span class="fgroup__label">Coordenador</span>
              <div class="pill-group">
                <button :class="['pill', !ativo(filters.coordenador) && 'pill--active']" @click="filters.coordenador = 'Todos'">Todos</button>
                <button v-for="c in coordenadores" :key="c" :class="['pill', marcado(filters.coordenador, c) && 'pill--active']" @click="filters.coordenador = alternar(filters.coordenador, c, $event)">{{ c }}</button>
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
            <div class="filter-divider" />
            <div class="fgroup">
              <span class="fgroup__label">Gerência</span>
              <div class="pill-group">
                <button :class="['pill', !ativo(filters.gerencia) && 'pill--active']" @click="filters.gerencia = 'Todos'">Todos</button>
                <button v-for="g in gerencias" :key="g" :class="['pill', marcado(filters.gerencia, g) && 'pill--active']" @click="filters.gerencia = alternar(filters.gerencia, g, $event)">{{ g }}</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="ins-wrap">
      <q-banner v-if="erro" class="ins-erro" rounded>
        <template #avatar><q-icon name="mdi-alert-circle-outline" /></template>
        Não foi possível carregar todos os dados: {{ erro }}
      </q-banner>

      <q-dialog v-model="infoMaturidade">
        <q-card v-if="res" class="ins-info">
          <div class="ins-info__topo">
            <div class="ins-info__tit">Como a maturidade rumo ao zero é calculada</div>
            <q-btn flat round dense icon="mdi-close" aria-label="Fechar" v-close-popup />
          </div>
          <div class="ins-info__corpo">
            <p>O índice é a <b>média simples de 5 pilares</b>, cada um com nota de 0 a 100. Só entram os pilares que têm dado suficiente no período, e é preciso ter pelo menos 3 para calcular. Hoje: <b>{{ res.scoreGeral ?? '—' }}</b> de 100.</p>

            <div class="ins-info__sub">Como ler a nota</div>
            <div class="ins-info__faixas">
              <span class="ins-info__faixa ins-info__faixa--ok"><b>75 a 100</b> Controlado</span>
              <span class="ins-info__faixa ins-info__faixa--alerta"><b>55 a 74</b> Atenção</span>
              <span class="ins-info__faixa ins-info__faixa--risco"><b>0 a 54</b> Crítico</span>
            </div>

            <div class="ins-info__sub">Os 5 pilares no período</div>
            <div v-for="p in res.pilares" :key="p.nome" class="ins-info__pilar" :class="`ins-info__pilar--${p.tom}`">
              <div class="ins-info__pilar-top"><b>{{ p.nome }}</b><span>{{ p.score === null ? 'sem dado' : Math.round(p.score) }}</span></div>
              <div class="ins-info__pilar-leit">{{ p.leitura }}</div>
              <p>{{ regraPilar[p.nome] }}</p>
            </div>

            <div class="ins-info__sub">Limites</div>
            <ul>
              <li>É uma <b>heurística de apoio à decisão</b>: os pesos são iguais e as faixas foram definidas pelo motor de insights, não por uma norma de segurança. Serve para comparar períodos e equipes.</li>
              <li>Com poucos checklists no período, uma nota extrema pode distorcer a média.</li>
              <li>Sinistros e a Pirâmide de Bird <b>não entram</b> neste cálculo.</li>
              <li>Conformidade acima de 99,5% <b>reduz</b> a nota de Qualidade da observação: um resultado perfeito demais sugere que a observação não está enxergando o risco.</li>
            </ul>
          </div>
        </q-card>
      </q-dialog>

      <template v-if="res">
        <!-- ═══════════ RESUMO EXECUTIVO ═══════════ -->
        <section class="ins-hero" :class="`ins-hero--${res.nivel}`">
          <div class="ins-hero__main">
            <div class="ins-hero__eyebrow"><q-icon name="mdi-shield-star-outline" size="16px" /> Insights de Segurança · Rumo ao Zero Acidentes</div>
            <h1 class="ins-hero__title">{{ tituloNivel }}</h1>
            <p class="ins-hero__text">{{ res.resumo }}</p>
            <div class="ins-hero__actions">
              <q-btn unelevated no-caps icon="mdi-microsoft-excel" label="Exportar Excel" class="ins-btn ins-btn--primary" :disable="!res.insights.length" @click="exportarExcel" />
              <q-btn outline no-caps icon="mdi-printer-outline" label="Imprimir / PDF" class="ins-btn" @click="imprimir" />
            </div>
          </div>
          <div class="ins-hero__gauge" :title="'Índice de maturidade rumo ao zero (heurístico): média dos 5 pilares'">
            <div class="ins-gauge" :style="{ '--p': `${res.scoreGeral ?? 0}%` }">
              <div class="ins-gauge__in">
                <div class="ins-gauge__val">{{ res.scoreGeral ?? '—' }}</div>
                <div class="ins-gauge__lbl">de 100</div>
              </div>
            </div>
            <div class="ins-gauge__cap">
              Maturidade rumo ao zero
              <button type="button" class="ins-gauge__info" aria-label="Como a maturidade rumo ao zero é calculada" title="Como é calculado" @click="infoMaturidade = true">
                <q-icon name="mdi-information-outline" size="17px" />
              </button>
            </div>
          </div>
        </section>

        <!-- ═══════════ KPIs ═══════════ -->
        <section class="ins-kpis">
          <div v-for="k in res.kpis" :key="k.rotulo" class="ins-kpi" :class="`ins-kpi--${k.tom}`">
            <q-icon :name="k.icone" size="22px" class="ins-kpi__ic" />
            <div class="ins-kpi__body">
              <div class="ins-kpi__lbl">{{ k.rotulo }}</div>
              <div class="ins-kpi__val">{{ k.valor }}</div>
              <div class="ins-kpi__det">{{ k.detalhe }}</div>
            </div>
          </div>
        </section>

        <!-- ═══════════ PILARES ═══════════ -->
        <section class="ins-sec">
          <header class="ins-sec__head">
            <h2>Termômetro rumo ao zero</h2>
            <p>Cinco pilares que antecedem o acidente. Pontuação de 0 a 100 (heurística de apoio à decisão).</p>
          </header>
          <div class="ins-pilares">
            <div v-for="p in res.pilares" :key="p.nome" class="ins-pilar" :class="`ins-pilar--${p.tom}`">
              <div class="ins-pilar__top">
                <span class="ins-pilar__nome">{{ p.nome }}</span>
                <span class="ins-pilar__score">{{ p.score === null ? '—' : Math.round(p.score) }}</span>
              </div>
              <div class="ins-pilar__bar"><span :style="{ width: `${p.score ?? 0}%` }" /></div>
              <div class="ins-pilar__txt">{{ p.leitura }}</div>
            </div>
          </div>
        </section>

        <!-- ═══════════ INSIGHTS PRIORIZADOS ═══════════ -->
        <section class="ins-sec">
          <header class="ins-sec__head ins-sec__head--row">
            <div>
              <h2>Insights prioritizados</h2>
              <p>Do mais urgente ao menos urgente. Cada um traz as evidências do período, a leitura do especialista e a estratégia recomendada.</p>
            </div>
            <div class="ins-chips">
              <button v-for="f in filtrosSev" :key="f.chave" class="ins-chip" :class="{ 'ins-chip--on': sevAtiva === f.chave }" @click="sevAtiva = f.chave">
                {{ f.rotulo }} <b>{{ f.n }}</b>
              </button>
            </div>
          </header>

          <div v-if="!insightsVisiveis.length" class="ins-vazio">Nenhum insight para este filtro.</div>

          <article v-for="(i, idx) in insightsVisiveis" :key="i.id" class="ins-card" :class="`ins-card--${i.severidade}`">
            <button class="ins-card__head" @click="alternarAberto(i.id)" :aria-expanded="aberto.has(i.id)">
              <span class="ins-card__rank">{{ idx + 1 }}</span>
              <span class="ins-badge" :class="`ins-badge--${i.severidade}`">{{ rotuloSev[i.severidade] }}</span>
              <span class="ins-card__eixo">{{ i.eixo }}</span>
              <span class="ins-card__titulo">{{ i.titulo }}</span>
              <q-icon :name="aberto.has(i.id) ? 'mdi-chevron-up' : 'mdi-chevron-down'" size="22px" class="ins-card__chev" />
            </button>
            <div v-show="aberto.has(i.id)" class="ins-card__body">
              <div class="ins-col">
                <h3><q-icon name="mdi-chart-box-outline" size="16px" /> O que os dados mostram</h3>
                <ul><li v-for="(ev, k) in i.evidencias" :key="k">{{ ev }}</li></ul>
                <h3><q-icon name="mdi-school-outline" size="16px" /> Leitura do especialista</h3>
                <p>{{ i.leitura }}</p>
              </div>
              <div class="ins-col">
                <h3><q-icon name="mdi-strategy" size="16px" /> Estratégia recomendada</h3>
                <ol><li v-for="(a, k) in i.acoes" :key="k">{{ a }}</li></ol>
                <div class="ins-meta">
                  <span class="ins-tag"><q-icon name="mdi-calendar-clock-outline" size="14px" /> {{ i.prazo }}</span>
                  <span class="ins-tag"><q-icon name="mdi-account-tie-outline" size="14px" /> {{ i.responsavel }}</span>
                </div>
                <div class="ins-alvo"><q-icon name="mdi-target" size="16px" /> <span><b>Como saber que funcionou:</b> {{ i.indicador }}</span></div>
                <q-btn v-if="i.rota" flat no-caps dense icon-right="mdi-arrow-right" :label="i.rota.rotulo" class="ins-link" @click="$router.push(i.rota.path)" />
              </div>
            </div>
          </article>
        </section>

        <!-- ═══════════ GRÁFICOS ═══════════ -->
        <section class="ins-sec">
          <header class="ins-sec__head">
            <h2>Onde está o risco</h2>
            <p>Os três recortes que mais ajudam a decidir onde agir primeiro.</p>
          </header>
          <div class="ins-grid3">
            <q-card flat bordered class="chart-card">
              <q-card-section class="q-pb-none">
                <div class="text-subtitle1 text-weight-bold">Pareto por categoria</div>
                <div class="text-caption text-grey-6">Barras: NC · Linha: acumulado (80% = foco)</div>
              </q-card-section>
              <q-card-section><v-chart class="chart-hit chart-fill" :option="chartPareto" autoresize style="min-height:300px" /></q-card-section>
            </q-card>
            <q-card flat bordered class="chart-card">
              <q-card-section class="q-pb-none">
                <div class="text-subtitle1 text-weight-bold">Tendência dos desvios</div>
                <div class="text-caption text-grey-6">NC por 100 checklists, mês a mês</div>
              </q-card-section>
              <q-card-section><v-chart class="chart-hit chart-fill" :option="chartTendencia" autoresize style="min-height:300px" /></q-card-section>
            </q-card>
            <q-card flat bordered class="chart-card">
              <q-card-section class="q-pb-none">
                <div class="text-subtitle1 text-weight-bold">Equipes de maior risco</div>
                <div class="text-caption text-grey-6">Pontuação = NC + 3×Tolerância Zero + 2×NC graves, por visita</div>
              </q-card-section>
              <q-card-section><v-chart ref="riscoChart" class="chart-hit chart-fill" :option="chartRisco" autoresize style="min-height:300px" /></q-card-section>
            </q-card>
          </div>
        </section>

        <!-- ═══════════ PLANO DE AÇÃO ═══════════ -->
        <section class="ins-sec">
          <header class="ins-sec__head">
            <h2>Plano de ação rumo ao zero</h2>
            <p>As ações-chave de cada insight, organizadas por prazo, mais as estratégias estruturantes que sustentam o programa.</p>
          </header>
          <div class="ins-plano">
            <div v-for="g in planoPorPrazo" :key="g.prazo" class="ins-plano__col">
              <div class="ins-plano__head">{{ g.prazo }} <b>{{ g.itens.length }}</b></div>
              <div v-for="(a, k) in g.itens" :key="k" class="ins-acao" :class="`ins-acao--${a.severidade}`">
                <div class="ins-acao__txt">{{ a.titulo }}</div>
                <div class="ins-acao__meta"><span>{{ a.origem }}</span><span>{{ a.responsavel }}</span></div>
              </div>
              <div v-if="!g.itens.length" class="ins-acao__vazio">Sem ações neste prazo.</div>
            </div>
          </div>
        </section>

        <!-- ═══════════ ESTRATÉGIAS ESTRUTURANTES ═══════════ -->
        <section class="ins-sec">
          <header class="ins-sec__head">
            <h2>Estratégias estruturantes</h2>
            <p>O que sustenta o resultado no longo prazo, independentemente do período filtrado.</p>
          </header>
          <div class="ins-estrat">
            <div v-for="s in estrategias" :key="s.titulo" class="ins-estrat__card">
              <h3>{{ s.titulo }}</h3>
              <p>{{ s.descricao }}</p>
              <ul><li v-for="(a, k) in s.acoes" :key="k">{{ a }}</li></ul>
              <div class="ins-meta">
                <span class="ins-tag"><q-icon name="mdi-calendar-clock-outline" size="14px" /> {{ s.prazo }}</span>
                <span class="ins-tag"><q-icon name="mdi-account-tie-outline" size="14px" /> {{ s.responsavel }}</span>
              </div>
            </div>
          </div>
        </section>

        <!-- ═══════════ METODOLOGIA ═══════════ -->
        <section class="ins-sec">
          <q-expansion-item class="ins-metodo" icon="mdi-information-outline" label="Como ler este relatório (método e limitações)" dense-toggle>
            <div class="ins-metodo__body">
              <p>
                Os insights são calculados automaticamente com os dados do programa para o período e os filtros escolhidos. Cada regra compara
                grupos pela <b>taxa de não conformidades por 100 checklists</b> (e não pelo volume absoluto), exige um volume mínimo de
                {{ LIMIARES.minChecklistsGrupo }} checklists por grupo e destaca o que foge do padrão. Os limiares abaixo são parâmetros de
                apoio à decisão do programa, não normas, e podem ser ajustados com a gestão.
              </p>
              <ul>
                <li>Foco de risco: taxa do grupo a partir de {{ LIMIARES.focoRisco }}x a média geral (crítico a partir de {{ LIMIARES.focoRiscoCritico }}x).</li>
                <li>Concentração: categoria com {{ Math.round(LIMIARES.concentracaoCategoria * 100) }}% ou mais das NC; cinco perguntas com {{ Math.round(LIMIARES.concentracaoPerguntas * 100) }}% ou mais.</li>
                <li>Tendência: variação de {{ Math.round(LIMIARES.variacaoTendencia * 100) }}% ou mais na taxa de NC (últimos 3 meses contra os 3 anteriores; mês corrente incompleto não entra).</li>
                <li>Qualidade da observação: índice de conformidade a partir de {{ (LIMIARES.tetoConformidade * 100).toFixed(1) }}% levanta dúvida sobre a sensibilidade da observação.</li>
                <li>Fechamento do ciclo: NC resolvidas no ato abaixo de {{ Math.round(LIMIARES.fechamentoAtencao * 100) }}% (alerta forte abaixo de {{ Math.round(LIMIARES.fechamentoMinimo * 100) }}%).</li>
                <li>Cobertura: equipes com observação abaixo de {{ Math.round(LIMIARES.coberturaMinima * 100) }}% do cadastro.</li>
              </ul>
              <p v-if="res.limitacoes.length"><b>Limitações deste período:</b></p>
              <ul v-if="res.limitacoes.length"><li v-for="(l, k) in res.limitacoes" :key="k">{{ l }}</li></ul>
              <p class="ins-metodo__nota">As recomendações seguem boas práticas de gestão de SST (hierarquia de controles, indicadores antecedentes, cultura justa) e devem ser validadas pelo SESMT e pelas lideranças antes de virar decisão.</p>
            </div>
          </q-expansion-item>
        </section>
      </template>

      <div v-else-if="carregando || !jaCarregou" class="ins-carregando">
        <q-spinner-dots size="42px" color="negative" />
        <div>Analisando os dados do programa…</div>
        <small>Cruzando checklists, não conformidades, metas e acidentes do período.</small>
      </div>
      <div v-else class="ins-vazio">Sem dados para o período escolhido.</div>
    </div>
  </q-page>
</template>

<script setup lang="ts">
import { reactive, ref, shallowRef, computed, watch, onMounted } from "vue";
import { useQuasar } from "quasar";
import * as XLSX from "xlsx";
import { use } from "echarts/core";
import { CanvasRenderer } from "echarts/renderers";
import { BarChart, LineChart } from "echarts/charts";
import { GridComponent, TooltipComponent, LegendComponent, TitleComponent, DataZoomComponent } from "echarts/components";
import VChart from "vue-echarts";
import { chartInk, withAlpha, rotuloValor, rotuloEixo } from "@/lib/chart-ink";
import { useChecklistData } from "@/composables/useChecklistData";
import { useHierarquiaEquipe } from "@/composables/useHierarquiaEquipe";
import { useLarguraGrafico, larguraRotulo } from "@/composables/useLarguraGrafico";
import {
  fetchAcidentes, fetchMetasSemanais, semanaDaSub, mesQueConta, chaveEquipe, foldName, normMatricula,
  type AcidenteRow, type MetaSemanalRow, type ResponseRow, type SubmissionRow,
} from "@/lib/dashboard";
import { partesLocais } from "@/lib/semanas";
import { ocorrenciasTz } from "@/lib/tolerancia-zero";
import { valores, alternar, marcado, ativo, casa } from "@/lib/multi-filtro";
import { persistirFiltros } from "@/lib/filtros-persistentes";
import {
  gerarInsights, nomeCategoria, ESTRATEGIAS_ESTRUTURANTES, LIMIARES,
  type EntradaInsights, type NcN, type SubN, type Severidade, type Prazo,
} from "@/lib/insights";

use([CanvasRenderer, BarChart, LineChart, GridComponent, TooltipComponent, LegendComponent, TitleComponent, DataZoomComponent]);

const $q = useQuasar();

// ─── Filtros ──────────────────────────────────────────────────────────────────
const showFilters = ref(false);
const anos = [2024, 2025, 2026];
const meses = [
  { value: 1, label: "jan" }, { value: 2, label: "fev" }, { value: 3, label: "mar" }, { value: 4, label: "abr" },
  { value: 5, label: "mai" }, { value: 6, label: "jun" }, { value: 7, label: "jul" }, { value: 8, label: "ago" },
  { value: 9, label: "set" }, { value: 10, label: "out" }, { value: 11, label: "nov" }, { value: 12, label: "dez" },
];
const bases = ["BCB", "BDC", "ITM", "PDS", "PDT", "STI"];
const gerencias = ["ADM", "ALOJAMENTO", "GERE", "GOMAN", "GSTC", "LOGISTICA", "OFICINA", "SESMT", "SPOT"];

const filters = reactive({ ano: new Date().getFullYear(), mes: "Todos", base: "Todos", gerencia: "Todos", coordenador: "Todos" });
persistirFiltros("insights", filters);

// ─── Dados ────────────────────────────────────────────────────────────────────
const { loading, load, submissions, responses, contagens, employees, mapaTz } = useChecklistData();
const { hierEquipes, coordenadoresOpts, gerenciaDaSub, baseDaSub, passaCoordenadorGerente } = useHierarquiaEquipe(employees);
const coordenadores = computed(() => coordenadoresOpts.value.filter((c) => c !== "Todos"));
const acidentes = shallowRef<AcidenteRow[] | null>(null);
const metasMes = shallowRef<MetaSemanalRow[] | null>(null);
const carregandoExtras = ref(false);
const erro = ref<string | null>(null);
const carregando = computed(() => loading.value || carregandoExtras.value);
// Só gera os insights quando TUDO terminou de carregar: com dados pela metade os números enganam (ex.: 0 NC).
const jaCarregou = ref(false);

const mesesEscolhidos = computed(() => valores(filters.mes).map(Number).filter(Boolean).sort((a, b) => a - b));

let seq = 0;
async function carregar() {
  const meu = ++seq;
  erro.value = null;
  const ms = mesesEscolhidos.value;
  await load(
    ms.length === 0 ? { ano: filters.ano, contarMeta: true } : ms.length === 1 ? { ano: filters.ano, mes: ms[0]!, contarMeta: true } : { ano: filters.ano, meses: ms, contarMeta: true },
    false, false, "agregado",
  );
  if (meu !== seq) return;
  carregandoExtras.value = true;
  try {
    const hoje = new Date();
    const ate = filters.ano === hoje.getFullYear() ? hoje.getMonth() + 1 : 12;
    const periodo = (ms.length ? ms : Array.from({ length: ate }, (_, i) => i + 1)).slice(-6);
    const [acid, metas] = await Promise.all([
      fetchAcidentes(filters.ano).catch(() => null),
      Promise.all(periodo.map((m) => fetchMetasSemanais(filters.ano, m))).then((l) => l.flat()).catch(() => null),
    ]);
    if (meu !== seq) return;
    acidentes.value = acid;
    metasMes.value = metas;
  } catch (e) {
    erro.value = (e as Error).message;
  } finally {
    if (meu === seq) { carregandoExtras.value = false; jaCarregou.value = true; }
  }
}

onMounted(carregar);
watch(() => [filters.ano, filters.mes], carregar);

// ─── Normalização para o motor de insights ────────────────────────────────────
function passaBaseGerencia(sub: { equipe?: string | null; auditagem?: string | null; base?: string | null }): boolean {
  if (ativo(filters.base) && !casa(filters.base, baseDaSub(sub))) return false;
  if (ativo(filters.gerencia) && !casa(filters.gerencia, gerenciaDaSub(sub))) return false;
  if (ativo(filters.coordenador) && !passaCoordenadorGerente(sub, filters.coordenador, "Todos")) return false;
  return true;
}

/** Observador da meta pertence a algum dos coordenadores escolhidos (pelo cadastro de funcionários). */
function coordenadorDoObservadorCasa(matricula: string): boolean {
  const alvo = valores(filters.coordenador).map((c) => foldName(c));
  const emp = employees.value.find((e) => normMatricula(e.matricula) === normMatricula(matricula));
  return !!emp && alvo.includes(foldName(emp.coordenador ?? ""));
}

const entrada = computed<EntradaInsights | null>(() => {
  if (!jaCarregou.value || carregando.value) return null;
  if (!submissions.value.length) return null;
  const subsF = submissions.value.filter(passaBaseGerencia);
  if (!subsF.length) return null;

  const porId = new Map<string, SubN>();
  for (const s of subsF) {
    const p = partesLocais(s.data);
    porId.set(s.id, {
      id: s.id,
      mes: mesQueConta(s).mes,
      dia: p.dia,
      semana: semanaDaSub(s),
      dow: new Date(p.ano, p.mes - 1, p.dia).getDay(),
      base: baseDaSub(s),
      gerencia: gerenciaDaSub(s),
      equipe: chaveEquipe(s.equipe),
      observador: s.observador,
      matricula: s.matricula,
    });
  }
  const norm = (r: ResponseRow): NcN | null => {
    const s = porId.get(r.submission_id);
    if (!s) return null;
    return {
      subId: s.id, mes: s.mes, semana: s.semana, dow: s.dow, base: s.base, gerencia: s.gerencia, equipe: s.equipe,
      observador: s.observador, categoria: r.categoria, pergunta: r.pergunta, gravidade: r.gravidade ?? "",
      resolvido: r.resolvido, atribuido: r.atribuido_nome,
    };
  };
  const ncRows = responses.value.filter((r) => r.resposta === "nao_conforme" && porId.has(r.submission_id));
  const ncs = ncRows.map(norm).filter((x): x is NcN => !!x);
  const tzs = ocorrenciasTz(ncRows, mapaTz.value).map(norm).filter((x): x is NcN => !!x);

  let itConf = 0;
  let itNc = 0;
  const cat = new Map<string, { categoria: string; itens: number; nc: number }>();
  for (const c of contagens.value ?? []) {
    if (!porId.has(c.submission_id)) continue;
    itConf += c.itensConf;
    itNc += c.itensNc;
    const k = nomeCategoria(c.categoria);
    const a = cat.get(k) ?? { categoria: k, itens: 0, nc: 0 };
    a.itens += c.itensConf + c.itensNc;
    a.nc += c.itensNc;
    cat.set(k, a);
  }

  const roster = [...hierEquipes.value.entries()]
    .map(([k, h]) => ({ equipe: chaveEquipe(k), base: (h.base || "").toUpperCase(), gerencia: (h.gerencia || "").toUpperCase() }))
    .filter((r) => r.equipe && (!ativo(filters.base) || casa(filters.base, r.base)) && (!ativo(filters.gerencia) || casa(filters.gerencia, r.gerencia))
      && (!ativo(filters.coordenador) || passaCoordenadorGerente({ equipe: r.equipe }, filters.coordenador, "Todos")));

  const ms = mesesEscolhidos.value;
  const coord = ativo(filters.coordenador) ? ` · coord. ${valores(filters.coordenador).join(", ")}` : "";
  const rotuloPeriodo = (ms.length ? `${ms.map((m) => meses[m - 1]!.label).join(", ")}/${filters.ano}` : `ano ${filters.ano}`) + coord;

  return {
    periodo: rotuloPeriodo,
    ano: filters.ano,
    meses: ms,
    subs: [...porId.values()],
    ncs,
    tzs,
    itensConformes: itConf,
    itensNaoConformes: itNc,
    categoriasTot: [...cat.values()],
    roster,
    acidentes: acidentes.value
      ? acidentes.value
        .filter((a) => passaBaseGerencia({ equipe: a.prefixo }))
        .map((a) => ({ id: a.id, data: a.data, equipe: chaveEquipe(a.prefixo), gravidade: a.gravidade, lesao: a.lesao, caracteristica: a.caracteristica, descricao: a.descricao }))
      : null,
    metas: metasMes.value
      ? metasMes.value
        .filter((m) => (!ativo(filters.base) || casa(filters.base, (m.base ?? "").toUpperCase())) && (!ativo(filters.gerencia) || casa(filters.gerencia, (m.gerencia ?? "").toUpperCase()))
          && (!ativo(filters.coordenador) || coordenadorDoObservadorCasa(m.matricula)))
        .map((m) => ({ nome: m.nome, base: m.base ?? "", realizado: m.realizado, meta: m.meta, real: m.real }))
      : null,
  };
});

const res = computed(() => (entrada.value ? gerarInsights(entrada.value) : null));

// ─── Apresentação ─────────────────────────────────────────────────────────────
const rotuloSev: Record<Severidade, string> = { critico: "Crítico", alto: "Alto", medio: "Atenção", positivo: "Positivo", info: "Informativo" };
const infoMaturidade = ref(false);
const regraPilar: Record<string, string> = {
  "Risco crítico (Tolerância Zero)": "100 menos 1,5 ponto para cada ocorrência de Tolerância Zero por mil checklists (20 por mil dá 70; 40 por mil dá 40). Quanto mais ocorrências, menor a nota.",
  "Fechamento do ciclo": "É a porcentagem de não conformidades resolvidas no ato. Se 62% foram resolvidas, a nota é 62. Só conta com pelo menos 30 registros com essa informação.",
  "Cobertura de campo": "É a porcentagem de equipes do cadastro que tiveram pelo menos um checklist no período. Só conta com pelo menos 5 equipes cadastradas.",
  "Tendência dos desvios": "Nota fixa conforme a tendência: 35 se os desvios estão em alta, 65 se estão estáveis e 85 se estão em queda. Precisa de pelo menos 2 meses completos.",
  "Qualidade da observação": "Depende do índice de conformidade: 90 até 97%, 80 de 97% a 99%, 60 de 99% a 99,5% e 40 acima de 99,5%. Perde 10 pontos se alguma equipe observa e não registra nenhum desvio. Precisa de pelo menos 100 checklists.",
};
const tituloNivel = computed(() => {
  switch (res.value?.nivel) {
    case "critico": return "Risco elevado: ação imediata nos pontos críticos";
    case "atencao": return "Atenção: há pontos que pedem ação planejada";
    case "controlado": return "Programa sob controle: foco em sustentar e aprofundar";
    default: return "Análise do programa de segurança";
  }
});

const sevAtiva = ref<"todos" | Severidade>("todos");
const filtrosSev = computed(() => {
  const todos = res.value?.insights ?? [];
  const n = (s: Severidade | Severidade[]) => todos.filter((i) => (Array.isArray(s) ? s.includes(i.severidade) : i.severidade === s)).length;
  return [
    { chave: "todos" as const, rotulo: "Todos", n: todos.length },
    { chave: "critico" as const, rotulo: "Crítico", n: n("critico") },
    { chave: "alto" as const, rotulo: "Alto", n: n("alto") },
    { chave: "medio" as const, rotulo: "Atenção", n: n("medio") },
    { chave: "positivo" as const, rotulo: "Positivo", n: n(["positivo", "info"]) },
  ];
});
const insightsVisiveis = computed(() => {
  const todos = res.value?.insights ?? [];
  if (sevAtiva.value === "todos") return todos;
  if (sevAtiva.value === "positivo") return todos.filter((i) => i.severidade === "positivo" || i.severidade === "info");
  return todos.filter((i) => i.severidade === sevAtiva.value);
});

const aberto = ref(new Set<string>());
watch(res, (r) => { aberto.value = new Set((r?.insights ?? []).slice(0, 3).map((i) => i.id)); }, { immediate: true });
function alternarAberto(id: string) {
  const s = new Set(aberto.value);
  if (s.has(id)) s.delete(id); else s.add(id);
  aberto.value = s;
}

const estrategias = ESTRATEGIAS_ESTRUTURANTES;
const ORDEM_PRAZO: Prazo[] = ["Imediato (até 7 dias)", "Curto prazo (30 dias)", "Médio prazo (90 dias)", "Estrutural (6 a 12 meses)"];
const planoPorPrazo = computed(() => ORDEM_PRAZO.map((p) => ({ prazo: p, itens: (res.value?.plano ?? []).filter((a) => a.prazo === p) })));

// ─── Gráficos ─────────────────────────────────────────────────────────────────
const riscoChart = ref<unknown>(null);
const wRisco = useLarguraGrafico(riscoChart);

function tooltipBase() {
  return {
    backgroundColor: chartInk.tipBg,
    borderColor: chartInk.tipBorder,
    borderWidth: 1,
    padding: [10, 12] as [number, number],
    textStyle: { color: chartInk.tipText, fontSize: 12 },
    extraCssText: "border-radius:12px;box-shadow:0 16px 40px rgba(0,0,0,.45);",
  };
}

const chartPareto = computed(() => {
  const p = (res.value?.pareto ?? []).slice(0, 8);
  return {
    tooltip: {
      ...tooltipBase(), trigger: "axis" as const,
      formatter: (ps: { dataIndex: number }[]) => {
        const x = p[ps[0]?.dataIndex ?? -1];
        return x ? `<b>${x.categoria}</b><br/>${x.nc.toLocaleString("pt-BR")} NC (${(x.pct * 100).toFixed(0)}%)<br/>Acumulado: ${(x.acumulado * 100).toFixed(0)}%` : "";
      },
    },
    grid: { left: 36, right: 40, top: 28, bottom: 60 },
    xAxis: { type: "category" as const, data: p.map((x) => x.categoria), axisTick: { show: false }, axisLine: { lineStyle: { color: chartInk.split } }, axisLabel: rotuloEixo({ interval: 0, rotate: 28, width: 90, overflow: "truncate" as const, fontSize: 10 }) },
    yAxis: [
      { type: "value" as const, show: false },
      { type: "value" as const, min: 0, max: 100, show: false },
    ],
    series: [
      {
        type: "bar" as const, data: p.map((x) => x.nc), barMaxWidth: 34,
        itemStyle: { color: chartInk.missBar, borderRadius: [6, 6, 0, 0] },
        label: rotuloValor({ position: "top" as const }),
      },
      {
        type: "line" as const, yAxisIndex: 1, data: p.map((x) => Math.round(x.acumulado * 100)), symbolSize: 7, smooth: false,
        lineStyle: { color: chartInk.meta, width: 2, type: "dashed" as const }, itemStyle: { color: chartInk.meta, borderColor: chartInk.halo, borderWidth: 2 },
        markLine: { silent: true, symbol: "none", lineStyle: { color: withAlpha(chartInk.faint, 0.7), type: "dotted" as const }, label: { formatter: "80%", color: chartInk.muted, fontSize: 10 }, data: [{ yAxis: 80 }] },
        label: { show: true, position: "top" as const, fontSize: 10, color: chartInk.muted, formatter: (q: { value: number }) => `${q.value}%` },
      },
    ],
  };
});

const chartTendencia = computed(() => {
  const s = res.value?.serie ?? [];
  const cor = chartInk.miss;
  return {
    tooltip: {
      ...tooltipBase(), trigger: "axis" as const,
      formatter: (ps: { dataIndex: number }[]) => {
        const x = s[ps[0]?.dataIndex ?? -1];
        return x ? `<b>${x.rotulo}${x.parcial ? " (mês em andamento)" : ""}</b><br/>${x.nc.toLocaleString("pt-BR")} NC em ${x.checklists.toLocaleString("pt-BR")} checklists<br/>Taxa: <b>${x.taxa.toFixed(1).replace(".", ",")}</b> por 100` : "";
      },
    },
    grid: { left: 12, right: 18, top: 34, bottom: 28 },
    xAxis: { type: "category" as const, data: s.map((x) => x.rotulo), axisTick: { show: false }, axisLine: { lineStyle: { color: chartInk.split } }, axisLabel: rotuloEixo() },
    yAxis: { type: "value" as const, show: false, min: 0 },
    axisPointer: { type: "line" as const },
    series: [{
      type: "line" as const, smooth: false, symbol: "circle", symbolSize: 8,
      data: s.map((x) => ({ value: Number(x.taxa.toFixed(1)), itemStyle: x.parcial ? { color: withAlpha(cor, 0.4) } : undefined })),
      lineStyle: { color: cor, width: 3 }, itemStyle: { color: cor, borderColor: chartInk.halo, borderWidth: 2 },
      areaStyle: { color: { type: "linear" as const, x: 0, y: 0, x2: 0, y2: 1, colorStops: [{ offset: 0, color: withAlpha(cor, 0.22) }, { offset: 1, color: withAlpha(cor, 0) }] } },
      label: rotuloValor({ position: "top" as const, formatter: (q: { value: number }) => String(q.value).replace(".", ",") }),
    }],
  };
});

const chartRisco = computed(() => {
  const r = [...(res.value?.riscoEquipes ?? [])].slice(0, 10).reverse();
  return {
    tooltip: {
      ...tooltipBase(), trigger: "item" as const,
      formatter: (p: { dataIndex: number }) => {
        const x = r[p.dataIndex];
        return x ? `<b>${x.equipe}</b> · ${x.base || "—"}<br/>${x.nc} NC · ${x.tz} Tolerância Zero · ${x.graves} graves<br/>${x.visitas} visitas · taxa ${x.taxa.toFixed(1).replace(".", ",")} por 100` : "";
      },
    },
    grid: { left: 8, right: 44, top: 8, bottom: 8, containLabel: true },
    xAxis: { type: "value" as const, show: false },
    yAxis: { type: "category" as const, data: r.map((x) => x.equipe), axisTick: { show: false }, axisLine: { show: false }, axisLabel: rotuloEixo({ width: larguraRotulo(wRisco.value, 80, 170, 0.4), overflow: "truncate" as const }) },
    series: [{
      type: "bar" as const, barMaxWidth: 20,
      data: r.map((x) => ({ value: Math.round(x.score), itemStyle: { color: x.tz > 0 ? chartInk.missHi : chartInk.missBar, borderRadius: [0, 6, 6, 0] } })),
      label: rotuloValor({ position: "right" as const }),
    }],
  };
});

// ─── Exportação ───────────────────────────────────────────────────────────────
function exportarExcel() {
  const r = res.value;
  if (!r) return;
  const wb = XLSX.utils.book_new();
  const add = (nome: string, linhas: Record<string, unknown>[], larg: number[]) => {
    const ws = XLSX.utils.json_to_sheet(linhas.length ? linhas : [{ Aviso: "Sem dados" }]);
    ws["!cols"] = larg.map((w) => ({ wch: w }));
    XLSX.utils.book_append_sheet(wb, ws, nome);
  };
  add("Resumo", [
    { Item: "Período", Valor: entrada.value?.periodo ?? "" },
    { Item: "Maturidade rumo ao zero (0-100)", Valor: r.scoreGeral ?? "—" },
    { Item: "Resumo executivo", Valor: r.resumo },
    ...r.kpis.map((k) => ({ Item: k.rotulo, Valor: `${k.valor} — ${k.detalhe}` })),
    ...r.pilares.map((p) => ({ Item: `Pilar: ${p.nome}`, Valor: `${p.score === null ? "—" : Math.round(p.score)} — ${p.leitura}` })),
  ], [38, 110]);
  add("Insights", r.insights.map((i, n) => ({
    "#": n + 1, Severidade: rotuloSev[i.severidade], Eixo: i.eixo, Insight: i.titulo,
    "O que os dados mostram": i.evidencias.join(" | "), "Leitura do especialista": i.leitura,
    "Estratégia recomendada": i.acoes.map((a, k) => `${k + 1}. ${a}`).join("\n"), Prazo: i.prazo, Responsável: i.responsavel, "Indicador de sucesso": i.indicador,
  })), [4, 12, 22, 60, 80, 80, 90, 24, 26, 60]);
  add("Plano de ação", r.plano.map((a) => ({ Prazo: a.prazo, Ação: a.titulo, Origem: a.origem, Responsável: a.responsavel, Prioridade: rotuloSev[a.severidade], Status: "", "Prazo final": "" })), [26, 110, 26, 28, 14, 14, 14]);
  add("Equipes de risco", r.riscoEquipes.map((q) => ({ Equipe: q.equipe, Base: q.base, Gerência: q.gerencia, Visitas: q.visitas, NC: q.nc, "Tolerância Zero": q.tz, "NC graves": q.graves, "NC por 100 visitas": Number(q.taxa.toFixed(1)), Pontuação: Math.round(q.score) })), [18, 8, 14, 10, 8, 16, 12, 18, 12]);
  add("Pareto por categoria", r.pareto.map((p) => ({ Categoria: p.categoria, NC: p.nc, "% das NC": Number((p.pct * 100).toFixed(1)), "% acumulado": Number((p.acumulado * 100).toFixed(1)) })), [34, 10, 12, 14]);
  add("Série mensal", r.serie.map((s) => ({ Mês: s.rotulo, Checklists: s.checklists, NC: s.nc, "NC por 100 checklists": Number(s.taxa.toFixed(1)), "Mês em andamento": s.parcial ? "Sim" : "Não" })), [8, 12, 8, 22, 18]);
  const dia = new Date(Date.now() - 3 * 3600_000).toISOString().slice(0, 10);
  XLSX.writeFile(wb, `Insights de Segurança - ${dia}.xlsx`);
  $q.notify({ type: "positive", position: "top", timeout: 2500, message: "Relatório de insights exportado." });
}

function imprimir() {
  window.print();
}

// evita aviso de import não usado em modo estrito
void ([] as SubmissionRow[]);
</script>

<style scoped lang="scss">
$brand: #8B1C2B;

.insights-page { min-height: 100vh; }
.ins-wrap { padding: 8px 20px 40px; max-width: 1680px; margin: 0 auto; display: flex; flex-direction: column; gap: 22px; }
.ins-erro { background: rgba(220, 38, 38, .1); color: #b91c1c; }
.ins-vazio { padding: 40px; text-align: center; color: var(--poc-muted); }
.ins-carregando { padding: 70px 20px; display: flex; flex-direction: column; align-items: center; gap: 10px; text-align: center; font-weight: 700; small { font-weight: 400; color: var(--poc-muted); } }

// ── Resumo executivo ──────────────────────────────────────────────────────────
.ins-hero {
  display: flex; gap: 28px; align-items: center; justify-content: space-between; flex-wrap: wrap;
  padding: 28px 32px; border-radius: 20px; position: relative; overflow: hidden; color: #fff;
  background: radial-gradient(900px 300px at 90% -20%, rgba(255, 255, 255, .16), transparent 60%), linear-gradient(135deg, #7a1225 0%, #4a0a16 100%);
  box-shadow: 0 20px 44px -18px rgba(122, 18, 37, .55);
  &--controlado { background: radial-gradient(900px 300px at 90% -20%, rgba(255,255,255,.14), transparent 60%), linear-gradient(135deg, #14532d 0%, #052e16 100%); box-shadow: 0 20px 44px -18px rgba(20, 83, 45, .55); }
  &--atencao { background: radial-gradient(900px 300px at 90% -20%, rgba(255,255,255,.14), transparent 60%), linear-gradient(135deg, #92400e 0%, #451a03 100%); box-shadow: 0 20px 44px -18px rgba(146, 64, 14, .55); }
  &__main { flex: 1 1 480px; min-width: 0; }
  &__eyebrow { display: inline-flex; align-items: center; gap: 6px; font-size: 11px; letter-spacing: .12em; text-transform: uppercase; font-weight: 700; opacity: .85; }
  &__title { margin: 8px 0 10px; font-size: clamp(22px, 2.4vw, 32px); line-height: 1.2; font-weight: 800; letter-spacing: -.01em; }
  &__text { margin: 0 0 18px; font-size: 14.5px; line-height: 1.6; max-width: 980px; opacity: .93; }
  &__actions { display: flex; gap: 10px; flex-wrap: wrap; }
  &__gauge { display: flex; flex-direction: column; align-items: center; gap: 8px; }
}
.ins-btn { border-radius: 12px; padding: 6px 16px; font-weight: 700; color: #fff; border-color: rgba(255, 255, 255, .45);
  &--primary { background: rgba(255, 255, 255, .18); border: 1px solid rgba(255, 255, 255, .35); } }
.ins-gauge {
  --p: 0%; width: 128px; height: 128px; border-radius: 50%; display: grid; place-items: center;
  background: conic-gradient(#fff var(--p), rgba(255, 255, 255, .18) 0);
  &__in { width: 100px; height: 100px; border-radius: 50%; background: rgba(0, 0, 0, .35); display: grid; place-content: center; text-align: center; backdrop-filter: blur(4px); }
  &__val { font-size: 34px; font-weight: 800; line-height: 1; font-variant-numeric: tabular-nums; }
  &__lbl { font-size: 10px; opacity: .8; margin-top: 2px; }
  &__cap { font-size: 11px; letter-spacing: .08em; text-transform: uppercase; font-weight: 700; opacity: .85; }
  &__info { display: inline-grid; place-items: center; vertical-align: middle; margin-left: 4px; padding: 2px; border: 0; border-radius: 50%; background: none; color: inherit; cursor: pointer; opacity: .85; transition: background .15s ease;
    &:hover, &:focus-visible { background: rgba(255, 255, 255, .22); opacity: 1; outline: none; } }
}
.ins-info { width: 560px; max-width: 94vw; max-height: 88vh; display: flex; flex-direction: column; border-radius: 16px; font-size: 13px; line-height: 1.55;
  &__topo { display: flex; justify-content: space-between; align-items: center; gap: 8px; padding: 14px 16px 6px 20px; }
  &__tit { font-size: 16px; font-weight: 800; }
  &__corpo { padding: 0 20px 18px; overflow-y: auto; p { margin: 6px 0; } ul { margin: 6px 0 0; padding-left: 18px; display: flex; flex-direction: column; gap: 5px; } }
  &__sub { margin: 14px 0 6px; font-size: 10.5px; text-transform: uppercase; letter-spacing: .08em; font-weight: 800; opacity: .65; }
  &__faixas { display: flex; flex-wrap: wrap; gap: 8px; }
  &__faixa { display: inline-flex; gap: 8px; align-items: baseline; padding: 4px 12px; border-radius: 999px; border: 1px solid transparent; font-size: 12px;
    &--ok { color: #15803d; background: rgba(22, 163, 74, .14); border-color: rgba(22, 163, 74, .4); }
    &--alerta { color: #b45309; background: rgba(217, 119, 6, .14); border-color: rgba(217, 119, 6, .4); }
    &--risco { color: #b91c1c; background: rgba(220, 38, 38, .14); border-color: rgba(220, 38, 38, .4); } }
  &__pilar { padding: 9px 12px; margin-bottom: 8px; border-radius: 12px; border: 1px solid rgba(148, 163, 184, .35); background: rgba(148, 163, 184, .07);
    &-top { display: flex; justify-content: space-between; gap: 8px; font-size: 13.5px; span { font-weight: 800; font-variant-numeric: tabular-nums; } }
    &-leit { font-size: 12px; opacity: .75; }
    p { font-size: 12.3px; opacity: .9; }
    &--ok { border-color: rgba(22, 163, 74, .5); } &--alerta { border-color: rgba(217, 119, 6, .55); } &--risco { border-color: rgba(220, 38, 38, .55); } } }

// ── KPIs ──────────────────────────────────────────────────────────────────────
.ins-kpis { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 14px; }
.ins-kpi {
  display: flex; gap: 12px; align-items: center; padding: 14px 16px; border-radius: var(--card-radius); border: 1px solid var(--card-border);
  box-shadow: var(--card-shadow); background: var(--ins-card, #fff);
  &__ic { padding: 9px; border-radius: 12px; background: rgba(148, 163, 184, .16); color: var(--poc-muted); box-sizing: content-box; }
  &__lbl { font-size: 11px; text-transform: uppercase; letter-spacing: .07em; font-weight: 700; color: var(--poc-muted); }
  &__val { font-size: 26px; font-weight: 800; line-height: 1.15; font-variant-numeric: tabular-nums; }
  &__det { font-size: 11.5px; color: var(--poc-muted); }
  &--ok &__ic { background: rgba(22, 163, 74, .15); color: #16a34a; }
  &--ok &__val { color: #16a34a; }
  &--alerta &__ic { background: rgba(217, 119, 6, .15); color: #d97706; }
  &--alerta &__val { color: #d97706; }
  &--risco &__ic { background: rgba(220, 38, 38, .15); color: #dc2626; }
  &--risco &__val { color: #dc2626; }
}

// ── Seções ────────────────────────────────────────────────────────────────────
.ins-sec { display: flex; flex-direction: column; gap: 14px;
  &__head { h2 { margin: 0; font-size: 19px; font-weight: 800; letter-spacing: -.01em; } p { margin: 4px 0 0; font-size: 13px; color: var(--poc-muted); max-width: 900px; }
    &--row { display: flex; justify-content: space-between; gap: 16px; flex-wrap: wrap; align-items: flex-end; } } }

// pilares
.ins-pilares { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 14px; }
.ins-pilar { padding: 14px 16px; border-radius: var(--card-radius); border: 1px solid var(--card-border); box-shadow: var(--card-shadow); background: var(--ins-card, #fff);
  &__top { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; }
  &__nome { font-size: 12.5px; font-weight: 700; }
  &__score { font-size: 24px; font-weight: 800; font-variant-numeric: tabular-nums; }
  &__bar { height: 7px; border-radius: 99px; background: rgba(148, 163, 184, .25); margin: 8px 0; overflow: hidden; span { display: block; height: 100%; border-radius: 99px; background: #94a3b8; transition: width .5s ease; } }
  &__txt { font-size: 11.5px; color: var(--poc-muted); line-height: 1.4; }
  &--ok &__score { color: #16a34a; } &--ok &__bar span { background: #16a34a; }
  &--alerta &__score { color: #d97706; } &--alerta &__bar span { background: #d97706; }
  &--risco &__score { color: #dc2626; } &--risco &__bar span { background: #dc2626; } }

// chips de severidade
.ins-chips { display: flex; gap: 8px; flex-wrap: wrap; }
.ins-chip { border: 1px solid var(--card-border); background: transparent; color: inherit; padding: 5px 12px; border-radius: 999px; font-size: 12px; font-weight: 600; cursor: pointer;
  b { margin-left: 4px; opacity: .7; } &:hover { border-color: $brand; color: $brand; }
  &--on { background: $brand; color: #fff; border-color: $brand; &:hover { color: #fff; } } }

// cartões de insight
.ins-card { border: 1px solid var(--card-border); border-left-width: 5px; border-radius: var(--card-radius); box-shadow: var(--card-shadow); background: var(--ins-card, #fff); overflow: hidden;
  &--critico { border-left-color: #e11d48; } &--alto { border-left-color: #f97316; } &--medio { border-left-color: #eab308; } &--positivo { border-left-color: #16a34a; } &--info { border-left-color: #64748b; }
  &__head { display: flex; align-items: center; gap: 12px; width: 100%; padding: 16px 18px; background: none; border: 0; text-align: left; cursor: pointer; color: inherit; font: inherit; flex-wrap: wrap; }
  &__rank { width: 26px; height: 26px; border-radius: 8px; display: grid; place-items: center; font-size: 12px; font-weight: 800; background: rgba(148, 163, 184, .18); flex: none; }
  &__eixo { font-size: 11px; text-transform: uppercase; letter-spacing: .07em; font-weight: 700; color: var(--poc-muted); }
  &__titulo { flex: 1 1 320px; font-size: 15.5px; font-weight: 700; line-height: 1.35; }
  &__chev { color: var(--poc-muted); }
  &__body { display: grid; grid-template-columns: 1fr 1fr; gap: 28px; padding: 4px 22px 22px; border-top: 1px solid var(--card-border); padding-top: 18px;
    @media (max-width: 900px) { grid-template-columns: 1fr; } } }
.ins-badge { font-size: 10.5px; font-weight: 800; letter-spacing: .06em; text-transform: uppercase; padding: 3px 9px; border-radius: 999px; color: #fff; flex: none;
  &--critico { background: #e11d48; } &--alto { background: #f97316; } &--medio { background: #ca8a04; } &--positivo { background: #16a34a; } &--info { background: #64748b; } }
.ins-col { h3 { display: flex; align-items: center; gap: 6px; margin: 14px 0 8px; font-size: 12px; text-transform: uppercase; letter-spacing: .07em; color: $brand; font-weight: 800; &:first-child { margin-top: 0; } }
  p, li { font-size: 13.5px; line-height: 1.6; } ul, ol { margin: 0; padding-left: 20px; display: flex; flex-direction: column; gap: 6px; } p { margin: 0; } }
.ins-meta { display: flex; flex-wrap: wrap; gap: 8px; margin: 14px 0 10px; }
.ins-tag { display: inline-flex; align-items: center; gap: 5px; font-size: 11.5px; font-weight: 600; padding: 4px 10px; border-radius: 999px; background: rgba(148, 163, 184, .16); }
.ins-alvo { display: flex; gap: 8px; font-size: 12.5px; line-height: 1.5; padding: 10px 12px; border-radius: 12px; background: rgba(22, 163, 74, .1); color: inherit; .q-icon { color: #16a34a; margin-top: 2px; flex: none; } }
.ins-link { margin-top: 8px; color: $brand; font-weight: 700; }

// gráficos / plano / estratégias
.ins-grid3 { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; @media (max-width: 1100px) { grid-template-columns: 1fr; } }
.ins-plano { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 14px; @media (max-width: 1300px) { grid-template-columns: repeat(2, minmax(0, 1fr)); } @media (max-width: 700px) { grid-template-columns: 1fr; }
  &__col { display: flex; flex-direction: column; gap: 10px; }
  &__head { font-size: 12px; font-weight: 800; letter-spacing: .06em; text-transform: uppercase; padding: 8px 12px; border-radius: 10px; background: rgba(139, 28, 43, .1); color: $brand; b { float: right; } } }
.ins-acao { --c: #94a3b8; padding: 11px 13px; border-radius: 12px; border: 1px solid color-mix(in srgb, var(--c) 55%, transparent); background: color-mix(in srgb, var(--c) 7%, var(--ins-card, #fff)); box-shadow: var(--card-shadow);
  &--critico { --c: #e11d48; } &--alto { --c: #f97316; } &--medio { --c: #eab308; }
  &__txt { font-size: 12.5px; line-height: 1.5; }
  &__meta { display: flex; justify-content: space-between; gap: 8px; margin-top: 6px; font-size: 10.5px; color: var(--poc-muted); font-weight: 600; }
  &__vazio { font-size: 12px; color: var(--poc-muted); padding: 6px; } }
.ins-estrat { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 14px;
  &__card { padding: 18px; border-radius: var(--card-radius); border: 1px solid var(--card-border); box-shadow: var(--card-shadow); background: var(--ins-card, #fff);
    h3 { margin: 0 0 6px; font-size: 15px; font-weight: 800; } p { margin: 0 0 8px; font-size: 13px; line-height: 1.55; color: var(--poc-muted); }
    ul { margin: 0; padding-left: 18px; display: flex; flex-direction: column; gap: 5px; li { font-size: 12.8px; line-height: 1.5; } } } }
.ins-metodo { border: 1px solid var(--card-border); border-radius: var(--card-radius); background: var(--ins-card, #fff); overflow: hidden;
  &__body { padding: 4px 22px 20px; font-size: 13px; line-height: 1.6; p { margin: 8px 0; } ul { padding-left: 20px; display: flex; flex-direction: column; gap: 4px; } }
  &__nota { color: var(--poc-muted); font-style: italic; } }

// tema escuro
.body--dark {
  .insights-page { --ins-card: #11141b; }
  .ins-alvo { background: rgba(22, 163, 74, .14); }
  .ins-chip--on { color: #fff; }
}

// impressão / PDF: só o conteúdo do relatório
@media print {
  :global(.q-header), :global(.q-drawer), :global(.q-drawer-container), :global(.drawer-toggle), :global(.filter-bar) { display: none !important; }
  :global(.q-page-container) { padding: 0 !important; }
  .ins-wrap { max-width: none; padding: 0; }
  .ins-card__body { display: grid !important; }
  .ins-btn, .ins-hero__actions, .ins-chips, .ins-card__chev { display: none !important; }
  .ins-card, .ins-sec, .ins-acao, .ins-pilar, .ins-kpi { break-inside: avoid; box-shadow: none; }
}
</style>
