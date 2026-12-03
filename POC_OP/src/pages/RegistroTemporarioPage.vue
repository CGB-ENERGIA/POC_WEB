<template>
  <q-page class="rt-page q-pa-md">
    <q-linear-progress v-if="carregando" indeterminate color="primary" class="rt-progress" />

    <!-- Cabeçalho -->
    <div class="rt-head">
      <div>
        <div class="rt-title">
          <q-icon name="mdi-folder-clock-outline" size="26px" class="rt-title__icon" />
          Registro Temporário
        </div>
        <div class="rt-sub">
          {{ ehMestre ? "Fotos do app" : "Suas fotos do app" }} que passaram de 24 horas e saíram dos celulares. Ficam disponíveis para baixar por 7 dias e
          depois são apagadas de vez.
          <template v-if="ehMestre"><b>Devolver ao celular</b> põe a foto de volta na galeria do app por mais 24 horas.</template>
        </div>
      </div>
      <div class="rt-head__btns">
        <q-btn v-if="ehMestre" flat no-caps icon="mdi-account-key-outline" label="Vincular contas" @click="vinculosAbertos = true" />
        <q-btn flat no-caps icon="mdi-refresh" label="Atualizar" :loading="carregando" @click="carregar" />
        <q-btn
          v-if="!semVinculo" unelevated no-caps color="primary" icon="mdi-download-multiple"
          :label="rotuloBaixarTudo" :disable="!filtradas.length"
          @click="baixar(filtradas, dia ? `dia-${dia}` : 'todas')"
        />
      </div>
    </div>

    <q-banner v-if="erro" rounded class="rt-banner q-mb-md">
      <template #avatar><q-icon name="mdi-alert-circle-outline" color="negative" /></template>
      {{ erro }}
    </q-banner>

    <template v-else-if="!carregando || fotos.length">
      <!-- Filtros -->
      <div v-if="!semVinculo" class="rt-filtros">
        <q-input
          v-if="ehMestre" v-model="busca" dense outlined clearable debounce="200"
          placeholder="Buscar pessoa por nome ou matrícula" class="rt-filtros__busca" aria-label="Buscar pessoa"
        >
          <template #prepend><q-icon name="mdi-magnify" /></template>
        </q-input>
        <q-select
          v-model="dia" :options="opcoesDia" emit-value map-options dense outlined
          class="rt-filtros__dia" aria-label="Dia"
        >
          <template #prepend><q-icon name="mdi-calendar" /></template>
        </q-select>
        <div class="rt-resumo">
          <b>{{ filtradas.length.toLocaleString("pt-BR") }}</b> foto{{ filtradas.length === 1 ? "" : "s" }}
          <template v-if="mostrarLista">· <b>{{ pessoas.length }}</b> pessoa{{ pessoas.length === 1 ? "" : "s" }}</template>
          · {{ tamanhoTexto(somaBytes(filtradas)) }}
        </div>
      </div>

      <!-- Conta sem matrícula ligada -->
      <div v-if="semVinculo" class="rt-vazio">
        <q-icon name="mdi-account-key-outline" size="56px" />
        <div class="rt-vazio__t">Sua conta ainda não está ligada a uma matrícula</div>
        <div class="rt-vazio__s">Peça a um administrador (Italo ou Marcus) para fazer o vínculo. Depois disso suas fotos aparecem aqui.</div>
      </div>

      <!-- Vazio -->
      <div v-else-if="!pessoas.length" class="rt-vazio">
        <q-icon name="mdi-folder-open-outline" size="56px" />
        <div class="rt-vazio__t">{{ busca || dia ? "Nada encontrado com esse filtro" : "Nenhuma foto no registro temporário" }}</div>
        <div class="rt-vazio__s">As fotos aparecem aqui depois de passarem 24 horas nos celulares e ficam por 7 dias.</div>
      </div>

      <div v-else class="rt-colunas" :class="{ 'rt-colunas--uma': !mostrarLista }">
        <!-- Pessoas -->
        <nav v-if="mostrarLista" v-show="!telaEstreita || !pessoaAtual" class="rt-pessoas" aria-label="Pessoas">
          <button
            v-for="p in pessoas" :key="p.matricula" type="button"
            class="rt-pessoa" :class="{ 'rt-pessoa--on': pessoaAtual?.matricula === p.matricula }"
            :aria-current="pessoaAtual?.matricula === p.matricula ? 'true' : undefined"
            @click="matriculaEscolhida = p.matricula"
          >
            <span class="rt-pessoa__txt">
              <span class="rt-pessoa__nome">{{ p.nome }}</span>
              <span class="rt-pessoa__mat">Matrícula {{ p.matricula }}</span>
            </span>
            <span class="rt-pessoa__n">{{ p.fotos.length }}</span>
          </button>
        </nav>

        <!-- Fotos da pessoa -->
        <section v-if="pessoaAtual" class="rt-detalhe">
          <header class="rt-detalhe__head">
            <q-btn v-if="telaEstreita && mostrarLista" flat dense no-caps icon="mdi-arrow-left" label="Pessoas" @click="matriculaEscolhida = null" />
            <div class="rt-detalhe__quem">
              <h2 class="rt-detalhe__nome">{{ pessoaAtual.nome }}</h2>
              <div class="rt-detalhe__mat">
                Matrícula {{ pessoaAtual.matricula }} · {{ pessoaAtual.fotos.length }} foto{{ pessoaAtual.fotos.length === 1 ? "" : "s" }}
              </div>
            </div>
            <q-btn
              unelevated no-caps color="primary" icon="mdi-download" :label="`Baixar todas (${pessoaAtual.fotos.length})`"
              @click="baixar(pessoaAtual.fotos, nomeSeguro(pessoaAtual.nome))"
            />
          </header>

          <div v-for="d in diasDaPessoa" :key="d.chave" class="rt-dia">
            <div class="rt-dia__head">
              <div class="rt-dia__titulo">
                {{ d.rotulo }} <span class="rt-dia__n">{{ d.fotos.length }} foto{{ d.fotos.length === 1 ? "" : "s" }}</span>
              </div>
              <div class="rt-dia__btns">
                <q-btn
                  flat dense no-caps size="sm"
                  :label="todasMarcadas(d.fotos) ? 'Desmarcar o dia' : 'Selecionar o dia'"
                  @click="alternarGrupo(d.fotos)"
                />
                <q-btn
                  outline dense no-caps size="sm" icon="mdi-download" label="Baixar o dia" class="q-px-sm"
                  @click="baixar(d.fotos, `${nomeSeguro(pessoaAtual!.nome)}_${d.chave}`)"
                />
              </div>
            </div>
            <div class="rt-grid">
              <article v-for="f in d.fotos" :key="f.nome" class="rt-foto" :class="{ 'rt-foto--sel': selecionadas.has(f.nome) }">
                <button type="button" class="rt-foto__img-btn" :aria-label="`Ampliar foto das ${hora(f.tirada)}`" @click="ampliada = f">
                  <img :src="f.url" alt="" loading="lazy" decoding="async" class="rt-foto__img" />
                </button>
                <q-checkbox
                  :model-value="selecionadas.has(f.nome)" dense class="rt-foto__check"
                  :aria-label="`Selecionar foto das ${hora(f.tirada)}`"
                  @update:model-value="alternar(f.nome)"
                />
                <div class="rt-foto__rodape">
                  <div class="rt-foto__info">
                    <div class="rt-foto__hora">{{ hora(f.tirada) }}</div>
                    <div v-if="f.estado === 'devolvida'" class="rt-foto__ok">no celular até {{ quando(f.vence) }}</div>
                    <div v-else class="rt-foto__apaga" :class="{ 'rt-foto__apaga--perto': f.apagaEm - agora < DIA_MS }">
                      apaga {{ prazo(f.apagaEm) }}
                    </div>
                  </div>
                  <q-btn flat dense round size="sm" icon="mdi-download" aria-label="Baixar esta foto" @click="baixarUma(f)">
                    <q-tooltip>Baixar esta foto</q-tooltip>
                  </q-btn>
                </div>
                <q-btn
                  v-if="ehMestre && f.estado === 'devolvida'" flat dense no-caps size="sm" class="rt-foto__recolher"
                  label="Recolher" :loading="salvando" @click="recolher([f])"
                />
              </article>
            </div>
          </div>
        </section>
      </div>
    </template>

    <VinculoContasDialog v-if="ehMestre" v-model="vinculosAbertos" :pessoas="pessoasParaVinculo" />

    <!-- Ações da seleção -->
    <transition name="rt-slide">
      <div v-if="selecionadas.size" class="rt-acoes">
        <span class="rt-acoes__n">{{ selecionadas.size }} selecionada{{ selecionadas.size === 1 ? "" : "s" }}</span>
        <q-btn flat no-caps label="Limpar" @click="selecionadas = new Set()" />
        <q-btn unelevated no-caps color="primary" icon="mdi-download" label="Baixar selecionadas" @click="baixar(fotosSelecionadas, 'selecionadas')" />
        <q-btn
          v-if="ehMestre && paraDevolver.length" outline no-caps icon="mdi-cellphone-arrow-down" label="Devolver ao celular"
          :loading="salvando" @click="devolver(paraDevolver)"
        />
      </div>
    </transition>

    <!-- Foto ampliada -->
    <q-dialog v-model="ampliadaAberta">
      <q-card v-if="ampliada" class="rt-dialog">
        <img :src="ampliada.url" alt="" class="rt-dialog__img" />
        <q-card-section class="rt-dialog__info">
          <div>
            <div class="rt-dialog__nome">{{ ampliada.nomePessoa }}</div>
            <div class="rt-dialog__sub">
              Tirada em {{ quando(ampliada.tirada) }} ·
              <template v-if="ampliada.estado === 'devolvida'">no celular até {{ quando(ampliada.vence) }}</template>
              <template v-else>apaga {{ prazo(ampliada.apagaEm) }}</template>
            </div>
          </div>
          <div class="rt-dialog__btns">
            <q-btn flat no-caps label="Fechar" v-close-popup />
            <q-btn unelevated no-caps color="primary" icon="mdi-download" label="Baixar" @click="baixarUma(ampliada)" />
            <template v-if="ehMestre">
              <q-btn v-if="ampliada.estado === 'devolvida'" flat no-caps label="Recolher" :loading="salvando" @click="recolher([ampliada]); ampliada = null" />
              <q-btn v-else outline no-caps icon="mdi-cellphone-arrow-down" label="Devolver ao celular" :loading="salvando" @click="devolver([ampliada]); ampliada = null" />
            </template>
          </div>
        </q-card-section>
      </q-card>
    </q-dialog>

    <!-- Andamento do download -->
    <q-dialog v-model="progresso.aberto" persistent>
      <q-card class="rt-andamento">
        <q-card-section>
          <div class="rt-andamento__t">Preparando o download</div>
          <div class="rt-andamento__s">
            {{ progresso.feitas.toLocaleString("pt-BR") }} de {{ progresso.total.toLocaleString("pt-BR") }} fotos
            <template v-if="progresso.partes > 1">· arquivo {{ progresso.parte }} de {{ progresso.partes }}</template>
          </div>
          <q-linear-progress :value="progresso.total ? progresso.feitas / progresso.total : 0" rounded size="10px" color="primary" class="q-mt-md" />
        </q-card-section>
        <q-card-actions align="right">
          <q-btn flat no-caps label="Cancelar" @click="progresso.cancelar = true" />
        </q-card-actions>
      </q-card>
    </q-dialog>
  </q-page>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, reactive, ref, shallowRef, watch } from "vue";
