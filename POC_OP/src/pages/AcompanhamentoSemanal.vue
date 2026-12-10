<template>
  <q-page class="acomp-page">

    <!-- ══════════════════════════════════════════════════════
         FILTER BAR
    ══════════════════════════════════════════════════════ -->
    <div class="filter-bar">
      <div class="filter-fab-wrap">
        <button
          class="filter-fab"
          :class="{ 'filter-fab--active': showFilters }"
          @click="showFilters = !showFilters">
          <q-icon :name="showFilters ? `mdi-chevron-up` : `mdi-tune`" size="20px" />
          <span class="filter-fab__label">{{ showFilters ? 'Ocultar filtros' : 'Filtros' }}</span>
        </button>
      </div>
      <div class="filter-collapsible" :class="{ 'is-hidden': !showFilters }">
      <div class="filter-bar__inner">

        <!-- Row 1 -->
        <div class="filter-row">

          <!-- Semana -->
          <div class="fgroup">
            <span class="fgroup__label">Semana</span>
            <div class="pill-group">
              <button
                v-for="s in semanas"
                :key="s.value"
                :class="['pill', { 'pill--active': marcado(filters.semana, String(s.value)) }]"
                :title="marcado(filters.semana, String(s.value)) ? 'Ctrl+clique para tirar esta semana' : 'Ctrl+clique para somar esta semana'"
                @click="filters.semana = alternarMinimo(filters.semana, String(s.value), $event)"
              >{{ s.label }}</button>
            </div>
          </div>

          <!-- Divisor -->
          <div class="filter-divider" />

          <!-- Gerente -->
          <div class="fgroup fgroup--gerente">
            <span class="fgroup__label">Gerente</span>
            <q-select
              multiple :model-value="valores(filters.gerente)" @update:model-value="(v: string[]) => filters.gerente = juntar(v)" :display-value="rotulo(filters.gerente)"
              :clearable="filters.gerente !== 'Todos'"
              @clear="filters.gerente = 'Todos'"
              :options="semTodos(gerentes)"
              dense
              outlined
              hide-bottom-space
              class="gerente-select"
              popup-content-class="gerente-popup"
            >
              <template #prepend>
                <q-icon name="mdi-account" size="16px" class="gerente-icon" />
              </template>
            <template #option="{ itemProps, opt, selected, toggleOption }"><q-item v-bind="itemProps"><q-item-section side><q-checkbox :model-value="selected" dense @update:model-value="toggleOption(opt)" /></q-item-section><q-item-section>{{ opt }}</q-item-section></q-item></template></q-select>
          </div>
          <div class="fgroup fgroup--gerente">
            <span class="fgroup__label">Coordenador</span>
            <q-select
              multiple :model-value="valores(filters.coordenador)" @update:model-value="(v: string[]) => filters.coordenador = juntar(v)" :display-value="rotulo(filters.coordenador)"
              :clearable="filters.coordenador !== 'Todos'"
              @clear="filters.coordenador = 'Todos'"
              :options="semTodos(coordenadores)"
              dense
              outlined
              hide-bottom-space
              class="gerente-select"
              popup-content-class="gerente-popup"
            >
              <template #prepend>
                <q-icon name="mdi-account" size="16px" class="gerente-icon" />
              </template>
            <template #option="{ itemProps, opt, selected, toggleOption }"><q-item v-bind="itemProps"><q-item-section side><q-checkbox :model-value="selected" dense @update:model-value="toggleOption(opt)" /></q-item-section><q-item-section>{{ opt }}</q-item-section></q-item></template></q-select>
          </div>
          <div class="fgroup fgroup--gerente">
            <span class="fgroup__label">Base</span>
            <q-select
              multiple :model-value="valores(viz.base)" @update:model-value="(v: string[]) => viz.base = ativo(juntar(v)) ? juntar(v) : null" :display-value="rotulo(viz.base)"
              :clearable="ativo(viz.base)"
              @clear="viz.base = null"
              :options="basesOpts"
              dense
              outlined
              hide-bottom-space
              class="gerente-select"
              popup-content-class="gerente-popup"
            >
              <template #prepend>
                <q-icon name="mdi-map-marker-radius" size="16px" class="gerente-icon" />
              </template>
            <template #option="{ itemProps, opt, selected, toggleOption }"><q-item v-bind="itemProps"><q-item-section side><q-checkbox :model-value="selected" dense @update:model-value="toggleOption(opt)" /></q-item-section><q-item-section>{{ opt }}</q-item-section></q-item></template></q-select>
          </div>

        </div>

        <!-- Row 2 -->
        <div class="filter-row">

          <!-- Ano -->
          <div class="fgroup">
            <span class="fgroup__label">Ano</span>
            <div class="pill-group">
              <button
                v-for="a in anos"
                :key="a"
                :class="['pill', { 'pill--active': filters.ano === a }]"
                @click="filters.ano = a"
              >{{ a }}</button>
            </div>
          </div>

          <!-- Mês -->
          <div class="fgroup">
            <span class="fgroup__label">Mês</span>
            <div class="pill-group">
              <button
                v-for="m in meses"
                :key="m.value"
                :class="['pill', { 'pill--active': marcado(filters.mes, String(m.value)) }]"
                :title="marcado(filters.mes, String(m.value)) ? 'Ctrl+clique para tirar este mês' : 'Ctrl+clique para somar este mês'"
                @click="filters.mes = alternarMinimo(filters.mes, String(m.value), $event)"
              >{{ m.label }}</button>
            </div>
          </div>

          <!-- Divisor -->
          <div class="filter-divider" />

          <!-- Gerência -->
          <div class="fgroup">
            <span class="fgroup__label">Gerência</span>
            <div class="pill-group">
              <button
                v-for="g in gerencias"
                :key="g"
                :class="['pill', { 'pill--active': marcado(filters.gerencia, g) }]"
                @click="filters.gerencia = alternar(filters.gerencia, g)"
              >{{ g }}</button>
            </div>
          </div>

          <!-- Alojamento toggle -->
          <button
            :class="['pill pill--alojamento', { 'pill--active': viz.processo === 'ALOJAMENTO' }]"
            @click="toggleProcesso('ALOJAMENTO')"
          >Alojamento</button>

        </div>

      </div>

      <!-- Active filter chips summary -->
      <transition name="fade">
        <div v-if="hasActiveFilters" class="filter-summary">
          <span class="filter-summary__label">Filtros ativos:</span>
          <span class="filter-chip">{{ filters.ano }}</span>
          <span class="filter-chip">{{ mesLabel }}</span>
          <span class="filter-chip">{{ semanaLabel }}</span>
          <span v-if="filters.gerente && filters.gerente !== 'Todos'" class="filter-chip">{{ rotulo(filters.gerente) }}</span>
          <span v-if="filters.coordenador && filters.coordenador !== 'Todos'" class="filter-chip">{{ rotulo(filters.coordenador) }}</span>
          <span v-if="filters.gerencia !== 'Todos'" class="filter-chip">{{ rotulo(filters.gerencia) }}</span>
          <span v-if="viz.observadorNome" class="filter-chip filter-chip--hit" @click="viz.matricula = null; viz.observadorNome = null">{{ viz.observadorNome }}</span>
          <span v-if="ativo(viz.base)" class="filter-chip filter-chip--hit" @click="viz.base = null">{{ rotulo(viz.base) }}</span>
          <span v-if="viz.processo" class="filter-chip filter-chip--hit" @click="toggleProcesso(viz.processo)">{{ labelProcesso(viz.processo) }}</span>
          <button class="filter-clear" @click="resetFilters">
            <q-icon name="mdi-close-circle" size="14px" />
            Limpar
          </button>
        </div>
      </transition>
      </div>
    </div>

    <!-- ══════════════════════════════════════════════════════
         KPI + Charts (placeholder area – untouched)
    ══════════════════════════════════════════════════════ -->
    <div class="q-pa-md">

      <!-- KPI Row -->
      <div class="kpi-sticky">
      <div class="row q-col-gutter-sm q-mb-lg">
        <div class="col-6 col-md" v-for="kpi in kpis" :key="kpi.label">
          <q-card flat bordered class="kpi-card">
            <q-card-section class="q-pa-md">
              <div class="row items-center no-wrap">
                <q-icon :name="kpi.icon" :color="kpi.color" size="28px" class="q-mr-sm" />
                <div>
                  <div class="text-caption text-grey-6">{{ kpi.label }}</div>
                  <div class="text-h6 text-weight-bold">{{ kpi.value }}</div>
                </div>
              </div>
            </q-card-section>
          </q-card>
        </div>
      </div>
      </div>

      <!-- Charts Row 1 -->
      <div class="row q-col-gutter-md q-mb-md">
        <div :class="verTodosObs ? 'col-12' : 'col-12 col-md-8'">
          <q-card flat bordered class="chart-card">
            <q-card-section class="q-pb-none row items-start">
              <div class="col-12 col-sm">
                <div class="text-subtitle1 text-weight-bold">Observações Realizadas na Semana</div>
                <div class="text-caption text-grey-6">Clique numa vela, base, processo ou semana para filtrar a página · clique de novo para limpar</div>
              </div>
              <div class="col-12 col-sm-auto row items-center no-wrap q-gutter-x-xs obs-tools">
                <q-btn-toggle
                  v-model="ordemObs"
                  dense no-caps flat clearable
                  toggle-color="primary"
                  toggle-text-color="white"
                  size="sm"
                  :options="[
                    { label: 'Maior → menor', value: 'desc', icon: 'mdi-sort-descending' },
                    { label: 'Menor → maior', value: 'asc', icon: 'mdi-sort-ascending' },
                  ]"
                />
                <q-btn flat round dense icon="mdi-whatsapp" color="positive" @click="abrirCompartilhar">
                  <q-tooltip>Gerar imagem para compartilhar no WhatsApp</q-tooltip>
                </q-btn>
                <q-btn
                  flat round dense
                  :icon="verTodosObs ? 'mdi-magnify-minus-outline' : 'mdi-magnify-plus-outline'"
                  :color="verTodosObs ? 'primary' : 'grey-7'"
                  @click="verTodosObs = !verTodosObs"
                >
                  <q-tooltip>{{ verTodosObs ? 'Voltar à visão com rolagem' : `Mostrar todos os ${observerRowsOrd.length} observadores de uma vez` }}</q-tooltip>
                </q-btn>
              </div>
            </q-card-section>
            <q-card-section>
              <div ref="obsWrap">
                <v-chart
                  :key="`obs-${verTodosObs}-${linhasObs}-${ordemObs}`"
                  class="chart-hit"
                  :option="barObservadores"
                  autoresize
                  :style="{ height: `${alturaObs}px` }"
                  @click="onObsClick"
                />
              </div>
            </q-card-section>
          </q-card>
        </div>
        <div class="col-12 col-md-4">
          <q-card flat bordered class="chart-card">
            <q-card-section class="q-pb-none">
              <div class="text-subtitle1 text-weight-bold">Evolução Semanal</div>
              <div class="text-caption text-grey-6">Últimas 4 semanas</div>
            </q-card-section>
            <q-card-section>
              <v-chart class="chart-hit" :option="lineWeekly" autoresize style="height: 260px" @click="onWeekClick" />
            </q-card-section>
          </q-card>
        </div>
      </div>

      <!-- Compartilhar imagem (WhatsApp) -->
      <q-dialog v-model="compartilharAberto" @hide="limparImagens">
        <q-card class="share-card">
          <q-card-section class="row items-center q-pb-sm">
            <q-icon name="mdi-whatsapp" color="positive" size="26px" class="q-mr-sm" />
            <div class="text-h6 col">Compartilhar no WhatsApp</div>
            <q-btn icon="mdi-close" flat round dense v-close-popup />
          </q-card-section>
          <q-card-section class="q-pt-none q-pb-sm">
            <div class="text-caption text-grey-6 q-mb-xs">Ordem da lista na imagem</div>
            <q-btn-toggle
              v-model="ordemImg"
              dense no-caps unelevated
              toggle-color="primary"
              size="sm"
              :options="[
                { label: 'Maior → menor', value: 'desc' },
                { label: 'Menor → maior', value: 'asc' },
                { label: 'A–Z', value: 'az' },
              ]"
              @update:model-value="gerarImagens"
            />
            <div class="text-caption text-grey-6 q-mt-sm q-mb-xs">Coordenador</div>
            <q-select
              v-model="coordImg"
              :options="opcoesCoord"
              dense outlined options-dense
              @update:model-value="gerarImagens"
            />
            <div class="text-caption text-grey-6 q-mt-sm q-mb-xs">Separar por coordenador</div>
            <q-btn-toggle
              v-model="modoImg"
              spread dense no-caps unelevated
              toggle-color="primary"
              size="sm"
              :disable="coordImg !== 'Todos'"
              :options="[
                { label: 'Lista única', value: 'unico' },
                { label: 'Em seções', value: 'secoes' },
                { label: 'Uma imagem cada', value: 'separadas' },
              ]"
              @update:model-value="gerarImagens"
            />
            <div v-if="coordImg !== 'Todos'" class="text-caption text-grey-6 q-mt-xs">
              Mostrando só a equipe de {{ coordImg }}.
            </div>
          </q-card-section>
          <q-card-section class="share-preview">
            <div v-if="gerandoImg" class="text-center q-pa-xl"><q-spinner size="32px" color="primary" /></div>
            <div v-for="(im, i) in imagens" v-else :key="im.url" class="share-img-wrap">
              <img :src="im.url" class="share-img" :alt="`Prévia da imagem ${i + 1}`" />
              <q-btn
                dense unelevated no-caps size="sm" color="dark" text-color="white"
                icon="mdi-content-copy" label="Copiar"
                class="share-copy"
                @click="copiarImagem(im.blob)"
              />
            </div>
          </q-card-section>
          <q-card-actions align="right" class="q-pa-md">
            <q-btn flat no-caps icon="mdi-download" label="Baixar" :disable="!imagens.length" :loading="baixandoImg" @click="baixarImagens" />
            <q-btn
              unelevated no-caps color="positive" icon="mdi-share-variant"
              :label="imagens.length > 1 ? `Compartilhar (${imagens.length} imagens)` : 'Compartilhar'"
              :disable="!imagens.length"
              @click="compartilharImagens"
            />
          </q-card-actions>
        </q-card>
      </q-dialog>

      <!-- Charts Row 2 -->
      <div class="row q-col-gutter-md">
        <div class="col-12 col-md-4">
          <q-card flat bordered class="chart-card">
            <q-card-section class="q-pb-none">
              <div class="text-subtitle1 text-weight-bold">Observações por Base</div>
            </q-card-section>
            <q-card-section>
              <v-chart class="chart-hit" :option="barBase" autoresize style="height: 260px" @click="onBaseClick" />
            </q-card-section>
          </q-card>
        </div>
        <div class="col-12 col-md-4">
          <q-card flat bordered class="chart-card">
            <q-card-section class="q-pb-none">
              <div class="text-subtitle1 text-weight-bold">Observações por Processo</div>
            </q-card-section>
            <q-card-section>
              <v-chart class="chart-hit" :option="barProcesso" autoresize style="height: 260px" @click="onProcessoClick" />
            </q-card-section>
          </q-card>
        </div>
        <div class="col-12 col-md-4">
          <q-card flat bordered class="chart-card">
            <q-card-section class="q-pb-none">
              <div class="text-subtitle1 text-weight-bold">Distribuição por Semana</div>
            </q-card-section>
            <q-card-section>
              <v-chart class="chart-hit" :option="donutWeekly" autoresize style="height: 260px" @click="onWeekClick" />
            </q-card-section>
          </q-card>
        </div>
      </div>
    </div>

  </q-page>
