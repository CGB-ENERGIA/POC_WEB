<template>
  <q-page class="mapa-mensal-page">
    <q-linear-progress v-if="loading" indeterminate color="negative" style="position:sticky;top:0;z-index:200" />

    <!-- â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• FILTER BAR â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• -->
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

        <!-- Row 1: Semana · Mês · Gerência -->
        <div class="filter-row">
          <div class="fgroup">
            <span class="fgroup__label">Semana</span>
            <div class="pill-group">
              <button v-for="s in semanasOpts" :key="s.v"
                :class="['pill', (s.v ? marcado(filters.semana, String(s.v)) : !ativo(filters.semana)) && 'pill--active']"
                @click="filters.semana = s.v ? alternar(filters.semana, String(s.v), $event) : 'Todos'">{{ s.l }}</button>
            </div>
          </div>
          <div class="filter-divider" />
          <div class="fgroup">
            <span class="fgroup__label">Mês</span>
            <div class="pill-group">
              <button v-for="m in mesesOpts" :key="m.v"
                :class="['pill', (m.v ? marcado(filters.mes, String(m.v)) : !ativo(filters.mes)) && 'pill--active']"
                @click="filters.mes = m.v ? alternar(filters.mes, String(m.v), $event) : 'Todos'">{{ m.l }}</button>
            </div>
          </div>
          <div class="filter-divider" />
          <div class="fgroup">
            <span class="fgroup__label">Gerência</span>
            <div class="pill-group">
              <button v-for="g in gerenciasOpts" :key="g"
                :class="['pill', marcado(filters.gerencia, g) && 'pill--active']"
                @click="filters.gerencia = alternar(filters.gerencia, g, $event)">{{ g }}</button>
            </div>
          </div>
        </div>

        <!-- Row 2: Ano · Gerente -->
        <div class="filter-row">
          <div class="fgroup">
            <span class="fgroup__label">Ano</span>
            <div class="pill-group">
              <button v-for="a in anosOpts" :key="a"
                :class="['pill', filters.ano === a && 'pill--active']"
                @click="filters.ano = a">{{ a }}</button>
            </div>
          </div>
          <div class="filter-divider" />
          <div class="fgroup">
            <span class="fgroup__label">Gerente</span>
            <div class="pill-group">
              <button v-for="g in gerentesOpts" :key="g"
                :class="['pill', marcado(filters.gerente, g) && 'pill--active']"
                @click="filters.gerente = alternar(filters.gerente, g, $event)">{{ g }}</button>
            </div>
          </div>
          <div class="fgroup">
            <span class="fgroup__label">Coordenador</span>
            <div class="pill-group">
              <button v-for="g in coordenadoresOpts" :key="g"
                :class="['pill', marcado(filters.coordenador, g) && 'pill--active']"
                @click="filters.coordenador = alternar(filters.coordenador, g, $event)">{{ g }}</button>
            </div>
          </div>
        </div>

        <!-- Row 3: Base · Tipo de POC -->
        <div class="filter-row">
          <div class="fgroup">
            <span class="fgroup__label">Base</span>
            <div class="pill-group">
              <button v-for="b in basesOpts" :key="b"
                :class="['pill', marcado(filters.base, b) && 'pill--active']"
                @click="filters.base = alternar(filters.base, b, $event)">{{ b }}</button>
            </div>
          </div>
          <div class="filter-divider" />
          <div class="fgroup">
            <span class="fgroup__label">Tipo de POC</span>
            <div class="pill-group">
              <button v-for="t in tiposOpts" :key="t"
                :class="['pill', marcado(filters.tipo, t) && 'pill--active']"
                @click="filters.tipo = alternar(filters.tipo, t, $event)">{{ t }}</button>
            </div>
          </div>
        </div>

      </div>
      </div>
      <transition name="chip-bar">
        <div v-if="hasActiveFilters" class="filter-summary">
          <span class="filter-summary__label">Filtros ativos:</span>
          <span class="filter-chip">{{ filters.ano }}</span>
          <span v-if="ativo(filters.mes)" class="filter-chip filter-chip--hit" @click="filters.mes = 'Todos'">{{ mesLabel }}</span>
          <span v-if="ativo(filters.semana)" class="filter-chip filter-chip--hit" @click="filters.semana = 'Todos'">{{ semanaLabel }}</span>
          <span v-if="filters.gerencia !== 'Todos'" class="filter-chip filter-chip--hit" @click="filters.gerencia = 'Todos'">{{ rotulo(filters.gerencia) }}</span>
          <span v-if="filters.gerente !== 'Todos'" class="filter-chip filter-chip--hit" @click="filters.gerente = 'Todos'">{{ rotulo(filters.gerente) }}</span>
          <span v-if="filters.coordenador !== 'Todos'" class="filter-chip filter-chip--hit" @click="filters.coordenador = 'Todos'">{{ rotulo(filters.coordenador) }}</span>
          <span v-if="filters.base !== 'Todos'" class="filter-chip filter-chip--hit" @click="filters.base = 'Todos'">{{ rotulo(filters.base) }}</span>
          <span v-if="filters.tipo !== 'Todos'" class="filter-chip filter-chip--hit" @click="filters.tipo = 'Todos'">{{ rotulo(filters.tipo) }}</span>
          <span v-if="viz.base && viz.base !== filters.base" class="filter-chip filter-chip--hit" @click="viz.base = null">{{ viz.base }}</span>
          <span v-if="viz.cat" class="filter-chip filter-chip--hit" @click="viz.cat = null">{{ viz.cat }}</span>
          <span v-if="viz.mes && !marcado(filters.mes, String(viz.mes))" class="filter-chip filter-chip--hit" @click="viz.mes = null">{{ months[viz.mes - 1] }}</span>
          <button class="filter-clear" @click="resetSlice">
            <q-icon name="mdi-close-circle" size="14px" />
            Limpar
          </button>
        </div>
      </transition>
    </div>

    <!-- â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• CONTENT â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• -->
    <div class="q-pa-md">

      <!-- KPI -->
      <div class="kpi-sticky">
      <div class="row q-col-gutter-sm q-mb-none">
        <div class="col-12 col-sm-6 col-md-3">
          <q-card flat bordered class="kpi-card kpi-stat-card">
            <div class="kpi-stat-accent" style="background:#8B1C2B" />
            <q-card-section class="q-pa-md kpi-stat-section">
              <KpiFlame />
              <div class="kpi-stat-value" style="color:#8B1C2B">
                {{ totalInc.toLocaleString('pt-BR') }}
              </div>
              <div class="kpi-stat-label">Total de Inconformidade</div>
              <div class="kpi-stat-sub">acumulado no Período</div>
            </q-card-section>
          </q-card>
        </div>
        <div class="col-12 col-sm-6 col-md-9">
          <q-card flat bordered class="kpi-legend-card">
            <q-card-section class="q-pa-md">
              <div class="legend-title">Escala de Intensidade</div>
              <div class="legend-row">
                <div v-for="lv in legendLevels" :key="lv.label" class="legend-item">
                  <div class="legend-swatch" :style="{ background: lv.color }" />
                  <span class="legend-label">{{ lv.label }}</span>
                </div>
              </div>
            </q-card-section>
          </q-card>
        </div>
      </div>
      </div>

      <!-- Two heat maps side-by-side -->
      <div class="row q-col-gutter-md">

        <!-- Categoria -->
        <div class="col-12 col-md-6">
          <q-card flat bordered class="heat-card">
            <q-card-section class="q-pa-sm q-pb-none">
              <div class="heat-card-title">Categoria</div>
              <div class="heat-card-sub">Clique na categoria, no mês ou na célula</div>
            </q-card-section>
            <q-card-section class="q-pa-sm q-pt-xs">
              <div class="heat-wrap">
                <table class="heat-table">
                  <thead>
                    <tr>
                      <th class="th-label">CATEGORIA</th>
                      <th
                        v-for="(m, mi) in months" :key="m"
                        class="th-mes"
                        :class="{ 'th--on': selectedMeses.includes(mi + 1) }"
                        @click="toggleMes(mi + 1)"
                      >{{ m }}</th>
                      <th class="th-total">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="row in catData" :key="row.label">
                      <td
                        class="td-label"
                        :class="{ 'td-label--on': viz.cat === row.label }"
                        @click="toggleCat(row.label)"
                      >{{ row.label }}</td>
                      <td
                        v-for="(v, i) in row.values" :key="i"
                        class="td-cell"
                        :class="{
                          'td-cell--dim': isCatDim(row.label, i + 1),
                          'td-cell--on': viz.cat === row.label && selectedMeses.includes(i + 1),
                        }"
                        :style="{ background: heatColor(v), color: cellTextColor(v) }"
                        @click="onCatCell(row.label, i + 1)"
                      >
                        {{ v }}
                      </td>
                      <td
                        class="td-row-total"
                        :class="{ 'td-cell--dim': viz.cat && viz.cat !== row.label }"
                        :style="{ background: heatColor(rowSum(row.values)), color: cellTextColor(rowSum(row.values)) }"
                      >
                        {{ rowSum(row.values) }}
                      </td>
                    </tr>
                  </tbody>
                  <tfoot>
                    <tr class="total-row">
                      <td class="td-label">Total</td>
                      <td v-for="(t, i) in colTotals" :key="i" class="td-cell td-total-cell">{{ t }}</td>
                      <td class="td-row-total td-grand">{{ catGrand }}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </q-card-section>
          </q-card>
        </div>

        <!-- Base -->
        <div class="col-12 col-md-6">
          <q-card flat bordered class="heat-card">
            <q-card-section class="q-pa-sm q-pb-none">
              <div class="heat-card-title">Base</div>
              <div class="heat-card-sub">Clique na base, no mês ou na célula</div>
            </q-card-section>
            <q-card-section class="q-pa-sm q-pt-xs">
              <div class="heat-wrap">
                <table class="heat-table">
                  <thead>
                    <tr>
                      <th class="th-label">
                        <span>Base</span>
                        <q-icon name="mdi-triangle" size="9px" style="opacity:.5;margin-left:4px" />
                      </th>
                      <th
                        v-for="(m, mi) in months" :key="m"
                        class="th-mes"
                        :class="{ 'th--on': selectedMeses.includes(mi + 1) }"
                        @click="toggleMes(mi + 1)"
                      >{{ m }}</th>
                      <th class="th-total">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-if="!baseData.length">
                      <td :colspan="months.length + 2" class="td-empty">
                        <q-icon name="mdi-check-circle-outline" size="24px" color="positive" />
                        Sem checklists no período
                      </td>
                    </tr>
                    <tr v-for="row in baseData" :key="row.label">
                      <td
                        class="td-label"
                        :class="{ 'td-label--on': marcado(selectedBase, row.label) }"
                        @click="toggleBase(row.label)"
                      >{{ row.label }}</td>
                      <td
                        v-for="(v, i) in row.values" :key="i"
                        class="td-cell"
                        :class="{
                          'td-cell--dim': isBaseDim(row.label, i + 1),
                          'td-cell--on': marcado(selectedBase, row.label) && selectedMeses.includes(i + 1),
                        }"
                        :style="{ background: heatColor(v), color: cellTextColor(v) }"
                        @click="onBaseCell(row.label, i + 1)"
                      >
                        {{ v }}
                      </td>
                      <td
                        class="td-row-total"
                        :class="{ 'td-cell--dim': ativo(selectedBase) && !marcado(selectedBase, row.label) }"
                        :style="{ background: heatColor(rowSum(row.values)), color: cellTextColor(rowSum(row.values)) }"
                      >
                        {{ rowSum(row.values) }}
                      </td>
                    </tr>
                  </tbody>
                  <tfoot>
                    <tr class="total-row">
                      <td class="td-label">Total</td>
                      <td v-for="(t, i) in baseColTotals" :key="i" class="td-cell td-total-cell">{{ t }}</td>
                      <td class="td-row-total td-grand">{{ baseTotalInc }}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </q-card-section>
          </q-card>
        </div>

        <!-- Evolução mensal (linha) -->
        <div class="col-12">
          <q-card flat bordered class="heat-card">
            <q-card-section class="q-pa-sm q-pb-none">
              <div class="heat-card-title">Evolução Mensal de Inconformidades</div>
              <div class="heat-card-sub">
                Uma mini-tendência por categoria — clique no nome para destacar ou no ponto para filtrar categoria e mês
              </div>
            </q-card-section>
            <q-card-section class="q-pa-sm q-pt-xs">
              <div class="mini-grid">
                <div v-for="m in miniCharts" :key="m.label"
                  :class="['mini-card', viz.cat === m.label && 'mini-card--on', viz.cat && viz.cat !== m.label && 'mini-card--off']"
                  :style="{ '--mini-cor': m.cor }">
                  <button type="button" class="mini-head" @click="toggleCat(m.label)">
                    <span class="mini-dot" />
                    <span class="mini-nome">{{ m.label }}</span>
                    <span class="mini-total">{{ m.total }}</span>
                  </button>
                  <div class="mini-meta">pico {{ m.pico }} · média {{ m.media }}/mês</div>
                  <v-chart class="mini-chart" :option="m.option" autoresize @click="(p: { dataIndex?: number }) => onMiniClick(m.label, p)" />
                </div>
              </div>
            </q-card-section>
          </q-card>
        </div>

      </div>
    </div>
  </q-page>