import { useQuasar } from "quasar";
import { supabase, supabaseUrl } from "@/lib/supabase";
import { allPages, normMatricula } from "@/lib/dashboard";
import { useAuth } from "@/composables/useAuth";
import { ehAdmin } from "@/lib/admins";
import { BUCKET_GALERIA, LIXEIRA_MS, tiradaDoId, vencimento } from "@/lib/validade-foto";
import { ZipSemCompressao, dividirEmPartes } from "@/lib/zip";
import VinculoContasDialog from "@/components/VinculoContasDialog.vue";

const $q = useQuasar();
const { user } = useAuth();
/** Cada um vê e baixa só as próprias fotos; os administradores mestres veem todas e devolvem ao celular (o banco exige). */
const ehMestre = computed(() => ehAdmin(user.value?.email));

const DIA_MS = 24 * 60 * 60 * 1000;
/** Cada arquivo ZIP fica pequeno o bastante para o navegador montar sem estourar a memória. */
const MAX_BYTES_ZIP = 200 * 1024 * 1024;
const MAX_FOTOS_ZIP = 1000;
const DOWNLOADS_SIMULTANEOS = 6;

interface Foto {
  nome: string;          // caminho no bucket: matricula/id.jpg
  matricula: string;
  fotoId: string;
  nomePessoa: string;
  url: string;
  tamanho: number;
  tirada: number;
  vence: number;
  apagaEm: number;
  estado: "valida" | "devolvida" | "lixeira" | "expirada";
}

