<template>
  <q-page class="mobile-page checklist-page">
    <div class="checklist-header q-pa-md">
      <div class="mobile-card mobile-card--flat q-pa-md">
        <div class="row items-center justify-between q-mb-sm">
          <div>
            <div class="section-title">{{ titulo }}</div>
            <div class="section-subtitle">{{ respondidas }} de {{ todasPerguntasIds.length }} respondidas</div>
          </div>
          <q-circular-progress
            :value="progresso"
            size="52px"
            :thickness="0.2"
            color="primary"
            track-color="grey-3"
            show-value
            class="text-weight-bold"
          >
            {{ Math.round(progresso * 100) }}%
          </q-circular-progress>
        </div>
        <q-linear-progress :value="progresso" color="primary" track-color="grey-3" rounded style="height: 8px" />
        <div class="row q-gutter-sm q-mt-sm">
          <q-badge color="positive" outline :label="`${respondidas - naoConformes} conformes`" />
          <q-badge color="negative" outline :label="`${naoConformes} não conformes`" />
        </div>
        <Transition name="cl-autosave">
          <div v-if="draftSaved" class="cl-autosave-indicator">
            <q-icon name="mdi-check-circle-outline" size="12px" />
            Rascunho salvo
          </div>
        </Transition>
      </div>
    </div>

    <q-form class="q-pa-md q-pt-none" @submit.prevent="onSubmit">
      <q-card flat bordered class="mobile-card q-pa-md q-mb-md">
        <div class="field-label">Local da auditagem</div>
        <div class="row q-col-gutter-sm">
          <div class="col-6">
            <q-select
              v-model="base"
              :options="basesOperacionais"
              option-value="value" option-label="label" emit-value map-options
              outlined dense label="Base" :rules="[required]"
            />
          </div>
          <div class="col-6">
            <!-- Campo padrão: equipes por base -->
            <q-select
              v-if="!isAlojamento"
              v-model="equipe"
              :options="equipesFiltered"
              outlined dense
              :disable="!base"
              :label="base ? 'Equipe / Prefixo' : 'Selecione a base'"
              use-input input-debounce="0"
              hide-selected fill-input
              :rules="[required]"
              @filter="filterEquipes"
            >
              <template #no-option>
                <q-item>
                  <q-item-section class="text-grey-6">Nenhuma equipe desta gerência nesta base</q-item-section>
                </q-item>
              </template>
            </q-select>
            <!-- Campo alojamento: prefixo ALOJ com sugestões da base -->
            <q-select
              v-else
              v-model="equipe"
              :options="alojamentosFiltered"
              outlined dense
              label="Alojamento"
              use-input input-debounce="0"
              hide-selected fill-input
              :rules="[required]"
              @filter="filterAlojamentos"
            />
          </div>
        </div>

        <div id="checklist-evidencias">
          <EvidenciasObrigatorias
            v-model="evidencias"
            :equipe="equipe"
            :observador="session.employee?.nomeCompleto ?? session.employee?.nome ?? ''"
            :matricula="session.employee?.matricula"
            :slots="isAdministrativo ? SLOTS_ADM : undefined"
            :fotos-disponiveis="fotosGerais"
            @data-foto="onDataFoto"
          />
        </div>

        <FotosAdicionais
          v-model="fotosGerais"
          :equipe="equipe"
          :observador="session.employee?.nomeCompleto ?? session.employee?.nome ?? ''"
          :matricula="session.employee?.matricula"
        />
      </q-card>

      <q-card flat bordered class="mobile-card q-pa-md q-mb-md">
        <div class="field-label q-mb-md">Membros da equipe</div>
        <div class="column q-gutter-sm">
          <div v-for="(membro, idx) in membros" :key="idx" class="membro-card">
            <div class="row items-center no-wrap q-mb-sm">
              <div class="membro-num">{{ idx + 1 }}</div>
              <span class="text-caption text-weight-medium membro-card__label q-ml-sm">Membro {{ idx + 1 }}</span>
              <q-space />
              <q-btn flat round dense icon="mdi-close" size="sm" color="grey-6" :disable="membros.length === 1" @click="removerMembro(idx)" />
            </div>
            <div class="row q-col-gutter-sm">
              <div class="col-12">
                <q-select
                  :model-value="rotuloMembro(membro)"
                  :options="membroSugestoes"
                  outlined dense
                  label="Nome ou matrícula"
                  placeholder="Busque no banco geral"
                  use-input fill-input hide-selected input-debounce="150"
                  @filter="filtrarColaborador"
                  @input-value="(val) => onMembroDigitado(idx, val)"
                  @update:model-value="(val) => aplicarColaboradorSelecionado(idx, val)"
                >
                  <template #no-option>
                    <q-item>
                      <q-item-section class="text-grey-6">Nenhum colaborador encontrado</q-item-section>
                    </q-item>
                  </template>
                </q-select>
              </div>
            </div>
          </div>
        </div>
        <q-btn flat no-caps dense icon="mdi-plus-circle-outline" label="Adicionar membro" color="primary" class="q-mt-md full-width adicionar-btn" @click="adicionarMembro" />
      </q-card>

      <q-list class="checklist-categories q-gutter-y-sm">
        <q-expansion-item
          v-for="cat in checklist"
          :key="cat.id"
          :model-value="expandedCategories[cat.id] ?? false"
          @update:model-value="expandedCategories[cat.id] = $event"
          expand-separator
          class="mobile-card checklist-category"
          header-class="q-pa-md"
        >
          <template #header>
            <q-item-section>
              <q-item-label class="text-weight-bold">{{ cat.label }}</q-item-label>
              <q-item-label
                caption
                :class="progressoCategoria(cat.id) < cat.perguntas.length ? 'text-orange-9' : 'text-positive'"
              >
                {{ progressoCategoria(cat.id) }}/{{ cat.perguntas.length }} respondidas
              </q-item-label>
            </q-item-section>
            <q-item-section side>
              <q-circular-progress
                :value="progressoCategoria(cat.id) / cat.perguntas.length"
                size="36px" :thickness="0.22"
                color="primary" track-color="grey-3"
                show-value class="text-caption"
              >
                {{ progressoCategoria(cat.id) }}
              </q-circular-progress>
            </q-item-section>
          </template>

          <div class="q-pa-md q-pt-none column q-gutter-md">
            <div
              v-for="(pergunta, idx) in cat.perguntas"
              :key="pergunta.id"
              :id="`pergunta-${pergunta.id}`"
              class="pergunta-card q-pa-md"
              :class="{ 'pergunta-card--answered': respostas[pergunta.id], 'pergunta-card--focus': proximaPerguntaId === pergunta.id }"
            >
              <div class="row items-start no-wrap q-mb-sm">
                <q-badge outline color="grey-6" class="q-mr-sm">{{ idx + 1 }}</q-badge>
                <div class="col">
                  <div class="text-body2 pergunta-texto">{{ pergunta.texto }}</div>
                  <div class="row q-gutter-xs q-mt-xs">
                    <q-badge :color="gravidadeColor(pergunta.gravidade)" :label="pergunta.gravidade" />
                  </div>
                </div>
              </div>

              <div class="row q-col-gutter-sm">
                <div class="col-6">
                  <q-btn
                    class="full-width resposta-btn"
                    :class="{ 'resposta-btn--idle': respostas[pergunta.id] !== 'conforme' }"
                    no-caps unelevated icon="mdi-check-circle" label="Conforme"
                    :color="respostas[pergunta.id] === 'conforme' ? 'positive' : undefined"
                    :text-color="respostas[pergunta.id] === 'conforme' ? 'white' : undefined"
                    @click="setConforme(pergunta.id)"
                  />
                </div>
                <div class="col-6">
                  <q-btn
                    class="full-width resposta-btn"
                    :class="{ 'resposta-btn--idle': respostas[pergunta.id] !== 'nao_conforme' }"
                    no-caps unelevated icon="mdi-close-circle" label="Não conforme"
                    :color="respostas[pergunta.id] === 'nao_conforme' ? 'negative' : undefined"
                    :text-color="respostas[pergunta.id] === 'nao_conforme' ? 'white' : undefined"
                    @click="abrirModalNaoConforme(pergunta)"
                  />
                </div>
              </div>

              <div
                v-if="respostas[pergunta.id] === 'nao_conforme' && detalhesMap[pergunta.id]"
                class="nc-resumo q-mt-sm q-pa-sm row items-center no-wrap"
                @click="abrirModalNaoConforme(pergunta)"
              >
                <img :src="detalhesMap[pergunta.id]!.foto" alt="Evidência" class="nc-resumo__foto q-mr-sm" />
                <div class="col">
                  <div class="text-caption text-weight-bold text-negative">Registrado</div>
                  <div class="text-caption text-grey-8 nc-resumo__texto">{{ detalhesMap[pergunta.id]!.observacao }}</div>
                  <div v-if="detalhesMap[pergunta.id]!.itens" class="text-caption text-negative">
                    {{ detalhesMap[pergunta.id]!.itens!.filter(i => !i.conforme).length }} de {{ detalhesMap[pergunta.id]!.itens!.length }} itens não conformes
                  </div>
                </div>
                <q-btn
                  flat round dense size="sm" icon="mdi-delete-outline" color="grey-6"
                  @click.stop="removerNaoConforme(pergunta.id)"
                />
                <q-icon name="mdi-pencil" size="18px" color="grey-6" class="q-ml-xs" />
              </div>
            </div>
          </div>
        </q-expansion-item>
      </q-list>

      <q-btn
        id="checklist-finalizar"
        type="submit"
        class="full-width btn-primary-lg q-mt-lg"
        color="primary" size="lg" unelevated no-caps
        label="Finalizar" icon="mdi-content-save"
        :loading="saving"
        :disable="saving"
      />
      <div v-if="textoPendencia" class="text-caption text-center q-mt-sm q-mb-xs cl-pendencia">
        {{ textoPendencia }}
      </div>
      <q-btn
        type="button"
        class="full-width q-mt-sm q-mb-md"
        outline
        no-caps
        color="primary"
        size="lg"
        icon="mdi-clock-outline"
        label="Concluir mais tarde"
        :disable="saving"
        @click="onConcluirMaisTarde"
      />
    </q-form>

    <!-- Modal não conforme -->
    <q-dialog v-model="modalAberto" persistent position="bottom">
      <q-card class="nc-modal">
        <q-card-section class="row items-center q-pb-none">
          <div>
            <div class="text-subtitle1 text-weight-bold text-negative">Não conforme</div>
            <div class="text-caption text-grey-6">Passo {{ modalStep }} de 2</div>
          </div>
          <q-space />
          <q-btn v-close-popup flat round dense icon="mdi-close" @click="cancelarModal" />
        </q-card-section>

        <!-- Passo 1: evidência (foto + itens + observação) -->
        <q-card-section v-if="modalStep === 1">
          <div v-if="modalPerguntaTexto" class="text-body2 text-grey-8 q-mb-md">{{ modalPerguntaTexto }}</div>

          <template v-if="modalItens">
            <div class="field-label q-mb-sm">Itens verificados *</div>
            <q-list bordered separator class="rounded-borders q-mb-sm item-check-list">
              <q-item v-for="item in modalItens" :key="item">
                <q-item-section>{{ item }}</q-item-section>
                <q-item-section side>
                  <div class="row q-gutter-xs no-wrap items-center">
                    <q-btn
                      round dense flat size="sm" icon="mdi-check-circle"
                      :color="modalItensStatus[item] === true ? 'positive' : 'grey-5'"
                      @click="modalItensStatus[item] = true"
                    />
                    <q-btn
                      round dense flat size="sm" icon="mdi-close-circle"
                      :color="modalItensStatus[item] === false ? 'negative' : 'grey-5'"
                      @click="modalItensStatus[item] = false"
                    />
                    <q-btn
                      v-if="modalItensManuais.has(item)"
                      round dense flat size="sm" icon="mdi-delete-outline" color="grey-6"
                      @click="removerItemManual(item)"
                    />
                  </div>
                </q-item-section>
              </q-item>
            </q-list>
            <div class="row q-gutter-sm q-mb-sm items-center">
              <q-input
                v-model="modalNovoItem"
                dense outlined class="col"
                placeholder="Adicionar outro item..."
                @keyup.enter="adicionarItemManual"
              />
              <q-btn round dense unelevated color="primary" icon="mdi-plus" @click="adicionarItemManual" />
            </div>
            <div
              v-if="modalTouched && modalItens.some((i) => modalItensStatus[i] === null || modalItensStatus[i] === undefined)"
              class="text-caption text-negative q-mb-md"
            >
              Marque a condição de todos os itens
            </div>
          </template>

          <div class="field-label q-mb-sm">Foto da evidência *</div>
          <div v-if="modalPhotoLoading" class="nc-photo-loading q-mb-md">
            <q-spinner-oval size="32px" color="primary" />
            <span>Processando foto…</span>
          </div>
          <div v-else-if="modalFotoPreview" class="nc-foto-preview q-mb-md" @click="abrirCameraNc">
            <img :src="modalFotoPreview" alt="Visualização da foto" />
            <div class="nc-foto-preview__overlay">
              <q-icon name="mdi-camera-retake" size="28px" color="white" />
              <span>Trocar foto</span>
            </div>
            <button class="nc-foto-preview__remove" @click.stop="modalFotoPreview = null">
              <q-icon name="mdi-close" size="14px" color="white" />
            </button>
          </div>
          <div v-else class="row q-col-gutter-sm q-mb-md">
            <div class="col-6">
              <q-btn class="full-width" outline color="primary" no-caps icon="mdi-camera" label="Tirar foto" @click="abrirCameraNc" />
            </div>
            <div class="col-6">
              <q-btn class="full-width" outline color="secondary" no-caps icon="mdi-image-multiple-outline" label="Da galeria" @click="galeriaPickerAberta = true" />
            </div>
          </div>
          <div v-if="modalTouched && !modalFotoPreview && !modalPhotoLoading" class="text-caption text-negative q-mb-md">
            Adicione uma foto da evidência
          </div>

          <div v-if="fotosLocal.length" class="q-mb-md">
            <div class="field-label q-mb-xs">Usar uma foto que já tirei neste checklist</div>
            <div class="fotos-local-picker">
              <div
                v-for="(foto, i) in fotosLocal" :key="i"
                class="foto-local-thumb"
                :class="{ 'foto-local-thumb--ativa': modalFotoPreview === foto }"
                @click="usarFotoLocal(foto)"
              >
                <img :src="foto" alt="" />
                <div v-if="modalFotoPreview === foto" class="foto-local-thumb__check">
                  <q-icon name="mdi-check-circle" size="20px" />
                </div>
              </div>
            </div>
          </div>
          <q-input
            v-model="modalObservacao"
            type="textarea" outlined autogrow rows="3"
            label="Observação *"
            placeholder="Descreva a inconformidade encontrada..."
            :error="modalTouched && !modalObservacao.trim()"
            error-message="Informe a observação"
          />
        </q-card-section>

        <!-- Passo 2: classificação (atribuição + resolvido) -->
        <q-card-section v-else>
          <div class="nc-step2-resumo q-mb-lg">
            <img v-if="modalFotoPreview" :src="modalFotoPreview" class="nc-step2-resumo__foto" alt="Evidência" />
            <div class="nc-step2-resumo__obs">{{ modalObservacao.length > 90 ? modalObservacao.slice(0, 90) + '…' : modalObservacao }}</div>
          </div>

          <div class="field-label q-mb-sm">Atribuir não conformidade a *</div>
          <div class="row q-col-gutter-sm">
            <div class="col-6">
              <q-btn
                class="full-width resposta-btn"
                :class="{ 'resposta-btn--idle': modalAtribuidoTipo !== 'equipe' }"
                no-caps unelevated icon="mdi-account-group" label="Equipe completa"
                :color="modalAtribuidoTipo === 'equipe' ? 'primary' : undefined"
                :text-color="modalAtribuidoTipo === 'equipe' ? 'white' : undefined"
                @click="selecionarAtribuicao('equipe')"
              />
            </div>
            <div class="col-6">
              <q-btn
                class="full-width resposta-btn"
                :class="{ 'resposta-btn--idle': modalAtribuidoTipo !== 'membro' }"
                no-caps unelevated icon="mdi-account" label="Membro específico"
                :color="modalAtribuidoTipo === 'membro' ? 'primary' : undefined"
                :text-color="modalAtribuidoTipo === 'membro' ? 'white' : undefined"
                @click="selecionarAtribuicao('membro')"
              />
            </div>
          </div>
          <div v-if="modalTouched && !modalAtribuidoTipo" class="text-caption text-negative q-mt-xs">
            Selecione se é da equipe ou de um membro específico
          </div>
          <q-select
            v-if="modalAtribuidoTipo === 'membro'"
            v-model="modalMembroSelecionado"
            :options="membrosPreenchidosOptions"
            outlined dense
            label="Selecione o membro *"
            class="q-mt-sm"
            :error="modalTouched && modalAtribuidoTipo === 'membro' && !modalMembroSelecionado"
            error-message="Selecione o membro responsável"
          />

          <div class="field-label q-mt-md q-mb-sm">Resolvido no momento da auditoria? *</div>
          <div class="row q-col-gutter-sm">
            <div class="col-6">
              <q-btn
                class="full-width resposta-btn"
                :class="{ 'resposta-btn--idle': modalResolvido !== true }"
                no-caps unelevated icon="mdi-check-circle" label="Sim"
                :color="modalResolvido === true ? 'positive' : undefined"
                :text-color="modalResolvido === true ? 'white' : undefined"
                @click="modalResolvido = true"
              />
            </div>
            <div class="col-6">
              <q-btn
                class="full-width resposta-btn"
                :class="{ 'resposta-btn--idle': modalResolvido !== false }"
                no-caps unelevated icon="mdi-close-circle" label="Não"
                :color="modalResolvido === false ? 'negative' : undefined"
                :text-color="modalResolvido === false ? 'white' : undefined"
                @click="modalResolvido = false"
              />
            </div>
          </div>
          <div v-if="modalTouched && modalResolvido === null" class="text-caption text-negative q-mt-xs">
            Informe se a não conformidade foi resolvida
          </div>
        </q-card-section>

        <q-card-actions class="q-pa-md q-pt-none">
          <template v-if="modalStep === 1">
            <q-btn class="col" flat no-caps color="grey-7" label="Cancelar" @click="cancelarModal" />
            <q-btn class="col" unelevated no-caps color="primary" label="Próximo" icon-right="mdi-arrow-right" @click="avancarStep" />
          </template>
          <template v-else>
            <q-btn class="col" flat no-caps color="grey-7" icon="mdi-arrow-left" label="Voltar" @click="modalStep = 1; modalTouched = false" />
            <q-btn class="col" unelevated no-caps color="negative" label="Confirmar" icon="mdi-check" @click="confirmarNaoConforme" />
          </template>
        </q-card-actions>
      </q-card>
    </q-dialog>

    <CameraModal v-model="cameraNcAberta" @captured="onFotoNcCapturada" />
    <GaleriaPicker v-model="galeriaPickerAberta" :matricula="session.employee?.matricula" @selected="onFotoGaleriaImportada" />
  </q-page>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, reactive, ref, watch } from "vue";
