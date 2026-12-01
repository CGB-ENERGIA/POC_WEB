<template>
  <q-page class="banco-nc">
    <q-linear-progress v-if="loading" indeterminate color="negative" style="position:sticky;top:0;z-index:200" />

    <!-- ═══════════════════════════ FILTER BAR (mesmo padrão dos demais relatórios) ═══════════════════════════ -->
    <div class="filter-bar">
      <div class="filter-fab-wrap">
        <button
          class="filter-fab"
          :class="{ 'filter-fab--active': filtrosAbertos }"
          @click="filtrosAbertos = !filtrosAbertos">
          <q-icon :name="filtrosAbertos ? `mdi-chevron-up` : `mdi-tune`" size="20px" />
          <span class="filter-fab__label">{{ filtrosAbertos ? 'Ocultar filtros' : 'Filtros' }}</span>
        </button>
      </div>
      <div class="filter-collapsible" :class="{ 'is-hidden': !filtrosAbertos }">
      <div class="filter-bar__inner">

        <!-- Row 1: Semana · Mês · Ano · Gerência -->
        <div class="filter-row">
          <div class="fgroup">
            <span class="fgroup__label">Semana</span>
            <div class="pill-group">
              <button
                :class="['pill', !ativo(filters.semana) && 'pill--active']"
                @click="filters.semana = 'Todos'">Todos</button>
              <button
                v-for="s in semanas" :key="s.value"
                :class="['pill', marcado(filters.semana, String(s.value)) && 'pill--active']"
                :title="marcado(filters.semana, String(s.value)) ? 'Ctrl+clique para tirar esta semana' : 'Ctrl+clique para somar esta semana'"
                @click="toggleSemana(s.value, $event)">{{ s.label }}</button>
            </div>
          </div>
          <div class="filter-divider" />
          <div class="fgroup">
            <span class="fgroup__label">Mês</span>
            <div class="pill-group">
              <button
                v-for="m in meses" :key="m.value"
                :class="['pill', marcado(filters.mes, String(m.value)) && 'pill--active']"
                :title="marcado(filters.mes, String(m.value)) ? 'Ctrl+clique para tirar este mês' : 'Ctrl+clique para somar este mês'"
                @click="toggleMes(m.value, $event)">{{ m.label }}</button>
            </div>
          </div>
          <div class="filter-divider" />
          <div class="fgroup">
            <span class="fgroup__label">Ano</span>
            <div class="pill-group">
              <button
                v-for="a in anos" :key="a"
                :class="['pill', filters.ano === a && 'pill--active']"
                @click="filters.ano = a">{{ a }}</button>
            </div>
          </div>
          <div class="filter-divider" />
          <div class="fgroup">
            <span class="fgroup__label">Gerência</span>
            <div class="pill-group">
              <button
                :class="['pill', !ativo(filters.gerencia) && 'pill--active']"
                @click="filters.gerencia = 'Todos'">Todos</button>
              <button
                v-for="g in gerencias" :key="g"
                :class="['pill', marcado(filters.gerencia, g) && 'pill--active']"
                @click="toggleGerencia(g, $event)">{{ g }}</button>
            </div>
          </div>
        </div>

        <!-- Row 2: Base · Gerente -->
        <div class="filter-row">
          <div class="fgroup">
            <span class="fgroup__label">Base</span>
            <div class="pill-group">
              <button
                :class="['pill', !ativo(filters.base) && 'pill--active']"
                @click="filters.base = 'Todos'">Todos</button>
              <button
                v-for="b in bases" :key="b"
                :class="['pill', marcado(filters.base, b) && 'pill--active']"
                @click="toggleBase(b, $event)">{{ b }}</button>
            </div>
          </div>
          <div class="filter-divider" />
          <div class="fgroup">
            <span class="fgroup__label">Gerente</span>
            <div class="pill-group">
              <button
                :class="['pill', !ativo(filters.gerente) && 'pill--active']"
                @click="filters.gerente = 'Todos'">Todos</button>
              <button
                v-for="g in gerentes" :key="g"
                :class="['pill', marcado(filters.gerente, g) && 'pill--active']"
                @click="toggleGerente(g, $event)">{{ g }}</button>
            </div>
          </div>
        </div>

        <!-- Row 3: Coordenador -->
        <div class="filter-row">
          <div class="fgroup">
            <span class="fgroup__label">Coordenador</span>
            <div class="pill-group">
              <button
                :class="['pill', !ativo(filters.coordenador) && 'pill--active']"
                @click="filters.coordenador = 'Todos'">Todos</button>
              <button
                v-for="g in coordenadores" :key="g"
                :class="['pill', marcado(filters.coordenador, g) && 'pill--active']"
                @click="toggleCoordenador(g, $event)">{{ g }}</button>
            </div>
          </div>
        </div>

        <!-- Row 4: Observador · Equipe -->
        <div class="filter-row">
          <div class="fgroup fgroup--gerente">
            <span class="fgroup__label">Observador</span>
            <q-select
              multiple :model-value="valores(filters.observador)" @update:model-value="(v: string[]) => filters.observador = juntar(v)" :display-value="rotulo(filters.observador)"
              :clearable="ativo(filters.observador)"
              @clear="filters.observador = 'Todos'"
              :options="semTodos(observadoresOpts)"
              dense outlined hide-bottom-space
              class="gerente-select"
              popup-content-class="gerente-popup"
            >
              <template #prepend>
                <q-icon name="mdi-eye-check" size="16px" class="gerente-icon" />
              </template>
              <template #option="{ itemProps, opt, selected, toggleOption }"><q-item v-bind="itemProps"><q-item-section side><q-checkbox :model-value="selected" dense @update:model-value="toggleOption(opt)" /></q-item-section><q-item-section>{{ opt }}</q-item-section></q-item></template>
            </q-select>
          </div>
          <div class="fgroup fgroup--gerente">
            <span class="fgroup__label">Equipe</span>
            <q-select
              multiple :model-value="valores(filters.equipe)" @update:model-value="(v: string[]) => filters.equipe = juntar(v)" :display-value="rotulo(filters.equipe)"
              :clearable="ativo(filters.equipe)"
              @clear="filters.equipe = 'Todos'"
              :options="semTodos(equipesOpts)"
              dense outlined hide-bottom-space
              class="gerente-select"
              popup-content-class="gerente-popup"
            >
              <template #prepend>
                <q-icon name="mdi-account-group" size="16px" class="gerente-icon" />
              </template>
              <template #option="{ itemProps, opt, selected, toggleOption }"><q-item v-bind="itemProps"><q-item-section side><q-checkbox :model-value="selected" dense @update:model-value="toggleOption(opt)" /></q-item-section><q-item-section>{{ opt }}</q-item-section></q-item></template>
            </q-select>
          </div>
        </div>

      </div>
      </div>

      <transition name="chip-bar">
        <div v-if="temFiltroAtivo" class="filter-summary">
          <span class="filter-summary__label">Filtros ativos:</span>
          <span class="filter-chip">{{ filters.ano }}</span>
          <span v-if="ativo(filters.mes)" class="filter-chip filter-chip--hit" @click="filters.mes = 'Todos'">{{ rotulo(filters.mes) }}</span>
          <span v-if="ativo(filters.semana)" class="filter-chip filter-chip--hit" @click="filters.semana = 'Todos'">{{ rotulo(filters.semana) }}</span>
          <span v-if="ativo(filters.gerencia)" class="filter-chip filter-chip--hit" @click="filters.gerencia = 'Todos'">{{ rotulo(filters.gerencia) }}</span>
          <span v-if="ativo(filters.gerente)" class="filter-chip filter-chip--hit" @click="filters.gerente = 'Todos'">{{ rotulo(filters.gerente) }}</span>
          <span v-if="ativo(filters.coordenador)" class="filter-chip filter-chip--hit" @click="filters.coordenador = 'Todos'">{{ rotulo(filters.coordenador) }}</span>
          <span v-if="ativo(filters.base)" class="filter-chip filter-chip--hit" @click="filters.base = 'Todos'">{{ rotulo(filters.base) }}</span>
          <span v-if="ativo(filters.observador)" class="filter-chip filter-chip--hit" @click="filters.observador = 'Todos'">{{ rotulo(filters.observador) }}</span>
          <span v-if="ativo(filters.equipe)" class="filter-chip filter-chip--hit" @click="filters.equipe = 'Todos'">{{ rotulo(filters.equipe) }}</span>
          <button class="filter-clear" @click="limparFiltros">
            <q-icon name="mdi-close-circle" size="14px" />
            Limpar
          </button>
        </div>
      </transition>
    </div>

    <!-- ── Cabeçalho do relatório ──────────────────────────────────────────────── -->
    <div class="banco-header">
      <div class="banco-header__info">
        <div class="banco-header__title">Banco de Inconformidades</div>
        <div class="banco-header__datetime">{{ dataHora }} &nbsp;·&nbsp; Última Atualização</div>
      </div>
      <div class="banco-header__counter">
        <span class="banco-header__num">{{ listaFiltrada.length }}</span>
        <span class="banco-header__label">Inconformidade{{ listaFiltrada.length !== 1 ? 's' : '' }}</span>
      </div>
      <q-btn
        unelevated dense no-caps
        icon="mdi-microsoft-excel" label="Exportar Excel"
        class="banco-header__export"
        :disable="!listaFiltrada.length"
        title="Baixa em Excel as inconformidades da lista (respeitando os filtros)"
        @click="exportarExcel"
      />
    </div>

    <!-- ── Tabela ──────────────────────────────────────────────────────────────── -->
    <div class="banco-table-wrap">
      <q-table
        :rows="listaFiltrada"
        :columns="colunas"
        row-key="key"
        flat
        :loading="loading"
        :rows-per-page-options="[25, 50, 100, 0]"
        rows-per-page-label="Por página"
        no-data-label="Nenhuma inconformidade encontrada"
        class="banco-table"
      >
        <template #body-cell-num="props">
          <q-td :props="props" class="num-cell">{{ props.rowIndex + 1 }}</q-td>
        </template>

        <template #body-cell-dataFoto="props">
          <q-td :props="props" :title="`Enviado em ${props.row.enviadoEm}`">{{ props.value }}</q-td>
        </template>

        <template #body-cell-inconformidade="props">
          <q-td :props="props" class="inconformidade-cell">
            <div class="nc-cell-inner">
              <img
                v-if="props.row.fotoSrc"
                :src="props.row.fotoSrc"
                class="nc-foto-thumb"
                alt=""
                @click.stop="fotoViewer = props.row.fotoSrc"
              />
              <div class="nc-cell-text">
                <span>{{ props.value }}</span>
                <span v-if="props.row.historico" class="nc-historico" title="Checklist da base histórica: não tem foto de evidência">
                  <q-icon name="mdi-image-off-outline" size="11px" /> sem foto · base histórica
                </span>
                <div v-if="props.row.itens && props.row.itens.length" class="nc-subitems">
                  <span
                    v-for="it in props.row.itens"
                    :key="it.nome"
                    :class="['nc-chip', it.conforme ? 'nc-chip--ok' : 'nc-chip--nc']"
                  >
                    <q-icon :name="it.conforme ? 'mdi-check' : 'mdi-close'" size="11px" />
                    {{ it.nome }}
                  </span>
                </div>
              </div>
            </div>
          </q-td>
        </template>

        <template #body-cell-status="props">
          <q-td :props="props" class="status-cell">
            <span class="status-badge status-badge--nc">Não Conforme</span>
            <div v-if="props.row.atribuido" class="atribuido-label">
              <q-icon name="mdi-account" size="12px" />
              {{ props.row.atribuido }}
            </div>
          </q-td>
        </template>
      </q-table>
    </div>

    <!-- ── Viewer de foto ──────────────────────────────────────────────────────── -->
    <q-dialog v-model="fotoViewerOpen" maximized>
      <div class="foto-viewer" @click="fotoViewer = null">
        <img :src="fotoViewer ?? ''" class="foto-viewer__img" alt="" @click.stop />
        <q-btn flat round icon="mdi-close" color="white" class="foto-viewer__close" @click="fotoViewer = null" />
      </div>
    </q-dialog>

  </q-page>