</template>

<script setup lang="ts">
import { valores, juntar, marcado, alternar, alternarMinimo, rotulo, semTodos, casa, igualCI, ativo } from "@/lib/multi-filtro";
import { reactive, ref, computed, watch, onMounted } from "vue";
import { persistirFiltros } from "@/lib/filtros-persistentes";
import {
  fetchSubmissions, fetchEmployees, fetchNcLight,
  semanaDaSub, uniqueHierarchyOpts,
  type SubmissionRow, type EmployeeRow, type NcLightRow,
} from "@/lib/dashboard";
import { useHierarquiaEquipe } from "@/composables/useHierarquiaEquipe";
import { lerTipoPoc, salvarTipoPoc } from "@/lib/tipo-poc";
import KpiFlame from "@/components/KpiFlame.vue";
import { use } from "echarts/core";
import { CanvasRenderer } from "echarts/renderers";
import { LineChart } from "echarts/charts";
import { GridComponent, TooltipComponent, LegendComponent } from "echarts/components";
import VChart from "vue-echarts";
import { chartInk } from "@/lib/chart-ink";

use([CanvasRenderer, LineChart, GridComponent, TooltipComponent, LegendComponent]);

const loading = ref(false);
const submissions = ref<SubmissionRow[]>([]);
const employees  = ref<EmployeeRow[]>([]);
const ncLight    = ref<NcLightRow[]>([]);