import { useRouter, useRoute } from "vue-router";
import { LocalStorage, useQuasar } from "quasar";
import { useSessionStore } from "@/stores/session";
import { useObservacoesStore, isChecklist } from "@/stores/observacoes";
import { basesOperacionais } from "@/data/checklist";
import { equipesPorBase, gerenciaDaAuditagem } from "@/data/equipes";
import { alojamentosPorBase } from "@/data/alojamentos";
import { sugerirMembrosEquipe, parseMembroSugestao, rotuloMembro } from "@/utils/membros-equipe";
import type { CategoriaGoman, PerguntaGoman, Gravidade, ItemVerificado } from "@/data/goman-checklist";
import type { AuditagemCategoria } from "@/data/auditagem";
import type { RespostaSalva } from "@/types/checklist";
import { compressBase64 } from "@/utils/image";
import { getTrustedTime, ServerTimeError } from "@/utils/server-time";
import { menorData } from "@/utils/data-foto";
import { processarFotoComCarimbo } from "@/utils/native-camera";
import { fotoDoRegistro } from "@/utils/foto-registro";
import { useValidadeFotosRegistro } from "@/composables/useValidadeFotosRegistro";
import { prepararFotoDaGaleria, FotoGaleriaAntigaError } from "@/utils/galeria-import";
import { extrairItensPergunta } from "@/utils/pergunta-itens";
import { contarRespondidas, gruposPendentes } from "@/utils/checklist-meta";
import { useChecklistDraft } from "@/composables/useChecklistDraft";
import CameraModal from "@/components/CameraModal.vue";
import GaleriaPicker from "@/components/GaleriaPicker.vue";
import EvidenciasObrigatorias from "@/components/EvidenciasObrigatorias.vue";
import FotosAdicionais from "@/components/FotosAdicionais.vue";