</template>

<script setup lang="ts">
import { valores, juntar, marcado, alternar, alternarMinimo, rotulo, semTodos, casa, igualCI, ativo, type CliqueEv } from "@/lib/multi-filtro";
import { ref, reactive, computed, onMounted, watch } from "vue";
import { useQuasar } from "quasar";
import * as XLSX from "xlsx";
import { persistirFiltros } from "@/lib/filtros-persistentes";
import { useChecklistData, type SubmissionRow, type ResponseRow, type EmployeeRow } from "@/composables/useChecklistData";
import { semanaDaSub, uniqueHierarchyOpts, dataReferencia, dataDaFoto } from "@/lib/dashboard";
import { partesLocais, formatarDataHora } from "@/lib/semanas";
import { useHierarquiaEquipe } from "@/composables/useHierarquiaEquipe";
import { rotuloSemana } from "@/lib/semanas";

const R2_PUBLIC_BASE = (import.meta.env.VITE_R2_PUBLIC_BASE_URL as string ?? "").replace(/\/$/, "");
function fotoUrl(key: string | null | undefined): string | null {
  if (!key) return null;
  if (key.startsWith("http")) return key;
  if (!R2_PUBLIC_BASE) return null;
  return `${R2_PUBLIC_BASE}/${key}`;
}