const showFilters = ref(false);
const now = new Date();

const semanasOpts = [
  { v: 0, l: "Todos" },
  { v: 1, l: "1ª Semana" },
  { v: 2, l: "2ª Semana" },
  { v: 3, l: "3ª Semana" },
  { v: 4, l: "4ª Semana" },
];
const months = ["jan","fev","mar","abr","mai","jun","jul","ago","set","out","nov","dez"];
const mesesOpts = [{ v: 0, l: "Todos" }, ...months.map((l, i) => ({ v: i + 1, l }))];
const anosOpts      = ["2024","2025","2026"];
const gerenciasOpts = ["Todos","ADM","GERE","GOMAN","GSTC","OFICINA","SESMT","SPOT"];
const gerentesOpts = computed(() => uniqueHierarchyOpts(employees.value, "gerente"));
// Coordenador, gerente, gerência e base pela EQUIPE do checklist (não pelo cadastro de quem observou)
const { coordenadoresOpts, gerenciaDaSub, baseDaSub, passaCoordenadorGerente } = useHierarquiaEquipe(employees);
const basesOpts     = ["Todos","BCB","BDC","ITM","PDS","PDT","STI"];
const tiposOpts     = ["Todos","Operacional","Administrativo","Alojamento"];

const TIPO_AUDITAGEM: Record<string, string[]> = {
  Operacional: ["GOMAN", "GSTC"],
  Administrativo: ["ADMINISTRATIVO", "ALOJAMENTO", "LOGISTICA", "OFICINA", "ADM"],
  Alojamento: ["ALOJAMENTO"],
};

