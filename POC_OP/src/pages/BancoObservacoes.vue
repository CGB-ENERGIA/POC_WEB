<template>
  <q-page class="banco-obs">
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
          <div class="filter-row">
            <div class="fgroup">
              <span class="fgroup__label">Status</span>
              <div class="pill-group">
                <button :class="['pill', !ativo(filters.status) && 'pill--active']" @click="filters.status = 'Todos'">Todos</button>
                <button
                  v-for="s in statusOpts" :key="s"
                  :class="['pill', marcado(filters.status, s) && 'pill--active']"
                  @click="toggle('status', s, $event)">{{ s }}</button>
              </div>
            </div>
            <div class="filter-divider" />
            <div class="fgroup">
              <span class="fgroup__label">Semana</span>
              <div class="pill-group">
                <button :class="['pill', !ativo(filters.semana) && 'pill--active']" @click="filters.semana = 'Todos'">Todos</button>
                <button
                  v-for="s in semanas" :key="s.value"
                  :class="['pill', marcado(filters.semana, String(s.value)) && 'pill--active']"
                  @click="toggle('semana', String(s.value), $event)">{{ s.label }}</button>
              </div>
            </div>
          </div>

          <div class="filter-row">
            <div class="fgroup">
              <span class="fgroup__label">Mês</span>
              <div class="pill-group">
                <button :class="['pill', !ativo(filters.mes) && 'pill--active']" @click="filters.mes = 'Todos'">Todos</button>
                <button
                  v-for="(m, i) in mesesAbrev" :key="m"
                  :class="['pill', marcado(filters.mes, String(i + 1)) && 'pill--active']"
                  @click="toggle('mes', String(i + 1), $event)">{{ m }}</button>
              </div>
            </div>
            <div class="filter-divider" />
            <div class="fgroup">
              <span class="fgroup__label">Ano</span>
              <div class="pill-group">
                <button v-for="a in anos" :key="a" :class="['pill', filters.ano === a && 'pill--active']" @click="filters.ano = a">{{ a }}</button>
              </div>
            </div>
          </div>

          <div class="filter-row">
            <div class="fgroup">
              <span class="fgroup__label">Gerência</span>
              <div class="pill-group">
                <button :class="['pill', !ativo(filters.gerencia) && 'pill--active']" @click="filters.gerencia = 'Todos'">Todos</button>
                <button
                  v-for="g in gerencias" :key="g"
                  :class="['pill', marcado(filters.gerencia, g) && 'pill--active']"
                  @click="toggle('gerencia', g, $event)">{{ g }}</button>
              </div>
            </div>
            <div class="filter-divider" />
            <div class="fgroup">
              <span class="fgroup__label">Base</span>
              <div class="pill-group">
                <button :class="['pill', !ativo(filters.base) && 'pill--active']" @click="filters.base = 'Todos'">Todos</button>
                <button
                  v-for="b in bases" :key="b"
                  :class="['pill', marcado(filters.base, b) && 'pill--active']"
                  @click="toggle('base', b, $event)">{{ b }}</button>
              </div>
            </div>
          </div>

          <div class="filter-row">
            <div v-for="s in selects" :key="s.campo" class="fgroup fgroup--gerente">
              <span class="fgroup__label">{{ s.rotulo }}</span>
              <q-select
                multiple :model-value="valores(filters[s.campo])" @update:model-value="(v: string[]) => filters[s.campo] = juntar(v)" :display-value="rotulo(filters[s.campo])"
                :clearable="ativo(filters[s.campo])"
                @clear="filters[s.campo] = 'Todos'"
                :options="s.opcoes"
                :aria-label="s.rotulo"
                dense outlined hide-bottom-space
                class="gerente-select"
                popup-content-class="gerente-popup"
              >
                <template #prepend><q-icon :name="s.icone" size="16px" class="gerente-icon" /></template>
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
          <span v-for="c in chips" :key="c.campo" class="filter-chip filter-chip--hit" @click="filters[c.campo] = 'Todos'">{{ c.texto }}</span>
          <button class="filter-clear" @click="limparFiltros">
            <q-icon name="mdi-close-circle" size="14px" />
            Limpar
          </button>
        </div>
      </transition>
    </div>

    <!-- ── Cabeçalho do relatório ──────────────────────────────────────────────── -->
    <div class="obs-header">
      <div class="obs-header__info">
        <div class="obs-header__title">Banco de Observações</div>
        <div class="obs-header__sub">{{ periodoTexto }}</div>
      </div>
      <div class="obs-header__counter">
        <span class="obs-header__num">{{ listaFiltrada.length }}</span>
        <span class="obs-header__label">Observaç{{ listaFiltrada.length === 1 ? 'ão' : 'ões' }}</span>
      </div>
      <q-input v-model="busca" dense outlined clearable debounce="250" placeholder="Buscar nome, matrícula ou equipe" aria-label="Buscar" class="obs-header__busca">
        <template #prepend><q-icon name="mdi-magnify" size="16px" /></template>
      </q-input>
      <q-btn
        unelevated dense no-caps
        icon="mdi-microsoft-excel" label="Exportar Excel"
        class="obs-header__export"
        :loading="exportando"
        :disable="loading || (!listaFiltrada.length && !livresFiltradas.length)"
        title="Baixa em Excel as observações da lista (respeitando os filtros)"
        @click="exportarExcel"
      />
    </div>

    <!-- ── Tabela ──────────────────────────────────────────────────────────────── -->
    <div class="obs-table-wrap">
      <q-tabs v-if="livres.length" v-model="aba" dense no-caps align="left" class="obs-tabs">
        <q-tab name="checklists" :label="`Checklists (${listaFiltrada.length})`" />
        <q-tab name="livres" :label="`Observações livres (${livresFiltradas.length})`" />
      </q-tabs>

      <q-table
        v-if="aba === 'checklists' || !livres.length"
        :rows="listaFiltrada"
        :columns="colunas"
        row-key="id"
        flat
        :loading="loading"
        v-model:pagination="paginacao"
        :rows-per-page-options="[25, 50, 100]"
        rows-per-page-label="Por página"
        no-data-label="Nenhuma observação encontrada"
        class="obs-table"
      >
        <template #body-cell-status="props">
          <q-td :props="props">
            <span :class="['st', `st--${props.row.status.toLowerCase()}`]" :title="props.row.analisadoPor ? `Analisado por ${props.row.analisadoPor}` : ''">{{ props.row.status }}</span>
          </q-td>
        </template>
      </q-table>

      <q-table
        v-else
        :rows="livresFiltradas"
        :columns="colunasLivres"
        row-key="id"
        flat
        :loading="loading"
        :rows-per-page-options="[25, 50, 100]"
        rows-per-page-label="Por página"
        no-data-label="Nenhuma observação livre encontrada"
        class="obs-table"
      />
    </div>
  </q-page>