interface NaoConformeDetalhe {
  observacao: string;
  foto: string;
  resolvido: boolean;
  itens?: ItemVerificado[];
  atribuidoTipo: "equipe" | "membro";
  atribuidoNome?: string;
  atribuidoMatricula?: string;
}

const props = defineProps<{
  titulo: string;
  auditagem: AuditagemCategoria;
  checklist: CategoriaGoman[];
  totalPerguntas: number;
}>();

const $q = useQuasar();
const router = useRouter();
const route = useRoute();
const session = useSessionStore();
const observacoes = useObservacoesStore();

const continuarId = route.query.continuarId as string | undefined;
const rascunhoId = ref<string | undefined>(continuarId);

const base = ref("");
const equipe = ref("");

const isAlojamento = computed(() => props.auditagem === "ALOJAMENTO");
const isAdministrativo = computed(() =>
  ["ADMINISTRATIVO", "ALOJAMENTO", "LOGISTICA", "OFICINA"].includes(props.auditagem)
);

const SLOTS_ADM = [
  { icon: "mdi-account-outline", label: "Selfie do colaborador" },
  { icon: "mdi-image-search-outline", label: "Evidência da observação" },
];

const equipesOptions = computed(() =>
  equipesPorBase(base.value, gerenciaDaAuditagem(props.auditagem))
);
const equipesFiltered = ref<string[]>([]);