// ─── Constantes ──────────────────────────────────────────────────────────────

const semanas = computed(() =>
  [1, 2, 3, 4].map((v) => ({ value: v, label: rotuloSemana(filters.ano, Number(valores(filters.mes)[0] ?? new Date().getMonth() + 1), v) })),
);

const meses = [
  { value: 1,  label: "jan" }, { value: 2,  label: "fev" },
  { value: 3,  label: "mar" }, { value: 4,  label: "abr" },
  { value: 5,  label: "mai" }, { value: 6,  label: "jun" },
  { value: 7,  label: "jul" }, { value: 8,  label: "ago" },
  { value: 9,  label: "set" }, { value: 10, label: "out" },
  { value: 11, label: "nov" }, { value: 12, label: "dez" },
];

const anos     = [2024, 2025, 2026];
const bases    = ["BCB", "BDC", "ITM", "PDS", "PDT", "STI"];
const gerencias = ["ADM", "GERE", "GOMAN", "GSTC", "OFICINA", "SESMT", "SPOT"];

const mesesAbrev = ["jan","fev","mar","abr","mai","jun","jul","ago","set","out","nov","dez"];

// ─── Data/hora ao vivo ────────────────────────────────────────────────────────

const $q = useQuasar();
const dataHora = ref("");
function atualizarRelogio() {
  const now = new Date();
  dataHora.value = now.toLocaleString("pt-BR", {
    day: "2-digit", month: "2-digit", year: "numeric",
    hour: "2-digit", minute: "2-digit", second: "2-digit",
  });
}
atualizarRelogio();
const clockInterval = setInterval(atualizarRelogio, 1000);
import { onUnmounted } from "vue";
onUnmounted(() => clearInterval(clockInterval));