</template>

<script setup lang="ts">
import { ref, shallowRef, reactive, computed, onMounted, watch } from "vue";
import { useQuasar } from "quasar";
import * as XLSX from "xlsx";
import { valores, juntar, marcado, alternar, rotulo, casa, ativo, type CliqueEv } from "@/lib/multi-filtro";
import { persistirFiltros } from "@/lib/filtros-persistentes";
import {
  fetchChecklistsParaAnalise, fetchEmployees, allPages, indexEmployees, matchSubmissionToEmployee,
  semanaDaSub, dataDaFoto, uniqueHierarchyOpts, type ChecklistParaAnalise, type EmployeeRow,
} from "@/lib/dashboard";
import { carregarSemanas, formatarDataHora, rotuloSemana, semanaDeIso, partesLocais } from "@/lib/semanas";
import { useHierarquiaEquipe } from "@/composables/useHierarquiaEquipe";
import { supabase } from "@/lib/supabase";

const $q = useQuasar();

// ─── Filtros ──────────────────────────────────────────────────────────────────

const mesesAbrev = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const hoje = new Date();
const anos = Array.from({ length: hoje.getFullYear() - 2023 }, (_, i) => 2024 + i);
const bases = ["BCB", "BDC", "ITM", "PDS", "PDT", "STI"];
const gerencias = ["ADM", "GERE", "GOMAN", "GSTC", "OFICINA", "SESMT", "SPOT"];
const statusOpts = ["Pendente", "Aprovado", "Reprovado"];

// "Todos" = sem filtro; começa no mês atual porque o ano inteiro são milhares de linhas
const filters = reactive({
  ano: hoje.getFullYear(),
  mes: String(hoje.getMonth() + 1),
  semana: "Todos",
  status: "Todos",
  gerencia: "Todos",
  base: "Todos",
  gerente: "Todos",
  coordenador: "Todos",
  observador: "Todos",
  equipe: "Todos",
});
persistirFiltros("banco-observacoes", filters);

