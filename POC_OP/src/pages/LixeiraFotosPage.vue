<template>
  <q-page class="lx-page q-pa-md">
    <q-linear-progress v-if="carregando" indeterminate color="primary" class="lx-progress" />

    <!-- Cabeçalho -->
    <div class="lx-head">
      <div class="lx-head__txt">
        <div class="lx-title">
          <q-icon name="mdi-delete-restore" size="26px" class="lx-title__icon" />
          Lixeira de Fotos
        </div>
        <div class="lx-sub">
          Fotos do app que passaram de 24 horas e sumiram dos celulares. Ficam aqui por 7 dias e depois são apagadas
          de vez. <b>Devolver ao celular</b> põe a foto de volta na galeria do app da pessoa por mais 24 horas.
        </div>
      </div>
      <q-btn flat no-caps icon="mdi-refresh" label="Atualizar" :loading="carregando" @click="carregar" />
    </div>

    <q-banner v-if="erro" rounded class="lx-banner q-mb-md">
      <template #avatar><q-icon name="mdi-alert-circle-outline" color="negative" /></template>
      {{ erro }}
    </q-banner>

    <template v-else-if="!carregando || fotos.length">
      <!-- Resumo + busca -->
      <div class="lx-bar">
        <div class="lx-resumo">
          <span><b>{{ naLixeira.length }}</b> foto{{ naLixeira.length === 1 ? "" : "s" }} na lixeira</span>
          <span class="lx-dot">·</span>
          <span><b>{{ grupos.length }}</b> pessoa{{ grupos.length === 1 ? "" : "s" }}</span>
          <template v-if="devolvidas.length">
            <span class="lx-dot">·</span>
            <span class="lx-ok"><b>{{ devolvidas.length }}</b> devolvida{{ devolvidas.length === 1 ? "" : "s" }} (no celular)</span>
          </template>
        </div>
        <q-input
          v-model="busca" dense outlined clearable debounce="200"
          placeholder="Buscar por nome ou matrícula" class="lx-busca"
        >
          <template #prepend><q-icon name="mdi-magnify" /></template>
        </q-input>
      </div>

      <!-- Vazia -->
      <div v-if="!grupos.length && !devolvidasFiltradas.length" class="lx-vazia">
        <q-icon name="mdi-delete-empty-outline" size="56px" />
        <div class="lx-vazia__t">{{ busca ? "Nada encontrado para a busca" : "A lixeira está vazia" }}</div>
        <div class="lx-vazia__s">Fotos que passarem de 24 horas nos celulares aparecem aqui por 7 dias.</div>
      </div>

      <!-- Por pessoa -->
      <section v-for="g in grupos" :key="g.matricula" class="lx-grupo">
        <header class="lx-grupo__head">
          <div>
            <div class="lx-grupo__nome">{{ g.nome }}</div>
            <div class="lx-grupo__mat">Matrícula {{ g.matricula }} · {{ g.fotos.length }} foto{{ g.fotos.length === 1 ? "" : "s" }}</div>
          </div>
          <q-btn
            flat dense no-caps size="sm"
            :label="g.fotos.every((f) => selecionadas.has(f.nome)) ? 'Desmarcar todas' : 'Selecionar todas'"
            @click="alternarGrupo(g.fotos)"
          />
        </header>
        <div class="lx-grid">
          <article
            v-for="f in g.fotos" :key="f.nome"
            class="lx-foto" :class="{ 'lx-foto--sel': selecionadas.has(f.nome) }"
          >
            <button type="button" class="lx-foto__img-btn" :aria-label="`Ampliar foto de ${quando(f.tirada)}`" @click="ampliada = f">
              <img :src="f.url" alt="" loading="lazy" class="lx-foto__img" />
            </button>
            <q-checkbox
              :model-value="selecionadas.has(f.nome)" dense class="lx-foto__check"
              :aria-label="`Selecionar foto de ${quando(f.tirada)}`"
              @update:model-value="alternar(f.nome)"
            />
            <div class="lx-foto__info">
              <div class="lx-foto__quando">{{ quando(f.tirada) }}</div>
              <div class="lx-foto__apaga" :class="{ 'lx-foto__apaga--perto': f.apagaEm - agora < DIA_MS }">
                apaga {{ prazo(f.apagaEm) }}
              </div>
            </div>
          </article>
        </div>
      </section>

      <!-- Devolvidas -->
      <section v-if="devolvidasFiltradas.length" class="lx-grupo lx-grupo--ok">
        <header class="lx-grupo__head">
          <div>
            <div class="lx-grupo__nome">Devolvidas ao celular</div>
            <div class="lx-grupo__mat">Estão de volta na galeria do app até o horário indicado; depois voltam para a lixeira.</div>
          </div>
        </header>
        <div class="lx-grid">
          <article v-for="f in devolvidasFiltradas" :key="f.nome" class="lx-foto">
            <button type="button" class="lx-foto__img-btn" :aria-label="`Ampliar foto de ${quando(f.tirada)}`" @click="ampliada = f">
              <img :src="f.url" alt="" loading="lazy" class="lx-foto__img" />
            </button>
            <div class="lx-foto__info">
              <div class="lx-foto__quando">{{ f.nomePessoa }}</div>
              <div class="lx-foto__ok">no celular até {{ quando(f.vence) }}</div>
            </div>
            <q-btn
              flat dense no-caps size="sm" class="lx-foto__recolher" label="Recolher"
              :loading="salvando" @click="recolher([f])"
            />
          </article>
        </div>
      </section>
    </template>

    <!-- Ações da seleção -->
    <transition name="lx-slide">
      <div v-if="selecionadas.size" class="lx-acoes">
        <span class="lx-acoes__n">{{ selecionadas.size }} selecionada{{ selecionadas.size === 1 ? "" : "s" }}</span>
        <q-btn flat no-caps label="Limpar" @click="selecionadas = new Set()" />
        <q-btn outline no-caps icon="mdi-download" label="Baixar" :loading="baixando" @click="baixar(fotosSelecionadas)" />
        <q-btn unelevated no-caps color="primary" icon="mdi-cellphone-arrow-down" label="Devolver ao celular"
               :loading="salvando" @click="devolver(fotosSelecionadas)" />
      </div>
    </transition>

    <!-- Foto ampliada -->
    <q-dialog v-model="ampliadaAberta">
      <q-card v-if="ampliada" class="lx-dialog">
        <img :src="ampliada.url" alt="" class="lx-dialog__img" />
        <q-card-section class="lx-dialog__info">
          <div>
            <div class="lx-dialog__nome">{{ ampliada.nomePessoa }}</div>
            <div class="lx-dialog__sub">
              Tirada em {{ quando(ampliada.tirada) }} ·
              <template v-if="ampliada.estado === 'devolvida'">no celular até {{ quando(ampliada.vence) }}</template>
              <template v-else>apaga {{ prazo(ampliada.apagaEm) }}</template>
            </div>
          </div>
          <div class="lx-dialog__btns">
            <q-btn flat no-caps icon="mdi-download" label="Baixar" :loading="baixando" @click="baixar([ampliada])" />
            <q-btn v-if="ampliada.estado === 'devolvida'" flat no-caps label="Recolher" :loading="salvando"
                   @click="recolher([ampliada]); ampliada = null" />
            <q-btn v-else unelevated no-caps color="primary" icon="mdi-cellphone-arrow-down" label="Devolver ao celular"
                   :loading="salvando" @click="devolver([ampliada]); ampliada = null" />
          </div>
        </q-card-section>
      </q-card>
    </q-dialog>
  </q-page>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from "vue";