// ─── Estado de filtros ────────────────────────────────────────────────────────

const now = new Date();
const filters = reactive({
  ano:        now.getFullYear(),
  // "Todos" = sem filtro; vários marcados ficam juntos (ver multi-filtro)
  mes:        "Todos",
  semana:     "Todos",
  base:       "Todos",
  gerencia:   "Todos",
  gerente:    "Todos", coordenador: "Todos",
  observador: "Todos",
  equipe:     "Todos",
});
persistirFiltros("banco", filters);

const filtrosAbertos = ref(false);
const filtrosAtivosCount = computed(() =>
  [filters.semana, filters.base, filters.gerencia, filters.gerente, filters.coordenador, filters.observador, filters.equipe]
    .filter(v => ativo(v)).length
);

const temFiltroAtivo = computed(() => filtrosAtivosCount.value > 0 || ativo(filters.mes));

function limparFiltros() {
  filters.mes = "Todos";
  filters.semana = "Todos";
  filters.base = "Todos";
  filters.gerencia = "Todos";
  filters.gerente = "Todos";
  filters.coordenador = "Todos";
  filters.observador = "Todos";
  filters.equipe = "Todos";
}

// Clique escolhe só aquele valor; Ctrl+clique soma ou tira (ver multi-filtro)
function toggleSemana (v: number, ev?: CliqueEv)  { filters.semana   = alternar(filters.semana, String(v), ev); }
function toggleMes    (v: number, ev?: CliqueEv)  { filters.mes      = alternar(filters.mes, String(v), ev); }
function toggleBase   (v: string, ev?: CliqueEv)  { filters.base     = alternar(filters.base, v, ev); }
function toggleGerencia(v: string, ev?: CliqueEv) { filters.gerencia = alternar(filters.gerencia, v, ev); }
function toggleGerente (v: string, ev?: CliqueEv) { filters.gerente  = alternar(filters.gerente, v, ev); }
function toggleCoordenador(v: string, ev?: CliqueEv) { filters.coordenador = alternar(filters.coordenador, v, ev); }