type CampoMulti = Exclude<keyof typeof filters, "ano">;
const CAMPOS: CampoMulti[] = ["mes", "semana", "status", "gerencia", "base", "gerente", "coordenador", "observador", "equipe"];

const filtrosAbertos = ref(false);
const busca = ref<string | null>("");
const aba = ref<"checklists" | "livres">("checklists");

// Clique escolhe só aquele valor; Ctrl+clique soma ou tira (ver multi-filtro)
function toggle(campo: CampoMulti, valor: string, ev?: CliqueEv) {
  filters[campo] = alternar(filters[campo], valor, ev);
}
function limparFiltros() {
  for (const c of CAMPOS) filters[c] = "Todos";
}

const chips = computed(() =>
  CAMPOS.filter((c) => ativo(filters[c])).map((campo) => ({
    campo,
    texto: campo === "mes"
      ? valores(filters.mes).map((m) => mesesAbrev[Number(m) - 1]).join(", ")
      : campo === "semana"
        ? valores(filters.semana).map((s) => `${s}ª semana`).join(", ")
        : rotulo(filters[campo]),
  })),
);
const temFiltroAtivo = computed(() => chips.value.length > 0);

const semanas = computed(() =>
  [1, 2, 3, 4].map((v) => ({ value: v, label: rotuloSemana(filters.ano, Number(valores(filters.mes)[0] ?? hoje.getMonth() + 1), v) })),
);

const periodoTexto = computed(() => {
  const m = valores(filters.mes).map(Number).sort((a, b) => a - b);
  return m.length ? `${m.map((x) => mesesAbrev[x - 1]).join(", ")}/${filters.ano}` : `Ano de ${filters.ano}`;
});

// ─── Dados ────────────────────────────────────────────────────────────────────

interface LivreDb {
  id: string; matricula: string; observador: string; auditagem: string; data: string; base: string; equipe: string;
  categoria: string; item: string; tipo: string; severidade: string; descricao: string; resolvido: boolean;
}

const loading = ref(false);
const checklists = shallowRef<ChecklistParaAnalise[]>([]);
const livresDb = shallowRef<LivreDb[]>([]);
const employees = shallowRef<EmployeeRow[]>([]);
const { coordenadoresOpts, passaCoordenadorGerente, coordGerenteDaEquipe } = useHierarquiaEquipe(employees);

let seq = 0;
async function carregar() {
  const minha = ++seq;
  loading.value = true;
  const ano = filters.ano;
  const meses = valores(filters.mes).map(Number).filter(Boolean);
  const mes = meses.length === 1 ? meses[0] : undefined;
  const inicio = new Date(ano, (mes ?? 1) - 1, 1).toISOString();
  const fim = (mes ? new Date(ano, mes, 1) : new Date(ano + 1, 0, 1)).toISOString();
  try {
    await carregarSemanas();
    const [subs, emps, livresRows] = await Promise.all([
      fetchChecklistsParaAnalise({ ano, mes }),
      fetchEmployees(),
      allPages<LivreDb>(() => supabase
        .from("observacoes_livres")
        .select("id,matricula,observador,auditagem,data,base,equipe,categoria,item,tipo,severidade,descricao,resolvido")
        .gte("data", inicio).lt("data", fim), "id", 1)
        // Complemento do relatório: se falhar, avisa e mostra os checklists mesmo assim
        .catch((e: { message?: string }) => {
          $q.notify({ type: "warning", position: "top", message: `Observações livres não carregaram: ${e.message ?? e}` });
          return [] as LivreDb[];
        }),
    ]);
    if (minha !== seq) return; // filtro mudou enquanto carregava
    employees.value = emps;
    checklists.value = subs;
    livresDb.value = livresRows;
    if (!livresRows.length) aba.value = "checklists";
  } catch (e) {
    if (minha !== seq) return;
    checklists.value = [];
    livresDb.value = [];
    $q.notify({ type: "negative", position: "top", message: `Não foi possível carregar as observações: ${(e as Error).message}` });
  } finally {
    if (minha === seq) loading.value = false;
  }
}

onMounted(carregar);
watch(() => [filters.ano, filters.mes], () => { paginacao.value.page = 1; void carregar(); });

// ─── Linhas ───────────────────────────────────────────────────────────────────