import { useQuasar } from "quasar";
import { supabase, supabaseUrl } from "@/lib/supabase";
import { fetchEmployees, normMatricula } from "@/lib/dashboard";
import { BUCKET_GALERIA, LIXEIRA_MS, tiradaDoId, vencimento } from "@/lib/validade-foto";

const $q = useQuasar();
const DIA_MS = 24 * 60 * 60 * 1000;

interface FotoLixeira {
  nome: string;          // caminho no bucket: matricula/id.jpg
  matricula: string;
  fotoId: string;
  nomePessoa: string;
  url: string;
  tirada: number;
  vence: number;
  apagaEm: number;
  estado: "valida" | "devolvida" | "lixeira" | "expirada";
}

const carregando = ref(false);
const salvando = ref(false);
const baixando = ref(false);
const erro = ref<string | null>(null);
const fotos = ref<FotoLixeira[]>([]);
const busca = ref<string | null>("");
const selecionadas = ref(new Set<string>());
const ampliada = ref<FotoLixeira | null>(null);
const ampliadaAberta = computed({
  get: () => !!ampliada.value,
  set: (v: boolean) => { if (!v) ampliada.value = null; },
});
const agora = ref(Date.now());
let relogio: ReturnType<typeof setInterval> | null = null;

function urlPublica(nome: string) {
  return `${supabaseUrl}/storage/v1/object/public/${BUCKET_GALERIA}/${nome.split("/").map(encodeURIComponent).join("/")}`;
}