// ─── Dados ───────────────────────────────────────────────────────────────────

const { loading, load, submissions, responses, employees } = useChecklistData();
const gerentes = computed(() => uniqueHierarchyOpts(employees.value, "gerente", false));
// Coordenador e gerente: as equipes vinculadas a eles (não os observadores), como nas demais páginas.
const { coordenadoresOpts, passaCoordenadorGerente } = useHierarquiaEquipe(employees);
const coordenadores = computed(() => coordenadoresOpts.value.filter((c) => c !== "Todos"));

async function recarregar() {
  const nums = valores(filters.mes).map(Number).filter(Boolean).sort((a, b) => a - b);
  await load(
    nums.length === 0
      ? { ano: filters.ano, contarMeta: true }
      : nums.length === 1
        ? { ano: filters.ano, mes: nums[0]!, contarMeta: true }
        : { ano: filters.ano, meses: nums, contarMeta: true },
    false,
    false,
    "nc", // só usa não conformes
  );
}

onMounted(recarregar);
watch(() => [filters.ano, filters.mes], recarregar);

// ─── Mapa submission → employee ───────────────────────────────────────────────

const empMap = computed(() => {
  const m: Record<string, EmployeeRow> = {};
  for (const e of employees.value) m[e.matricula] = e;
  return m;
});

// ─── Montar linhas da tabela ──────────────────────────────────────────────────

interface NcRow {
  key: string;
  mes: string;
  data: string;
  /** Data da foto (ou a do envio, sem foto registrada) e quando foi enviado, já formatadas. */
  dataFoto: string;
  dataFotoIso: string;
  enviadoEm: string;
  semana: number;
  observador: string;
  equipe: string;
  /** Base da equipe (a mesma que o filtro Base usa). */
  base: string;
  gerencia: string;
  gerenciaEmp: string;
  categoria: string;
  inconformidade: string;
  gravidade: string;
  resolvido: boolean | null;
  itens: { nome: string; conforme: boolean }[] | null;
  fotoSrc: string | null;
  atribuido: string | null;
  /** Checklist da base histórica (meses anteriores a outubro/2026): a não conformidade existe, mas não tem foto. */
  historico: boolean;
}

const subMap = computed(() => {
  const m: Record<string, SubmissionRow> = {};
  for (const s of submissions.value) m[s.id] = s;
  return m;
});

function ehHistorico(sub: SubmissionRow | undefined): boolean {
  return !!(sub?.resumo as { legado?: unknown } | null | undefined)?.legado;
}