watch(equipesOptions, (opts) => { equipesFiltered.value = opts; }, { immediate: true });
watch(base, () => {
  if (isAlojamento.value) {
    const opts = alojamentosPorBase(base.value);
    if (!opts.includes(equipe.value)) equipe.value = "";
    alojamentosFiltered.value = opts;
  } else {
    if (!equipesOptions.value.includes(equipe.value)) equipe.value = "";
  }
});

function filterEquipes(val: string, update: (fn: () => void) => void) {
  update(() => {
    const needle = val.toLowerCase();
    equipesFiltered.value = needle
      ? equipesOptions.value.filter((e) => e.toLowerCase().includes(needle))
      : equipesOptions.value;
  });
}

const alojamentosFiltered = ref<string[]>([]);
watch(base, (b) => { alojamentosFiltered.value = alojamentosPorBase(b); }, { immediate: true });

function filterAlojamentos(val: string, update: (fn: () => void) => void) {
  update(() => {
    const needle = val.toLowerCase();
    const opts = alojamentosPorBase(base.value);
    alojamentosFiltered.value = needle
      ? opts.filter(o => o.toLowerCase().includes(needle))
      : opts;
  });
}

const draftKey = `cgb-fotos-local-${props.auditagem.toLowerCase()}-${session.employee?.matricula ?? "anon"}`;
const evidencias = ref<(string | null)[]>(isAdministrativo.value ? [null, null] : [null, null, null]);
const fotosGerais = ref<string[]>([]);
const fotosLocal = computed(() => [
  ...evidencias.value.filter((f): f is string => !!f),
  ...fotosGerais.value,
]);
const evidenciasCompletas = computed(() => evidencias.value.every(Boolean));

onMounted(() => {
  const restoreId = rascunhoId.value;
  if (restoreId) {
    rascunhoId.value = restoreId;
    const existing = observacoes.items.find(o => o.id === restoreId);
    if (existing && isChecklist(existing)) {
      if (existing.resumo?.dataFoto) dataFotoGaleria.value = existing.resumo.dataFoto;
      base.value = existing.base;
      equipe.value = existing.equipe;
      evidencias.value = (isAdministrativo.value ? [0, 1] : [0, 1, 2]).map(i => existing.fotosLocal[i] ?? null);
      fotosGerais.value = existing.fotosLocal.slice(3);
      const existingMembros = existing.membros.length > 0 ? existing.membros : [];
      membros.value = [
        ...existingMembros.map(m => ({ nome: m.nome, matricula: m.matricula })),
        ...Array.from({ length: Math.max(0, 2 - existingMembros.length) }, () => ({ nome: "", matricula: "" })),
      ];
      for (const r of existing.respostas) {
        respostas[r.perguntaId] = r.resposta as "conforme" | "nao_conforme";
        if (r.resposta === "nao_conforme" && (r.observacao || r.foto)) {
          detalhesMap[r.perguntaId] = {
            observacao: r.observacao ?? "",
            foto: r.foto ?? "",
            resolvido: r.resolvido ?? false,
            atribuidoTipo: r.atribuidoTipo ?? "equipe",
            ...(r.atribuidoNome ? { atribuidoNome: r.atribuidoNome } : {}),
            ...(r.atribuidoMatricula ? { atribuidoMatricula: r.atribuidoMatricula } : {}),
          };
        }
      }
    }
    return;
  }
  const saved = LocalStorage.getItem<{ evidencias: (string | null)[]; fotosGerais: string[] }>(draftKey);
  if (saved) {
    evidencias.value = (isAdministrativo.value ? [0, 1] : [0, 1, 2]).map(i => saved.evidencias?.[i] ?? null);
    fotosGerais.value = saved.fotosGerais ?? [];
  }
});