async function carregar() {
  carregando.value = true;
  erro.value = null;
  try {
    const [objs, cfg, libs, emps] = await Promise.all([
      todasAsFotosDaNuvem(),
      supabase.from("galeria_validade_config" as never).select("inicio").maybeSingle(),
      supabase.from("galeria_liberacoes" as never).select("foto_id,valida_ate"),
      fetchEmployees().catch(() => []),
    ]);
    if (objs === null || cfg.error || !cfg.data) {
      erro.value = "A lixeira ainda não está ativa no banco (falta aplicar a migração 20261201100000_galeria_validade_lixeira).";
      fotos.value = [];
      return;
    }
    const inicio = new Date((cfg.data as { inicio: string }).inicio).getTime();
    const liberadas = new Map(
      ((libs.data ?? []) as { foto_id: string; valida_ate: string }[]).map((l) => [l.foto_id, new Date(l.valida_ate).getTime()]),
    );
    const nomes = new Map(emps.map((e) => [normMatricula(e.matricula), e.nome_completo || e.nome]));
    agora.value = Date.now();

    const lista: FotoLixeira[] = [];
    for (const o of objs) {
      const tirada = tiradaDoId(o.foto_id) ?? new Date(o.enviada_em).getTime();
      const liberadaAte = liberadas.get(o.foto_id) ?? 0;
      const vence = vencimento(tirada, inicio, liberadaAte);
      const apagaEm = vence + LIXEIRA_MS;
      const estado: FotoLixeira["estado"] =
        agora.value < vence ? (liberadaAte > agora.value ? "devolvida" : "valida")
          : agora.value < apagaEm ? "lixeira" : "expirada";
      lista.push({
        nome: o.nome, matricula: o.matricula, fotoId: o.foto_id,
        nomePessoa: nomes.get(normMatricula(o.matricula)) ?? `Matrícula ${o.matricula}`,
        url: urlPublica(o.nome), tirada, vence, apagaEm, estado,
      });
    }
    fotos.value = lista;
    selecionadas.value = new Set([...selecionadas.value].filter((n) => lista.some((f) => f.nome === n && f.estado === "lixeira")));
    void apagarExpiradas(lista.filter((f) => f.estado === "expirada"));
  } catch (e) {
    erro.value = `Não foi possível carregar a lixeira: ${(e as Error).message}`;
  } finally {
    carregando.value = false;
  }
}

type ObjNuvem = { nome: string; matricula: string; foto_id: string; enviada_em: string };

/** Todas as fotos do bucket (a função devolve no máximo 1000 por chamada). null = função indisponível. */
async function todasAsFotosDaNuvem(): Promise<ObjNuvem[] | null> {
  const PAGINA = 1000;
  const out: ObjNuvem[] = [];
  for (let de = 0; ; de += PAGINA) {
    const { data, error } = await supabase.rpc("lixeira_galeria" as never).range(de, de + PAGINA - 1);
    if (error) return null;
    const lote = (data ?? []) as unknown as ObjNuvem[];
    out.push(...lote);
    if (lote.length < PAGINA) return out;
  }
}

/** Passou da semana na lixeira: apaga a cópia da nuvem de vez (o app faz o mesmo para a própria matrícula). */
async function apagarExpiradas(lista: FotoLixeira[]) {
  for (let i = 0; i < lista.length; i += 100) {
    const { error } = await supabase.storage.from(BUCKET_GALERIA).remove(lista.slice(i, i + 100).map((f) => f.nome));
    if (error) return; // sem permissão de apagar: o app de cada pessoa limpa a própria pasta
  }
}

const termo = computed(() => (busca.value ?? "").trim().toLowerCase());
function casaBusca(f: FotoLixeira) {
  const t = termo.value;
  return !t || f.nomePessoa.toLowerCase().includes(t) || f.matricula.toLowerCase().includes(t);
}

const naLixeira = computed(() => fotos.value.filter((f) => f.estado === "lixeira"));
const devolvidas = computed(() => fotos.value.filter((f) => f.estado === "devolvida"));
const devolvidasFiltradas = computed(() =>
  devolvidas.value.filter(casaBusca).sort((a, b) => a.vence - b.vence));

const grupos = computed(() => {
  const mapa = new Map<string, { matricula: string; nome: string; fotos: FotoLixeira[] }>();
  for (const f of naLixeira.value) {
    if (!casaBusca(f)) continue;
    const g = mapa.get(f.matricula) ?? { matricula: f.matricula, nome: f.nomePessoa, fotos: [] };
    g.fotos.push(f);
    mapa.set(f.matricula, g);
  }
  for (const g of mapa.values()) g.fotos.sort((a, b) => b.tirada - a.tirada);
  // Quem tem foto mais perto de ser apagada aparece primeiro
  return [...mapa.values()].sort((a, b) =>
    Math.min(...a.fotos.map((f) => f.apagaEm)) - Math.min(...b.fotos.map((f) => f.apagaEm)));
});