const todasNcs = computed<NcRow[]>(() => {
  return responses.value
    // Com foto (envios pelo app) ou da base histórica, que nunca teve foto
    .filter((r: ResponseRow) => r.resposta === "nao_conforme"
      && (r.foto_r2_key !== null || ehHistorico(subMap.value[r.submission_id])))
    .map((r: ResponseRow) => {
      const sub = subMap.value[r.submission_id];
      if (!sub) return null;
      const emp = empMap.value[sub.matricula];
      const atrib = r.atribuido_nome
        ? (r.atribuido_tipo === "equipe" ? `Equipe · ${r.atribuido_nome}` : r.atribuido_nome)
        : null;
      return {
        key:            `${r.submission_id}_${r.pergunta_id}`,
        mes:            mesesAbrev[partesLocais(sub.data).mes - 1] ?? "",
        data:           dataReferencia(sub),
        dataFoto:       formatarDataHora(dataDaFoto(sub)),
        dataFotoIso:    dataDaFoto(sub),
        enviadoEm:      formatarDataHora(sub.data),
        semana:         semanaDaSub(sub),
        observador:     sub.observador,
        equipe:         sub.equipe,
        base:           sub.base ?? "",
        gerencia:       sub.auditagem,
        gerenciaEmp:    emp?.gerencia ?? sub.auditagem,
        categoria:      r.categoria,
        inconformidade: r.pergunta,
        gravidade:      r.gravidade,
        resolvido:      r.resolvido ?? null,
        itens:          r.itens ?? null,
        fotoSrc:        fotoUrl(r.foto_r2_key),
        atribuido:      atrib,
        historico:      r.foto_r2_key === null,
      } satisfies NcRow;
    })
    .filter(Boolean) as NcRow[];
});

// ─── Filtros client-side ──────────────────────────────────────────────────────

const listaFiltrada = computed<NcRow[]>(() => {
  let rows = todasNcs.value;

  if (ativo(filters.semana)) {
    rows = rows.filter(r => casa(filters.semana, String(r.semana)));
  }

  if (ativo(filters.base)) {
    const subsBase = new Set(
      submissions.value.filter(s => casa(filters.base, s.base)).map(s => s.id)
    );
    rows = rows.filter(r => {
      const sub = subMap.value[r.key.split("_")[0]!];
      return sub ? subsBase.has(sub.id) : false;
    });
  }

  if (ativo(filters.gerencia)) {
    rows = rows.filter(r => casa(filters.gerencia, r.gerenciaEmp));
  }

  if (ativo(filters.gerente) || ativo(filters.coordenador)) {
    rows = rows.filter(r => {
      const sub = subMap.value[r.key.split("_")[0]!];
      return sub ? passaCoordenadorGerente(sub, filters.coordenador, filters.gerente) : false;
    });
  }

  if (ativo(filters.observador)) {
    rows = rows.filter(r => casa(filters.observador, r.observador));
  }

  if (ativo(filters.equipe)) {
    rows = rows.filter(r => casa(filters.equipe, r.equipe));
  }

  return rows;
});

// ─── Foto viewer ─────────────────────────────────────────────────────────────
const fotoViewer = ref<string | null>(null);
const fotoViewerOpen = computed({
  get: () => fotoViewer.value !== null,
  set: (v) => { if (!v) fotoViewer.value = null; },
});

// ─── Opções dinâmicas dos selects ────────────────────────────────────────────

const observadoresOpts = computed(() =>
  ["Todos", ...new Set(todasNcs.value.map(r => r.observador))].sort()
);

const equipesOpts = computed(() =>
  ["Todos", ...new Set(todasNcs.value.map(r => r.equipe))].sort()
);

// ─── Exportar para Excel ─────────────────────────────────────────────────────

/** Baixa em Excel o que está na lista (já com os filtros aplicados), na mesma ordem da tela. */
function exportarExcel() {
  const linhas = listaFiltrada.value;
  if (!linhas.length) return;

  const dados = linhas.map((r, i) => ({
    "#": i + 1,
    "Mês": r.mes,
    "Data da foto": r.dataFoto,
    "Enviado em": r.enviadoEm,
    Semana: r.semana,
    Observador: r.observador,
    Equipe: r.equipe,
    Base: r.base,
    "Gerência": r.gerencia,
    Categoria: r.categoria,
    Inconformidade: r.inconformidade,
    Itens: (r.itens ?? []).map(it => `${it.nome}: ${it.conforme ? "Conforme" : "Não conforme"}`).join("; "),
    Gravidade: r.gravidade ?? "",
    Status: "Não Conforme",
    Resolvido: r.resolvido === null ? "" : r.resolvido ? "Sim" : "Não",
    "Atribuído a": r.atribuido ?? "",
    Foto: r.fotoSrc ?? (r.historico ? "sem foto · base histórica" : ""),
  }));

  const ws = XLSX.utils.json_to_sheet(dados);
  ws["!cols"] = [5, 6, 17, 17, 8, 22, 16, 14, 13, 26, 60, 50, 11, 14, 10, 22, 40].map(w => ({ wch: w }));
  if (ws["!ref"]) ws["!autofilter"] = { ref: ws["!ref"] };

  // Link clicável na coluna Foto (última coluna); texto livre nas demais células fica como texto.
  const faixa = XLSX.utils.decode_range(ws["!ref"] ?? "A1");
  const colFoto = faixa.e.c;
  linhas.forEach((r, i) => {
    if (!r.fotoSrc) return;
    const cel = ws[XLSX.utils.encode_cell({ r: i + 1, c: colFoto })];
    if (cel) cel.l = { Target: r.fotoSrc, Tooltip: "Abrir foto" };
  });

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Inconformidades");
  const dia = new Date(Date.now() - 3 * 3600_000).toISOString().slice(0, 10);
  const sufixo = filtrosAtivosCount.value ? " (filtrado)" : "";
  XLSX.writeFile(wb, `Banco de Inconformidades${sufixo} - ${dia}.xlsx`);
  $q.notify({ type: "positive", position: "top", timeout: 2500, message: `${linhas.length} inconformidades exportadas.` });
}