</template>

<script setup lang="ts">
import { valores, juntar, marcado, alternar, alternarMinimo, rotulo, semTodos, casa, igualCI, ativo, eventoDe } from "@/lib/multi-filtro";
import { reactive, computed, ref, shallowRef, watch, onMounted, onBeforeUnmount } from "vue";
import { persistirFiltros } from "@/lib/filtros-persistentes";
import { useQuasar } from "quasar";
import { use } from "echarts/core";
import { CanvasRenderer } from "echarts/renderers";
import { BarChart, LineChart, PieChart, ScatterChart, CustomChart } from "echarts/charts";
import {
  GridComponent,
  TooltipComponent,
  LegendComponent,
  TitleComponent,
  MarkLineComponent,
  GraphicComponent,
  DataZoomComponent,
} from "echarts/components";
import VChart from "vue-echarts";
import { chartInk, rotuloValor } from "@/lib/chart-ink";
import { tipRealizadoMeta } from "@/lib/tip-meta";
import { useChecklistData, fmtN } from "@/composables/useChecklistData";
import { partesLocais } from "@/lib/semanas";
import { filterByGerencia, filterByGerente, semanaDaSub, filterObserverRoster, uniqueChartLabels, tallyObserverRecords, normMatricula, indexEmployees, matchSubmissionToEmployee, filterByCoordenador, fetchMetasSemanais, foldName, dataReferencia, type MetaSemanalRow } from "@/lib/dashboard";
import { semanaDeData, rotuloSemana, carregarSemanas, faixaDaSemana } from "@/lib/semanas";
import { useGoals } from "@/composables/useGoals";
import { gerarRankingPng, coordenadoresDe, SEM_COORDENADOR } from "@/lib/ranking-imagem";
import { posicionarRotulos } from "@/lib/rotulos-barra";
const { goalForColaborador } = useGoals();
const $q = useQuasar();

use([
  CanvasRenderer, BarChart, LineChart, PieChart, ScatterChart, CustomChart,
  GridComponent, TooltipComponent, LegendComponent, TitleComponent,
  MarkLineComponent, GraphicComponent, DataZoomComponent,
]);

// ─── Filter options ──────────────────────────────────────────────────────────
/** Meses e semanas escolhidos (um ou vários; sempre há pelo menos um de cada). */
const mesesNum = computed(() => {
  const n = valores(filters.mes).map(Number).filter(Boolean).sort((a, b) => a - b);
  return n.length ? n : [now.getMonth() + 1];
});
const semanasNum = computed(() => {
  const n = valores(filters.semana).map(Number).filter((x) => x >= 1 && x <= 4).sort((a, b) => a - b);
  return n.length ? n : [semanaDeData(now)];
});
/** Mês de um checklist (pela data de referência, a da foto quando houver). */
const mesDaSub = (sub: { data: string; resumo?: { dataFoto?: string } | null }) => partesLocais(dataReferencia(sub)).mes;

const semanas = computed(() =>
  [1, 2, 3, 4].map((v) => ({ value: v, label: rotuloSemana(filters.ano, mesesNum.value[0]!, v) })),
);

const showFilters = ref(false);

const anos = [2024, 2025, 2026];

const meses = [
  { value: 1, label: "jan" }, { value: 2, label: "fev" }, { value: 3, label: "mar" },
  { value: 4, label: "abr" }, { value: 5, label: "mai" }, { value: 6, label: "jun" },
  { value: 7, label: "jul" }, { value: 8, label: "ago" }, { value: 9, label: "set" },
  { value: 10, label: "out" }, { value: 11, label: "nov" }, { value: 12, label: "dez" }
];


const gerencias = ["Todos", "ADM", "GERE", "GOMAN", "GSTC", "OFICINA", "SESMT", "SPOT"];

// ─── Filter state ────────────────────────────────────────────────────────────
const now = new Date();
const filters = reactive({
  semana: String(semanaDeData(now)),
  ano: now.getFullYear(),
  mes: String(now.getMonth() + 1),
  gerente: "Todos", coordenador: "Todos",
  gerencia: "Todos",
  alojamento: false,
});
const filtrosRestaurados = persistirFiltros("acomp-semanal", filters);