watch([evidencias, fotosGerais], ([ev, fg]) => {
  if (ev.some(Boolean) || fg.length) LocalStorage.set(draftKey, { evidencias: ev, fotosGerais: fg });
  else LocalStorage.remove(draftKey);
}, { deep: true });

const membros = ref<{ nome: string; matricula: string }[]>(
  Array.from({ length: 2 }, () => ({ nome: "", matricula: "" }))
);
const saving = ref(false);

function adicionarMembro() { membros.value.push({ nome: "", matricula: "" }); }
function removerMembro(idx: number) { if (membros.value.length > 1) membros.value.splice(idx, 1); }

const membroSugestoes = ref<string[]>([]);

function filtrarColaborador(val: string, update: (fn: () => void) => void) {
  update(() => {
    membroSugestoes.value = sugerirMembrosEquipe(val);
  });
}

function onMembroDigitado(idx: number, val: string) {
  if (val.includes(" — ")) return;
  membros.value[idx]!.nome = val;
  membros.value[idx]!.matricula = /^\d+$/.test(val.trim()) ? val.trim() : "";
}

function aplicarColaboradorSelecionado(idx: number, valorSelecionado: string | null) {
  const parsed = parseMembroSugestao(valorSelecionado);
  if (!parsed) return;
  membros.value[idx]!.nome = parsed.nome;
  membros.value[idx]!.matricula = parsed.matricula;
}

const respostas = reactive<Record<string, Exclude<import("@/data/goman-checklist").RespostaChecklist, null>>>({});
const detalhesMap = reactive<Record<string, NaoConformeDetalhe>>({});
// Fotos com mais de 24 h saem do registro (a cópia fica na lixeira do painel)
const validadeFotos = useValidadeFotosRegistro({
  evidencias, fotosGerais, detalhesMap, respostas,
  matricula: () => session.employee?.matricula,
});

const modalAberto = ref(false);
const modalPerguntaId = ref<string | null>(null);
const modalPerguntaTexto = ref("");
const modalObservacao = ref("");
const modalFotoPreview = ref<string | null>(null);
const modalResolvido = ref<boolean | null>(null);
const modalAtribuidoTipo = ref<"equipe" | "membro" | null>(null);
const modalMembroSelecionado = ref<string | null>(null);

const membrosPreenchidosOptions = computed(() =>
  membros.value
    .filter((m) => m.nome.trim())
    .map((m) => (m.matricula.trim() ? `${m.nome.trim()} — ${m.matricula.trim()}` : m.nome.trim()))
);

function selecionarAtribuicao(tipo: "equipe" | "membro") {
  modalAtribuidoTipo.value = tipo;
  if (tipo === "equipe") modalMembroSelecionado.value = null;
}
const modalItens = ref<string[] | null>(null);
const modalItensStatus = reactive<Record<string, boolean | null>>({});
const modalItensManuais = ref<Set<string>>(new Set());
const modalNovoItem = ref("");
const modalTouched = ref(false);
const cameraNcAberta    = ref(false);
const galeriaPickerAberta = ref(false);
const modalEraNaoConforme = ref(false);
const proximaPerguntaId = ref<string | null>(null);
const modalPhotoLoading = ref(false);
const modalStep = ref<1 | 2>(1);

const todasPerguntasIds = computed(() =>
  props.checklist.flatMap((cat) => cat.perguntas.map((p) => p.id))
);

const expandedCategories = reactive<Record<string, boolean>>(
  Object.fromEntries(props.checklist.map((cat, i) => [cat.id, i === 0]))
);

const { persistDraft, clearDraft: clearChecklistDraft, draftSaved } = useChecklistDraft(
  props.auditagem,
  session.employee?.matricula ?? "anon",
  { base, equipe, membros, respostas, detalhesMap, expandedCategories }
);

const respondidas = computed(
  () => contarRespondidas(todasPerguntasIds.value, respostas)
);
const naoConformes = computed(
  () => Object.values(respostas).filter((r) => r === "nao_conforme").length
);
const progresso = computed(() =>
  todasPerguntasIds.value.length ? respondidas.value / todasPerguntasIds.value.length : 0
);

const textoPendencia = computed(() => {
  if (isTestUser.value) return "";
  const total = todasPerguntasIds.value.length;
  if (respondidas.value < total) {
    const grupos = gruposPendentes(props.checklist, respostas);
    return `Faltam ${total - respondidas.value} pergunta(s) em: ${grupos.map((g) => g.label).join(", ")}`;
  }
  if (!evidenciasCompletas.value) return "Faltam as fotos obrigatórias para finalizar.";
  return "";
});

function progressoCategoria(catId: string) {
  const cat = props.checklist.find((c) => c.id === catId);
  if (!cat) return 0;
  return cat.perguntas.filter((p) => respostas[p.id]).length;
}

function setConforme(id: string) {
  if (respostas[id] === "conforme") {
    delete respostas[id];
    return;
  }
  respostas[id] = "conforme";
  delete detalhesMap[id];
  irParaProximaPergunta(id);
}

function removerNaoConforme(perguntaId: string) {
  delete detalhesMap[perguntaId];
  delete respostas[perguntaId];
}

function irParaProximaPergunta(fromPerguntaId: string) {
  const fromIndex = todasPerguntasIds.value.indexOf(fromPerguntaId);
  const nextId = todasPerguntasIds.value.slice(fromIndex + 1).find((id) => !respostas[id]);
  proximaPerguntaId.value = nextId ?? null;

  if (!nextId) { scrollToElement("checklist-finalizar"); return; }

  const categoria = props.checklist.find((cat) => cat.perguntas.some((p) => p.id === nextId));
  if (categoria) expandedCategories[categoria.id] = true;

  nextTick(() => { window.setTimeout(() => scrollToElement(`pergunta-${nextId}`), 280); });
}

function scrollToElement(elementId: string) {
  document.getElementById(elementId)?.scrollIntoView({ behavior: "smooth", block: "center" });
}