// ─── Colunas da tabela ───────────────────────────────────────────────────────

/** Largura fixa (px) da coluna; a Inconformidade fica sem largura e ocupa o espaço que sobra. */
const larg = (px: number) => ({ style: `width:${px}px`, headerStyle: `width:${px}px` });

const colunas = [
  { name: "num",           label: "#",              field: "num",           align: "center" as const, sortable: false, ...larg(40)  },
  { name: "mes",           label: "Mês",           field: "mes",           align: "center" as const, sortable: true,  ...larg(52)  },
  { name: "dataFoto",      label: "Data da foto",   field: "dataFoto",      align: "center" as const, sortable: true,  ...larg(140),
    sort: (_a: string, _b: string, ra: { dataFotoIso: string }, rb: { dataFotoIso: string }) => ra.dataFotoIso.localeCompare(rb.dataFotoIso) },
  { name: "observador",    label: "Observador",     field: "observador",    align: "center" as const, sortable: true,  ...larg(105) },
  { name: "equipe",        label: "Equipe",         field: "equipe",        align: "center" as const, sortable: true,  ...larg(110) },
  { name: "base",          label: "Base",           field: "base",          align: "center" as const, sortable: true,  ...larg(56)  },
  { name: "gerencia",      label: "Gerência",       field: "gerencia",      align: "center" as const, sortable: true,  ...larg(130) },
  { name: "categoria",     label: "Categoria",      field: "categoria",     align: "center" as const, sortable: true,  ...larg(140) },
  { name: "inconformidade",label: "Inconformidade", field: "inconformidade",align: "left" as const,   sortable: false },
  { name: "status",        label: "Status",         field: "resolvido",     align: "center" as const, sortable: true,  ...larg(130) },
];
</script>

<style scoped lang="scss">
$brand: #8B1C2E;

.banco-nc {
  background: var(--q-color-grey-1, #f5f5f5);
  min-height: 100vh;
}

// ── Cabeçalho ─────────────────────────────────────────────────────────────────
.banco-header {
  display: flex;
  align-items: center;
  gap: 1rem;
  background: #fff;
  padding: 12px 20px;
  margin: 8px 24px 0;
  border: 1px solid rgba(148, 163, 184, 0.22);
  border-radius: 16px;
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.05), 0 12px 28px -12px rgba(15, 23, 42, 0.18);

  &__info { flex: 1; min-width: 0; }

  &__title {
    font-size: 15px;
    font-weight: 700;
    line-height: 1.3;
    color: #1e293b;
  }

  &__datetime {
    font-size: .68rem;
    color: var(--poc-muted);
    margin-top: 0;
  }

  &__counter {
    display: flex;
    flex-direction: row;
    align-items: baseline;
    gap: 8px;
  }

  &__num {
    font-size: 1.7rem;
    font-weight: 900;
    color: $brand;
    line-height: 1;
  }

  &__label {
    font-size: .72rem;
    color: var(--poc-muted);
    white-space: nowrap;
  }

  &__export {
    background: $brand;
    color: #fff;
    padding: 4px 12px;
    font-weight: 600;
    font-size: .8rem;
    white-space: nowrap;
  }

  &__search { margin-left: auto; }
}