interface Linha {
  id: string;
  dataIso: string;
  data: string;
  enviadoEm: string;
  mes: number;
  semana: number;
  matricula: string;
  observador: string;
  funcao: string;
  equipe: string;
  membros: string;
  base: string;
  gerencia: string;
  auditagem: string;
  coordenador: string;
  gerente: string;
  status: string;
  itens: number;
  conformes: number;
  naoConformes: number;
  conformidade: number | null;
  analisadoPor: string;
  analisadoEm: string;
  comentario: string;
  origem: ChecklistParaAnalise;
}

const idx = computed(() => indexEmployees(employees.value));
const capitalizar = (s: string) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);

const linhas = computed<Linha[]>(() => checklists.value.map((s) => {
  const emp = matchSubmissionToEmployee(s, idx.value);
  const { coordenador, gerente } = coordGerenteDaEquipe(s.equipe);
  const dataIso = dataDaFoto(s);
  const conformes = s.resumo?.conformes ?? 0;
  const naoConformes = s.resumo?.naoConformes ?? 0;
  return {
    id: s.id,
    dataIso,
    data: formatarDataHora(dataIso),
    enviadoEm: formatarDataHora(s.data),
    mes: partesLocais(s.data).mes,
    semana: semanaDaSub(s),
    matricula: s.matricula,
    observador: s.observador,
    funcao: emp?.funcao ?? "",
    equipe: s.equipe,
    membros: (s.membros ?? []).map((m) => m.nome).filter(Boolean).join(", "),
    base: s.base ?? "",
    gerencia: emp?.gerencia || s.auditagem,
    auditagem: s.auditagem,
    coordenador,
    gerente,
    status: capitalizar(s.status ?? ""),
    itens: s.resumo?.total ?? conformes + naoConformes,
    conformes,
    naoConformes,
    conformidade: conformes + naoConformes ? Math.round((conformes / (conformes + naoConformes)) * 1000) / 10 : null,
    analisadoPor: s.analisado_por ?? "",
    analisadoEm: s.data_analise ? formatarDataHora(s.data_analise) : "",
    comentario: s.comentario_analise ?? "",
    origem: s,
  };
}));

const semAcento = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const combinaBusca = (...campos: string[]) => {
  const q = semAcento((busca.value ?? "").trim());
  return !q || campos.some((c) => semAcento(c).includes(q));
};

const listaFiltrada = computed<Linha[]>(() => {
  const meses = valores(filters.mes);
  return linhas.value
    .filter((r) =>
      (!meses.length || meses.includes(String(r.mes)))
      && (!ativo(filters.semana) || casa(filters.semana, String(r.semana)))
      && (!ativo(filters.status) || casa(filters.status, r.status))
      && (!ativo(filters.gerencia) || casa(filters.gerencia, r.gerencia))
      && (!ativo(filters.base) || casa(filters.base, r.base))
      && (!(ativo(filters.gerente) || ativo(filters.coordenador)) || passaCoordenadorGerente(r.origem, filters.coordenador, filters.gerente))
      && (!ativo(filters.observador) || casa(filters.observador, r.observador))
      && (!ativo(filters.equipe) || casa(filters.equipe, r.equipe))
      && combinaBusca(r.observador, r.matricula, r.equipe, r.membros))
    .sort((a, b) => b.dataIso.localeCompare(a.dataIso));
});

// Observações livres não têm status de validação: o filtro Status não se aplica a elas
const livres = computed(() => livresDb.value.map((o) => {
  const { coordenador, gerente } = coordGerenteDaEquipe(o.equipe);
  return {
    ...o,
    dataTxt: formatarDataHora(o.data),
    mes: partesLocais(o.data).mes,
    semana: semanaDeIso(o.data),
    gerencia: matchSubmissionToEmployee(o as unknown as ChecklistParaAnalise, idx.value)?.gerencia || o.auditagem,
    coordenador,
    gerente,
  };
}));

const livresFiltradas = computed(() => {
  const meses = valores(filters.mes);
  return livres.value
    .filter((o) =>
      (!meses.length || meses.includes(String(o.mes)))
      && (!ativo(filters.semana) || casa(filters.semana, String(o.semana)))
      && (!ativo(filters.gerencia) || casa(filters.gerencia, o.gerencia))
      && (!ativo(filters.base) || casa(filters.base, o.base))
      && (!(ativo(filters.gerente) || ativo(filters.coordenador)) || passaCoordenadorGerente(o, filters.coordenador, filters.gerente))
      && (!ativo(filters.observador) || casa(filters.observador, o.observador))
      && (!ativo(filters.equipe) || casa(filters.equipe, o.equipe))
      && combinaBusca(o.observador, o.matricula, o.equipe))
    .sort((a, b) => b.data.localeCompare(a.data));
});