function abrirModalNaoConforme(pergunta: PerguntaGoman) {
  modalPerguntaId.value = pergunta.id;
  modalPerguntaTexto.value = pergunta.texto;
  modalEraNaoConforme.value = respostas[pergunta.id] === "nao_conforme";
  const existente = detalhesMap[pergunta.id];
  modalObservacao.value = existente?.observacao ?? "";
  modalFotoPreview.value = existente?.foto ?? null;
  modalResolvido.value = existente?.resolvido ?? null;
  modalAtribuidoTipo.value = existente?.atribuidoTipo ?? null;
  modalMembroSelecionado.value =
    existente?.atribuidoTipo === "membro" && existente.atribuidoNome
      ? existente.atribuidoMatricula
        ? `${existente.atribuidoNome} — ${existente.atribuidoMatricula}`
        : existente.atribuidoNome
      : null;

  modalItens.value = extrairItensPergunta(pergunta.texto);
  for (const key of Object.keys(modalItensStatus)) delete modalItensStatus[key];
  modalItensManuais.value = new Set();
  modalNovoItem.value = "";
  if (modalItens.value) {
    const nomesDetectados = new Set(modalItens.value);
    for (const item of modalItens.value) {
      const existenteItem = existente?.itens?.find((i) => i.nome === item);
      modalItensStatus[item] = existenteItem ? existenteItem.conforme : null;
    }
    // Restaura itens adicionados manualmente em uma edição anterior
    for (const salvo of existente?.itens ?? []) {
      if (!nomesDetectados.has(salvo.nome)) {
        modalItens.value.push(salvo.nome);
        modalItensStatus[salvo.nome] = salvo.conforme;
        modalItensManuais.value.add(salvo.nome);
      }
    }
  }

  modalTouched.value = false;
  modalStep.value = (existente?.foto && existente?.observacao) ? 2 : 1;
  modalAberto.value = true;
}

function avancarStep() {
  modalTouched.value = true;

  if (!modalFotoPreview.value) {
    $q.notify({ type: "warning", message: "Adicione uma foto da evidência", position: "top" });
    return;
  }
  if (!modalObservacao.value.trim()) {
    $q.notify({ type: "warning", message: "Informe a observação", position: "top" });
    return;
  }
  if (modalItens.value) {
    const faltando = modalItens.value.some(i => modalItensStatus[i] === null || modalItensStatus[i] === undefined);
    if (faltando) {
      $q.notify({ type: "warning", message: "Marque a condição de todos os itens", position: "top" });
      return;
    }
  }

  modalTouched.value = false;
  modalStep.value = 2;
}

function adicionarItemManual() {
  const nome = modalNovoItem.value.trim();
  if (!nome) return;
  if (!modalItens.value) modalItens.value = [];
  if (modalItens.value.some((i) => i.toLowerCase() === nome.toLowerCase())) {
    modalNovoItem.value = "";
    return;
  }
  modalItens.value.push(nome);
  modalItensStatus[nome] = null;
  modalItensManuais.value.add(nome);
  modalNovoItem.value = "";
}

function removerItemManual(item: string) {
  if (!modalItens.value) return;
  modalItens.value = modalItens.value.filter((i) => i !== item);
  delete modalItensStatus[item];
  modalItensManuais.value.delete(item);
}

function abrirCameraNc() {
  if (!equipe.value.trim()) {
    $q.notify({ type: "warning", message: "Informe o nome da equipe antes de tirar a foto", position: "top" });
    return;
  }
  cameraNcAberta.value = true;
}

function usarFotoLocal(foto: string) { modalFotoPreview.value = foto; }

async function onFotoNcCapturada(blob: Blob) {
  modalPhotoLoading.value = true;
  try {
    const { date } = await getTrustedTime();
    const resultBlob = await processarFotoComCarimbo(blob, {
      time: date,
      observer: session.employee?.nomeCompleto ?? session.employee?.nome ?? "—",
      equipe: equipe.value.trim(),
    });
    modalFotoPreview.value = await fotoDoRegistro(resultBlob, session.employee?.matricula); // também vai para a galeria (validade de 24 h + lixeira)
  } catch (err) {
    const message =
      err instanceof ServerTimeError ? err.message : "Não foi possível processar a foto";
    $q.notify({ type: "negative", message, position: "top" });
  } finally {
    modalPhotoLoading.value = false;
  }
}

async function onFotoGaleriaImportada(blob: Blob, dataHora?: string) {
  modalPhotoLoading.value = true;
  try {
    // Mantém o carimbo original (hora em que foi tirada); foto antiga recebe faixa de aviso
    modalFotoPreview.value = await prepararFotoDaGaleria(blob, dataHora);
  } catch (err) {
    const message = err instanceof FotoGaleriaAntigaError ? err.message : "Não foi possível processar a foto";
    $q.notify({ type: "negative", message, position: "top" });
  } finally {
    modalPhotoLoading.value = false;
  }
}

function cancelarModal() {
  modalAberto.value = false;
  if (!modalEraNaoConforme.value && modalPerguntaId.value) {
    if (!detalhesMap[modalPerguntaId.value]) delete respostas[modalPerguntaId.value];
  }
  modalPerguntaId.value = null;
}

function confirmarNaoConforme() {
  modalTouched.value = true;
  if (!modalPerguntaId.value) return;
  if (!modalObservacao.value.trim()) {
    $q.notify({ type: "warning", message: "Informe a observação", position: "top" });
    return;
  }
  if (!modalFotoPreview.value) {
    $q.notify({ type: "warning", message: "Adicione uma foto da evidência", position: "top" });
    return;
  }
  if (modalResolvido.value === null) {
    $q.notify({ type: "warning", message: "Informe se a não conformidade foi resolvida", position: "top" });
    return;
  }
  if (!modalAtribuidoTipo.value) {
    $q.notify({ type: "warning", message: "Selecione se é da equipe ou de um membro específico", position: "top" });
    return;
  }
  if (modalAtribuidoTipo.value === "membro" && !modalMembroSelecionado.value) {
    $q.notify({ type: "warning", message: "Selecione o membro responsável", position: "top" });
    return;
  }
  let itensSalvos: ItemVerificado[] | undefined;
  if (modalItens.value) {
    const faltando = modalItens.value.some((item) => modalItensStatus[item] === null || modalItensStatus[item] === undefined);
    if (faltando) {
      $q.notify({ type: "warning", message: "Marque a condição de todos os itens", position: "top" });
      return;
    }
    itensSalvos = modalItens.value.map((item) => ({ nome: item, conforme: modalItensStatus[item] as boolean }));
  }
  let atribuidoNome: string | undefined;
  let atribuidoMatricula: string | undefined;
  if (modalAtribuidoTipo.value === "membro" && modalMembroSelecionado.value) {
    const match = modalMembroSelecionado.value.match(/^(.*) — (.+)$/);
    if (match) { atribuidoNome = match[1]; atribuidoMatricula = match[2]; }
    else atribuidoNome = modalMembroSelecionado.value;
  }
  detalhesMap[modalPerguntaId.value] = {
    observacao: modalObservacao.value.trim(),
    foto: modalFotoPreview.value,
    resolvido: modalResolvido.value,
    atribuidoTipo: modalAtribuidoTipo.value,
    ...(atribuidoNome ? { atribuidoNome, ...(atribuidoMatricula ? { atribuidoMatricula } : {}) } : {}),
    ...(itensSalvos ? { itens: itensSalvos } : {}),
  };
  respostas[modalPerguntaId.value] = "nao_conforme";
  const answeredId = modalPerguntaId.value;
  const resolvidoNoAto = modalResolvido.value;
  modalAberto.value = false;
  modalPerguntaId.value = null;

  if (resolvidoNoAto === false) {
    $q.notify({
      type: "info",
      message: "Não conformidade pendente registrada. Será encaminhada para a Matriz de Responsabilidade.",
      icon: "mdi-clipboard-alert-outline",
      position: "top",
      timeout: 3500,
    });
  }

  irParaProximaPergunta(answeredId);
}