// ── Tabela ─────────────────────────────────────────────────────────────────────
.banco-table-wrap {
  padding: 16px 24px;
}

.banco-table {
  border-radius: 16px;
  border: 1px solid rgba(148, 163, 184, 0.22);
  background: #fff;
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.05), 0 12px 28px -12px rgba(15, 23, 42, 0.18);
  overflow: hidden;

  :deep(th) {
    font-weight: 700;
    color: #333;
    background: #f9f9f9;
    border-bottom: 2px solid #ddd;
  }

  :deep(td) { color: #333; }

  :deep(tr:nth-child(even) td) { background: #fafafa; }

  // Colunas com largura fixa e a Inconformidade ocupando o resto: a tabela cabe na tela sem cortar o Status.
  :deep(table) { table-layout: fixed; width: 100%; min-width: 1100px; }
  :deep(th), :deep(td) {
    padding: 6px 10px;
    font-size: 13px;
    white-space: normal;
    overflow-wrap: break-word;
  }
}

.inconformidade-cell {
  white-space: normal;
  line-height: 1.35;
  font-size: .82rem;
}

.nc-cell-inner {
  display: flex;
  align-items: flex-start;
  gap: 10px;
}

.nc-foto-thumb {
  flex-shrink: 0;
  width: 64px;
  height: 64px;
  object-fit: cover;
  border-radius: 6px;
  border: 1px solid #ddd;
  cursor: zoom-in;
  transition: opacity .15s;
  &:hover { opacity: .85; }
}

.nc-cell-text { flex: 1; min-width: 0; }

.status-cell { min-width: 130px; }

.atribuido-label {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  margin-top: 5px;
  padding: 2px 8px;
  border-radius: 4px;
  background: #eff6ff;
  border: 1px solid #bfdbfe;
  color: #1d4ed8;
  font-size: .72rem;
  font-weight: 600;
  white-space: nowrap;
}

.foto-viewer {
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0,0,0,.88);
  width: 100%;
  height: 100%;
  position: relative;

  &__img {
    max-width: 90vw;
    max-height: 90vh;
    object-fit: contain;
    border-radius: 4px;
  }

  &__close {
    position: absolute;
    top: 16px;
    right: 16px;
  }
}

.nc-historico {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  margin-top: 4px;
  font-size: .7rem;
  font-weight: 600;
  opacity: .6;
}

.nc-subitems {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin-top: 6px;
}

.nc-chip {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 2px 8px;
  border-radius: 4px;
  font-size: .72rem;
  font-weight: 600;
  white-space: nowrap;

  &--ok {
    background: #e8f5e9;
    color: #2e7d32;
    border: 1px solid #a5d6a7;
  }

  &--nc {
    background: #fde8e8;
    color: #c62828;
    border: 1px solid #f5b6b6;
  }
}

.status-badge {
  display: inline-block;
  padding: 2px 10px;
  border-radius: 4px;
  font-size: .76rem;
  font-weight: 600;
  white-space: nowrap;

  &--nc {
    background: #fde8e8;
    color: #c62828;
    border: 1px solid #f5b6b6;
  }
}

// ── Dark mode ──────────────────────────────────────────────────────────────────
.body--dark {
  .banco-nc { background: #090b10; }

  .banco-header {
    background: #11141b;
    border-color: rgba(148, 163, 184, 0.14);
    &__title { color: #f1f5f9; }
    &__datetime, &__label { color: var(--poc-muted); }
  }

  .banco-table-wrap { }

  .banco-table {
    background: #11141b;
    border-color: #232a38;

    :deep(th) { background: #090b10; color: #e2e8f0; border-bottom-color: #232a38; }
    :deep(td) { color: #e2e8f0; }
    :deep(tr:nth-child(even) td) { background: #171b25; }
    :deep(tr td) { border-bottom-color: #232a38; }
  }

  .nc-foto-thumb { border-color: #232a38; }

  .atribuido-label {
    background: #1e3a5f;
    border-color: #1d4ed8;
    color: #93c5fd;
  }
}
</style>