const CAT_DEFS = [
  { label: "APR", match: "APR" },
  { label: "Epi, Epc e Ferramentas", match: "EPI" },
  { label: "Padrinho de Segurança", match: "Padrinho" },
  { label: "Procedimento", match: "Procedimento" },
  { label: "Regras de Ouro", match: "Regras de Ouro" },
  { label: "Trabalho em Altura", match: "Altura" },
  { label: "Veículos e Equipamentos", match: "Veículo" },
  // Categorias do checklist de Alojamento: só aparecem quando há NC nelas
  { label: "Repúblicas", match: "República" },
  { label: "Estruturas e Instalações Prediais", match: "Estruturas" },
  // Fallback: qualquer categoria nova/vazia, para o total sempre fechar com o card
  { label: "Outras categorias", match: "<<outras>>" },
];
const CAT_BASE_QTD = 7;

const filters = reactive({
  semana: "Todos", mes: "Todos", ano: String(now.getFullYear()),
  gerencia: "Todos", gerente: "Todos", coordenador: "Todos", base: "Todos", tipo: lerTipoPoc(tiposOpts),
});
persistirFiltros("mapa-calor-mensal", filters);
watch(() => filters.tipo, salvarTipoPoc);

const viz = reactive({
  cat: null as string | null,
  base: null as string | null,
  mes: null as number | null,
});
persistirFiltros("mapa-calor-mensal-viz", viz);

/** Base(s) em destaque: a clicada na tabela ou as marcadas no filtro (texto com um ou vários, ver multi-filtro). */
const selectedBase = computed(() =>
  viz.base ?? (ativo(filters.base) ? filters.base : null),
);
/** Mês(es) em destaque: o clicado na tabela ou os marcados no filtro. */
const selectedMeses = computed<number[]>(() => (viz.mes ? [viz.mes] : valores(filters.mes).map(Number).filter(Boolean)));
const semanaLabel = computed(() => valores(filters.semana).map((v) => semanasOpts.find((s) => String(s.v) === v)?.l ?? v).join(", "));
const mesLabel = computed(() => valores(filters.mes).map((v) => months[Number(v) - 1] ?? v).join(", "));

function toggleCat(cat: string) {
  viz.cat = viz.cat === cat ? null : cat;
}
function toggleBase(base: string) {
  viz.base = viz.base === base ? null : base;
}
function toggleMes(mes: number) {
  viz.mes = viz.mes === mes ? null : mes;
}
function onCatCell(cat: string, mes: number) {
  if (viz.cat === cat && viz.mes === mes) {
    viz.cat = null;
    viz.mes = null;
    return;
  }
  viz.cat = cat;
  viz.mes = mes;
}
function onBaseCell(base: string, mes: number) {
  if (viz.base === base && viz.mes === mes) {
    viz.base = null;
    viz.mes = null;
    return;
  }
  viz.base = base;
  viz.mes = mes;
}
function resetSlice() {
  filters.semana = "Todos";
  filters.mes = "Todos";
  filters.gerencia = "Todos";
  filters.gerente = "Todos";
  filters.coordenador = "Todos";
  filters.base = "Todos";
  filters.tipo = "Todos";
  viz.cat = null;
  viz.base = null;
  viz.mes = null;
}
const hasActiveFilters = computed(() =>
  ativo(filters.semana)
  || ativo(filters.mes)
  || filters.gerencia !== "Todos"
  || filters.gerente !== "Todos"
  || filters.coordenador !== "Todos"
  || filters.base !== "Todos"
  || filters.tipo !== "Todos"
  || !!viz.cat
  || !!viz.base
  || !!viz.mes,
);

function isCatDim(cat: string, mes: number) {
  if (viz.cat && cat !== viz.cat) return true;
  const m = selectedMeses.value;
  if (m.length && !m.includes(mes)) return true;
  return false;
}
function isBaseDim(base: string, mes: number) {
  const b = selectedBase.value;
  if (ativo(b) && !marcado(b, base)) return true;
  const m = selectedMeses.value;
  if (m.length && !m.includes(mes)) return true;
  return false;
}