function gravidadeColor(g: Gravidade) {
  if (g === "Grave") return "negative";
  if (g === "Médio") return "warning";
  return "grey-6";
}

const isTestUser = computed(() => session.employee?.matricula === "12690");
const required = (v: string) => isTestUser.value || !!v?.trim() || "Campo obrigatório";

function onConcluirMaisTarde() {
  if (!session.employee) return;
  $q.dialog({
    title: "Salvar rascunho?",
    message: "O progresso será salvo. Você pode retomar pelo Início quando quiser.",
    ok: { label: "Sim, salvar", unelevated: true, color: "primary", noCaps: true },
    cancel: { label: "Continuar preenchendo", flat: true, color: "grey-7", noCaps: true },
    persistent: true,
  }).onOk(() => _salvarRascunho());
}

// Data da foto mais antiga (galeria ou rascunho): define a semana do checklist nas páginas de acompanhamento do painel.
const dataFotoGaleria = ref<string | null>(null);
function onDataFoto(iso: string) {
  dataFotoGaleria.value = menorData(dataFotoGaleria.value, iso) ?? null;
}

async function _salvarRascunho() {
  if (!session.employee) return;

  const respostasSalvas: RespostaSalva[] = [];
  for (const cat of props.checklist) {
    for (const p of cat.perguntas) {
      const resposta = respostas[p.id];
      if (!resposta) continue;
      const detalhe = detalhesMap[p.id];
      respostasSalvas.push({
        perguntaId: p.id,
        categoria: cat.label,
        pergunta: p.texto,
        gravidade: p.gravidade,
        peso: p.peso,
        resposta,
        ...(detalhe?.observacao ? { observacao: detalhe.observacao } : {}),
        ...(detalhe?.foto ? { foto: detalhe.foto } : {}),
        ...(detalhe?.resolvido !== undefined ? { resolvido: detalhe.resolvido } : {}),
        ...(detalhe?.itens ? { itens: detalhe.itens } : {}),
        ...(detalhe?.atribuidoTipo ? { atribuidoTipo: detalhe.atribuidoTipo } : {}),
        ...(detalhe?.atribuidoNome ? { atribuidoNome: detalhe.atribuidoNome } : {}),
        ...(detalhe?.atribuidoMatricula ? { atribuidoMatricula: detalhe.atribuidoMatricula } : {}),
      });
    }
  }

  // O rascunho guarda a data da foto mais antiga: as fotos já existem quando ele é salvo.
  const dataFotoRascunho = menorData(dataFotoGaleria.value, fotosLocal.value.length ? new Date().toISOString() : null);
  dataFotoGaleria.value = dataFotoRascunho ?? null;
  const saved = observacoes.saveEmAndamento({
    ...(dataFotoRascunho ? { dataFoto: dataFotoRascunho } : {}),
    id: rascunhoId.value,
    auditagem: props.auditagem,
    matricula: session.employee.matricula,
    observador: session.employee.nome,
    base: base.value,
    equipe: equipe.value.trim(),
    membros: membros.value.filter((m) => m.nome.trim() || m.matricula.trim()).map((m) => ({
      nome: m.nome.trim(),
      matricula: m.matricula.trim(),
    })),
    fotosLocal: [...fotosLocal.value],
    respostas: respostasSalvas,
    employee: session.employee,
  });
  rascunhoId.value = saved.id;

  LocalStorage.remove(draftKey);
  clearChecklistDraft();

  $q.notify({
    type: "info",
    icon: "mdi-progress-clock",
    message: "Checklist salvo como Em Andamento. Continue por Minhas Observações.",
    position: "top",
    timeout: 4000,
  });
  await router.replace({ name: "home" });
}

function avisarSeIncompleto(): boolean {
  if (isTestUser.value) return false;
  const semFoto = validadeFotos.ncSemFoto();
  if (semFoto.length) {
    $q.notify({
      type: "warning",
      icon: "mdi-camera-off-outline",
      message: `${semFoto.length} não conformidade${semFoto.length > 1 ? "s estão" : " está"} sem foto: a foto passou de 24 horas.`,
      caption: "Abra a pergunta e tire uma foto nova.",
      position: "top",
      timeout: 6000,
    });
    nextTick(() => window.setTimeout(() => scrollToElement(`pergunta-${semFoto[0]}`), 280));
    return true;
  }
  const pendentes = gruposPendentes(props.checklist, respostas);
  if (pendentes.length) {
    for (const g of pendentes) expandedCategories[g.id] = true;
    $q.notify({
      type: "warning",
      icon: "mdi-clipboard-alert-outline",
      message: `Faltam perguntas em ${pendentes.length} grupo${pendentes.length > 1 ? "s" : ""}.`,
      caption: pendentes.map((g) => `${g.label} (${g.faltam})`).join(" · "),
      position: "top",
      timeout: 5500,
    });
    nextTick(() => {
      window.setTimeout(
        () => scrollToElement(`pergunta-${pendentes[0]!.primeiraPerguntaId}`),
        280
      );
    });
    return true;
  }
  if (!evidenciasCompletas.value) {
    $q.notify({
      type: "warning",
      icon: "mdi-camera-outline",
      message: "Inclua as fotos obrigatórias para finalizar.",
      position: "top",
      timeout: 4500,
    });
    scrollToElement("checklist-evidencias");
    return true;
  }
  return false;
}