const fotosSelecionadas = computed(() => naLixeira.value.filter((f) => selecionadas.value.has(f.nome)));

function alternar(nome: string) {
  const s = new Set(selecionadas.value);
  if (s.has(nome)) s.delete(nome); else s.add(nome);
  selecionadas.value = s;
}
function alternarGrupo(lista: FotoLixeira[]) {
  const s = new Set(selecionadas.value);
  const todas = lista.every((f) => s.has(f.nome));
  for (const f of lista) { if (todas) s.delete(f.nome); else s.add(f.nome); }
  selecionadas.value = s;
}

async function devolver(lista: FotoLixeira[]) {
  if (!lista.length) return;
  salvando.value = true;
  try {
    const { data: u } = await supabase.auth.getUser();
    const validaAte = new Date(Date.now() + DIA_MS).toISOString();
    const { error } = await supabase.from("galeria_liberacoes" as never).upsert(
      lista.map((f) => ({ foto_id: f.fotoId, matricula: f.matricula, valida_ate: validaAte, liberada_por: u.user?.email ?? null })) as never,
      { onConflict: "foto_id" },
    );
    if (error) throw error;
    const pessoas = new Set(lista.map((f) => f.nomePessoa));
    $q.notify({
      type: "positive", position: "top", timeout: 6000,
      message: `${lista.length} foto${lista.length === 1 ? " devolvida" : "s devolvidas"} ao celular por 24 horas.`,
      caption: `Aparece${lista.length === 1 ? "" : "m"} na galeria do app de ${[...pessoas].join(", ")} quando a galeria for aberta com internet.`,
    });
    selecionadas.value = new Set();
    await carregar();
  } catch (e) {
    $q.notify({ type: "negative", position: "top", message: `Não foi possível devolver: ${(e as Error).message}` });
  } finally {
    salvando.value = false;
  }
}

/** Desfaz a devolução: a foto volta para a lixeira (some do celular na próxima conferência do app). */
async function recolher(lista: FotoLixeira[]) {
  salvando.value = true;
  try {
    const { error } = await supabase.from("galeria_liberacoes" as never).delete().in("foto_id", lista.map((f) => f.fotoId));
    if (error) throw error;
    $q.notify({ type: "info", position: "top", message: "Foto recolhida para a lixeira." });
    await carregar();
  } catch (e) {
    $q.notify({ type: "negative", position: "top", message: `Não foi possível recolher: ${(e as Error).message}` });
  } finally {
    salvando.value = false;
  }
}

async function baixar(lista: FotoLixeira[]) {
  baixando.value = true;
  try {
    for (const f of lista) {
      const resp = await fetch(f.url);
      if (!resp.ok) throw new Error(`foto ${f.fotoId} indisponível`);
      const url = URL.createObjectURL(await resp.blob());
      const a = document.createElement("a");
      a.href = url;
      a.download = `${f.nomePessoa.replace(/[^\p{L}\p{N}]+/gu, "_")}_${quandoArquivo(f.tirada)}.jpg`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
    }
  } catch (e) {
    $q.notify({ type: "negative", position: "top", message: `Não foi possível baixar: ${(e as Error).message}` });
  } finally {
    baixando.value = false;
  }
}