const carregando = ref(false);
const salvando = ref(false);
const erro = ref<string | null>(null);
const fotos = ref<Foto[]>([]);
const busca = ref<string | null>("");
const dia = ref<string | null>(null);
const matriculaEscolhida = ref<string | null>(null);
const nomes = shallowRef(new Map<string, string>());
/** Matrículas ligadas à conta logada (do portal ou do vínculo cadastrado). */
const minhas = ref<string[]>([]);
const vinculosAbertos = ref(false);
const selecionadas = ref(new Set<string>());
const ampliada = ref<Foto | null>(null);
const ampliadaAberta = computed({
  get: () => !!ampliada.value,
  set: (v: boolean) => { if (!v) ampliada.value = null; },
});
const progresso = reactive({ aberto: false, feitas: 0, total: 0, parte: 1, partes: 1, cancelar: false });
const agora = ref(Date.now());
let relogio: ReturnType<typeof setInterval> | null = null;
const telaEstreita = computed(() => $q.screen.lt.md);

// ── Carga ─────────────────────────────────────────────────────────────────────
function urlPublica(nome: string) {
  return `${supabaseUrl}/storage/v1/object/public/${BUCKET_GALERIA}/${nome.split("/").map(encodeURIComponent).join("/")}`;
}

type ObjNuvem = { nome: string; matricula: string; foto_id: string; tamanho: number; enviada_em: string };

/** Todas as fotos do bucket (a função devolve no máximo 1000 por chamada). */
async function todasAsFotosDaNuvem(): Promise<ObjNuvem[]> {
  const PAGINA = 1000;
  const out: ObjNuvem[] = [];
  for (let de = 0; ; de += PAGINA) {
    const { data, error } = await supabase.rpc("lixeira_galeria" as never).range(de, de + PAGINA - 1);
    if (error) throw error;
    const lote = (data ?? []) as unknown as ObjNuvem[];
    out.push(...lote);
    if (lote.length < PAGINA) return out;
  }
}