/** Data mais antiga dentre as fotos da galeria usadas nas evidências. */
async function onSubmit() {
  // Trava já no primeiro toque: a conferência das fotos demora em sinal fraco, e cada toque repetido
  // gerava outra cópia do mesmo checklist.
  if (saving.value || !session.employee) return;
  saving.value = true;
  // Fotos que passaram de 24 h saem antes de enviar; aí o aviso mostra o que falta
  let liberado = false;
  try {
    liberado = !(await validadeFotos.verificar());
  } catch {
    liberado = true; // falha na conferência não pode impedir o envio
  }
  if (avisarSeIncompleto() || !liberado) {
    saving.value = false;
    return;
  }

  let dataRegistro: string;
  try {
    const { date } = await getTrustedTime();
    // Usa a data da foto mais antiga se for anterior ao envio (observação com fotos da galeria)
    // Data = hora real do envio (horário confiável do servidor). A hora em que cada foto foi tirada fica no carimbo da própria foto.
    dataRegistro = date.toISOString();
  } catch (err) {
    saving.value = false;
    const message = err instanceof ServerTimeError ? err.message : "Não foi possível obter o horário do servidor.";
    $q.notify({ type: "warning", message, position: "top", timeout: 4500 });
    return;
  }

  const respostasSalvas: RespostaSalva[] = [];
  for (const cat of props.checklist) {
    for (const p of cat.perguntas) {
      const resposta = respostas[p.id];
      if (!resposta) continue;
      const detalhe = detalhesMap[p.id];
      respostasSalvas.push({
        perguntaId: p.id,
        categoria: cat.label,
        pergunta: p.texto,
        gravidade: p.gravidade,
        peso: p.peso,
        resposta,
        ...(detalhe?.observacao ? { observacao: detalhe.observacao } : {}),
        ...(detalhe?.foto ? { foto: detalhe.foto } : {}),
        ...(detalhe?.resolvido !== undefined ? { resolvido: detalhe.resolvido } : {}),
        ...(detalhe?.itens ? { itens: detalhe.itens } : {}),
        ...(detalhe?.atribuidoTipo ? { atribuidoTipo: detalhe.atribuidoTipo } : {}),
        ...(detalhe?.atribuidoNome ? { atribuidoNome: detalhe.atribuidoNome } : {}),
        ...(detalhe?.atribuidoMatricula ? { atribuidoMatricula: detalhe.atribuidoMatricula } : {}),
      });
    }
  }

  const dataFoto = dataFotoGaleria.value && dataFotoGaleria.value < dataRegistro ? dataFotoGaleria.value : undefined;

  // Um id por preenchimento: se o envio for chamado de novo, atualiza o mesmo registro em vez de criar outro.
  rascunhoId.value ??= crypto.randomUUID();

  observacoes.addChecklist({
    ...(dataFoto ? { dataFoto } : {}),
    id: rascunhoId.value,
    auditagem: props.auditagem,
    matricula: session.employee.matricula,
    observador: session.employee.nome,
    base: base.value,
    equipe: equipe.value.trim(),
    membros: membros.value.filter((m) => m.nome.trim() || m.matricula.trim()).map((m) => ({
      nome: m.nome.trim(),
      matricula: m.matricula.trim(),
    })),
    fotosLocal: [...fotosLocal.value],
    respostas: respostasSalvas,
    data: dataRegistro,
    employee: session.employee,
    status: "finalizado",
  });

  LocalStorage.remove(draftKey);
  clearChecklistDraft();

  $q.notify(
    navigator.onLine
      ? { type: "positive", message: `${props.titulo} registrado com sucesso!`, icon: "mdi-check-circle", position: "top" }
      : {
          type: "info",
          icon: "mdi-content-save-check-outline",
          message: `${props.titulo} salvo no aparelho.`,
          caption: "Será enviado automaticamente quando a internet voltar.",
          position: "top",
          timeout: 5000,
        }
  );

  await router.replace({ name: "home" });
  saving.value = false;
}
</script>

<style scoped>
.checklist-page { padding-bottom: 24px; }
.nc-modal { width: 100%; max-width: 480px; border-radius: 20px 20px 0 0; }
.nc-foto-preview {
  position: relative; border-radius: 16px; overflow: hidden;
  max-height: 220px; cursor: pointer; border: 1px dashed rgba(122, 18, 37, 0.25);
}
.nc-foto-preview img { width: 100%; max-height: 220px; object-fit: cover; display: block; }
.nc-foto-preview__overlay {
  position: absolute; inset: 0;
  display: flex; flex-direction: column; align-items: center; justify-content: center;
  gap: 4px; background: rgba(0,0,0,0.35); color: #fff; font-size: 12px;
  opacity: 0; transition: opacity 0.15s ease;
}
.nc-foto-preview:hover .nc-foto-preview__overlay,
.nc-foto-preview:active .nc-foto-preview__overlay { opacity: 1; }
.nc-foto-preview__remove {
  position: absolute; top: 6px; right: 6px;
  width: 26px; height: 26px; border-radius: 50%; border: none;
  background: rgba(0, 0, 0, 0.6);
  display: flex; align-items: center; justify-content: center;
  cursor: pointer; padding: 0; z-index: 1;
}
.fotos-local-picker { display: flex; gap: 8px; overflow-x: auto; padding-bottom: 4px; }
.foto-local-thumb {
  position: relative; width: 68px; height: 68px; border-radius: 8px;
  overflow: hidden; flex-shrink: 0; cursor: pointer;
  border: 2.5px solid transparent; transition: border-color 0.15s;
}
.foto-local-thumb img { width: 100%; height: 100%; object-fit: cover; display: block; }
.foto-local-thumb--ativa { border-color: var(--q-primary); }
.foto-local-thumb__check {
  position: absolute; inset: 0;
  display: flex; align-items: center; justify-content: center;
  background: rgba(122, 18, 37, 0.38); color: #fff;
}

.nc-photo-loading {
  display: flex; flex-direction: column;
  align-items: center; justify-content: center;
  gap: 8px; height: 100px; border-radius: 16px;
  border: 1px dashed rgba(122, 18, 37, 0.25);
  color: #64748b; font-size: 13px;
}

.nc-step2-resumo {
  display: flex; align-items: center; gap: 12px;
  padding: 10px 12px; background: #f8fafc;
  border-radius: 12px; border: 1px solid #e2e8f0;
}
.nc-step2-resumo__foto {
  width: 56px; height: 56px; border-radius: 8px;
  object-fit: cover; flex-shrink: 0;
}
.nc-step2-resumo__obs {
  font-size: 13px; color: #475569; line-height: 1.4; flex: 1;
  overflow: hidden; display: -webkit-box;
  -webkit-line-clamp: 2; -webkit-box-orient: vertical;
}

.cl-pendencia {
  color: #9a3412;
  line-height: 1.35;
  padding: 0 8px;
}
</style>