async function recarregar() {
  loading.value = true;
  try {
    const [subs, emps] = await Promise.all([
      fetchSubmissions({ ano: Number(filters.ano), contarMeta: true }),
      employees.value.length ? Promise.resolve(employees.value) : fetchEmployees(),
    ]);
    submissions.value = subs;
    employees.value   = emps;
    ncLight.value     = await fetchNcLight(subs.map((s) => s.id));
  } finally {
    loading.value = false;
  }
}
onMounted(recarregar);
watch(() => filters.ano, recarregar);
watch(() => filters.base, () => { viz.base = null; });
watch(() => filters.mes, () => { viz.mes = null; });

function matchTipoPoc(auditagem: string | undefined) {
  const sel = valores(filters.tipo);
  if (!sel.length) return true;
  const allowed = sel.flatMap((t) => TIPO_AUDITAGEM[t] ?? []);
  if (!allowed.length) return true;
  return allowed.includes((auditagem ?? "").toUpperCase());
}

function mesDaData(data: string): number {
  const m = /^(\d{4})-(\d{2})/.exec(data);
  if (m) return Number(m[2]);
  const d = new Date(data);
  return Number.isNaN(d.getTime()) ? 0 : d.getMonth() + 1;
}

function catIndex(categoria: string | undefined) {
  const cat = (categoria ?? "").toLowerCase();
  const i = CAT_DEFS.findIndex((c) => cat.includes(c.match.toLowerCase()) || cat === c.match.toLowerCase());
  return i >= 0 ? i : CAT_DEFS.length - 1;
}

function applySlice(omit: { base?: boolean; mes?: boolean } = {}) {
  let s: typeof submissions.value = submissions.value;
  // Coordenador, gerente, gerência e base: as equipes vinculadas (cadastro de equipes), não os observadores
  if (filters.coordenador !== "Todos" || filters.gerente !== "Todos") {
    s = s.filter((sub) => passaCoordenadorGerente(sub, filters.coordenador, filters.gerente));
  }
  if (filters.gerencia !== "Todos") {
    const alvo = filters.gerencia.toUpperCase();
    s = s.filter((sub) => gerenciaDaSub(sub) === alvo);
  }
  s = s.filter((sub) => matchTipoPoc(sub.auditagem));
  if (ativo(filters.semana)) {
    s = s.filter((sub) => casa(filters.semana, String(semanaDaSub(sub))));
  }
  const base = selectedBase.value;
  if (!omit.base && ativo(base)) s = s.filter((sub) => casa(base, baseDaSub(sub), igualCI));
  const meses = selectedMeses.value;
  if (!omit.mes && meses.length) s = s.filter((sub) => meses.includes(mesDaData(sub.data)));
  return s;
}

const filteredSubs = computed(() => applySlice());
const catChartSubs = computed(() => applySlice({ mes: true }));
const baseChartSubs = computed(() => applySlice({ base: true, mes: true }));

const catMonthMap = computed(() => {
  const m: Record<string, number> = {};
  for (const s of catChartSubs.value) {
    const mes = mesDaData(s.data);
    if (mes) m[s.id] = mes;
  }
  return m;
});
const baseMonthMap = computed(() => {
  const m: Record<string, number> = {};
  for (const s of baseChartSubs.value) {
    const mes = mesDaData(s.data);
    if (mes) m[s.id] = mes;
  }
  return m;
});

const catData = computed(() => {
  const rows = CAT_DEFS.map((c) => ({ label: c.label, values: Array(12).fill(0) as number[] }));
  const rowMap: Record<string, number[]> = {};
  rows.forEach((r) => { rowMap[r.label] = r.values; });
  for (const r of ncLight.value) {
    const mes = catMonthMap.value[r.submission_id];
    if (!mes) continue;
    const ci = catIndex(r.categoria);
    if (ci < 0) continue;
    rowMap[rows[ci]!.label]![mes - 1]!++;
  }
  return rows.filter((r, i) => i < CAT_BASE_QTD || r.values.some((v) => v > 0));
});

const baseData = computed(() => {
  const basesInData = [...new Set(baseChartSubs.value.map((s) => baseDaSub(s)).filter(Boolean))].sort();
  const rows = basesInData.map((label) => ({ label, values: Array(12).fill(0) as number[] }));
  const rowMap: Record<string, number[]> = {};
  rows.forEach((r) => { rowMap[r.label] = r.values; });
  const subBase: Record<string, string> = {};
  for (const s of baseChartSubs.value) subBase[s.id] = baseDaSub(s);
  const catCi = viz.cat ? CAT_DEFS.findIndex((c) => c.label === viz.cat) : -1;
  for (const r of ncLight.value) {
    const mes = baseMonthMap.value[r.submission_id];
    const base = subBase[r.submission_id];
    if (!mes || !base || !rowMap[base]) continue;
    if (catCi >= 0 && catIndex(r.categoria) !== catCi) continue;
    rowMap[base]![mes - 1]!++;
  }
  return rows;
});