// ─── Opções dos selects ───────────────────────────────────────────────────────

const unicos = (lista: string[]) => [...new Set(lista.filter(Boolean))].sort((a, b) => a.localeCompare(b, "pt-BR"));

const selects = computed<{ campo: CampoMulti; rotulo: string; icone: string; opcoes: string[] }[]>(() => [
  { campo: "gerente", rotulo: "Gerente", icone: "mdi-account-tie", opcoes: uniqueHierarchyOpts(employees.value, "gerente", false) },
  { campo: "coordenador", rotulo: "Coordenador", icone: "mdi-account-star", opcoes: coordenadoresOpts.value.filter((c) => c !== "Todos") },
  { campo: "observador", rotulo: "Observador", icone: "mdi-eye-check", opcoes: unicos(linhas.value.map((r) => r.observador)) },
  { campo: "equipe", rotulo: "Equipe", icone: "mdi-account-group", opcoes: unicos(linhas.value.map((r) => r.equipe)) },
]);

// ─── Colunas ──────────────────────────────────────────────────────────────────

const col = (name: string, label: string, align: "left" | "center" = "center") =>
  ({ name, label, field: name, align, sortable: true });

const colunas = [
  { ...col("data", "Data"), sort: (_a: string, _b: string, ra: Linha, rb: Linha) => ra.dataIso.localeCompare(rb.dataIso) },
  col("semana", "Sem."),
  col("matricula", "Matrícula"),
  col("observador", "Observador", "left"),
  col("equipe", "Equipe", "left"),
  col("base", "Base"),
  col("gerencia", "Gerência"),
  col("coordenador", "Coordenador"),
  col("status", "Status"),
  col("itens", "Itens"),
  col("naoConformes", "NC"),
  { ...col("conformidade", "Conformidade"), format: (v: number | null) => (v === null ? "-" : `${v.toLocaleString("pt-BR")}%`) },
];

const colunasLivres = [
  { ...col("dataTxt", "Data"), sort: (_a: string, _b: string, ra: { data: string }, rb: { data: string }) => ra.data.localeCompare(rb.data) },
  col("matricula", "Matrícula"),
  col("observador", "Observador", "left"),
  col("equipe", "Equipe", "left"),
  col("base", "Base"),
  col("categoria", "Categoria"),
  col("item", "Item", "left"),
  col("tipo", "Tipo"),
  col("severidade", "Severidade"),
  col("descricao", "Descrição", "left"),
];

const paginacao = ref({ page: 1, rowsPerPage: 50, sortBy: null as string | null, descending: false });

// ─── Exportar para Excel ──────────────────────────────────────────────────────

const exportando = ref(false);

function planilha(dados: Record<string, unknown>[], larguras: number[]) {
  const ws = XLSX.utils.json_to_sheet(dados);
  ws["!cols"] = larguras.map((wch) => ({ wch }));
  if (ws["!ref"]) ws["!autofilter"] = { ref: ws["!ref"] };
  return ws;
}