const viz = reactive({
  matricula: null as string | null,
  observadorNome: null as string | null,
  base: null as string | null,
  processo: null as string | null,
});
persistirFiltros("acomp-semanal-viz", viz);

const PROCESSO_LABEL: Record<string, string> = {
  GOMAN: "GOMAN",
  GSTC: "GSTC",
  ADMINISTRATIVO: "Administrativo",
  ALOJAMENTO: "Alojamento",
  LOGISTICA: "Logística",
  OFICINA: "Oficina",
};

function labelProcesso(code: string) {
  return PROCESSO_LABEL[code] ?? code;
}

function auditagemKey(s: { auditagem?: string }) {
  return (s.auditagem ?? "Outro").toUpperCase();
}

function resetViz() {
  viz.matricula = null;
  viz.observadorNome = null;
  viz.base = null;
  viz.processo = null;
  filters.alojamento = false;
}

function resetFilters() {
  filters.semana = String(semanaDeData(now));
  filters.ano = now.getFullYear();
  filters.mes = String(now.getMonth() + 1);
  filters.gerente = "Todos";
  filters.coordenador = "Todos";
  filters.gerencia = "Todos";
  filters.alojamento = false;
  resetViz();
}

function toggleProcesso(code: string) {
  viz.processo = viz.processo === code ? null : code;
  filters.alojamento = viz.processo === "ALOJAMENTO";
}

type EcClick = {
  componentType?: string;
  dataIndex?: number;
  seriesIndex?: number;
  name?: string;
  event?: { event?: unknown };
};

function onObsClick(p: EcClick) {
  if (p.componentType !== "series") return;
  // Na lupa com várias linhas, cada linha tem suas séries (2 por linha): converte para o índice global
  const idxGlobal = (p.dataIndex ?? -1) + Math.floor((p.seriesIndex ?? 0) / 2) * porLinhaObs.value;
  const row = observerRowsOrd.value[idxGlobal];
  if (!row) return;
  const mat = row.matricula;
  if (viz.matricula === mat) {
    viz.matricula = null;
    viz.observadorNome = null;
    return;
  }
  viz.matricula = mat;
  viz.observadorNome = row.short;
}

function onBaseClick(p: EcClick) {
  if (p.componentType !== "series" || !p.name) return;
  const novo = alternar(viz.base, p.name, eventoDe(p as never));
  viz.base = ativo(novo) ? novo : null;
}

function onProcessoClick(p: EcClick) {
  if (p.componentType !== "series") return;
  const code = processoKeys.value[p.dataIndex ?? -1];
  if (!code) return;
  toggleProcesso(code);
}

function onWeekClick(p: EcClick) {
  if (p.componentType && p.componentType !== "series") return;
  let n = 0;
  const fromName = p.name?.match(/(\d)/);
  if (fromName) n = Number(fromName[1]);
  else if (typeof p.dataIndex === "number") n = p.dataIndex + 1;
  if (n >= 1 && n <= 4) filters.semana = alternarMinimo(filters.semana, String(n), eventoDe(p));
}

const semanaLabel = computed(() => semanasNum.value.map((n) => semanas.value.find((s) => s.value === n)?.label ?? String(n)).join(", "));
const mesLabel = computed(() => mesesNum.value.map((n) => meses.find((m) => m.value === n)?.label ?? String(n)).join(", "));
const hasActiveFilters = computed(() =>
  filters.gerente !== "Todos"
  || filters.coordenador !== "Todos"
  || filters.gerencia !== "Todos"
  || !!viz.matricula
  || ativo(viz.base)
  || !!viz.processo
);

// ─── Dados do banco ───────────────────────────────────────────────────────────
const {
  loading,
  load,
  submissions,
  contagens,
  employees,
  gerentesOpts: gerentes,
  coordenadoresOpts: coordenadores,
} = useChecklistData();

// Tabela de metas semanais (a mesma do BI) do mês: quando existe, manda na lista de observadores, na meta e no realizado.
const metasMes = shallowRef<MetaSemanalRow[]>([]);
let seqMetas = 0;
async function carregarMetasMes() {
  const seq = ++seqMetas;
  let linhas: MetaSemanalRow[] = [];
  try { linhas = (await Promise.all(mesesNum.value.map((m) => fetchMetasSemanais(filters.ano, m)))).flat(); } catch { /* sem a tabela: usa as regras do sistema */ }
  if (seq === seqMetas) metasMes.value = linhas;
}

async function recarregar() {
  await Promise.all([
    load(mesesNum.value.length === 1
      ? { ano: filters.ano, mes: mesesNum.value[0]!, contarMeta: true }
      : { ano: filters.ano, meses: mesesNum.value, contarMeta: true }, false, false, "agregado"),
    carregarMetasMes(),
  ]);
}

onMounted(async () => {
  await carregarSemanas();
  // a semana de hoje depende do cronograma do mês; com filtro guardado na sessão, vale o que o usuário escolheu
  if (!filtrosRestaurados) filters.semana = String(semanaDeData(now));
  await recarregar();
});
watch(() => [filters.ano, filters.mes], recarregar);

// Todos os subs do mês após filtros de gerência/gerente (sem filtro de semana)
const barraGerencia = computed(() =>
  filterByCoordenador(
    filterByGerente(
      filterByGerencia(submissions.value, employees.value, filters.gerencia),
      employees.value,
      filters.gerente,
    ),
    employees.value,
    filters.coordenador,
  ),
);

/** Bases dos observadores (as do cadastro), para o filtro de Base. */
const basesOpts = computed(() => {
  const set = new Set<string>();
  for (const e of employees.value) if (e.base?.trim()) set.add(e.base.trim());
  for (const r of metasMes.value) if (r.base?.trim()) set.add(r.base.trim());
  for (const b of valores(viz.base)) set.add(b);
  return [...set].sort((a, b) => a.localeCompare(b, "pt-BR"));
});

/** Base do observador que fez o checklist (a do cadastro); sem cadastro, a base registrada no checklist. */
function baseDaSub(sub: (typeof submissions.value)[number], idx: ReturnType<typeof indexEmployees>): string {
  return matchSubmissionToEmployee(sub, idx)?.base ?? sub.base;
}

function applySlice(
  source: typeof submissions.value,
  omit: { week?: boolean; base?: boolean; processo?: boolean; mat?: boolean } = {},
) {
  let s = source;
  if (!omit.week) s = s.filter((sub) => semanasNum.value.includes(semanaDaSub(sub)));
  if (!omit.base && ativo(viz.base)) {
    const idxB = indexEmployees(employees.value);
    s = s.filter((sub) => casa(viz.base, baseDaSub(sub, idxB)));
  }
  if (!omit.processo && viz.processo) s = s.filter((sub) => auditagemKey(sub) === viz.processo);
  if (!omit.mat && viz.matricula) {
    const idx = indexEmployees(employees.value);
    const want = viz.matricula;
    s = s.filter((sub) => {
      const emp = matchSubmissionToEmployee(sub, idx);
      return normMatricula(emp?.matricula ?? sub.matricula) === want;
    });
  }
  return s;
}

const allMonthSubs = computed(() => applySlice(barraGerencia.value, { week: true }));
const filteredSubs = computed(() => applySlice(barraGerencia.value));
const subsWeekNoObs = computed(() => applySlice(barraGerencia.value, { mat: true }));
const subsWeekNoBase = computed(() => applySlice(barraGerencia.value, { base: true }));
const subsWeekNoProc = computed(() => applySlice(barraGerencia.value, { processo: true }));

const totalSubmissions = computed(() => filteredSubs.value.length);
const basesCovertas = computed(() => {
  const idx = indexEmployees(employees.value);
  return new Set(filteredSubs.value.map((s) => baseDaSub(s, idx))).size;
});

const byBase = computed(() => {
  const idx = indexEmployees(employees.value);
  const m: Record<string, number> = {};
  for (const s of subsWeekNoBase.value) {
    const b = baseDaSub(s, idx);
    m[b] = (m[b] ?? 0) + 1;
  }
  return m;
});

/**
 * Observações CONTADAS por semana (Evolução e Distribuição por Semana): cada observador conta no máximo até a sua
 * meta da semana, o mesmo critério do cartão "Total de Observações" e do gráfico de observadores.
 */
const bySemana = computed(() => {
  const m: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0 };
  if (usaTabela.value) {
    for (const w of [1, 2, 3, 4]) {
      m[w] = tabelaAba.value
        .filter((r) => r.semana === w && mesesNum.value.includes(r.mes) && passaFiltrosTabela(r))
        .reduce((total, r) => total + r.real, 0);
    }
    return m;
  }
  const idx = indexEmployees(employees.value);
  const doPeriodo = applySlice(barraGerencia.value, { week: true, mat: true });
  for (const mes of mesesNum.value) {
    for (const w of [1, 2, 3, 4]) {
      const slice = doPeriodo.filter((s) => semanaDaSub(s) === w && mesDaSub(s) === mes);
      const dia = faixaDaSemana(filters.ano, mes, w).ini;
      let roster = filterObserverRoster(employees.value, {
        gerencia: filters.gerencia,
        gerente: filters.gerente,
        coordenador: filters.coordenador,
        periodoInicio: `${filters.ano}-${String(mes).padStart(2, "0")}-${String(dia).padStart(2, "0")}`,
      });
      if (ativo(viz.base)) roster = roster.filter((e) => casa(viz.base, e.base));
      if (viz.processo) {
        const presentes = new Set(
          slice.map((sub) => normMatricula(matchSubmissionToEmployee(sub, idx)?.matricula ?? sub.matricula)),
        );
        roster = roster.filter((e) => presentes.has(normMatricula(e.matricula)));
      }
      const { counts, extras } = tallyObserverRecords(roster, employees.value, slice);
      let total = 0;
      for (const emp of extras.length ? [...roster, ...extras] : roster) {
        const key = normMatricula(emp.matricula);
        if (viz.matricula && key !== viz.matricula) continue;
        const meta = goalForColaborador(emp.matricula, emp.gerencia, filters.ano, mes, w, emp.funcao, emp.desligado_em).semanal;
        total += Math.min(counts.get(key) ?? 0, meta);
      }
      m[w] = (m[w] ?? 0) + total;
    }
  }
  return m;
});