/** Nomes por matrícula: funcionários (inclusive inativos) e, no que faltar, colaboradores do app. */
async function nomesPorMatricula(): Promise<Map<string, string>> {
  const [emps, cols] = await Promise.all([
    allPages<{ matricula: string; nome: string | null; nome_completo: string | null }>(
      () => supabase.from("employees").select("matricula,nome,nome_completo"), "matricula",
    ).catch(() => []),
    allPages<{ chapa: string; nome: string | null }>(
      () => supabase.from("pwa_colaboradores").select("chapa,nome"), "chapa",
    ).catch(() => []),
  ]);
  const mapa = new Map<string, string>();
  for (const c of cols) if (c.nome) mapa.set(normMatricula(c.chapa), c.nome.trim());
  for (const e of emps) {
    const n = (e.nome_completo || e.nome || "").trim();
    if (n) mapa.set(normMatricula(e.matricula), n);
  }
  return mapa;
}

async function carregar() {
  carregando.value = true;
  erro.value = null;
  try {
    const [objs, cfg, libs, mapaNomes, proprias] = await Promise.all([
      todasAsFotosDaNuvem(),
      supabase.from("galeria_validade_config" as never).select("inicio").maybeSingle(),
      supabase.from("galeria_liberacoes" as never).select("foto_id,valida_ate"),
      nomesPorMatricula(),
      supabase.rpc("minhas_matriculas" as never),
    ]);
    if (proprias.error) throw proprias.error;
    minhas.value = (proprias.data ?? []) as unknown as string[];
    nomes.value = mapaNomes;
    if (cfg.error || !cfg.data) throw new Error("configuração da validade das fotos indisponível");
    const inicio = new Date((cfg.data as { inicio: string }).inicio).getTime();
    const liberadas = new Map(
      ((libs.data ?? []) as { foto_id: string; valida_ate: string }[]).map((l) => [l.foto_id, new Date(l.valida_ate).getTime()]),
    );
    agora.value = Date.now();

    const lista: Foto[] = objs.map((o) => {
      const tirada = tiradaDoId(o.foto_id) ?? new Date(o.enviada_em).getTime();
      const liberadaAte = liberadas.get(o.foto_id) ?? 0;
      const vence = vencimento(tirada, inicio, liberadaAte);
      const apagaEm = vence + LIXEIRA_MS;
      const estado: Foto["estado"] =
        agora.value < vence ? (liberadaAte > agora.value ? "devolvida" : "valida")
          : agora.value < apagaEm ? "lixeira" : "expirada";
      return {
        nome: o.nome, matricula: o.matricula, fotoId: o.foto_id,
        nomePessoa: mapaNomes.get(normMatricula(o.matricula)) ?? `Matrícula ${o.matricula}`,
        url: urlPublica(o.nome), tamanho: Number(o.tamanho) || 0, tirada, vence, apagaEm, estado,
      };
    });
    fotos.value = lista;
    selecionadas.value = new Set([...selecionadas.value].filter((n) => lista.some((f) => f.nome === n && visivel(f))));
    if (ehMestre.value) void apagarExpiradas(lista.filter((f) => f.estado === "expirada"));
  } catch (e) {
    erro.value = `Não foi possível carregar o registro temporário: ${(e as Error).message}`;
    fotos.value = [];
  } finally {
    carregando.value = false;
  }
}

/** Passou dos 7 dias: apaga a cópia da nuvem de vez (o app de cada pessoa também limpa a própria pasta). */
async function apagarExpiradas(lista: Foto[]) {
  for (let i = 0; i < lista.length; i += 100) {
    const { error } = await supabase.storage.from(BUCKET_GALERIA).remove(lista.slice(i, i + 100).map((f) => f.nome));
    if (error) return;
  }
}

// ── Filtros e agrupamentos ────────────────────────────────────────────────────
/** No registro aparecem as que saíram dos celulares e as devolvidas por um administrador. */
function visivel(f: Foto) { return f.estado === "lixeira" || f.estado === "devolvida"; }