const colTotals = computed(() =>
  months.map((_, mi) => catData.value.reduce((s, r) => s + r.values[mi]!, 0)),
);
const catGrand = computed(() => colTotals.value.reduce((s, v) => s + v, 0));
const baseColTotals = computed(() =>
  months.map((_, mi) => baseData.value.reduce((s, r) => s + r.values[mi]!, 0)),
);
const baseTotalInc = computed(() => baseColTotals.value.reduce((s, v) => s + v, 0));
function rowSum(values: number[]) { return values.reduce((s, v) => s + v, 0); }

// ─── Evolução mensal (small multiples: um mini-gráfico por categoria) ───────
const CAT_CORES: Record<string, string> = {
  "APR": "#3b82f6",
  "Epi, Epc e Ferramentas": "#f97316",
  "Padrinho de Segurança": "#a855f7",
  "Procedimento": "#ef4444",
  "Regras de Ouro": "#eab308",
  "Trabalho em Altura": "#14b8a6",
  "Veículos e Equipamentos": "#22c55e",
  "Repúblicas": "#ec4899",
  "Estruturas e Instalações Prediais": "#0ea5e9",
  "Outras categorias": "#94a3b8",
};
// Meses ainda não ocorridos (ano corrente) ficam vazios, sem cair para 0
const ultimoMes = computed(() =>
  Number(filters.ano) === now.getFullYear() ? now.getMonth() + 1 : 12,
);
const miniCharts = computed(() => {
  const sel = selectedMeses.value;
  const lim = ultimoMes.value;
  return catData.value.map((r) => {
    const cor = CAT_CORES[r.label] ?? "#94a3b8";
    const vals = r.values.map((v, i) => (i < lim ? v : null));
    const validos = vals.filter((v): v is number => v !== null);
    const total = rowSum(validos);
    const pico = validos.length ? Math.max(...validos) : 0;
    const media = validos.length ? (total / validos.length).toLocaleString("pt-BR", { maximumFractionDigits: 1 }) : "0";
    const option = {
      grid: { left: 6, right: 6, top: 22, bottom: 20 },
      tooltip: {
        trigger: "axis",
        backgroundColor: chartInk.tipBg,
        borderColor: chartInk.tipBorder,
        textStyle: { color: chartInk.tipText, fontSize: 12 },
        formatter: (ps: { axisValue: string; value: number | null }[]) => {
          const q = ps[0];
          return q && q.value !== null ? `${q.axisValue}: <b>${q.value}</b>` : "";
        },
      },
      xAxis: {
        type: "category",
        data: months.map((m) => m.toUpperCase()),
        boundaryGap: false,
        axisLine: { lineStyle: { color: chartInk.split } },
        axisTick: { show: false },
        axisLabel: {
          color: chartInk.faint, fontSize: 9, interval: 0,
          formatter: (v: string, i: number) => (sel.includes(i + 1) ? `{on|${v}}` : v),
          rich: { on: { color: "#8B1C2B", fontWeight: "bold", fontSize: 9 } },
        },
      },
      yAxis: { type: "value", show: false, min: 0, max: (e: { max: number }) => Math.max(1, Math.ceil(e.max * 1.3)) },
      series: [{
        type: "line",
        smooth: 0.3,
        symbol: "circle",
        connectNulls: false,
        cursor: "pointer",
        data: vals.map((v, i) => ({
          value: v,
          symbolSize: sel.includes(i + 1) ? 9 : v === pico && pico > 0 ? 7 : 5,
          label: v === pico && pico > 0 ? { color: cor, fontWeight: 800, fontSize: 12 } : undefined,
        })),
        lineStyle: { width: 2.5, color: cor },
        itemStyle: { color: cor, borderColor: chartInk.halo, borderWidth: 1.5 },
        areaStyle: {
          color: {
            type: "linear", x: 0, y: 0, x2: 0, y2: 1,
            colorStops: [{ offset: 0, color: cor + "55" }, { offset: 1, color: cor + "05" }],
          },
        },
        label: {
          show: true, position: "top", distance: 4,
          color: chartInk.title, fontWeight: "bold", fontSize: 10,
          formatter: (p: { value: number | null }) => (p.value === null ? "" : String(p.value)),
        },
      }],
    };
    return { label: r.label, cor, total, pico, media, option };
  });
});

// Clique no ponto: filtra categoria + mês (igual à célula da tabela)
function onMiniClick(cat: string, p: { dataIndex?: number }) {
  if (typeof p.dataIndex === "number") onCatCell(cat, p.dataIndex + 1);
}

const totalInc = computed(() => {
  const ids = new Set(filteredSubs.value.map((s) => s.id));
  const catCi = viz.cat ? CAT_DEFS.findIndex((c) => c.label === viz.cat) : -1;
  let n = 0;
  for (const r of ncLight.value) {
    if (!ids.has(r.submission_id)) continue;
    if (catCi >= 0 && catIndex(r.categoria) !== catCi) continue;
    n++;
  }
  return n;
});

const heatMax = computed(() => {
  let m = 1;
  for (const row of catData.value) for (const v of row.values) if (v > m) m = v;
  for (const row of baseData.value) for (const v of row.values) if (v > m) m = v;
  return m;
});

