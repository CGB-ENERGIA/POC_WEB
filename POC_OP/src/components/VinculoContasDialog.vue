<template>
  <q-dialog :model-value="modelValue" @update:model-value="emit('update:modelValue', $event)">
    <q-card class="vc-card column no-wrap">
      <q-card-section class="vc-head">
        <div>
          <div class="vc-title">Vincular contas às matrículas</div>
          <div class="vc-sub">
            Cada pessoa vê no Registro Temporário só as fotos das matrículas ligadas à conta dela. Quem entra pelo portal
            já vem com a matrícula. A mudança é salva na hora.
          </div>
        </div>
        <q-btn flat round dense icon="mdi-close" aria-label="Fechar" v-close-popup />
      </q-card-section>

      <q-card-section class="vc-filtros">
        <q-input v-model="busca" dense outlined clearable debounce="200" placeholder="Buscar por e-mail ou nome" class="vc-busca" aria-label="Buscar conta">
          <template #prepend><q-icon name="mdi-magnify" /></template>
        </q-input>
        <q-toggle v-model="soSemVinculo" label="Só sem vínculo" dense />
        <span class="vc-resumo"><b>{{ semVinculo }}</b> de {{ contas.length }} contas sem vínculo</span>
      </q-card-section>

      <q-linear-progress v-if="carregando" indeterminate color="primary" />

      <q-card-section class="vc-lista col scroll">
        <q-banner v-if="erro" rounded class="vc-erro">{{ erro }}</q-banner>
        <div v-else-if="!carregando && !visiveis.length" class="vc-vazio">Nenhuma conta com esse filtro.</div>

        <div v-for="c in visiveis" :key="c.user_id" class="vc-conta">
          <div class="vc-conta__quem">
            <div class="vc-conta__email">{{ c.email }}</div>
            <div v-if="ehAdmin(c.email)" class="vc-conta__nota">Administrador: vê as fotos de todos</div>
            <div v-else-if="c.portal_matricula" class="vc-conta__nota vc-conta__nota--portal">
              Matrícula do portal: {{ rotulo(c.portal_matricula) }}
            </div>
          </div>

          <div v-if="!ehAdmin(c.email) && !c.portal_matricula" class="vc-conta__campo">
            <q-select
              :model-value="c.matriculas" :options="opcoesFiltradas" multiple use-chips use-input emit-value map-options
              dense outlined input-debounce="150" label="Matrícula (digite nome ou número)"
              :loading="salvando === c.user_id" :disable="!!salvando"
              :aria-label="`Matrícula de ${c.email}`"
              @filter="filtrar" @update:model-value="(v: string[] | null) => salvar(c, v ?? [])"
            >
              <template #selected-item="s">
                <q-chip dense removable :tabindex="s.tabindex" @remove="s.removeAtIndex(s.index)">
                  {{ rotulo(c.matriculas[s.index] ?? "") }}
                </q-chip>
              </template>
              <template #no-option>
                <q-item><q-item-section class="text-grey">Nenhuma pessoa encontrada</q-item-section></q-item>
              </template>
            </q-select>

            <div v-if="!c.matriculas.length && sugestoes(c.email).length" class="vc-sugestoes">
              <span class="vc-sugestoes__t">Pelo e-mail, pode ser (confira antes):</span>
              <q-btn
                v-for="p in sugestoes(c.email).slice(0, 4)" :key="p.value"
                outline dense no-caps size="sm" class="q-px-sm" :disable="!!salvando"
                :label="p.label" @click="salvar(c, [p.value])"
              />
              <span v-if="sugestoes(c.email).length > 4" class="vc-sugestoes__t">e mais {{ sugestoes(c.email).length - 4 }}: use o campo.</span>
            </div>
          </div>
        </div>
      </q-card-section>
    </q-card>
  </q-dialog>
</template>

<script setup lang="ts">
import { computed, ref, shallowRef, watch } from "vue";
import { useQuasar } from "quasar";
import { supabase } from "@/lib/supabase";
import { normMatricula } from "@/lib/dashboard";
import { ehAdmin } from "@/lib/admins";
import { useAuth } from "@/composables/useAuth";

export interface PessoaVinculo {
  matricula: string;
  nome: string;
  fotos: number;
}

const props = defineProps<{ modelValue: boolean; pessoas: PessoaVinculo[] }>();
const emit = defineEmits<{ (e: "update:modelValue", v: boolean): void }>();

const $q = useQuasar();
const { user } = useAuth();

interface Conta { user_id: string; email: string; portal_matricula: string | null; matriculas: string[] }

const contas = ref<Conta[]>([]);
const carregando = ref(false);
const erro = ref<string | null>(null);
const salvando = ref<string | null>(null);
const busca = ref<string | null>("");
const soSemVinculo = ref(false);

const semAcento = (t: string) => t.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

const porMatricula = computed(() => new Map(props.pessoas.map((p) => [normMatricula(p.matricula), p])));
function rotulo(matricula: string) {
  const p = porMatricula.value.get(normMatricula(matricula));
  if (!p) return matricula;
  return `${p.nome} (${p.matricula})${p.fotos ? ` · ${p.fotos} foto${p.fotos === 1 ? "" : "s"}` : ""}`;
}