// ── Formatação ────────────────────────────────────────────────────────────────
const fmt = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
function quando(ms: number) { return fmt.format(new Date(ms)).replace(",", " às"); }
function quandoArquivo(ms: number) {
  const d = new Date(ms);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}_${p(d.getHours())}h${p(d.getMinutes())}`;
}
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
onUnmounted(() => { if (relogio) clearInterval(relogio); });
</script>

<style scoped lang="scss">
$brand: #8B1C2B;

.lx-page { min-height: 100vh; padding-bottom: 96px !important; }
.lx-progress { position: sticky; top: 0; z-index: 10; margin: -16px -16px 12px; }

.lx-head {
  display: flex; align-items: flex-start; justify-content: space-between; gap: 16px;
  margin-bottom: 16px;
}
.lx-title {
  display: flex; align-items: center; gap: 8px;
  font-size: 22px; font-weight: 800; letter-spacing: -.3px; text-wrap: balance;
}
.lx-title__icon { color: $brand; }
.lx-sub { margin-top: 4px; max-width: 72ch; font-size: 13px; line-height: 1.5; color: var(--poc-muted); }

.lx-banner { background: rgba(220, 38, 38, .08); }

.lx-bar {
  display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px;
  margin-bottom: 16px;
}
.lx-resumo { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; font-size: 13px; }
.lx-dot { color: var(--poc-muted); }
.lx-ok { color: #16a34a; }
.lx-busca { width: min(320px, 100%); }

.lx-vazia {
  display: flex; flex-direction: column; align-items: center; gap: 6px;
  padding: 64px 16px; text-align: center; color: var(--poc-muted);
}
.lx-vazia__t { font-size: 16px; font-weight: 700; color: inherit; }
.lx-vazia__s { font-size: 13px; }

.lx-grupo { margin-bottom: 24px; }
.lx-grupo__head {
  display: flex; align-items: flex-end; justify-content: space-between; gap: 12px;
  padding-bottom: 8px; margin-bottom: 12px;
  border-bottom: 1px solid rgba(148, 163, 184, .25);
}
.lx-grupo__nome { font-size: 15px; font-weight: 700; }
.lx-grupo__mat { font-size: 12px; color: var(--poc-muted); font-variant-numeric: tabular-nums; }

.lx-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
  gap: 12px;
}
.lx-foto {
  position: relative; display: flex; flex-direction: column;
  border-radius: 10px; overflow: hidden;
  background: #fff; border: 1px solid rgba(148, 163, 184, .3);
  transition: box-shadow .15s, border-color .15s;
  &:hover { box-shadow: 0 6px 18px rgba(0, 0, 0, .12); }
}
.lx-foto--sel { border-color: $brand; box-shadow: 0 0 0 2px $brand; }
.lx-foto__img-btn { display: block; padding: 0; border: 0; background: #0f172a; cursor: zoom-in; }
.lx-foto__img { display: block; width: 100%; aspect-ratio: 3 / 4; object-fit: cover; }
.lx-foto__check {
  position: absolute; top: 6px; left: 6px;
  background: rgba(255, 255, 255, .92); border-radius: 6px;
}
.lx-foto__info { padding: 8px 10px; display: flex; flex-direction: column; gap: 2px; }
.lx-foto__quando { font-size: 12px; font-weight: 600; font-variant-numeric: tabular-nums; }
.lx-foto__apaga { font-size: 11px; color: var(--poc-muted); }
.lx-foto__apaga--perto { color: #dc2626; font-weight: 600; }
.lx-foto__ok { font-size: 11px; color: #16a34a; font-weight: 600; }
.lx-foto__recolher { margin: 0 6px 6px; }

.lx-acoes {
  position: fixed; left: 50%; bottom: calc(16px + env(safe-area-inset-bottom, 0px)); transform: translateX(-50%);
  z-index: 50; display: flex; align-items: center; gap: 8px; flex-wrap: wrap; justify-content: center;
  padding: 10px 14px; border-radius: 14px;
  background: #fff; border: 1px solid rgba(148, 163, 184, .35);
  box-shadow: 0 12px 32px rgba(15, 23, 42, .22);
  max-width: calc(100vw - 32px);
}
.lx-acoes__n { font-size: 13px; font-weight: 700; padding: 0 6px; }
.lx-slide-enter-active, .lx-slide-leave-active { transition: transform .2s ease, opacity .2s ease; }
.lx-slide-enter-from, .lx-slide-leave-to { opacity: 0; transform: translate(-50%, 16px); }

.lx-dialog { width: min(720px, 92vw); max-width: 92vw; border-radius: 14px; overflow: hidden; }
.lx-dialog__img { display: block; width: 100%; max-height: 70vh; object-fit: contain; background: #0f172a; }
.lx-dialog__info { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; }
.lx-dialog__nome { font-weight: 700; }
.lx-dialog__sub { font-size: 12px; color: var(--poc-muted); }
.lx-dialog__btns { display: flex; gap: 8px; flex-wrap: wrap; }

:global(.body--dark) {
  .lx-foto, .lx-acoes { background: #111827; border-color: rgba(255, 255, 255, .08); }
  .lx-foto__check { background: rgba(17, 24, 39, .9); }
  .lx-grupo__head { border-bottom-color: rgba(255, 255, 255, .08); }
}

@media (max-width: 600px) {
  .lx-head { flex-direction: column; }
  .lx-grid { grid-template-columns: repeat(auto-fill, minmax(130px, 1fr)); }
}
@media (prefers-reduced-motion: reduce) {
  .lx-slide-enter-active, .lx-slide-leave-active, .lx-foto { transition: none; }
}
</style>