function heatColor(v: number): string {
  if (v === 0) return "#22c55e";
  const t = v / heatMax.value;
  if (t <= 0.2) return "#4ade80";
  if (t <= 0.4) return "#86efac";
  if (t <= 0.55) return "#eab308";
  if (t <= 0.7) return "#f97316";
  if (t <= 0.85) return "#ef4444";
  return "#7f1d1d";
}

function cellTextColor(v: number): string {
  if (v === 0) return "#166534";
  return v / heatMax.value <= 0.4 ? "#166534" : "#fff";
}

const legendLevels = computed(() => [
  { color: "#22c55e", label: "0" },
  { color: "#4ade80", label: "Baixo" },
  { color: "#eab308", label: "Médio" },
  { color: "#ef4444", label: "Alto" },
  { color: "#7f1d1d", label: `${heatMax.value}` },
]);

</script>

<style scoped lang="scss">
$brand:        #8B1C2B;
$brand-text:   #fff;
$border:       #e2e8f0;
$label-color:  var(--poc-muted);
$inactive-bg:  #f1f5f9;
$inactive-text:#475569;

.mapa-mensal-page { background: #f8fafc; min-height: 100vh; }

// â"€â"€ Filter bar â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€
.filter-bar {
  background: #fff; border-bottom: 1px solid $border;
  box-shadow: 0 2px 12px rgba(0,0,0,.06);
  padding: 10px 20px 6px; position: sticky; top: 0; z-index: 100;
}
.filter-bar__inner { display: flex; flex-direction: column; gap: 8px; }
.filter-row { display: flex; align-items: flex-end; gap: 12px; flex-wrap: wrap; }
.fgroup { display: flex; flex-direction: column; gap: 4px; }
.fgroup__label {
  font-size: 10px; font-weight: 700; text-transform: uppercase;
  letter-spacing: .8px; color: $label-color; line-height: 1;
}
.pill-group { display: flex; gap: 4px; flex-wrap: wrap; }
.pill {
  display: inline-flex; align-items: center;
  height: 30px; padding: 0 12px;
  border: 1.5px solid $border; border-radius: 999px;
  background: $inactive-bg; color: $inactive-text;
  font-size: 12px; font-weight: 500; cursor: pointer; white-space: nowrap; outline: none;
  transition: background .18s, color .18s, border-color .18s, box-shadow .18s, transform .1s;
  &:hover:not(.pill--active) { border-color: $brand; color: $brand; background: rgba($brand,.05); }
  &:active { transform: scale(.96); }
  &--active {
    background: $brand; color: $brand-text; border-color: $brand;
    box-shadow: 0 2px 8px rgba($brand,.35); font-weight: 600;
  }
}
.filter-divider {
  width: 1px; height: 36px; background: $border;
  flex-shrink: 0; align-self: flex-end; margin: 0 4px;
}
.filter-summary {
  display: flex; align-items: center; gap: 6px; padding-top: 6px; flex-wrap: wrap;
}
.filter-summary__label { font-size: 11px; color: $label-color; font-weight: 600; }
.filter-chip {
  display: inline-flex; align-items: center; height: 22px; padding: 0 10px;
  background: rgba($brand, .1); color: $brand; border-radius: 999px;
  font-size: 11px; font-weight: 600; max-width: 240px;
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
  &--hit { cursor: pointer; }
  &--hit:hover { filter: brightness(0.92); }
}
.filter-clear {
  display: inline-flex; align-items: center; gap: 3px; height: 22px; padding: 0 10px;
  background: none; border: 1px solid $border; border-radius: 999px;
  font-size: 11px; color: $label-color; cursor: pointer;
  &:hover { color: $brand; border-color: $brand; }
}

// â"€â"€ KPI cards â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€
.kpi-card {
  border-radius: 12px; height: 100%;
  transition: box-shadow .2s;
  &:hover { box-shadow: 0 4px 16px rgba(0,0,0,.1); }
}
.kpi-stat-card { position: relative; overflow: hidden; }
.kpi-stat-accent {
  position: absolute; top: 0; left: 0; right: 0;
  height: 3px; border-radius: 12px 12px 0 0;
}
.kpi-stat-section {
  display: flex; flex-direction: column; align-items: center;
  justify-content: center; text-align: center; height: 100%;
  padding-top: 18px !important;
}
.kpi-stat-icon-wrap {
  display: flex; align-items: center; justify-content: center;
  width: 44px; height: 44px; border-radius: 12px; margin-bottom: 8px;
}
.kpi-stat-value { font-size: 32px; font-weight: 800; line-height: 1.1; letter-spacing: -.5px; }
.kpi-stat-label {
  font-size: 11px; font-weight: 700; text-transform: uppercase;
  letter-spacing: .6px; color: #64748b; margin-top: 4px;
}
.kpi-stat-sub { font-size: 11px; color: var(--poc-muted); margin-top: 2px; }

.kpi-legend-card { border-radius: 12px; height: 100%; }
.legend-title {
  font-size: 11px; font-weight: 700; text-transform: uppercase;
  letter-spacing: .6px; color: #64748b; margin-bottom: 12px;
}
.legend-row { display: flex; gap: 16px; align-items: center; flex-wrap: wrap; }
.legend-item { display: flex; align-items: center; gap: 6px; }
.legend-swatch {
  width: 32px; height: 22px; border-radius: 4px;
  border: 1px solid rgba(0,0,0,.12);
}
.legend-label { font-size: 12px; font-weight: 600; color: #475569; }

// â"€â"€ Heat map card â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€
.heat-card { border-radius: 12px; height: 100%; }
.heat-card-title {
  font-size: 22px; font-weight: 800; color: $brand;
  text-align: center; padding: 8px 0 4px;
}
.mini-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 10px;
}
.mini-card {
  border: 1px solid rgba(127,127,127,.22);
  border-top: 3px solid var(--mini-cor);
  border-radius: 10px;
  padding: 6px 8px 2px;
  transition: opacity .2s, box-shadow .2s;
}
.mini-card--on { box-shadow: 0 0 0 2px var(--mini-cor); }
.mini-card--off { opacity: .45; }
.mini-head {
  display: flex; align-items: center; gap: 8px; width: 100%;
  background: none; border: 0; padding: 0; cursor: pointer; text-align: left;
  font: inherit; color: inherit;
}
.mini-dot { width: 10px; height: 10px; border-radius: 50%; background: var(--mini-cor); flex: none; }
.mini-nome { flex: 1; min-width: 0; font-size: 13px; font-weight: 700; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.mini-total { font-size: 18px; font-weight: 800; color: var(--mini-cor); font-variant-numeric: tabular-nums; }
.mini-meta { font-size: 10.5px; color: var(--poc-muted); margin: 0 0 0 18px; }
.mini-chart { height: 150px; width: 100%; }

.heat-card-sub {
  font-size: 11px; color: var(--poc-muted); text-align: center; margin-top: -2px;
}
.heat-wrap { overflow-x: auto; }

.heat-table {
  width: 100%; border-collapse: separate; border-spacing: 0;
  font-size: 12px; white-space: nowrap;

  thead tr th {
    background: #111827; color: #fff;
    padding: 8px 10px; font-size: 11px; font-weight: 700;
    text-align: center;
    border-right: 1.5px solid #1f2937;
    &:last-child { border-right: none; }
  }
  .th-label { text-align: left; min-width: 130px; font-size: 11px; }
  .th-mes { cursor: pointer; }
  .th--on { background: $brand !important; }
  .th-total { background: #1f2937; }

  tbody tr:hover td { filter: brightness(.9); }

  .td-empty {
    padding: 40px 16px; text-align: center;
    color: #6b7280; font-size: 13px; font-weight: 500;
    background: #111827;
    .q-icon { vertical-align: middle; margin-right: 6px; }
  }
  .td-label {
    background: #111827; color: #fff;
    font-weight: 700; font-size: 11px;
    padding: 8px 12px; text-align: left;
    border-right: 1.5px solid #1f2937;
    border-bottom: 1.5px solid #1f2937;
    min-width: 130px;
    cursor: pointer;
    &.td-label--on { background: $brand; }
  }

  .td-cell {
    padding: 7px 8px; text-align: center;
    font-weight: 700; font-size: 13px;
    border-right: 1.5px solid rgba(255,255,255,.15);
    border-bottom: 1.5px solid rgba(255,255,255,.15);
    min-width: 42px;
    cursor: pointer;
    transition: filter .15s, opacity .15s;
    &--dim { opacity: .28; }
    &--on { outline: 2px solid #fff; outline-offset: -2px; }
  }

  .td-row-total {
    padding: 7px 10px; text-align: center;
    font-weight: 800; font-size: 13px;
    border-bottom: 1.5px solid rgba(0,0,0,.1);
    min-width: 54px;
  }

  tfoot .total-row {
    .td-label {
      background: #0f172a; border-bottom: none;
      font-size: 12px;
    }
    .td-total-cell {
      background: #0f172a; color: #fff;
      padding: 8px 8px; text-align: center;
      font-weight: 700; font-size: 13px;
      border-right: 1.5px solid #1f2937;
      border-bottom: none;
    }
    .td-grand {
      background: #0f172a; color: #fff;
      padding: 8px 10px; text-align: center;
      font-weight: 800; font-size: 14px;
      border-bottom: none;
    }
  }
}

// â"€â"€ Dark mode â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€
.body--dark {
  .mapa-mensal-page { background: #0f172a; }
  .filter-bar { background: #1e293b; border-bottom-color: #334155; }
  .pill {
    background: #1e293b; border-color: #334155; color: var(--poc-muted);
    &:hover:not(.pill--active) { border-color: $brand; color: #fca5a5; background: rgba($brand,.1); }
    &--active { background: $brand; color: #fff; border-color: $brand; }
  }
  .filter-divider { background: #334155; }
  .fgroup__label { color: #64748b; }
  .kpi-legend-card { background: #1e293b; }
  .legend-title { color: var(--poc-muted); }
  .legend-label { color: #cbd5e1; }
  .filter-chip { background: rgba($brand, .2); }
}
</style>