const opcoes = computed(() =>
  [...props.pessoas]
    .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"))
    .map((p) => ({ value: normMatricula(p.matricula), label: rotulo(p.matricula), busca: semAcento(`${p.nome} ${p.matricula}`) })),
);
const opcoesFiltradas = shallowRef<{ value: string; label: string }[]>([]);
function filtrar(v: string, atualizar: (fn: () => void) => void) {
  atualizar(() => {
    const t = semAcento(v.trim());
    opcoesFiltradas.value = (t ? opcoes.value.filter((o) => o.busca.includes(t)) : opcoes.value).slice(0, 60);
  });
}

/** Pessoas cujo nome bate com o e-mail "primeiro.sobrenome". É só uma sugestão: o administrador confirma. */
function sugestoes(email: string) {
  const [a, b] = semAcento(email.split("@")[0] ?? "").split(".");
  if (!a || !b) return [];
  return props.pessoas
    .filter((p) => { const t = semAcento(p.nome).split(/\s+/); return t[0] === a && t.slice(1).includes(b); })
    .sort((x, y) => y.fotos - x.fotos)
    .map((p) => ({ value: normMatricula(p.matricula), label: rotulo(p.matricula) }));
}

const temVinculo = (c: Conta) => ehAdmin(c.email) || !!c.portal_matricula || c.matriculas.length > 0;
const semVinculo = computed(() => contas.value.filter((c) => !temVinculo(c)).length);

/** Contas que estavam sem vínculo ao ligar o filtro continuam na tela depois de salvas (a linha não some sob o dedo). */
const fixas = shallowRef(new Set<string>());
watch(soSemVinculo, (v) => { fixas.value = new Set(v ? contas.value.filter((c) => !temVinculo(c)).map((c) => c.user_id) : []); });

const visiveis = computed(() => {
  const t = semAcento((busca.value ?? "").trim());
  return contas.value.filter((c) =>
    (!soSemVinculo.value || fixas.value.has(c.user_id))
    && (!t || semAcento(c.email).includes(t) || c.matriculas.some((m) => semAcento(rotulo(m)).includes(t))));
});

async function carregar() {
  carregando.value = true;
  erro.value = null;
  const { data, error } = await supabase.rpc("contas_para_vinculo" as never);
  if (error) erro.value = `Não foi possível carregar as contas: ${error.message}`;
  else contas.value = (data ?? []) as unknown as Conta[];
  carregando.value = false;
}

async function salvar(conta: Conta, novas: string[]) {
  const antes = conta.matriculas;
  const entram = novas.filter((m) => !antes.includes(m));
  const saem = antes.filter((m) => !novas.includes(m));
  if (!entram.length && !saem.length) return;
  salvando.value = conta.user_id;
  try {
    if (saem.length) {
      const { error } = await supabase.from("vinculos_matricula" as never).delete().eq("user_id", conta.user_id).in("matricula", saem);
      if (error) throw error;
    }
    if (entram.length) {
      const { error } = await supabase.from("vinculos_matricula" as never).upsert(
        entram.map((matricula) => ({ user_id: conta.user_id, matricula, vinculado_por: user.value?.email ?? null })) as never,
        { onConflict: "user_id,matricula" },
      );
      if (error) throw error;
    }
    conta.matriculas = novas;
    $q.notify({ type: "positive", position: "top", timeout: 2000, message: `Vínculo salvo: ${conta.email}` });
  } catch (e) {
    $q.notify({ type: "negative", position: "top", message: `Não foi possível salvar: ${(e as Error).message}` });
    await carregar();
  } finally {
    salvando.value = null;
  }
}

watch(() => props.modelValue, (aberto) => { if (aberto) { soSemVinculo.value = false; busca.value = ""; void carregar(); } }, { immediate: true });
</script>

<style scoped lang="scss">
.vc-card { width: 780px; max-width: 94vw; height: 86vh; border-radius: 14px; }
.vc-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; }
.vc-title { font-size: 18px; font-weight: 800; }
.vc-sub { margin-top: 2px; max-width: 64ch; font-size: 12.5px; line-height: 1.5; color: var(--poc-muted); }
.vc-filtros { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; padding-top: 0; }
.vc-busca { width: min(300px, 100%); }
.vc-resumo { font-size: 12.5px; font-variant-numeric: tabular-nums; }
.vc-lista { border-top: 1px solid rgba(148, 163, 184, .28); min-height: 0; }
.vc-erro { background: rgba(220, 38, 38, .08); }
.vc-vazio { padding: 32px 0; text-align: center; color: var(--poc-muted); }
.vc-conta {
  display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.5fr); gap: 8px 16px; align-items: start;
  padding: 12px 0; border-bottom: 1px solid rgba(148, 163, 184, .18);
}
.vc-conta__email { font-size: 13px; font-weight: 600; overflow-wrap: anywhere; }
.vc-conta__nota { font-size: 12px; color: var(--poc-muted); }
.vc-conta__nota--portal { color: #16a34a; }
.vc-conta__campo { min-width: 0; }
.vc-sugestoes { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin-top: 6px; }
.vc-sugestoes__t { font-size: 11.5px; color: var(--poc-muted); }
@media (max-width: 599px) {
  .vc-conta { grid-template-columns: minmax(0, 1fr); }
}
</style>