/** Primeiro dia do período em análise (a semana escolhida ou o mês): quem saiu antes dele não entra na lista. */
const inicioPeriodo = computed(() => {
  const mes = mesesNum.value[0]!;
  const dia = faixaDaSemana(filters.ano, mes, semanasNum.value[0]!).ini;
  return `${filters.ano}-${String(mes).padStart(2, "0")}-${String(dia).padStart(2, "0")}`;
});

const observerRoster = computed(() =>
  filterObserverRoster(employees.value, {
    gerencia: filters.gerencia,
    gerente: filters.gerente,
    coordenador: filters.coordenador,
    periodoInicio: inicioPeriodo.value,
  }),
);

// ─── Tabela de metas semanais (BI) ────────────────────────────────────────────
// A aba do Alojamento (república) tem a sua própria lista e meta, como na página de República do BI.
const abaTabela = computed(() => (filters.alojamento ? "Administrativo" : "Operacional"));
const tabelaAba = computed(() => metasMes.value.filter((r) => r.aba === abaTabela.value));
// O filtro de processo do sistema (Goman, Gstc…) não existe na tabela: com ele ativo, volta às regras do sistema.
const usaTabela = computed(() => tabelaAba.value.length > 0 && (!viz.processo || viz.processo === "ALOJAMENTO"));

function mesmoNome(a: string | null | undefined, b: string | null | undefined): boolean {
  const x = foldName(a), y = foldName(b);
  return !!x && !!y && (x === y || x.startsWith(`${y} `) || y.startsWith(`${x} `));
}

function passaFiltrosTabela(r: MetaSemanalRow): boolean {
  if (ativo(filters.gerencia) && !valores(filters.gerencia).some((g) => (r.gerencia ?? "").toUpperCase() === g.toUpperCase())) return false;
  if (ativo(filters.gerente) && !valores(filters.gerente).some((g) => mesmoNome(r.gerente, g))) return false;
  if (ativo(viz.base) && !casa(viz.base, r.base)) return false;
  if (ativo(filters.coordenador)) {
    const emp = indexEmployees(employees.value).byMat.get(normMatricula(r.matricula));
    if (!emp || !valores(filters.coordenador).some((c) => mesmoNome(emp.coordenador, c))) return false;
  }
  return true;
}

/** Quem está com meta 0 na semana (atestado, férias…) e não observou nada não entra na lista. */
function semMetaSemRealizado(r: { meta: number; realizado: number }): boolean {
  return r.meta > 0 || r.realizado > 0;
}

/** Observadores da semana pela tabela: quem estava na lista, com a meta e o realizado dela (mesmos números do BI). */
function linhasDaTabela(semanasEsc: number[]) {
  const agr = new Map<string, { nome: string; funcao: string; gerente: string; realizado: number; meta: number; real: number }>();
  for (const r of tabelaAba.value) {
    if (!semanasEsc.includes(r.semana) || !mesesNum.value.includes(r.mes) || !passaFiltrosTabela(r)) continue;
    const k = normMatricula(r.matricula) || foldName(r.nome);
    const a = agr.get(k) ?? { nome: r.nome, funcao: r.funcao ?? "", gerente: r.gerente ?? "", realizado: 0, meta: 0, real: 0 };
    a.realizado += r.realizado; a.meta += r.meta; a.real += r.real;
    agr.set(k, a);
  }
  const lista = [...agr.entries()];
  const shorts = uniqueChartLabels(lista.map(([, a]) => a.nome));
  const idx = indexEmployees(employees.value);
  return lista.map(([k, a], i) => ({
    matricula: k,
    nome: a.nome,
    short: shorts[i]!,
    realizado: a.realizado,
    contado: a.real,
    meta: a.meta,
    funcao: a.funcao || "—",
    coordenador: idx.byMat.get(k)?.coordenador?.trim() || a.gerente,
  })).filter(semMetaSemRealizado);
}

function observadoresDasSemanas(semanasEsc: number[]) {
  if (usaTabela.value) return linhasDaTabela(semanasEsc);
  const idx = indexEmployees(employees.value);
  const doPeriodo = applySlice(barraGerencia.value, { week: true, mat: true });
  // cada (mês, semana) escolhido entra com a sua meta e o seu realizado; quem fez mais que a meta conta só até a meta daquela semana
  const total = new Map<string, { emp: typeof employees.value[number]; realizado: number; contado: number; meta: number }>();
  for (const mes of mesesNum.value) {
    for (const w of semanasEsc) {
      const slice = doPeriodo.filter((sub) => semanaDaSub(sub) === w && mesDaSub(sub) === mes);
      const dia = faixaDaSemana(filters.ano, mes, w).ini;
      let roster = filterObserverRoster(employees.value, {
        gerencia: filters.gerencia,
        gerente: filters.gerente,
        coordenador: filters.coordenador,
        periodoInicio: `${filters.ano}-${String(mes).padStart(2, "0")}-${String(dia).padStart(2, "0")}`,
      });
      if (ativo(viz.base)) roster = roster.filter((e) => casa(viz.base, e.base));
      if (viz.processo) {
        const presentes = new Set<string>();
        for (const sub of slice) presentes.add(normMatricula(matchSubmissionToEmployee(sub, idx)?.matricula ?? sub.matricula));
        roster = roster.filter((e) => presentes.has(normMatricula(e.matricula)));
      }
      const { counts, extras } = tallyObserverRecords(roster, employees.value, slice);
      for (const emp of extras.length ? [...roster, ...extras] : roster) {
        const key = normMatricula(emp.matricula);
        const g = goalForColaborador(emp.matricula, emp.gerencia, filters.ano, mes, w, emp.funcao, emp.desligado_em);
        const real = counts.get(key) ?? 0;
        const a = total.get(key) ?? { emp, realizado: 0, contado: 0, meta: 0 };
        a.realizado += real;
        a.contado += Math.min(real, g.semanal);
        a.meta += g.semanal;
        total.set(key, a);
      }
    }
  }
  const lista = [...total.entries()];
  const shorts = uniqueChartLabels(
    lista.map(([, a]) => a.emp.nome || a.emp.nome_completo.split(/\s+/)[0] || a.emp.matricula),
  );
  return lista.map(([key, a], i) => ({
    matricula: key,
    nome: a.emp.nome_completo || a.emp.nome,
    short: shorts[i]!,
    realizado: a.realizado,
    contado: a.contado,
    meta: a.meta,
    funcao: a.emp.funcao || "—",
    coordenador: a.emp.coordenador?.trim() || "",
  })).filter(semMetaSemRealizado);
}

const observerRows = computed(() => observadoresDasSemanas(semanasNum.value));

/** Meta total de CADA uma das 4 semanas (ela muda de semana para semana: férias, atestados, ajustes em Configurar Metas). */
const metaPorSemana = computed(() =>
  [1, 2, 3, 4].map((w) => {
    const rows = observadoresDasSemanas([w]);
    const doObs = viz.matricula ? rows.filter((x) => x.matricula === viz.matricula) : rows;
    return doObs.reduce((total, r) => total + r.meta, 0);
  }),
);


// Ordenação do gráfico "Observações Realizadas na Semana": abre sempre do maior para o menor (null = ordem do cadastro)
const ordemObs = ref<"desc" | "asc" | null>("desc");
const observerRowsOrd = computed(() => {
  // quem está com meta 0 (ex.: desligado) não aparece no gráfico, nome incluído; os KPIs seguem usando todos
  const rows = observerRows.value.filter((r) => r.meta > 0);
  if (!ordemObs.value) return rows;
  const dir = ordemObs.value === "desc" ? -1 : 1;
  return [...rows].sort((a, b) => dir * (a.contado - b.contado) || a.nome.localeCompare(b.nome, "pt-BR"));
});

// ─── Compartilhar imagem (WhatsApp) ──────────────────────────────────────────
const compartilharAberto = ref(false);
const gerandoImg = ref(false);
const ordemImg = ref<"desc" | "asc" | "az">("desc");
const imagens = ref<{ url: string; blob: Blob; nome: string }[]>([]);
const coordImg = ref("Todos");
const modoImg = ref<"unico" | "secoes" | "separadas">("unico");

const linhasImg = computed(() =>
  observerRows.value.map((r) => ({
    nome: r.nome, funcao: r.funcao, realizado: r.contado, meta: r.meta, coordenador: r.coordenador,
  })),
);
const opcoesCoord = computed(() => ["Todos", ...coordenadoresDe(linhasImg.value)]);

function limparImagens() {
  imagens.value.forEach((i) => URL.revokeObjectURL(i.url));
  imagens.value = [];
}

function periodoTexto() {
  const semanasTxt = semanasNum.value.map((n) => `${n}ª`).join(", ");
  return `${semanasTxt} ${semanasNum.value.length > 1 ? "semanas" : "semana"} · ${mesLabel.value}/${filters.ano}`;
}

function filtrosTexto() {
  const f: string[] = [];
  if (ativo(filters.gerencia)) f.push(`Gerência ${rotulo(filters.gerencia)}`);
  if (ativo(filters.gerente)) f.push(`Gerente ${rotulo(filters.gerente)}`);
  if (ativo(filters.coordenador)) f.push(`Coord. ${rotulo(filters.coordenador)}`);
  if (ativo(viz.base)) f.push(`Base ${rotulo(viz.base)}`);
  if (viz.processo) f.push(labelProcesso(viz.processo));
  return f;
}