function chaveDia(ms: number) {
  const d = new Date(ms);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
const fmtDia = new Intl.DateTimeFormat("pt-BR", { weekday: "short", day: "2-digit", month: "2-digit", year: "numeric" });
function rotuloDia(chave: string) {
  const [a, m, d] = chave.split("-").map(Number);
  const t = fmtDia.format(new Date(a!, m! - 1, d!)).replace(".", "");
  return t.charAt(0).toUpperCase() + t.slice(1);
}

const visiveis = computed(() => fotos.value.filter(visivel));

const opcoesDia = computed(() => {
  const cont = new Map<string, number>();
  for (const f of visiveis.value) { const k = chaveDia(f.tirada); cont.set(k, (cont.get(k) ?? 0) + 1); }
  return [
    { label: "Todos os dias", value: null as string | null },
    ...[...cont.keys()].sort().reverse().map((k) => ({ label: `${rotuloDia(k)} (${cont.get(k)})`, value: k as string | null })),
  ];
});

const semAcento = (t: string) => t.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

const filtradas = computed(() => {
  const t = semAcento((busca.value ?? "").trim());
  return visiveis.value.filter((f) =>
    (!dia.value || chaveDia(f.tirada) === dia.value)
    && (!t || semAcento(f.nomePessoa).includes(t) || f.matricula.toLowerCase().includes(t)));
});

const pessoas = computed(() => {
  const mapa = new Map<string, { matricula: string; nome: string; fotos: Foto[] }>();
  for (const f of filtradas.value) {
    let p = mapa.get(f.matricula);
    if (!p) { p = { matricula: f.matricula, nome: f.nomePessoa, fotos: [] }; mapa.set(f.matricula, p); }
    p.fotos.push(f);
  }
  for (const p of mapa.values()) p.fotos.sort((a, b) => b.tirada - a.tirada);
  return [...mapa.values()].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
});

/** A lista de pessoas só faz sentido para quem vê mais de uma. */
const mostrarLista = computed(() => ehMestre.value || pessoas.value.length > 1);
const semVinculo = computed(() => !ehMestre.value && !carregando.value && !minhas.value.length);

/** No computador a primeira pessoa já aparece aberta; no celular, escolhe-se na lista. */
const pessoaAtual = computed(() =>
  pessoas.value.find((p) => p.matricula === matriculaEscolhida.value)
  ?? (telaEstreita.value && mostrarLista.value ? null : pessoas.value[0] ?? null));

/** Quem pode ser ligado a uma conta: todos do cadastro e quem tem foto, com a quantidade de fotos. */
const pessoasParaVinculo = computed(() => {
  const quantas = new Map<string, number>();
  const comoNaPasta = new Map<string, string>();
  for (const f of visiveis.value) {
    const k = normMatricula(f.matricula);
    quantas.set(k, (quantas.get(k) ?? 0) + 1);
    comoNaPasta.set(k, f.matricula);
  }
  return [...new Set([...nomes.value.keys(), ...quantas.keys()])].filter(Boolean).map((k) => ({
    matricula: comoNaPasta.get(k) ?? k,
    nome: nomes.value.get(k) ?? `Matrícula ${comoNaPasta.get(k) ?? k}`,
    fotos: quantas.get(k) ?? 0,
  }));
});

const diasDaPessoa = computed(() => {
  const mapa = new Map<string, Foto[]>();
  for (const f of pessoaAtual.value?.fotos ?? []) {
    const k = chaveDia(f.tirada);
    const l = mapa.get(k);
    if (l) l.push(f); else mapa.set(k, [f]);
  }
  return [...mapa.entries()].sort((a, b) => b[0].localeCompare(a[0])).map(([chave, l]) => ({ chave, rotulo: rotuloDia(chave), fotos: l }));
});

watch(opcoesDia, (o) => { if (dia.value && !o.some((x) => x.value === dia.value)) dia.value = null; });

const rotuloBaixarTudo = computed(() =>
  busca.value || dia.value ? `Baixar filtradas (${filtradas.value.length})` : `Baixar tudo (${filtradas.value.length})`);

// ── Seleção ───────────────────────────────────────────────────────────────────
const fotosSelecionadas = computed(() => visiveis.value.filter((f) => selecionadas.value.has(f.nome)));
const paraDevolver = computed(() => fotosSelecionadas.value.filter((f) => f.estado === "lixeira"));

function alternar(nome: string) {
  const s = new Set(selecionadas.value);
  if (s.has(nome)) s.delete(nome); else s.add(nome);
  selecionadas.value = s;
}
function todasMarcadas(lista: Foto[]) { return lista.every((f) => selecionadas.value.has(f.nome)); }
function alternarGrupo(lista: Foto[]) {
  const s = new Set(selecionadas.value);
  const todas = todasMarcadas(lista);
  for (const f of lista) { if (todas) s.delete(f.nome); else s.add(f.nome); }
  selecionadas.value = s;
}

// ── Download ──────────────────────────────────────────────────────────────────
function nomeSeguro(t: string) { return t.replace(/[^\p{L}\p{N}]+/gu, "_").replace(/^_+|_+$/g, "") || "sem_nome"; }
function nomeArquivo(f: Foto) {
  const d = new Date(f.tirada);
  const p = (n: number) => String(n).padStart(2, "0");
  const sufixo = f.fotoId.split("-")[1] ?? f.fotoId;
  return `${chaveDia(f.tirada)}_${p(d.getHours())}h${p(d.getMinutes())}m${p(d.getSeconds())}_${sufixo}.jpg`;
}
function salvarNoComputador(blob: Blob, nome: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nome;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
async function buscarFoto(f: Foto): Promise<Blob> {
  const resp = await fetch(f.url);
  if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
  return resp.blob();
}

async function baixarUma(f: Foto) {
  try {
    salvarNoComputador(await buscarFoto(f), `${nomeSeguro(f.nomePessoa)}_${nomeArquivo(f)}`);
  } catch (e) {
    $q.notify({ type: "negative", position: "top", message: `Não foi possível baixar a foto: ${(e as Error).message}` });
  }
}

function somaBytes(lista: Foto[]) { return lista.reduce((s, f) => s + f.tamanho, 0); }
function tamanhoTexto(bytes: number) {
  if (!bytes) return "0 MB";
  const mb = bytes / (1024 * 1024);
  return mb >= 1024 ? `${(mb / 1024).toFixed(1).replace(".", ",")} GB` : `${Math.max(mb, 0.1).toFixed(mb < 10 ? 1 : 0).replace(".", ",")} MB`;
}

function confirmar(mensagem: string): Promise<boolean> {
  return new Promise((resolve) => {
    $q.dialog({ title: "Baixar muitas fotos", message: mensagem, ok: { label: "Baixar", unelevated: true, color: "primary" }, cancel: { label: "Cancelar", flat: true } })
      .onOk(() => resolve(true))
      .onCancel(() => resolve(false))
      .onDismiss(() => resolve(false));
  });
}

/** Uma foto sai como imagem; várias saem em ZIP (dividido em partes quando é muita coisa), com uma pasta por pessoa. */
async function baixar(lista: Foto[], rotulo: string) {
  if (!lista.length || progresso.aberto) return;
  if (lista.length === 1) { await baixarUma(lista[0]!); return; }

  const partes = dividirEmPartes(
    [...lista].sort((a, b) => a.nomePessoa.localeCompare(b.nomePessoa, "pt-BR") || a.tirada - b.tirada),
    (f) => f.tamanho, MAX_BYTES_ZIP, MAX_FOTOS_ZIP,
  );
  if (partes.length > 1 || lista.length > 500) {
    const ok = await confirmar(
      `São ${lista.length.toLocaleString("pt-BR")} fotos (${tamanhoTexto(somaBytes(lista))}), em ${partes.length} arquivo${partes.length > 1 ? "s" : ""} ZIP.`
      + (partes.length > 1 ? " Se o navegador perguntar, permita baixar vários arquivos." : ""),
    );
    if (!ok) return;
  }

  Object.assign(progresso, { aberto: true, feitas: 0, total: lista.length, parte: 1, partes: partes.length, cancelar: false });
  let falhas = 0;
  let salvas = 0;
  try {
    for (let n = 0; n < partes.length && !progresso.cancelar; n++) {
      progresso.parte = n + 1;
      const parte = partes[n]!;
      const blobs: (Blob | null)[] = new Array(parte.length).fill(null);
      let proxima = 0;
      await Promise.all(Array.from({ length: Math.min(DOWNLOADS_SIMULTANEOS, parte.length) }, async () => {
        while (proxima < parte.length && !progresso.cancelar) {
          const i = proxima++;
          try { blobs[i] = await buscarFoto(parte[i]!); } catch { falhas++; }
          progresso.feitas++;
        }
      }));
      if (progresso.cancelar) break;
      const zip = new ZipSemCompressao();
      for (let i = 0; i < parte.length; i++) {
        const b = blobs[i];
        if (!b) continue;
        const f = parte[i]!;
        await zip.adicionar(`${nomeSeguro(f.nomePessoa)}_${f.matricula}/${nomeArquivo(f)}`, b, new Date(f.tirada));
        blobs[i] = null;
      }
      if (!zip.total) continue;
      const sufixo = partes.length > 1 ? `_parte-${n + 1}-de-${partes.length}` : "";
      salvarNoComputador(zip.gerar(), `registro-temporario_${rotulo}${sufixo}.zip`);
      salvas += zip.total;
    }
    if (progresso.cancelar) {
      $q.notify({ type: "info", position: "top", message: "Download cancelado." });
    } else if (falhas) {
      $q.notify({ type: "warning", position: "top", timeout: 8000, message: `${salvas} foto(s) baixada(s); ${falhas} não puderam ser baixadas. Tente de novo.` });
    } else {
      $q.notify({ type: "positive", position: "top", message: `${salvas.toLocaleString("pt-BR")} fotos baixadas.` });
    }
  } catch (e) {
    $q.notify({ type: "negative", position: "top", message: `Não foi possível montar o download: ${(e as Error).message}` });
  } finally {
    progresso.aberto = false;
  }
}

// ── Devolver / recolher (administradores mestres) ─────────────────────────────
async function devolver(lista: Foto[]) {
  if (!lista.length || !ehMestre.value) return;
  salvando.value = true;
  try {
    const validaAte = new Date(Date.now() + DIA_MS).toISOString();
    const { error } = await supabase.from("galeria_liberacoes" as never).upsert(
      lista.map((f) => ({ foto_id: f.fotoId, matricula: f.matricula, valida_ate: validaAte, liberada_por: user.value?.email ?? null })) as never,
      { onConflict: "foto_id" },
    );
    if (error) throw error;
    const nomes = [...new Set(lista.map((f) => f.nomePessoa))];
    $q.notify({
      type: "positive", position: "top", timeout: 6000,
      message: `${lista.length} foto${lista.length === 1 ? " devolvida" : "s devolvidas"} ao celular por 24 horas.`,
      caption: `Aparece${lista.length === 1 ? "" : "m"} na galeria do app de ${nomes.join(", ")} quando a galeria for aberta com internet.`,
    });
    selecionadas.value = new Set();
    await carregar();
  } catch (e) {
    $q.notify({ type: "negative", position: "top", message: `Não foi possível devolver: ${(e as Error).message}` });
  } finally {
    salvando.value = false;
  }
}

/** Desfaz a devolução: a foto sai do celular na próxima conferência do app. */
async function recolher(lista: Foto[]) {
  if (!ehMestre.value) return;
  salvando.value = true;
  try {
    const { error } = await supabase.from("galeria_liberacoes" as never).delete().in("foto_id", lista.map((f) => f.fotoId));
    if (error) throw error;
    $q.notify({ type: "info", position: "top", message: "Devolução desfeita." });
    await carregar();
  } catch (e) {
    $q.notify({ type: "negative", position: "top", message: `Não foi possível recolher: ${(e as Error).message}` });
  } finally {
    salvando.value = false;
  }
}

// ── Formatação ────────────────────────────────────────────────────────────────
const fmtQuando = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
const fmtHora = new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit" });
function quando(ms: number) { return fmtQuando.format(new Date(ms)).replace(",", " às"); }
function hora(ms: number) { return fmtHora.format(new Date(ms)); }
function prazo(ms: number) {
  const falta = ms - agora.value;
  if (falta <= 0) return "agora";
  const h = Math.floor(falta / 3_600_000);
  if (h < 1) return "em menos de 1 h";
  if (h < 24) return `em ${h} h`;
  const d = Math.floor(h / 24);
  return `em ${d} dia${d === 1 ? "" : "s"}`;
}

onMounted(() => {
  void carregar();
  relogio = setInterval(() => { agora.value = Date.now(); }, 60_000);
});
onUnmounted(() => { if (relogio) clearInterval(relogio); progresso.cancelar = true; });
</script>

<style scoped lang="scss">
$brand: #8B1C2B;
$linha: rgba(148, 163, 184, .28);

.rt-page { padding-bottom: 96px !important; }
.rt-progress { position: sticky; top: 0; z-index: 10; margin: -16px -16px 12px; }

.rt-head { display: flex; flex-wrap: wrap; align-items: flex-start; justify-content: space-between; gap: 12px 16px; margin-bottom: 16px; }
.rt-head__btns { display: flex; flex-wrap: wrap; gap: 8px; }
.rt-title { display: flex; align-items: center; gap: 8px; font-size: 22px; font-weight: 800; letter-spacing: -.3px; }
.rt-title__icon { color: $brand; }
.rt-sub { margin-top: 4px; max-width: 72ch; font-size: 13px; line-height: 1.5; color: var(--poc-muted); }
.rt-banner { background: rgba(220, 38, 38, .08); }

.rt-filtros { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; margin-bottom: 16px; }
.rt-filtros__busca { width: min(340px, 100%); }
.rt-filtros__dia { width: min(260px, 100%); }
.rt-resumo { font-size: 13px; font-variant-numeric: tabular-nums; }

.rt-vazio { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 64px 16px; text-align: center; color: var(--poc-muted); }
.rt-vazio__t { font-size: 16px; font-weight: 700; }
.rt-vazio__s { font-size: 13px; }

.rt-colunas { display: grid; grid-template-columns: minmax(240px, 300px) minmax(0, 1fr); gap: 16px; align-items: start; }
.rt-colunas--uma { grid-template-columns: minmax(0, 1fr); }

.rt-pessoas {
  display: flex; flex-direction: column; gap: 4px;
  position: sticky; top: 72px;
  max-height: calc(100vh - 96px); overflow-y: auto;
  padding: 6px; border: 1px solid $linha; border-radius: 12px; background: #fff;
}
.rt-pessoa {
  display: flex; align-items: center; justify-content: space-between; gap: 10px;
  width: 100%; padding: 8px 10px; border: 0; border-radius: 8px;
  background: transparent; color: inherit; font: inherit; text-align: left; cursor: pointer;
  &:hover { background: rgba(139, 28, 43, .08); }
}
.rt-pessoa--on { background: rgba(139, 28, 43, .16); box-shadow: inset 0 0 0 1px rgba(139, 28, 43, .45); }
.rt-pessoa__txt { display: flex; flex-direction: column; min-width: 0; }
.rt-pessoa__nome { font-size: 13px; font-weight: 600; line-height: 1.3; overflow-wrap: anywhere; }
.rt-pessoa__mat { font-size: 11px; color: var(--poc-muted); font-variant-numeric: tabular-nums; }
.rt-pessoa__n {
  flex-shrink: 0; min-width: 30px; padding: 2px 8px; border-radius: 999px;
  background: rgba(148, 163, 184, .18); font-size: 12px; font-weight: 700; text-align: center; font-variant-numeric: tabular-nums;
}

.rt-detalhe { min-width: 0; }
.rt-detalhe__head { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 16px; margin-bottom: 12px; }
.rt-detalhe__quem { flex: 1 1 220px; min-width: 0; }
.rt-detalhe__nome { margin: 0; font-size: 18px; font-weight: 800; line-height: 1.25; }
.rt-detalhe__mat { font-size: 12px; color: var(--poc-muted); font-variant-numeric: tabular-nums; }

.rt-dia { margin-bottom: 24px; }
.rt-dia__head {
  display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px;
  padding-bottom: 8px; margin-bottom: 12px; border-bottom: 1px solid $linha;
}
.rt-dia__titulo { font-size: 14px; font-weight: 700; }
.rt-dia__n { margin-left: 6px; font-size: 12px; font-weight: 500; color: var(--poc-muted); }
.rt-dia__btns { display: flex; gap: 6px; }

.rt-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap: 12px; }
.rt-foto {
  position: relative; display: flex; flex-direction: column; overflow: hidden;
  border: 1px solid $linha; border-radius: 10px; background: #fff;
  transition: box-shadow .15s, border-color .15s;
  &:hover { box-shadow: 0 6px 18px rgba(0, 0, 0, .12); }
}
.rt-foto--sel { border-color: $brand; box-shadow: 0 0 0 2px $brand; }
.rt-foto__img-btn { display: block; padding: 0; border: 0; background: #0f172a; cursor: zoom-in; }
.rt-foto__img { display: block; width: 100%; aspect-ratio: 3 / 4; object-fit: cover; }
.rt-foto__check { position: absolute; top: 6px; left: 6px; background: rgba(255, 255, 255, .92); border-radius: 6px; }
.rt-foto__rodape { display: flex; align-items: center; justify-content: space-between; gap: 4px; padding: 6px 6px 6px 10px; }
.rt-foto__info { display: flex; flex-direction: column; gap: 1px; min-width: 0; }
.rt-foto__hora { font-size: 12px; font-weight: 600; font-variant-numeric: tabular-nums; }
.rt-foto__apaga { font-size: 11px; color: var(--poc-muted); }
.rt-foto__apaga--perto { color: #dc2626; font-weight: 600; }
.rt-foto__ok { font-size: 11px; color: #16a34a; font-weight: 600; }
.rt-foto__recolher { margin: 0 6px 6px; }

.rt-acoes {
  position: fixed; left: 50%; bottom: calc(16px + env(safe-area-inset-bottom, 0px)); transform: translateX(-50%);
  z-index: 50; display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 8px;
  width: max-content; max-width: calc(100vw - 32px); padding: 10px 14px; border-radius: 14px;
  background: #fff; border: 1px solid $linha; box-shadow: 0 12px 32px rgba(15, 23, 42, .22);
}
.rt-acoes__n { font-size: 13px; font-weight: 700; padding: 0 6px; }
.rt-slide-enter-active, .rt-slide-leave-active { transition: transform .2s ease, opacity .2s ease; }
.rt-slide-enter-from, .rt-slide-leave-to { opacity: 0; transform: translate(-50%, 16px); }

.rt-dialog { width: min(720px, 92vw); max-width: 92vw; border-radius: 14px; overflow: hidden; }
.rt-dialog__img { display: block; width: 100%; max-height: 70vh; object-fit: contain; background: #0f172a; }
.rt-dialog__info { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; }
.rt-dialog__nome { font-weight: 700; }
.rt-dialog__sub { font-size: 12px; color: var(--poc-muted); }
.rt-dialog__btns { display: flex; flex-wrap: wrap; gap: 8px; }

.rt-andamento { width: min(420px, 92vw); border-radius: 14px; }
.rt-andamento__t { font-size: 16px; font-weight: 700; }
.rt-andamento__s { margin-top: 2px; font-size: 13px; color: var(--poc-muted); font-variant-numeric: tabular-nums; }

.body--dark .rt-pessoas,
.body--dark .rt-foto,
.body--dark .rt-acoes { background: #0d1016; border-color: rgba(255, 255, 255, .08); }
.body--dark .rt-foto--sel { border-color: #c4213a; box-shadow: 0 0 0 2px #c4213a; }
.body--dark .rt-foto__check { background: rgba(17, 24, 39, .9); }
.body--dark .rt-dia__head { border-bottom-color: rgba(255, 255, 255, .08); }

@media (max-width: 1023px) {
  .rt-colunas { grid-template-columns: minmax(0, 1fr); }
  .rt-pessoas { position: static; max-height: none; }
}
@media (max-width: 599px) {
  .rt-grid { grid-template-columns: repeat(auto-fill, minmax(120px, 1fr)); }
}
@media (prefers-reduced-motion: reduce) {
  .rt-slide-enter-active, .rt-slide-leave-active, .rt-foto { transition: none; }
}
</style>