/** Baixa o que está na lista (filtros e busca aplicados). Observações livres vão numa aba própria. */
async function exportarExcel() {
  exportando.value = true;
  await new Promise((r) => window.setTimeout(r, 30)); // deixa o botão mostrar que está gerando
  try {
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, planilha(listaFiltrada.value.map((r) => ({
      "Data da observação": r.data,
      "Enviado em": r.enviadoEm,
      "Mês": mesesAbrev[r.mes - 1] ?? "",
      Semana: r.semana,
      "Matrícula": r.matricula,
      Observador: r.observador,
      "Função": r.funcao,
      Equipe: r.equipe,
      "Membros da equipe": r.membros,
      Base: r.base,
      "Gerência": r.gerencia,
      Auditagem: r.auditagem,
      Coordenador: r.coordenador,
      Gerente: r.gerente,
      Status: r.status,
      Itens: r.itens,
      Conformes: r.conformes,
      "Não conformes": r.naoConformes,
      "Conformidade (%)": r.conformidade ?? "",
      "Analisado por": r.analisadoPor,
      "Analisado em": r.analisadoEm,
      "Comentário da análise": r.comentario,
    })), [18, 18, 6, 8, 11, 28, 18, 18, 50, 7, 10, 10, 16, 14, 11, 7, 10, 13, 15, 24, 18, 40]), "Observações");

    if (livresFiltradas.value.length) {
      XLSX.utils.book_append_sheet(wb, planilha(livresFiltradas.value.map((o) => ({
        Data: o.dataTxt,
        "Matrícula": o.matricula,
        Observador: o.observador,
        Equipe: o.equipe,
        Base: o.base,
        "Gerência": o.gerencia,
        Coordenador: o.coordenador,
        Gerente: o.gerente,
        Categoria: o.categoria,
        Item: o.item,
        Tipo: o.tipo,
        Severidade: o.severidade,
        "Descrição": o.descricao,
        Resolvido: o.resolvido ? "Sim" : "Não",
      })), [18, 11, 28, 18, 7, 10, 16, 14, 26, 40, 12, 12, 60, 10]), "Observações livres");
    }

    const dia = new Date(Date.now() - 3 * 3600_000).toISOString().slice(0, 10);
    const sufixo = temFiltroAtivo.value || busca.value ? ` ${periodoTexto.value.replace(/\//g, "-")}` : "";
    XLSX.writeFile(wb, `Banco de Observações${sufixo} - ${dia}.xlsx`);
    $q.notify({ type: "positive", position: "top", timeout: 2500, message: `${listaFiltrada.value.length + livresFiltradas.value.length} observações exportadas.` });
  } catch (e) {
    $q.notify({ type: "negative", position: "top", message: `Não foi possível exportar: ${(e as Error).message}` });
  } finally {
    exportando.value = false;
  }
}
</script>

<style scoped lang="scss">
$brand: #8B1C2E;

.banco-obs {
  background: var(--q-color-grey-1, #f5f5f5);
  min-height: 100vh;
}

.obs-header {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 1rem;
  background: #fff;
  padding: 12px 20px;
  margin: 8px 24px 0;
  border: 1px solid rgba(148, 163, 184, 0.22);
  border-radius: 16px;
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.05), 0 12px 28px -12px rgba(15, 23, 42, 0.18);

  &__info { flex: 1; min-width: 160px; }
  &__title { font-size: 15px; font-weight: 700; line-height: 1.3; color: #1e293b; }
  &__sub { font-size: 12px; color: var(--poc-muted); }
  &__counter { display: flex; align-items: baseline; gap: 8px; }
  &__num { font-size: 1.7rem; font-weight: 900; color: $brand; line-height: 1; }
  &__label { font-size: 12px; color: var(--poc-muted); white-space: nowrap; }
  &__busca { width: 280px; max-width: 100%; }
  &__export {
    background: $brand;
    color: #fff;
    padding: 4px 12px;
    font-weight: 600;
    font-size: .8rem;
    white-space: nowrap;
  }
}

.obs-table-wrap { padding: 16px 24px; }
.obs-tabs { margin-bottom: 8px; }

.obs-table {
  border-radius: 16px;
  border: 1px solid rgba(148, 163, 184, 0.22);
  background: #fff;
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.05), 0 12px 28px -12px rgba(15, 23, 42, 0.18);
  overflow: hidden;

  :deep(th) { font-weight: 700; color: #333; background: #f9f9f9; border-bottom: 2px solid #ddd; }
  :deep(td) { color: #333; }
  :deep(tr:nth-child(even) td) { background: #fafafa; }
  :deep(th), :deep(td) { padding: 6px 10px; font-size: 13px; white-space: normal; }
}

.st {
  display: inline-block;
  padding: 2px 10px;
  border-radius: 4px;
  font-size: 12px;
  font-weight: 600;
  white-space: nowrap;
  border: 1px solid;

  &--aprovado  { background: #e8f5e9; color: #2e7d32; border-color: #a5d6a7; }
  &--pendente  { background: #fff8e1; color: #8a5a00; border-color: #ffe082; }
  &--reprovado { background: #fde8e8; color: #c62828; border-color: #f5b6b6; }
}

.body--dark {
  .banco-obs { background: #090b10; }

  .obs-header {
    background: #11141b;
    border-color: rgba(148, 163, 184, 0.14);
    &__title { color: #f1f5f9; }
  }

  .obs-table {
    background: #11141b;
    border-color: #232a38;

    :deep(th) { background: #090b10; color: #e2e8f0; border-bottom-color: #232a38; }
    :deep(td) { color: #e2e8f0; }
    :deep(tr:nth-child(even) td) { background: #171b25; }
    :deep(tr td) { border-bottom-color: #232a38; }
  }
}
</style>