function slug(txt: string) {
  return txt.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

async function gerarImagens() {
  gerandoImg.value = true;
  try {
    const filtros = filtrosTexto();
    const base = { titulo: "Observações da Semana", periodo: periodoTexto(), ordem: ordemImg.value };
    const mes = mesesNum.value.map((m) => String(m).padStart(2, "0")).join("-");
    const prefixo = `observacoes-${filters.ano}-${mes}-sem${semanasNum.value.join("-")}`;
    const chipCoord = (c: string) => (filtros.includes(`Coord. ${c}`) ? filtros : [...filtros, `Coord. ${c}`]);
    const nova: { blob: Blob; nome: string }[] = [];
    const empilhar = (blobs: Blob[], sufixo: string) =>
      blobs.forEach((blob, i) =>
        nova.push({ blob, nome: `${prefixo}${sufixo}${blobs.length > 1 ? `-parte${i + 1}` : ""}.png` }),
      );
    const doCoord = (c: string) =>
      linhasImg.value.filter((l) => (l.coordenador?.trim() || SEM_COORDENADOR) === c);

    if (coordImg.value !== "Todos") {
      const c = coordImg.value;
      empilhar(await gerarRankingPng({ ...base, filtros: chipCoord(c), linhas: doCoord(c) }), `-${slug(c)}`);
    } else if (modoImg.value === "separadas") {
      for (const c of coordenadoresDe(linhasImg.value)) {
        empilhar(await gerarRankingPng({ ...base, filtros: chipCoord(c), linhas: doCoord(c) }), `-${slug(c)}`);
      }
    } else {
      empilhar(
        await gerarRankingPng({ ...base, filtros, linhas: linhasImg.value, agrupar: modoImg.value === "secoes" }),
        modoImg.value === "secoes" ? "-por-coordenador" : "",
      );
    }
    limparImagens();
    imagens.value = nova.map((n) => ({ ...n, url: URL.createObjectURL(n.blob) }));
  } catch {
    $q.notify({ type: "negative", message: "Não foi possível gerar a imagem.", position: "top" });
  } finally {
    gerandoImg.value = false;
  }
}

async function abrirCompartilhar() {
  // Segue a ordem escolhida no gráfico; sem escolha, o ranking (maior → menor)
  ordemImg.value = ordemObs.value ?? "desc";
  coordImg.value = "Todos";
  modoImg.value = "unico";
  compartilharAberto.value = true;
  await gerarImagens();
}

const baixandoImg = ref(false);

/**
 * Baixa uma imagem por vez, com intervalo: o Chrome descarta os downloads que passam de ~10 numa rajada
 * (com muitos coordenadores, os últimos da lista, como a Rafaela, não chegavam).
 */
async function baixarImagens() {
  if (baixandoImg.value) return;
  baixandoImg.value = true;
  try {
    const lista = [...imagens.value];
    for (let i = 0; i < lista.length; i++) {
      if (!compartilharAberto.value) break; // janela fechada: as imagens já foram liberadas
      const a = document.createElement("a");
      a.href = lista[i]!.url;
      a.download = lista[i]!.nome;
      document.body.appendChild(a);
      a.click();
      a.remove();
      if (i < lista.length - 1) await new Promise((r) => window.setTimeout(r, 500));
    }
  } finally {
    baixandoImg.value = false;
  }
}

async function compartilharImagens() {
  const arquivos = imagens.value.map((im) => new File([im.blob], im.nome, { type: "image/png" }));
  if (navigator.canShare?.({ files: arquivos })) {
    try {
      await navigator.share({ files: arquivos, title: "Observações da Semana" });
    } catch (e) {
      if ((e as DOMException).name !== "AbortError") {
        $q.notify({ type: "negative", message: "Não foi possível compartilhar.", position: "top" });
      }
    }
    return;
  }
  // Navegador sem compartilhamento de arquivos (comum no computador): baixa para anexar no WhatsApp
  await baixarImagens();
  $q.notify({
    type: "info",
    message: "Imagem baixada. Anexe no WhatsApp (ou use Copiar e cole na conversa).",
    position: "top",
    timeout: 5000,
  });
}

async function copiarImagem(blob: Blob) {
  try {
    await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
    $q.notify({ type: "positive", message: "Imagem copiada. Cole na conversa do WhatsApp.", position: "top", timeout: 2500 });
  } catch {
    $q.notify({ type: "warning", message: "Este navegador não permite copiar a imagem. Use Baixar.", position: "top" });
  }
}

const conformidadePorObservador = computed(() => {
  const filteredIds = new Set(filteredSubs.value.map(s => s.id));
  // contagens prontas do banco (respostas e conformes por checklist)
  const filteredCont = (contagens.value ?? []).filter(c => filteredIds.has(c.submission_id));
  const map: Record<string, { nome: string; total: number; conformes: number }> = {};
  for (const s of filteredSubs.value) {
    if (!map[s.matricula]) map[s.matricula] = { nome: s.observador, total: 0, conformes: 0 };
  }
  const subPorId = new Map(filteredSubs.value.map(s => [s.id, s]));
  for (const c of filteredCont) {
    const sub = subPorId.get(c.submission_id);
    if (!sub) continue;
    if (!map[sub.matricula]) map[sub.matricula] = { nome: sub.observador, total: 0, conformes: 0 };
    map[sub.matricula]!.total += c.linhas;
    map[sub.matricula]!.conformes += c.conformes;
  }
  return Object.entries(map)
    .map(([matricula, d]) => ({
      matricula, nome: d.nome,
      totalObs: filteredSubs.value.filter(s => s.matricula === matricula).length,
      total: d.total, conformes: d.conformes,
    }))
    .sort((a, b) => b.totalObs - a.totalObs);
});

// ─── Meta ────────────────────────────────────────────────────────────────────

const metaTotal = computed(() => {
  const rows = viz.matricula
    ? observerRows.value.filter((x) => x.matricula === viz.matricula)
    : observerRows.value;
  return rows.reduce((total, r) => total + r.meta, 0);
});

// Observações contadas: cada observador conta no máximo até a sua meta (quem fez 5 com meta 2 conta 2)
const totalContado = computed(() => {
  const rows = viz.matricula
    ? observerRows.value.filter((x) => x.matricula === viz.matricula)
    : observerRows.value;
  return rows.reduce((total, r) => total + r.contado, 0);
});

// Atingimento = soma das observações contadas ÷ soma das metas (mesmo cálculo do BI: Realizado ÷ Meta).
const atingimento = computed(() => {
  if (metaTotal.value === 0) return "—";
  return `${Math.round((totalContado.value / metaTotal.value) * 100)}%`;
});

// Observadores ativos: os mesmos que aparecem no gráfico (meta maior que 0; desligados ficam de fora)
const totalObservadores = computed(() => {
  const rows = viz.matricula
    ? observerRows.value.filter((x) => x.matricula === viz.matricula)
    : observerRows.value;
  return rows.filter((r) => r.meta > 0).length;
});

// ─── KPI ────────────────────────────────────────────────────────────────────
const kpis = computed(() => [
  { label: "Total de Observadores", value: loading.value ? "…" : String(totalObservadores.value), icon: "mdi-account-group", color: "deep-purple" },
  { label: "Total de Observações", value: loading.value ? "…" : fmtN(totalContado.value), icon: "mdi-eye-check", color: "primary" },
  { label: "Meta da Semana", value: loading.value ? "…" : String(metaTotal.value), icon: "mdi-bullseye-arrow", color: "teal" },
  { label: "Bases Cobertas", value: loading.value ? "…" : String(basesCovertas.value), icon: "mdi-map-marker-radius", color: "orange" },
  { label: "Atingimento", value: loading.value ? "…" : atingimento.value, icon: "mdi-check-circle", color: "positive" }
]);

// ─── Paleta CGB ──────────────────────────────────────────────────────────────
const C = {
  d1:  "#5C0F1A",
  d2:  "#7B1728",
  p:   "#8B1C2B",
  m:   "#A82336",
  l1:  "#C4364E",
  l2:  "#D95A6E",
  l3:  "#E8909C",
};

// ─── Helpers ─────────────────────────────────────────────────────────────────
function grad(top: string, bot: string) {
  return { type: "linear" as const, x: 0, y: 0, x2: 0, y2: 1,
    colorStops: [{ offset: 0, color: top }, { offset: 1, color: bot }] };
}

function tooltipSkin(trigger: "axis" | "item") {
  return {
    trigger,
    backgroundColor: chartInk.tipBg,
    borderColor: chartInk.tipBorder,
    borderWidth: 1,
    padding: [12, 14] as [number, number],
    textStyle: { color: chartInk.tipText, fontSize: 12, fontWeight: 500 as const },
    extraCssText: "border-radius:12px;box-shadow:0 16px 40px rgba(0,0,0,.45);max-width:min(320px, calc(100vw - 16px));white-space:normal;word-break:break-word;",
  };
}

function tipHtml(title: string, rows: { label: string; value: string; color?: string }[], foot?: string) {
  const t = chartInk.tipText;
  const m = chartInk.tipMuted;
  const body = rows
    .map((r) =>
      `<div style="display:flex;justify-content:space-between;gap:20px;align-items:baseline;margin-top:6px">`
      + `<span style="color:${m};font-size:11px;font-weight:600;letter-spacing:.02em">${r.label}</span>`
      + `<span style="color:${r.color ?? t};font-size:13px;font-weight:800">${r.value}</span>`
      + `</div>`,
    )
    .join("");
  const hint = foot
    ? `<div style="color:${m};font-size:10px;margin-top:8px;opacity:.9">${foot}</div>`
    : "";
  return `<div style="min-width:168px;color:${t};font-family:inherit">`
    + `<div style="font-weight:800;font-size:14px;line-height:1.25;color:${t}">${title}</div>`
    + body
    + hint
    + `</div>`;
}

const BASE_NOME: Record<string, string> = {
  BCB: "Bacabal",
  BDC: "Barra do Corda",
  ITM: "Imperatriz",
  PDS: "Pedreiras",
  PDT: "Presidente Dutra",
  STI: "Santa Inês",
};

function nomeBase(code: string) {
  return BASE_NOME[code] ? `${BASE_NOME[code]} (${code})` : code;
}

function numVal(v: unknown): number {
  if (typeof v === "number") return v;
  if (v && typeof v === "object" && "value" in (v as object)) return Number((v as { value: number }).value) || 0;
  return Number(v) || 0;
}

const silentYAxis = {
  type: "value" as const,
  splitLine: { show: false },
  axisLabel: { show: false },
  axisTick: { show: false },
  axisLine: { show: false }
};

function cleanXAxis(data: string[], extra: Record<string, unknown> = {}) {
  return {
    type: "category" as const,
    data,
    axisLine: { lineStyle: { color: chartInk.split } },
    axisTick: { show: false },
    splitLine: { show: false },
    axisPointer: { show: false },
    axisLabel: { color: chartInk.axis, fontSize: 11, ...extra }
  };
}

// ─── Observações Realizadas na Semana ─────────────────────────────────────────
/** Lupa: mostra todos os observadores de uma vez (sem rolagem), para tirar um print só. */
const verTodosObs = ref(false);

// Com a lupa e muitos nomes, o gráfico é quebrado em várias linhas (cada uma com seu eixo) para
// nada ficar um em cima do outro. Tudo continua numa única imagem.
const obsWrap = ref<HTMLElement | null>(null);
const larguraObs = ref(1400);
const PX_POR_NOME = 52;
const ALTURA_LINHA_OBS = 210;
const porLinhaObs = computed(() =>
  verTodosObs.value ? Math.max(12, Math.floor(larguraObs.value / PX_POR_NOME)) : Number.MAX_SAFE_INTEGER,
);
const linhasObs = computed(() =>
  verTodosObs.value ? Math.max(1, Math.ceil(observerRowsOrd.value.length / porLinhaObs.value)) : 1,
);
const alturaObs = computed(() =>
  verTodosObs.value ? Math.max(380, linhasObs.value * ALTURA_LINHA_OBS + 24) : 300,
);

let roObs: ResizeObserver | null = null;
onMounted(() => {
  if (!obsWrap.value) return;
  larguraObs.value = obsWrap.value.clientWidth || larguraObs.value;
  roObs = new ResizeObserver(() => { larguraObs.value = obsWrap.value?.clientWidth || larguraObs.value; });
  roObs.observe(obsWrap.value);
});
onBeforeUnmount(() => roObs?.disconnect());

const barObservadores = computed(() => {
  const rows = observerRowsOrd.value;
  const maxY = Math.max(2, ...rows.map(r => Math.max(r.contado, r.meta)), 0) + 1.8;
  const okColor = chartInk.ok;
  const missColor = chartInk.miss;
  const metaTick = chartInk.meta;
  const todos = verTodosObs.value;
  const porLinha = porLinhaObs.value;
  const multi = todos && rows.length > porLinha;
  const visible = todos ? rows.length : Math.min(18, Math.max(8, rows.length));
  const labelHalo = {
    textBorderColor: chartInk.halo,
    textBorderWidth: 3,
  };

  // Quando o realizado fica logo abaixo da meta, o número da barra bateria no tracinho da meta:
  // nesse caso o número sobe acima do tracinho (e o número da meta sobe junto).
  const alturaPlot = multi ? ALTURA_LINHA_OBS - 104 : alturaObs.value - 40 - (todos ? 62 : 78);
  const pxPorUnidade = alturaPlot / maxY;
  const pos = (r: { contado: number; meta: number }) => posicionarRotulos(r.contado, r.meta, pxPorUnidade);

  // Cada "bloco" é uma linha do gráfico (ou o gráfico inteiro, se não precisar quebrar).
  const blocos = multi
    ? Array.from({ length: Math.ceil(rows.length / porLinha) }, (_, c) => ({ ini: c * porLinha, rows: rows.slice(c * porLinha, (c + 1) * porLinha) }))
    : [{ ini: 0, rows }];

  const series = blocos.flatMap((bl, i) => [
    {
      name: "Realizado",
      type: "bar" as const,
      xAxisIndex: i,
      yAxisIndex: i,
      data: bl.rows.map(r => ({
        value: r.contado,
        itemStyle: {
          color: r.realizado >= r.meta
            ? grad(chartInk.okHi, okColor)
            : grad(chartInk.missHi, chartInk.missBar),
          borderRadius: [6, 6, 0, 0],
          opacity: !viz.matricula || r.matricula === viz.matricula ? 1 : 0.22,
          shadowColor: r.realizado >= r.meta ? "rgba(74,222,128,.28)" : "rgba(244,63,94,.35)",
          shadowBlur: 6,
          shadowOffsetY: 3,
        },
        label: {
          color: r.realizado >= r.meta ? okColor : missColor,
          offset: [0, -pos(r).barUp],
        },
      })),
      barMaxWidth: 22,
      cursor: "pointer",
      label: {
        opacity: 1, // o número não esmaece com a barra (ficaria cinza no fundo branco)
        show: true,
        position: "top" as const,
        distance: 2,
        fontSize: 11,
        fontWeight: "bold" as const,
        formatter: (p: { value: number }) => String(p.value),
        ...labelHalo,
      },
    },
    {
      name: "Meta",
      type: "scatter" as const,
      xAxisIndex: i,
      yAxisIndex: i,
      data: bl.rows.map(r => ({
        value: [r.short, r.meta],
        label: { position: pos(r).metaPos, distance: pos(r).metaDist },
      })),
      symbol: "rect",
      symbolSize: [20, 5],
      cursor: "pointer",
      itemStyle: { color: "transparent", borderWidth: 0 },
      z: 10,
      label: {
        show: true,
        position: "top" as const,
        distance: 8,
        fontSize: 11,
        fontWeight: "bold" as const,
        color: metaTick,
        ...labelHalo,
        formatter: (p: { value: [string, number]; dataIndex: number }) => {
          const r = bl.rows[p.dataIndex];
          if (r && r.contado === r.meta) return "";
          return String(p.value[1]);
        },
      },
      emphasis: { scale: false },
    },
    {
      name: "Meta traço",
      type: "custom" as const,
      xAxisIndex: i,
      yAxisIndex: i,
      silent: true,
      animation: false,
      z: 11,
      data: bl.rows.map((r, idx) => [idx, r.meta, !viz.matricula || r.matricula === viz.matricula ? 1 : 0.22]),
      renderItem: (_p: unknown, api: { value: (d: number) => number; coord: (v: number[]) => number[] }) => {
        const [cx, cy] = api.coord([api.value(0), api.value(1)]) as [number, number];
        return {
          type: "line",
          shape: { x1: cx - 11, y1: cy, x2: cx + 11, y2: cy },
          style: { stroke: metaTick, lineWidth: 2, opacity: api.value(2), shadowColor: chartInk.metaHalo, shadowBlur: 3 },
        };
      },
    },
  ]);

  return {
    tooltip: {
      ...tooltipSkin("axis"),
      formatter: (params: { seriesName: string; seriesIndex: number; dataIndex: number }[]) => {
        const first = params[0];
        if (!first) return "";
        const r = rows[Math.floor(first.seriesIndex / 3) * (multi ? porLinha : rows.length) + first.dataIndex];
        if (!r) return "";
        return tipRealizadoMeta({
          nome: r.nome, funcao: r.funcao, realizado: r.realizado, meta: r.meta,
          rotuloMeta: "Meta da semana",
          notaRealizado: r.realizado > r.contado ? `conta ${r.contado}` : undefined,
          dica: "Clique para filtrar este observador",
        });
      },
    },
    grid: multi
      ? blocos.map((_, i) => ({ left: 8, right: 8, top: i * ALTURA_LINHA_OBS + 34, height: ALTURA_LINHA_OBS - 104 }))
      : { left: 8, right: 8, top: 40, bottom: todos ? 62 : 78 },
    // Com a lupa ligada não há rolagem: o gráfico inteiro cabe na tela.
    dataZoom: todos ? [] : [
      {
        type: "inside" as const,
        startValue: 0, endValue: visible - 1,
        zoomOnMouseWheel: false,
        moveOnMouseWheel: true,
      },
      {
        type: "slider" as const,
        bottom: 4,
        height: 16,
        startValue: 0, endValue: visible - 1,
        brushSelect: false,
        showDetail: false,
        showDataShadow: false,
        borderRadius: 10,
        borderColor: chartInk.split,
        backgroundColor: "rgba(148,163,184,.12)",
        fillerColor: "rgba(251,113,133,0.28)",
        handleSize: "110%",
        handleStyle: {
          color: "#fff",
          borderColor: chartInk.miss,
          borderWidth: 2,
        },
        moveHandleSize: 6,
      },
    ],
    xAxis: blocos.map((bl, i) => ({
      ...cleanXAxis(bl.rows.map(r => r.short), { fontSize: 10, interval: 0, rotate: 28 }),
      axisPointer: { show: true, type: "shadow" as const, shadowStyle: { color: "rgba(148,163,184,.14)" }, z: 0 },
      gridIndex: i,
    })),
    yAxis: blocos.map((_, i) => ({ ...silentYAxis, min: 0, max: maxY, gridIndex: i })),
    series,
  };
});

/**
 * Posição do número na Evolução Semanal: vale → abaixo (a curva suave sobe e cortaria o topo);
 * rampa → desloca para o lado oposto à diagonal da linha.
 */
function rotuloLinhaSemana(data: number[], i: number): {
  position: "top" | "bottom";
  distance: number;
  offset: [number, number];
} {
  const v = data[i] ?? 0;
  const prev = data[i - 1] ?? v;
  const next = data[i + 1] ?? v;
  const isValley = v < prev && v < next;
  const rising = prev < v;
  const falling = prev > v;

  if (isValley) {
    return { position: "bottom", distance: 16, offset: [0, 0] };
  }
  // Em subida a linha vem da esquerda/baixo → empurra o número para a direita;
  // em descida, para a esquerda — evita o traço atravessar o dígito.
  if (rising && !falling) return { position: "top", distance: 18, offset: [12, -2] };
  if (falling) return { position: "top", distance: 18, offset: [-12, -2] };
  return { position: "top", distance: 18, offset: [0, 0] };
}

// ─── Evolução Semanal ────────────────────────────────────────────────────────
const lineWeekly = computed(() => {
  const weekData = [1, 2, 3, 4].map(s => bySemana.value[s] ?? 0);
  // Meta de cada semana (muda de uma semana para outra)
  const metas = metaPorSemana.value;
  const topo = Math.max(...weekData, ...metas, 1);
  const maxY = topo * 1.18;
  const SEMANAS = ["1ª Semana", "2ª Semana", "3ª Semana", "4ª Semana"];

  // Posição dos números: o do realizado e o da meta sempre ficam em lados opostos do traço quando estão próximos,
  // para nunca se sobrepor. (px aproximado: 260px de gráfico menos as margens.)
  const pxPorUnidade = (260 - 52 - 44) / maxY;
  const lados = weekData.map((v, i) => {
    const m = metas[i] ?? 0;
    const dPx = (m - v) * pxPorUnidade; // > 0: meta acima do realizado
    const perto = m > 0 && Math.abs(dPx) < 38;
    const base = rotuloLinhaSemana(weekData, i);
    if (perto && dPx > 0) {
      return { real: { position: "bottom" as const, distance: 16, offset: [0, 0] as [number, number] }, meta: "top" as const };
    }
    if (perto) {
      return { real: { position: "top" as const, distance: 18, offset: [0, 0] as [number, number] }, meta: "bottom" as const };
    }
    return { real: base, meta: "top" as const };
  });
  const temVale = lados.some((l) => l.real.position === "bottom" || l.meta === "bottom");
  return {
    tooltip: {
      ...tooltipSkin("axis"),
      formatter: (p: { name: string; value: unknown }[]) => {
        const v = numVal(p[0]?.value);
        const total = weekData.reduce((a, b) => a + b, 0);
        const pct = total ? Math.round((v / total) * 1000) / 10 : 0;
        const i = SEMANAS.indexOf(p[0]?.name ?? "");
        return tipRealizadoMeta({
          nome: p[0]?.name ?? "Semana",
          funcao: `${String(pct).replace(".", ",")}% das observações do mês`,
          realizado: v,
          meta: metas[i] ?? 0,
          rotuloMeta: "Meta da semana",
          dica: "Clique para abrir esta semana",
        });
      },
    },
    grid: { left: 12, right: 28, top: 52, bottom: temVale ? 44 : 32 },
    // ponteiro do eixo ligado: sem ele o balão por eixo não abre (faixa suave atrás da semana sob o mouse)
    xAxis: {
      ...cleanXAxis(["1ª Semana","2ª Semana","3ª Semana","4ª Semana"]),
      axisLine: { show: false },
      axisPointer: { show: true, type: "shadow" as const, shadowStyle: { color: "rgba(148,163,184,.14)" }, z: 0 },
    },
    yAxis: { ...silentYAxis, min: 0, max: maxY },
    series: [{
      type: "line" as const,
      data: weekData.map((v, i) => {
        const rotulo = lados[i]!.real;
        return {
          value: v,
          itemStyle: { opacity: semanasNum.value.includes(i + 1) ? 1 : 0.35 },
          label: {
            position: rotulo.position,
            distance: rotulo.distance,
            offset: rotulo.offset,
          },
        };
      }),
      smooth: 0.3,
      symbol: "circle",
      symbolSize: 14,
      cursor: "pointer",
      lineStyle: { color: C.p, width: 3, shadowColor: "rgba(139,28,43,.35)", shadowBlur: 10 },
      itemStyle: { color: C.p, borderColor: "#fff", borderWidth: 3, shadowColor: "rgba(139,28,43,.45)", shadowBlur: 10 },
      areaStyle: { color: grad(C.p + "50", C.p + "06") },
      label: {
        opacity: 1,
        show: true,
        fontSize: 13,
        fontWeight: "bold" as const,
        color: C.p,
        textBorderColor: chartInk.halo,
        textBorderWidth: 3,
        formatter: (p: { value: number }) => String(p.value),
      },
    },
    // Meta de cada semana: traço + número, igual à meta dos observadores
    {
      name: "Meta",
      type: "scatter" as const,
      silent: true,
      symbol: "rect",
      symbolSize: [44, 6],
      itemStyle: { color: "transparent", borderWidth: 0 },
      z: 10,
      data: metas.map((m, i) => ({
        value: [SEMANAS[i]!, m],
        label: { position: lados[i]!.meta, distance: 10 },
      })),
      label: rotuloValor({
        show: true,
        color: chartInk.meta,
        textBorderColor: chartInk.halo,
        textBorderWidth: 3,
        formatter: (p: { value: [string, number] }) => (p.value[1] ? String(p.value[1]) : ""),
      }),
    },
    {
      name: "Meta traço",
      type: "custom" as const,
      silent: true,
      animation: false,
      z: 11,
      data: metas.map((m, i) => [i, m]),
      renderItem: (_p: unknown, api: { value: (d: number) => number; coord: (v: number[]) => number[] }) => {
        const [cx, cy] = api.coord([api.value(0), api.value(1)]) as [number, number];
        return {
          type: "line",
          shape: { x1: cx - 22, y1: cy, x2: cx + 22, y2: cy },
          style: { stroke: chartInk.meta, lineWidth: 3, lineCap: "round", shadowColor: chartInk.metaHalo, shadowBlur: 4 },
        };
      },
    }],
  };
});

// ─── Observações por Base ────────────────────────────────────────────────────
const baseColorPalette: [string, string][] = [
  [C.p, C.l1], [C.d2, C.m], [C.m, C.l2], [C.d1, C.p], [C.l1, C.l3]
];

const barBase = computed(() => {
  const entries = Object.entries(byBase.value).sort((a, b) => b[1] - a[1]);
  return {
    tooltip: {
      ...tooltipSkin("item"),
      formatter: (p: { name: string; value: unknown }) => {
        const v = numVal(p.value);
        const total = entries.reduce((a, [, n]) => a + n, 0);
        const pct = total ? Math.round((v / total) * 1000) / 10 : 0;
        return tipHtml(nomeBase(p.name), [
          { label: "Observações", value: String(v), color: chartInk.miss },
          { label: "Desta semana", value: `${String(pct).replace(".", ",")}%` },
        ], "Clique para ver só esta base");
      },
    },
    grid: { left: 12, right: 12, top: 44, bottom: 40 },
    xAxis: cleanXAxis(entries.map(([nome]) => nome), { interval: 0, hideOverlap: false }),
    yAxis: { show: false },
    series: [{
      type: "bar" as const,
      data: entries.map(([nome, v]) => ({
        value: v,
        itemStyle: { opacity: !ativo(viz.base) || marcado(viz.base, nome) ? 1 : 0.22 },
      })),
      barMaxWidth: 56,
      cursor: "pointer",
      itemStyle: {
        borderRadius: [10, 10, 0, 0],
        color: (params: { dataIndex: number }) => grad(...baseColorPalette[params.dataIndex % 5]!),
        shadowColor: "rgba(139,28,43,.2)",
        shadowBlur: 8,
        shadowOffsetY: 4
      },
      emphasis: { itemStyle: { shadowBlur: 18, shadowColor: "rgba(139,28,43,.4)" } },
      label: { opacity: 1, show: true, position: "top" as const, fontSize: 13, fontWeight: "bold" as const, color: C.p, distance: 6 }
    }]
  };
});

// ─── Observações por Processo (auditagem type) ────────────────────────────────
const byProcesso = computed(() => {
  const m: Record<string, number> = {};
  for (const s of subsWeekNoProc.value) {
    const tipo = auditagemKey(s);
    m[tipo] = (m[tipo] ?? 0) + 1;
  }
  return m;
});

const processoKeys = computed(() =>
  Object.entries(byProcesso.value).sort((a, b) => b[1] - a[1]).map(([k]) => k),
);

const barProcesso = computed(() => {
  const keys = processoKeys.value;
  const processoColors: [string, string][] = [[C.p, C.l1], [C.l1, C.l3], [C.d2, C.m], [C.m, C.l2]];
  const labels = keys.map(labelProcesso);
  const data = keys.map(l => byProcesso.value[l] ?? 0);
  return {
    tooltip: {
      ...tooltipSkin("item"),
      formatter: (p: { name: string; value: unknown; dataIndex: number }) => {
        const v = numVal(p.value);
        const total = data.reduce((a, b) => a + b, 0);
        const pct = total ? Math.round((v / total) * 1000) / 10 : 0;
        return tipHtml(p.name, [
          { label: "Observações", value: String(v), color: chartInk.miss },
          { label: "Desta semana", value: `${String(pct).replace(".", ",")}%` },
        ], "Clique para ver só este processo");
      },
    },
    grid: { left: 12, right: 12, top: 52, bottom: 40 },
    xAxis: cleanXAxis(labels, { interval: 0, hideOverlap: false, width: 88, overflow: "break" }),
    yAxis: silentYAxis,
    series: [{
      type: "bar" as const,
      data: keys.map((code, i) => ({
        value: data[i],
        itemStyle: { opacity: !viz.processo || viz.processo === code ? 1 : 0.22 },
      })),
      barMaxWidth: 80,
      barMinHeight: 4,
      cursor: "pointer",
      itemStyle: {
        borderRadius: [10, 10, 0, 0],
        color: (params: { dataIndex: number }) => grad(...processoColors[params.dataIndex % processoColors.length]!),
        shadowColor: "rgba(139,28,43,.25)",
        shadowBlur: 10,
        shadowOffsetY: 4
      },
      emphasis: { itemStyle: { shadowBlur: 20, shadowColor: "rgba(139,28,43,.45)" } },
      label: { opacity: 1, show: true, position: "top" as const, fontSize: 14, fontWeight: "bold" as const, color: C.p, distance: 8 }
    }]
  };
});

// ─── Distribuição por Semana ──────────────────────────────────────────────────
const donutWeekly = computed(() => {
  const semColors = [C.p, C.m, C.l1, C.d1];
  const donutData = [1, 2, 3, 4].map((s, i) => ({
    value: bySemana.value[s] ?? 0,
    name: `${s}ª Semana`,
    labelLine: { show: (bySemana.value[s] ?? 0) > 0 },
    itemStyle: {
      color: semColors[i],
      opacity: semanasNum.value.includes(s) ? 1 : 0.35,
    },
  }));
  const donutTotal = donutData.reduce((sum, d) => sum + d.value, 0);
  return {
    tooltip: {
      ...tooltipSkin("item"),
      formatter: (p: { name: string; value: unknown; percent: number }) => {
        const v = numVal(p.value);
        return tipHtml(p.name, [
          { label: "Observações", value: String(v), color: chartInk.miss },
          { label: "Do mês", value: `${(p.percent ?? 0).toFixed(1).replace(".", ",")}%` },
        ], "Clique para abrir esta semana");
      },
    },
    legend: {
      bottom: 4, left: "center",
      itemWidth: 10, itemHeight: 10, itemGap: 14,
      textStyle: { color: chartInk.muted, fontSize: 11 }
    },
    title: {
      text: String(donutTotal),
      subtext: "observações",
      left: "49.5%",
      top: "33%",
      textAlign: "center",
      textStyle: { fontSize: 28, fontWeight: "bold" as const, color: C.p, lineHeight: 32 },
      subtextStyle: { fontSize: 11, color: chartInk.faint, lineHeight: 20 }
    },
    series: [{
      type: "pie" as const,
      radius: ["40%", "60%"],
      center: ["50%", "44%"],
      avoidLabelOverlap: true,
      cursor: "pointer",
      // Rótulo de dados fora de cada fatia: quantidade + % do mês (fatias vazias sem rótulo).
      label: {
        show: true,
        position: "outside" as const,
        formatter: (p: { value: unknown; percent: number }) => {
          const v = numVal(p.value);
          if (!v) return "";
          return `{v|${v}}\n{p|${(p.percent ?? 0).toFixed(0)}%}`;
        },
        rich: {
          v: { fontSize: 13, fontWeight: "bold" as const, color: chartInk.title, lineHeight: 16, align: "center" as const },
          p: { fontSize: 10, color: chartInk.muted, lineHeight: 13, align: "center" as const },
        },
      },
      labelLine: { show: true, length: 8, length2: 8, lineStyle: { color: chartInk.faint } },
      itemStyle: { borderRadius: 8, borderColor: "#fff", borderWidth: 3 },
      emphasis: {
        scale: true,
        scaleSize: 6,
        label: { show: true },
        itemStyle: { shadowBlur: 20, shadowColor: "rgba(0,0,0,.2)" }
      },
      data: donutData
    }]
  };
});
</script>

<style scoped lang="scss">
// ── Brand token ──────────────────────────────────────────────────────────────
$brand: #8B1C2B;
$brand-hover: #a52234;
$brand-text: #fff;
$inactive-bg: #f1f5f9;
$inactive-text: #475569;
$border: #e2e8f0;
$label-color: var(--poc-muted);

// ── Page ─────────────────────────────────────────────────────────────────────
.acomp-page {
  background: #f8fafc;
  min-height: 100vh;
}

.chart-hit {
  cursor: pointer;
}

// ── Filter bar wrapper ────────────────────────────────────────────────────────
.filter-bar {
  background: #fff;
  border-bottom: 1px solid $border;
  box-shadow: 0 2px 12px rgba(0,0,0,.06);
  padding: 10px 20px 6px;
  position: sticky;
  top: 0;
  z-index: 100;
}

.filter-bar__inner {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

// ── Row ──────────────────────────────────────────────────────────────────────
.filter-row {
  display: flex;
  align-items: flex-end;
  gap: 12px;
  flex-wrap: wrap;
}

// ── Group ────────────────────────────────────────────────────────────────────
.fgroup {
  display: flex;
  flex-direction: column;
  gap: 4px;

  &--grow { flex: 1; }
}

.fgroup__label {
  font-size: 10px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: .8px;
  color: $label-color;
  line-height: 1;
}

// ── Pill group ───────────────────────────────────────────────────────────────
.pill-group {
  display: flex;
  gap: 4px;
  flex-wrap: wrap;
}

// ── Pill button ───────────────────────────────────────────────────────────────
.pill {
  display: inline-flex;
  align-items: center;
  height: 30px;
  padding: 0 12px;
  border: 1.5px solid $border;
  border-radius: 999px;
  background: $inactive-bg;
  color: $inactive-text;
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  transition: background .18s, color .18s, border-color .18s, box-shadow .18s, transform .1s;
  white-space: nowrap;
  line-height: 1;
  outline: none;

  &:hover:not(.pill--active) {
    border-color: $brand;
    color: $brand;
    background: rgba($brand, .05);
  }

  &:active {
    transform: scale(.96);
  }

  &--active {
    background: $brand;
    color: $brand-text;
    border-color: $brand;
    box-shadow: 0 2px 8px rgba($brand, .35);
    font-weight: 600;
  }

  // Alojamento pill — slightly bigger / distinct
  &--alojamento {
    height: 34px;
    padding: 0 18px;
    font-size: 13px;
    align-self: flex-end;
    margin-left: 4px;
  }
}

// ── Gerente select ───────────────────────────────────────────────────────────
.fgroup--gerente {
  min-width: 180px;
}

.gerente-select {
  height: 30px;

  // Remove o padding extra do Quasar
  :deep(.q-field__control) {
    height: 30px;
    min-height: 30px;
    border-radius: 999px;
    border-color: $border;
    background: $inactive-bg;
    padding: 0 10px 0 4px;
    transition: border-color .18s, box-shadow .18s;

    &:hover { border-color: $brand; }
  }

  :deep(.q-field--focused .q-field__control) {
    border-color: $brand;
    box-shadow: 0 0 0 2px rgba($brand, .15);
  }

  :deep(.q-field__native) {
    font-size: 12px;
    font-weight: 500;
    color: $inactive-text;
    padding: 0;
    min-height: unset;
    line-height: 30px;
  }

  :deep(.q-field__append) {
    height: 30px;

    .q-icon { font-size: 16px; color: $label-color; }
  }

  :deep(.q-field__prepend) {
    height: 30px;
    padding-right: 4px;
  }
}

.gerente-icon { color: $label-color; }

// popup items
:global(.gerente-popup .q-item) {
  font-size: 12px;
  min-height: 32px;
  padding: 4px 12px;
}

:global(.gerente-popup .q-item--active) {
  color: $brand !important;
  font-weight: 600;
}

// ── Vertical divider ─────────────────────────────────────────────────────────
.filter-divider {
  width: 1px;
  height: 36px;
  background: $border;
  flex-shrink: 0;
  align-self: flex-end;
  margin: 0 4px;
}

// ── Summary chips ────────────────────────────────────────────────────────────
.filter-summary {
  display: flex;
  align-items: center;
  gap: 6px;
  padding-top: 6px;
  flex-wrap: wrap;
}

.filter-summary__label {
  font-size: 11px;
  color: $label-color;
  font-weight: 600;
}

.filter-chip {
  display: inline-flex;
  align-items: center;
  height: 22px;
  padding: 0 10px;
  background: rgba($brand, .1);
  color: $brand;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 600;

  &--hit { cursor: pointer; }
  &--hit:hover { filter: brightness(0.92); }
}

.filter-clear {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  height: 22px;
  padding: 0 10px;
  background: none;
  border: 1px solid $border;
  border-radius: 999px;
  font-size: 11px;
  color: $label-color;
  cursor: pointer;
  transition: color .15s, border-color .15s;

  &:hover {
    color: $brand;
    border-color: $brand;
  }
}

// ── KPI card ─────────────────────────────────────────────────────────────────
.kpi-card {
  border-radius: 12px;
  transition: box-shadow .2s;

  &:hover {
    box-shadow: 0 4px 16px rgba(0,0,0,.1);
  }
}

// ── Dark mode overrides ───────────────────────────────────────────────────────
.body--dark {
  .acomp-page { background: #090b10; }

  .filter-bar {
    background: #11141b;
    border-bottom-color: #232a38;
    box-shadow: 0 2px 12px rgba(0,0,0,.3);
  }

  .pill {
    background: #11141b;
    border-color: #232a38;
    color: var(--poc-muted);

    &:hover:not(.pill--active) {
      border-color: $brand;
      color: #fca5a5;
      background: rgba($brand, .1);
    }

    &--active {
      background: $brand;
      color: #fff;
      border-color: $brand;
    }
  }

  .filter-divider { background: #232a38; }
  .filter-chip { background: rgba($brand, .2); }
  .filter-clear { border-color: #232a38; color: #64748b; }
  .fgroup__label { color: #64748b; }
}

// ── Transition ───────────────────────────────────────────────────────────────
.fade-enter-active, .fade-leave-active { transition: opacity .2s; }
.fade-enter-from, .fade-leave-to { opacity: 0; }

.obs-tools { flex-shrink: 0; }
.share-card {
  width: min(560px, 94vw);
  max-height: 92vh;
  display: flex;
  flex-direction: column;
}
.share-preview { overflow-y: auto; flex: 1 1 auto; min-height: 120px; }
.share-img-wrap { position: relative; margin-bottom: 12px; }
.share-img { width: 100%; display: block; border-radius: 10px; }
.share-copy { position: absolute; top: 8px; right: 8px; opacity: .92; }
</style>
