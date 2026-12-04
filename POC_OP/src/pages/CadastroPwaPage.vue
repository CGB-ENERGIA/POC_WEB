<template>
  <q-page class="dbp-page">

    <!-- ══ HEADER ══════════════════════════════════════════════════════════════ -->
    <header class="dbp-header">
      <div class="dbp-header__left">
        <p class="dbp-eyebrow">Administração · PWA</p>
        <h1 class="dbp-title">Banco de Dados</h1>
        <div class="dbp-stats">
          <div class="dbp-stat">
            <div class="dbp-stat__icon dbp-stat__icon--emp">
              <q-icon name="mdi-account-group-outline" size="18px"/>
            </div>
            <div class="dbp-stat__body">
              <span class="dbp-stat__n">{{ employees.length }}</span>
              <span class="dbp-stat__label">funcionários</span>
            </div>
          </div>
          <div class="dbp-stat">
            <div class="dbp-stat__icon dbp-stat__icon--eq">
              <q-icon name="mdi-bus-multiple" size="18px"/>
            </div>
            <div class="dbp-stat__body">
              <span class="dbp-stat__n">{{ equipes.length }}</span>
              <span class="dbp-stat__label">equipes</span>
            </div>
          </div>
          <div class="dbp-stat">
            <div class="dbp-stat__icon dbp-stat__icon--aloj">
              <q-icon name="mdi-home-city-outline" size="18px"/>
            </div>
            <div class="dbp-stat__body">
              <span class="dbp-stat__n">{{ ALOJAMENTOS.length }}</span>
              <span class="dbp-stat__label">alojamentos</span>
            </div>
          </div>
          <div class="dbp-stat">
            <div class="dbp-stat__icon dbp-stat__icon--col">
              <q-icon name="mdi-account-hard-hat-outline" size="18px"/>
            </div>
            <div class="dbp-stat__body">
              <span class="dbp-stat__n">{{ colaboradores.length }}</span>
              <span class="dbp-stat__label">colaboradores</span>
            </div>
          </div>
        </div>
      </div>
      <div class="dbp-header__right">
        <button class="dbp-hbtn dbp-hbtn--ghost" :class="{ 'is-loading': loading }" @click="fetchAll" title="Atualizar">
          <q-icon name="mdi-refresh" size="16px" :class="{ 'spin': loading }" />
        </button>
        <button class="dbp-hbtn dbp-hbtn--export" @click="exportExcel" title="Baixar Equipes - OP e ADM.xlsx">
          <q-icon name="mdi-arrow-down-circle-outline" size="15px" />
          Exportar
        </button>
        <button class="dbp-hbtn dbp-hbtn--import" :class="{ 'is-loading': importing }" @click="triggerImport" title="Atualizar com Equipes - OP e ADM.xlsx">
          <q-icon name="mdi-arrow-up-circle-outline" size="15px" />
          Importar
        </button>
        <input ref="importInput" type="file" accept=".xlsx,.xls" style="display:none" @change="onImportFile" />
      </div>
    </header>

    <!-- ══ TABS ═════════════════════════════════════════════════════════════════ -->
    <div class="dbp-tabs-wrap">
      <div class="dbp-tabs">
        <button class="dbp-tab" :class="{ '--active': tab === 'funcionarios' }" @click="tab = 'funcionarios'">
          <q-icon name="mdi-account-group-outline" size="15px" />
          <span>Funcionários</span>
          <span class="dbp-tab__ct">{{ employees.length }}</span>
        </button>
        <button class="dbp-tab" :class="{ '--active': tab === 'equipes' }" @click="tab = 'equipes'">
          <q-icon name="mdi-bus-multiple" size="15px" />
          <span>Equipes</span>
          <span class="dbp-tab__ct">{{ equipes.length }}</span>
        </button>
        <button class="dbp-tab" :class="{ '--active': tab === 'alojamento' }" @click="tab = 'alojamento'">
          <q-icon name="mdi-home-city-outline" size="15px" />
          <span>Alojamento</span>
          <span class="dbp-tab__ct">{{ ALOJAMENTOS.length }}</span>
        </button>
        <button class="dbp-tab" :class="{ '--active': tab === 'geral' }" @click="tab = 'geral'">
          <q-icon name="mdi-account-hard-hat-outline" size="15px" />
          <span>Geral</span>
          <span class="dbp-tab__ct">{{ colaboradores.length }}</span>
        </button>
      </div>
    </div>

    <!-- ══ BODY ══════════════════════════════════════════════════════════════════ -->
    <div class="dbp-body">

      <!-- ── FUNCIONÁRIOS ─────────────────────────────────────────────────────── -->
      <template v-if="tab === 'funcionarios'">
        <!-- Linha busca + botão Adicionar sempre visível -->
        <div class="dbp-toolbar-top">
          <div class="dbp-search-shell">
            <q-icon name="mdi-magnify" size="17px" class="dbp-search-icon" />
            <input
              v-model="empSearch"
              class="dbp-search"
              placeholder="Buscar por nome ou matrícula…"
              autocomplete="off"
            />
            <button v-if="empSearch" class="dbp-search-x" @click="empSearch = ''">
              <q-icon name="mdi-close" size="13px" />
            </button>
          </div>
          <button class="dbp-add-btn" @click="openEmpDialog()">
            <q-icon name="mdi-plus" size="16px" />
            Adicionar
          </button>
        </div>

        <!-- Filtros de gerência -->
        <div class="dbp-pills q-mb-sm">
          <button
            v-for="g in ['Todas', 'ADM', 'GERE', 'GOMAN', 'GSTC', 'OFICINA', 'SESMT', 'SPOT']"
            :key="g"
            class="dbp-pill"
            :class="[{ '--active': empGerenciaFilter === g }, g !== 'Todas' ? `--${g.toLowerCase()}` : '']"
            @click="empGerenciaFilter = g"
          >{{ g }}</button>
        </div>

        <button class="dbp-collapse-row" @click="empListOpen = !empListOpen">
          <span class="dbp-count">
            <span v-if="empSearch || empGerenciaFilter !== 'Todas'">{{ filteredEmployees.length }} de </span>{{ employees.length }} registros
          </span>
          <q-icon
            name="mdi-chevron-down"
            size="18px"
            class="dbp-chevron"
            :class="{ '--open': empListOpen }"
          />
        </button>

        <q-slide-transition>
        <div v-show="empListOpen" class="dbp-records">
          <transition-group name="rec" appear>
            <div v-for="e in filteredEmployees" :key="e.matricula" class="dbp-record">
              <div class="dbp-record__av" :data-g="e.gerencia">{{ e.nome.charAt(0) }}</div>
              <div class="dbp-record__main">
                <span class="dbp-record__name">{{ e.nome_completo }}</span>
                <span class="dbp-record__sub">
                  <code class="dbp-mat">{{ e.matricula }}</code>
                  <span class="dbp-record__dot">·</span>
                  {{ e.funcao }}
                </span>
              </div>
              <div class="dbp-record__chips">
                <span class="dbp-chip" :data-g="e.gerencia">{{ e.gerencia }}</span>
                <span class="dbp-chip dbp-chip--base">{{ e.base }}</span>
                <span v-if="e.coordenador" class="dbp-chip">{{ e.coordenador }}</span>
                <span v-if="e.gerente" class="dbp-chip dbp-chip--base">{{ e.gerente }}</span>
                <span v-if="!e.ativo" class="dbp-chip dbp-chip--off">INATIVO</span>
                <span v-if="e.desligado_em" class="dbp-chip dbp-chip--off" title="Data de desligamento">DESLIGADO {{ fmtDesligamento(e.desligado_em) }}</span>
              </div>
              <div class="dbp-record__acts">
                <button class="dbp-act" @click="openEmpDialog(e)" title="Editar">
                  <q-icon name="mdi-pencil-outline" size="14px" />
                </button>
                <button class="dbp-act dbp-act--del" @click="deleteEmployee(e)" title="Remover">
                  <q-icon name="mdi-delete-outline" size="14px" />
                </button>
              </div>
            </div>
          </transition-group>

          <div v-if="!filteredEmployees.length" class="dbp-empty">
            <q-icon name="mdi-account-search-outline" size="40px" />
            <p>Nenhum funcionário encontrado</p>
          </div>
        </div>
        </q-slide-transition>
      </template>

      <!-- ── EQUIPES ───────────────────────────────────────────────────────────── -->
      <template v-if="tab === 'equipes'">
        <div class="dbp-toolbar">
          <div class="dbp-search-shell">
            <q-icon name="mdi-magnify" size="17px" class="dbp-search-icon" />
            <input
              v-model="eqSearch"
              class="dbp-search"
              placeholder="Buscar por prefixo ou base…"
              autocomplete="off"
            />
            <button v-if="eqSearch" class="dbp-search-x" @click="eqSearch = ''">
              <q-icon name="mdi-close" size="13px" />
            </button>
          </div>

          <div class="dbp-pills">
            <button
              v-for="g in ['Todas', 'ADM', 'GERE', 'GOMAN', 'GSTC', 'LOGISTICA', 'OFICINA', 'SESMT', 'SPOT']"
              :key="g"
              class="dbp-pill"
              :class="[{ '--active': eqGerenciaFilter === g }, g !== 'Todas' ? `--${g.toLowerCase()}` : '']"
              @click="eqGerenciaFilter = g"
            >{{ g }}</button>
          </div>

          <button class="dbp-add-btn" type="button" @click="triggerImport">
            <q-icon name="mdi-file-excel-outline" size="16px" />
            Atualizar planilha
          </button>
          <button class="dbp-add-btn" type="button" @click="trocaCoordOpen = true">
            <q-icon name="mdi-swap-horizontal" size="16px" />
            Trocar coordenação
          </button>
          <button class="dbp-add-btn" @click="openEqDialog()">
            <q-icon name="mdi-plus" size="16px" />
            Adicionar
          </button>
        </div>

        <div class="dbp-sync">
          <q-icon name="mdi-microsoft-excel" size="20px" />
          <div class="dbp-sync__txt">
            <strong>Atualizar equipes e observadores</strong>
            <span>Envie o arquivo <em>Equipes - OP e ADM.xlsx</em> (abas Equipes e observadores). Prefixos e matrículas iguais são substituídos.</span>
          </div>
          <button class="dbp-hbtn dbp-hbtn--import" type="button" :class="{ 'is-loading': importing }" @click="triggerImport">
            <q-icon name="mdi-arrow-up-circle-outline" size="15px" />
            Escolher arquivo
          </button>
        </div>

        <button class="dbp-collapse-row" @click="eqListOpen = !eqListOpen">
          <span class="dbp-count">
            <span v-if="eqSearch || eqGerenciaFilter !== 'Todas'">{{ filteredEquipes.length }} de </span>{{ equipes.length }} equipes
          </span>
          <q-icon
            name="mdi-chevron-down"
            size="18px"
            class="dbp-chevron"
            :class="{ '--open': eqListOpen }"
          />
        </button>

        <q-slide-transition>
        <div v-show="eqListOpen" class="dbp-records">
          <transition-group name="rec" appear>
            <div v-for="eq in filteredEquipes" :key="eq.prefixo" class="dbp-record">
              <div class="dbp-record__av dbp-record__av--bus" :data-g="eq.gerencia">
                <q-icon name="mdi-bus" size="16px" />
              </div>
              <div class="dbp-record__main">
                <span class="dbp-record__name">{{ eq.prefixo }}</span>
                <span class="dbp-record__sub">
                  Base {{ eq.base }}
                  <template v-if="eq.coordenador">
                    <span class="dbp-record__dot">·</span>
                    {{ eq.coordenador }}
                  </template>
                  <template v-if="eq.gerente">
                    <span class="dbp-record__dot">·</span>
                    {{ eq.gerente }}
                  </template>
                </span>
              </div>
              <div class="dbp-record__chips">
                <span class="dbp-chip" :data-g="eq.gerencia">{{ eq.gerencia }}</span>
              </div>
              <div class="dbp-record__acts">
                <button class="dbp-act" @click="openEqDialog(eq)" title="Editar">
                  <q-icon name="mdi-pencil-outline" size="14px" />
                </button>
                <button class="dbp-act dbp-act--del" @click="deleteEquipe(eq)" title="Remover">
                  <q-icon name="mdi-delete-outline" size="14px" />
                </button>
              </div>
            </div>
          </transition-group>

          <div v-if="!filteredEquipes.length" class="dbp-empty">
            <q-icon name="mdi-bus-alert" size="40px" />
            <p>{{ equipes.length ? "Nenhuma equipe neste filtro" : "Nenhuma equipe no banco" }}</p>
            <button v-if="!equipes.length" class="dbp-hbtn dbp-hbtn--import" type="button" @click="triggerImport">
              Importar planilha
            </button>
          </div>
        </div>
        </q-slide-transition>
      </template>
      <!-- ── ALOJAMENTO ──────────────────────────────────────────────────────────── -->
      <template v-if="tab === 'alojamento'">
        <div class="dbp-toolbar">
          <div class="dbp-search-shell">
            <q-icon name="mdi-magnify" size="17px" class="dbp-search-icon" />
            <input
              v-model="alojSearch"
              class="dbp-search"
              placeholder="Buscar por imóvel, locador ou localidade…"
              autocomplete="off"
            />
            <button v-if="alojSearch" class="dbp-search-x" @click="alojSearch = ''">
              <q-icon name="mdi-close" size="13px" />
            </button>
          </div>

          <div class="dbp-pills">
            <button
              v-for="b in ['Todas', 'BACABAL', 'BARRA DO CORDA', 'ITAPECURU', 'PEDREIRAS', 'PRESIDENTE DUTRA', 'SANTA INES']"
              :key="b"
              class="dbp-pill"
              :class="{ '--active': alojBaseFilter === b }"
              @click="alojBaseFilter = b"
            >{{ b === 'Todas' ? 'Todas' : b }}</button>
          </div>
        </div>

        <button class="dbp-collapse-row" @click="alojListOpen = !alojListOpen">
          <span class="dbp-count">
            <span v-if="alojSearch || alojBaseFilter !== 'Todas'">{{ filteredAlojamentos.length }} de </span>{{ ALOJAMENTOS.length }} alojamentos
          </span>
          <q-icon
            name="mdi-chevron-down"
            size="18px"
            class="dbp-chevron"
            :class="{ '--open': alojListOpen }"
          />
        </button>

        <q-slide-transition>
        <div v-show="alojListOpen" class="dbp-records">
          <transition-group name="rec" appear>
            <div v-for="(a, i) in filteredAlojamentos" :key="i" class="dbp-record">
              <div class="dbp-record__av dbp-record__av--home">
                <q-icon name="mdi-home-outline" size="16px" />
              </div>
              <div class="dbp-record__main">
                <span class="dbp-record__name">{{ a.imovel }}</span>
                <span class="dbp-record__sub">{{ a.locador }}</span>
                <span v-if="a.endereco" class="dbp-record__addr">{{ a.endereco }}</span>
              </div>
              <div class="dbp-record__chips">
                <span class="dbp-chip dbp-chip--base">{{ a.base }}</span>
                <span v-if="a.prefixo" class="dbp-chip dbp-chip--prefixo">{{ a.prefixo }}</span>
                <span class="dbp-chip dbp-chip--loc">{{ a.localidade }}</span>
                <span class="dbp-chip dbp-chip--ct">{{ a.contrato }}</span>
              </div>
            </div>
          </transition-group>

          <div v-if="!filteredAlojamentos.length" class="dbp-empty">
            <q-icon name="mdi-home-search-outline" size="40px" />
            <p>Nenhum alojamento encontrado</p>
          </div>
        </div>
        </q-slide-transition>
      </template>

      <!-- ── GERAL ──────────────────────────────────────────────────────────────── -->
      <template v-if="tab === 'geral'">
        <div class="dbp-toolbar">
          <div class="dbp-search-shell">
            <q-icon name="mdi-magnify" size="17px" class="dbp-search-icon" />
            <input
              v-model="geralSearch"
              class="dbp-search"
              placeholder="Buscar por nome, chapa ou rateio…"
              autocomplete="off"
            />
            <button v-if="geralSearch" class="dbp-search-x" @click="geralSearch = ''">
              <q-icon name="mdi-close" size="13px" />
            </button>
          </div>

          <button class="dbp-add-btn" @click="openColabDialog()">
            <q-icon name="mdi-plus" size="16px" />
            Adicionar
          </button>

          <button
            class="dbp-add-btn dbp-add-btn--sec"
            :disabled="!filteredFuncionarios.length"
            :title="filtroGeralAtivo
              ? `Baixar os ${filteredFuncionarios.length} colaboradores filtrados (Excel)`
              : `Baixar os ${colaboradores.length} colaboradores (Excel)`"
            @click="exportColaboradores"
          >
            <q-icon name="mdi-arrow-down-circle-outline" size="16px" />
            Exportar<span v-if="filtroGeralAtivo"> ({{ filteredFuncionarios.length }})</span>
          </button>

          <div class="dbp-pills">
            <button
              v-for="b in ['Todas', 'BCB', 'BDC', 'ITM', 'PDS', 'PDT', 'STI', 'ADM']" :key="b"
              class="dbp-pill"
              :class="{ '--active': geralBaseFilter === b }"
              @click="geralBaseFilter = b"
            >{{ b }}</button>
          </div>
        </div>

        <q-slide-transition>
        <div>
          <button class="dbp-collapse-row" @click="geralListOpen = !geralListOpen">
            <span class="dbp-count">
              <span v-if="geralSearch || geralBaseFilter !== 'Todas'">{{ filteredFuncionarios.length }} de </span>{{ colaboradores.length }} colaboradores
            </span>
            <q-icon
              :name="geralListOpen ? 'mdi-chevron-up' : 'mdi-chevron-down'"
              size="18px" color="grey-6"
            />
          </button>

          <div v-show="geralListOpen" class="dbp-records">
            <transition-group name="rec" appear>
              <div v-for="f in filteredFuncionarios" :key="f.chapa" class="dbp-record">
                <div class="dbp-record__av dbp-record__av--geral" :data-base="f.base">
                  <q-icon name="mdi-account-hard-hat-outline" size="16px" />
                </div>
                <div class="dbp-record__main">
                  <span class="dbp-record__name">{{ f.nome }}</span>
                  <span class="dbp-record__sub">
                    <span class="dbp-mat">{{ f.chapa }}</span>
                    <span class="dbp-record__dot">·</span>
                    {{ f.funcao }}
                  </span>
                </div>
                <div class="dbp-record__chips">
                  <span class="dbp-chip dbp-chip--base-colored" :data-base="f.base">{{ f.base }}</span>
                  <span class="dbp-chip dbp-chip--rateio">{{ f.rateio }}</span>
                </div>
                <div class="dbp-record__acts">
                  <button class="dbp-act" title="Editar" @click="openColabDialog(f)">
                    <q-icon name="mdi-pencil-outline" size="15px" />
                  </button>
                  <button class="dbp-act dbp-act--del" title="Remover" @click="deleteColaborador(f)">
                    <q-icon name="mdi-trash-can-outline" size="15px" />
                  </button>
                </div>
              </div>
            </transition-group>

            <div v-if="!filteredFuncionarios.length" class="dbp-empty">
              <q-icon name="mdi-account-search-outline" size="40px" />
              <p>Nenhum colaborador encontrado</p>
            </div>
          </div>
        </div>
        </q-slide-transition>
      </template>
    </div>

    <!-- ══ DIALOG FUNCIONÁRIO ══════════════════════════════════════════════════ -->
    <q-dialog v-model="empDialog" persistent :maximized="$q.screen.lt.sm" transition-show="scale" transition-hide="scale">
      <q-card class="dbp-dlg">
        <div class="dbp-dlg__bar" :data-g="empForm.gerencia || 'GOMAN'" />
        <div class="dbp-dlg__head">
          <div>
            <p class="dbp-dlg__title">{{ empIsEditing ? 'Editar Funcionário' : 'Novo Funcionário' }}</p>
            <p class="dbp-dlg__sub">{{ empIsEditing ? `Mat. ${empMatriculaOriginal}` : 'Preencha os dados do colaborador' }}</p>
          </div>
          <button class="dbp-dlg__x" v-close-popup><q-icon name="mdi-close" size="18px" /></button>
        </div>
        <div class="dbp-dlg__body">
          <q-input
            v-model="empForm.matricula" label="Matrícula *" dense outlined
            :hint="empIsEditing && empForm.matricula !== empMatriculaOriginal ? `Corrigindo ${empMatriculaOriginal}: os checklists vão para a nova matrícula.` : undefined"
          />
          <q-input v-model="empForm.nome" label="Nome curto *" dense outlined />
          <q-input v-model="empForm.nome_completo" label="Nome completo *" dense outlined />
          <div class="row q-gutter-sm">
            <q-select v-model="empForm.gerencia" :options="['Todos','ADM','GERE','GOMAN','GSTC','OFICINA','SESMT','SPOT']" label="Gerência *" dense outlined class="col" />
            <q-select v-model="empForm.base" :options="['Todos','BCB','BDC','ITM','PDS','PDT','STI']" label="Base *" dense outlined class="col" />
          </div>
          <div class="row q-gutter-sm items-center">
            <q-select
              v-model="empForm.funcao"
              :options="['Coordenador', 'Observador', 'Supervisor', 'Gerente', 'Técnico', 'Administrativo', 'Motorista', 'Operador']"
              label="Função *" dense outlined class="col"
              use-input input-debounce="0" new-value-mode="add"
              @filter="(_val, update) => update(() => {})"
            />
            <q-toggle v-model="empForm.ativo" label="Ativo" color="positive" />
          </div>
          <div class="row q-gutter-sm">
            <q-select v-model="empForm.coordenador" :options="coordFormOpts" label="Coordenador" dense outlined clearable class="col" emit-value map-options use-input new-value-mode="add" />
            <q-select v-model="empForm.gerente" :options="gerenteFormOpts" label="Gerente/Supervisor" dense outlined clearable class="col" emit-value map-options use-input new-value-mode="add" />
          </div>
          <p v-if="empForm.funcao === 'Coordenador'" class="text-caption q-mb-none" style="opacity:.75;line-height:1.35">
            Este cadastro é da pessoa. Para mudar as equipes que ele coordena (troca de base ou entre coordenadores), use
            <b>Equipes → Trocar coordenação</b>.
          </p>
          <q-input
            v-model="empForm.desligado_em" type="date" label="Data de desligamento" dense outlined clearable stack-label
            hint="Deixe vazio se a pessoa está no quadro. O histórico é mantido; ela deixa de aparecer nas listas e metas dos períodos que começam depois desta data."
          />
          <p v-if="empError" class="text-negative text-caption q-mb-none">{{ empError }}</p>
        </div>
        <div class="dbp-dlg__foot">
          <button class="dbp-dlg__cancel" v-close-popup>Cancelar</button>
          <button class="dbp-dlg__save" :disabled="saving" @click="saveEmployee">
            <q-spinner v-if="saving" size="13px" color="white" />
            {{ saving ? 'Salvando…' : 'Salvar' }}
          </button>
        </div>
      </q-card>
    </q-dialog>

    <!-- ══ DIALOG COLABORADOR (GERAL) ══════════════════════════════════════════ -->
    <q-dialog v-model="colabDialog" persistent :maximized="$q.screen.lt.sm" transition-show="scale" transition-hide="scale">
      <q-card class="dbp-dlg">
        <div class="dbp-dlg__bar" data-g="GOMAN" />
        <div class="dbp-dlg__head">
          <div>
            <p class="dbp-dlg__title">{{ colabIsEditing ? 'Editar Colaborador' : 'Novo Colaborador' }}</p>
            <p class="dbp-dlg__sub">{{ colabIsEditing ? `Chapa ${colabForm.chapa}` : 'Membro que aparece na busca de equipes do PWA' }}</p>
          </div>
          <button class="dbp-dlg__x" v-close-popup><q-icon name="mdi-close" size="18px" /></button>
        </div>
        <div class="dbp-dlg__body">
          <q-input v-model="colabForm.chapa" label="Chapa *" dense outlined inputmode="numeric" :disable="colabIsEditing" />
          <q-input v-model="colabForm.nome" label="Nome completo *" dense outlined />
          <div class="row q-gutter-sm">
            <q-input v-model="colabForm.funcao" label="Função *" dense outlined class="col" />
            <q-select v-model="colabForm.base" :options="['BCB','BDC','ITM','PDS','PDT','STI','ADM']" label="Base *" dense outlined class="col" />
          </div>
          <q-input v-model="colabForm.rateio" label="Rateio (opcional)" dense outlined placeholder="ex.: 2.169.01" />
          <p v-if="colabError" class="text-negative text-caption q-mb-none">{{ colabError }}</p>
        </div>
        <div class="dbp-dlg__foot">
          <button class="dbp-dlg__cancel" v-close-popup>Cancelar</button>
          <button class="dbp-dlg__save" :disabled="saving" @click="saveColaborador">
            <q-spinner v-if="saving" size="13px" color="white" />
            {{ saving ? 'Salvando…' : 'Salvar' }}
          </button>
        </div>
      </q-card>
    </q-dialog>

    <TrocarCoordenacaoDialog v-model="trocaCoordOpen" :equipes="equipes" :gerentes="gerenteFormOpts" :observadores="employees" @aplicada="fetchAll" />

    <!-- ══ DIALOG EQUIPE ════════════════════════════════════════════════════════ -->
    <q-dialog v-model="eqDialog" persistent :maximized="$q.screen.lt.sm" transition-show="scale" transition-hide="scale">
      <q-card class="dbp-dlg">
        <div class="dbp-dlg__bar" :data-g="eqForm.gerencia || 'GOMAN'" />
        <div class="dbp-dlg__head">
          <div>
            <p class="dbp-dlg__title">{{ eqForm.id ? 'Editar Equipe' : 'Nova Equipe' }}</p>
            <p class="dbp-dlg__sub">{{ eqForm.id ? eqForm.prefixo : 'Preencha os dados da equipe' }}</p>
          </div>
          <button class="dbp-dlg__x" v-close-popup><q-icon name="mdi-close" size="18px" /></button>
        </div>
        <div class="dbp-dlg__body">
          <q-input v-model="eqForm.base" label="Base *" dense outlined />
          <q-input v-model="eqForm.prefixo" label="Prefixo *" dense outlined />
          <q-select v-model="eqForm.gerencia" :options="['ADM','GERE','GOMAN','GSTC','LOGISTICA','OFICINA','SESMT','SPOT']" label="Gerência *" dense outlined />
          <q-input v-model="eqForm.coordenador" label="Coordenador" dense outlined />
          <q-input v-model="eqForm.gerente" label="Gerente" dense outlined />
          <p v-if="eqError" class="text-negative text-caption q-mb-none">{{ eqError }}</p>
        </div>
        <div class="dbp-dlg__foot">
          <button class="dbp-dlg__cancel" v-close-popup>Cancelar</button>
          <button class="dbp-dlg__save" :disabled="saving" @click="saveEquipe">
            <q-spinner v-if="saving" size="13px" color="white" />
            {{ saving ? 'Salvando…' : 'Salvar' }}
          </button>
        </div>
      </q-card>
    </q-dialog>

  </q-page>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from "vue";
import { useQuasar } from "quasar";
import { supabase } from "@/lib/supabase";
import * as XLSX from "xlsx";
import { FUNCIONARIOS } from "@/data/funcionarios";
import { allPages, uniqueHierarchyOpts, invalidarCacheDados } from "@/lib/dashboard";
import TrocarCoordenacaoDialog from "@/components/TrocarCoordenacaoDialog.vue";

const $q      = useQuasar();
const loading     = ref(false);
const saving      = ref(false);
const tab         = ref("funcionarios");
const empListOpen = ref(true);
const eqListOpen  = ref(true);

// ─── Alojamento (dados estáticos) ─────────────────────────────────────────────

interface Alojamento {
  locador: string;
  endereco: string;
  contrato: string;
  base: string;
  prefixo: string;
  localidade: string;
  imovel: string;
}

const ALOJAMENTOS: Alojamento[] = [
  { locador: "ARIOSVALDO SANTOS MOUZINHO", endereco: "RUA GONÇALVES DIAS, 165 -N 2B CENTRO", contrato: "CT 127", base: "BACABAL", prefixo: "ALOJ01", localidade: "ALTAMIRA", imovel: "REP. GSTC" },
  { locador: "FRANCIMARIA SANTOS DOS REIS DA COSTA", endereco: "RUA JOAQUIM TEIXEIRA, 1339 - TRIZIDELA", contrato: "CT 127", base: "BACABAL", prefixo: "ALOJ03", localidade: "COROATA", imovel: "REP. GSTC" },
  { locador: "WEDESON MESQUITA DE OLIVEIRA", endereco: "RUA PRINCIPAL, S/N- SÃO SEBASTIAO- CENTRO", contrato: "CT 127", base: "BACABAL", prefixo: "ALOJ04", localidade: "SÃO LUIS GONZAGA", imovel: "REP. GSTC" },
  { locador: "ROGERIO ERICEIRA CARDOSO", endereco: "RUA SÃO FRANCISCO S/N- CENTRO", contrato: "CT 127", base: "BACABAL", prefixo: "ALOJ05", localidade: "LAGO VERDE", imovel: "REP. GSTC" },
  { locador: "JOSE VERAS FELIX NETO", endereco: "AV RODOVIARIA, 180 A A- CENTRO", contrato: "CT 127", base: "BACABAL", prefixo: "ALOJ06", localidade: "PERITORO", imovel: "REP. GSTC" },
  { locador: "RC PATRIMONIAL E EMPREENDIMENTOS LTDA", endereco: "RUA BELA VISTA, S/N- KT 11- VILA COELHO DIAS", contrato: "CT 127", base: "BACABAL", prefixo: "", localidade: "BACABAL", imovel: "RESID. JOAO ALEF" },
  { locador: "MILENE COSTA CHAVES", endereco: "RD BR 135, 45 A, SÃO MATEUS - MA", contrato: "CT 127", base: "BACABAL", prefixo: "ALOJ07", localidade: "SÃO MATEUS", imovel: "REP. GSTC" },
  { locador: "GERSON FERREIRA DA COSTA", endereco: "RUA PRES C BRANCO, 01 CENTRO- LOT ISADORA TORRES", contrato: "CT 127", base: "BACABAL", prefixo: "ALOJ08", localidade: "VITORINO FREIRE", imovel: "REP. GSTC" },
  { locador: "JOSE DE RIBAMAR CHAVES", endereco: "RUA - AV 1- C- 07B- RESIDENCIAL JOSE CHAVES- B- AREIA", contrato: "CT 127", base: "BACABAL", prefixo: "ALOJ10", localidade: "BACABAL", imovel: "REP. LINHA VIVA (CASA ROSA)" },
  { locador: "ADRIANA BEZERRA DE ARUAJO", endereco: "RUA FILOMENO PARGA, 202 COND. EVORA- BLOCO 2- BAIRRO - ESPERANÇA", contrato: "CT 127", base: "BACABAL", prefixo: "ALOJ11", localidade: "BACABAL", imovel: "APTO RUAM VALMIR" },
  { locador: "JOSE DE RIBAMAR CHAVES", endereco: "RUA - AV 1- C- 07B- RESIDENCIAL JOSE CHAVES- B- AREIA", contrato: "CT 127", base: "BACABAL", prefixo: "ALOJ64", localidade: "BACABAL", imovel: "REP. RUA 0 (CASA BRANCA GRANDE)" },
  { locador: "JOSE DE RIBAMAR CHAVES", endereco: "TV AV 01, Nº 3- RESIDENCIAL JOSE CHAVES- AREIA", contrato: "CT 169", base: "BACABAL", prefixo: "ALOJ75", localidade: "BACABAL", imovel: "REP. RUA 0 (CASA AZUL)" },
  { locador: "JOSE MARIA FERREIRA JUNIOR", endereco: "RUA AV 01, 04- AREIA", contrato: "CT 169", base: "BACABAL", prefixo: "ALOJ76", localidade: "BACABAL", imovel: "REP. GERAL CT 169" },
  { locador: "ROBERIO DE OLIVEIRA BRIGIDO", endereco: "RUA VP 28, 35, QD 46- COHAB III", contrato: "CT 127", base: "BACABAL", prefixo: "", localidade: "BACABAL", imovel: "RESID. WERBERTH" },
  { locador: "RN MENDES CARNEIRO COMERCIO-ME", endereco: "RUA TEIXEIRA DE FREITAS, 1905- CENTRO", contrato: "CT 127", base: "BACABAL", prefixo: "", localidade: "BACABAL", imovel: "RESID. ANTONIO/EVERALDO" },
  { locador: "EDMAR GOMES LESSA FILHO", endereco: "AV JOAO ALBERTO, 262- RESID. JARDINS GOLD- AREAL", contrato: "CT 127", base: "BACABAL", prefixo: "", localidade: "BACABAL", imovel: "RESID. JULIO/VALDIR" },
  { locador: "PEREIRA ADMINISTRACOES LTDA", endereco: "RUA GOMES VIDAL, 07- APTO 401- CONDOMINIO RIO SOL- BAIRRO ESPERANCA", contrato: "CT 127", base: "BACABAL", prefixo: "", localidade: "BACABAL", imovel: "RESID. JACKSON- ALMOX" },
  { locador: "RN MENDES CARNEIRO COMERCIO-ME", endereco: "RUA TEIXEIRA DE FREITAS, 2001, APT 75- RAMAL", contrato: "CT 127", base: "BACABAL", prefixo: "", localidade: "BACABAL", imovel: "RESID. CIPO" },
  { locador: "EXATA MOVEIS (FABIOLA SUSANA)", endereco: "", contrato: "CT 127", base: "BACABAL", prefixo: "", localidade: "SÃO LUIS", imovel: "TAXA DE COND. ESCRIT. SÃO LUIS" },
  { locador: "EXATA MOVEIS (FABIOLA SUSANA)", endereco: "", contrato: "CT 127", base: "BACABAL", prefixo: "", localidade: "SÃO LUIS", imovel: "ESCRITORIO MATRIZ SÃO LUIS" },
  { locador: "RAYMARA GASPAR PEREIRA OTAVIANO", endereco: "RUA AV GOVERNADOR JOAO ALBERTO, 201, AREAL", contrato: "CT 127", base: "BACABAL", prefixo: "", localidade: "BACABAL", imovel: "RESID. MIKEIAS" },
  { locador: "CERAMICA PAIZAO LTDA", endereco: "RD BR 316, S/N, OLHO D'AGUA", contrato: "CT 127", base: "BACABAL", prefixo: "", localidade: "BACABAL", imovel: "TERRENO DOS POSTES" },
  { locador: "AMP CARNEIRO SILVA LTDA", endereco: "AV GOVERNADOR JOAO ALBERTO, S/N, COND. AV PARK RESIDENCE BLC V, APTO 201- AREAL", contrato: "CT 127", base: "BACABAL", prefixo: "", localidade: "BACABAL", imovel: "APTO. ANTONIO ALBERTO" },
  { locador: "ALESSON HALLYAN REGO FERREIRA", endereco: "AV GOVERNADOR JOAO ALBERTO, 301, BL 05- APTO 301 AREAL", contrato: "CT 127", base: "BACABAL", prefixo: "", localidade: "BACABAL", imovel: "APTO IGOR DIONISIO" },
  { locador: "JOSE DIOGO OLIVEIRA DE AGUIAR", endereco: "RUA JOSE MARTA MILHOMEM, 1, QD 3A- RESID. GREEN PARK- BAIRRO- AREAL", contrato: "CT 127", base: "BACABAL", prefixo: "", localidade: "BACABAL", imovel: "RESID. RICARDO MALTA" },
  { locador: "JOSEFAELEN RABELO FERNANDES DE ARAUJO", endereco: "AV GOV. JOAO ALBERTO, 202- BLOCO- 03- AP 202- BAIRRO AREAL", contrato: "CT 127", base: "BACABAL", prefixo: "", localidade: "BACABAL", imovel: "APTO. CAMILA CORREA" },
  { locador: "AMP CARNEIRO SILVA LTDA", endereco: "RUA NÃO CADASTRADA, 37, RUA JOAO FRANCISCO DE SOUSA FILHO- CENTRO", contrato: "CT 127", base: "BACABAL", prefixo: "", localidade: "BACABAL", imovel: "RESID. VALVICK" },
  { locador: "JARDSON FABIAN SOUZA RODRIGUES", endereco: "RUA JOSE MARIA MADEIRA, S/N- BAIRRO- CANADA", contrato: "CT 170", base: "BARRA DO CORDA", prefixo: "", localidade: "BARRA DO CORDA", imovel: "RESID. MARCOS ANDRADE" },
  { locador: "MARIA JUCILENE BATISTA CARNEIRO DA SILVA", endereco: "RUA RIO ARAGUAIA, 197- BAIRRO- TRIZIDELA", contrato: "CT 170", base: "BARRA DO CORDA", prefixo: "ALOJ13", localidade: "BARRA DO CORDA", imovel: "REP. SPOT (ARAGUAIA)" },
  { locador: "MARLICE OLIVEIRA MIRANDA", endereco: "RUA ADELIA FALCAO, 257- BAIRRO ALTAMIRA", contrato: "CT 170", base: "BARRA DO CORDA", prefixo: "ALOJ77", localidade: "BARRA DO CORDA", imovel: "REP. GERAL" },
  { locador: "ANTONIO ALMEIDA DOS REIS", endereco: "RUA LULU RODRIGUES, 1354- BAIRRO- ALTAMIRA", contrato: "CT 170", base: "BARRA DO CORDA", prefixo: "ALOJ78", localidade: "BARRA DO CORDA", imovel: "REP. GERAL II" },
  { locador: "JOAO CARLOS ALMEIDA SANTIAGO", endereco: "RUA 04, Nº 10- CENTRO-FERNANDO FALCAO", contrato: "CT 169", base: "BARRA DO CORDA", prefixo: "ALOJ15", localidade: "FERNANDO FALCAO", imovel: "REP. GSTC" },
  { locador: "DOMINGAS FERREIRA LIMA", endereco: "RUA RIO NEGRO, 77- BAIRRO TRIZIDELA", contrato: "CT 170", base: "BARRA DO CORDA", prefixo: "ALOJ27", localidade: "BARRA DO CORDA", imovel: "REP. SPOT (RIO NEGRO)" },
  { locador: "ANGRA PEREIRA LIMA DA SILVA", endereco: "AV. 1, S/N- RESID. MARANATA- COHAB", contrato: "CT 170", base: "BARRA DO CORDA", prefixo: "ALOJ58", localidade: "BARRA DO CORDA", imovel: "REP. GOMAN (CASA DE BAIXO)" },
  { locador: "ANGRA PEREIRA LIMA DA SILVA", endereco: "AV. 1, S/N- RESID. MARANATA- COHAB", contrato: "CT 170", base: "BARRA DO CORDA", prefixo: "ALOJ62", localidade: "BARRA DO CORDA", imovel: "REP. GOMAN (CASA DE CIMA)" },
  { locador: "LAZARO DOS PASSOS DE FREITAS", endereco: "RUA TIRADENTES, S/N- CENTRO", contrato: "CT 170", base: "BARRA DO CORDA", prefixo: "ALOJ66", localidade: "BARRA DO CORDA", imovel: "REP. SPOT (BEIRA RIO 2)" },
  { locador: "LAZARO DOS PASSOS DE FREITAS", endereco: "RUA TIRADENTES, S/N- CENTRO", contrato: "CT 170", base: "BARRA DO CORDA", prefixo: "ALOJ67", localidade: "BARRA DO CORDA", imovel: "REP. SPOT (BEIRA RIO 1)" },
  { locador: "WCMW CORPORATION LTDA", endereco: "AV FERNANDO FALCAO, S/N- BAIRRO- CANADA", contrato: "CT 170", base: "BARRA DO CORDA", prefixo: "ALOJ69", localidade: "BARRA DO CORDA", imovel: "REP. SPOT (INCRA)" },
  { locador: "WCMW CORPORATION LTDA", endereco: "AV ROSEANA SARNEY, S/N - BAIRRO TRIZIDELA", contrato: "CT 170", base: "BARRA DO CORDA", prefixo: "", localidade: "BARRA DO CORDA", imovel: "RESID. TEC. DE PLANEJAMENTO" },
  { locador: "ANTONIA TORRES MACIEL", endereco: "RUA TEFE, 755, B- TRIZIDELA", contrato: "CT 170", base: "BARRA DO CORDA", prefixo: "", localidade: "BARRA DO CORDA", imovel: "REP. IDIALDO" },
  { locador: "MOACIR ANTONIO DA SILVA GUIMARAES", endereco: "RD BR 226, S/N MORADA DO RIO CORDA QD 12 LT 31- NOVA TRIZIDELA", contrato: "CT 170", base: "BARRA DO CORDA", prefixo: "", localidade: "BARRA DO CORDA", imovel: "RESID. JOSIEL- LV" },
  { locador: "A. S. FRANCA MADEIRAS LTDA", endereco: "RUA ESTRADA SUJAPE E ESCONDIDO, S/N- BAIRRO- ALTAMIRA", contrato: "CT 170", base: "BARRA DO CORDA", prefixo: "", localidade: "BARRA DO CORDA", imovel: "TERRENO- POSTES- ALMOX" },
  { locador: "WCMV CORPORATION LTDA", endereco: "RUA RIO TROMBETAS, S/N- TRIZIDELA", contrato: "CT 170", base: "BARRA DO CORDA", prefixo: "", localidade: "BARRA DO CORDA", imovel: "ESC. BARRA DO CORDA" },
  { locador: "MARIA BARBARA BOTELHO MARQUES", endereco: "TV URCA, S/N- CENTRO", contrato: "CT 127", base: "ITAPECURU", prefixo: "ALOJ40", localidade: "CANTANHEDE", imovel: "REP. GSTC" },
  { locador: "PAULO ALBERTO GOMES AZEVEDO", endereco: "RUA REGINO RODRIGUES DE PAULA, 10- CENTRO", contrato: "CT 127", base: "ITAPECURU", prefixo: "ALOJ41", localidade: "ANAJATUBA", imovel: "REP. GSTC" },
  { locador: "MARIA IVONETE COELHO MELO LISBOA", endereco: "RUA BENJAMIM PEREIRA, 475- BAIRRO- MIQUILINA", contrato: "CT 127", base: "ITAPECURU", prefixo: "ALOJ42", localidade: "ITAPECURU", imovel: "REP. GERAL" },
  { locador: "BENEDITO CARLOS BEZERRA CARDOSO", endereco: "RUA VELHA, S/N- CENTRO", contrato: "CT 127", base: "ITAPECURU", prefixo: "ALOJ43", localidade: "MIRANDA", imovel: "REP. GSTC" },
  { locador: "JOSE CARLOS IRINEU DE MESQUITA JUNIOR", endereco: "RUA GETULIO VARGAS, 418- CENTRO", contrato: "CT 127", base: "ITAPECURU", prefixo: "ALOJ45", localidade: "ITAPECURU", imovel: "REP. ROÇO" },
  { locador: "JOANA DE DEUS RODRIGUES AZEVEDO", endereco: "RUA URBANO SANTOS, 369- CENTRO", contrato: "CT 127", base: "ITAPECURU", prefixo: "ALOJ46", localidade: "ITAPECURU", imovel: "REP. LINHA VIVA" },
  { locador: "JACIELENE DE JESUS LICA OLIVEIRA", endereco: "RD BR 222, S/N- BAIRRO- COREIA", contrato: "CT 127", base: "ITAPECURU", prefixo: "ALOJ47", localidade: "ARARI", imovel: "REP. GSTC" },
  { locador: "JACKELINE DE JESUS JERONIMO FERREIRA", endereco: "RUA SEBASTIAO DE ABREU, S/N- CENTRO", contrato: "CT 127", base: "ITAPECURU", prefixo: "ALOJ48", localidade: "VARGEM GRANDE", imovel: "REP. GSTC" },
  { locador: "ALINE MENDES MARTINS", endereco: "RUA JOSE GONCALVES, 56- CENTRO", contrato: "CT 127", base: "ITAPECURU", prefixo: "", localidade: "ITAPECURU", imovel: "RESID. CHRISTOPHE DANIEL" },
  { locador: "MARIA EDINE ARAUJO DE ABREU", endereco: "RUA COSTA E SILVA, S/N- CENTRO", contrato: "CT 169", base: "PEDREIRAS", prefixo: "ALOJ49", localidade: "ESPERANTINOPOLS", imovel: "REP. PLANTAO" },
  { locador: "LEILA ALVES SILVA", endereco: "RUA PRINCIPAL, RESIDENCIAL CARMELIA CESAR, 12- B- MULTIRAO", contrato: "CT 169", base: "PEDREIRAS", prefixo: "ALOJ50", localidade: "IGARAPE GRANDE", imovel: "REP. GSTC" },
  { locador: "WILCILA DE ARAUJO LEITE", endereco: "TV MANECO REGO, 531- CENTRO", contrato: "CT 169", base: "PEDREIRAS", prefixo: "ALOJ51", localidade: "PEDREIRAS", imovel: "REP. LINHA VIVA" },
  { locador: "RAIMUNDO SERAFIM REGO NETO", endereco: "RUA 3, 15 A, QD 3, PQ PALMEIRAS - PEDREIRAS", contrato: "CT 169", base: "PEDREIRAS", prefixo: "ALOJ52", localidade: "PEDREIRAS", imovel: "REP. CONSTRUÇÃO" },
  { locador: "MARIA REGINA CARIOCA SOUSA", endereco: "RUA 05, S/N- BAIRRO CACAU", contrato: "CT 169", base: "PEDREIRAS", prefixo: "ALOJ53", localidade: "LAGO DA PEDRA", imovel: "REP. PLANTAO" },
  { locador: "FRANCISCO SERGIO BEZERRA ALVES", endereco: "RUA LARANJEIRA, 1278- CENTRO", contrato: "CT 169", base: "PEDREIRAS", prefixo: "ALOJ54", localidade: "PEDREIRAS", imovel: "REP. GSTC" },
  { locador: "RAIMUNDO SERAFIM REGO NETO", endereco: "RUA 03, QDA 03- CASA 15- PQ DAS PALMEIRAS", contrato: "CT 169", base: "PEDREIRAS", prefixo: "ALOJ56", localidade: "PEDREIRAS", imovel: "REP. PODA" },
  { locador: "ANTONIO SOARES DA SILVA", endereco: "RUA 13 DE MAIO, 16- CENTRO", contrato: "CT 169", base: "PEDREIRAS", prefixo: "ALOJ57", localidade: "LAGOA GRANDE", imovel: "REP. CGB" },
  { locador: "NILZA MARIA MAIA FERNANDES", endereco: "RUA CORRENTE, 1248- BAIRRO DIOGO", contrato: "CT 169", base: "PEDREIRAS", prefixo: "", localidade: "PEDREIRAS", imovel: "TERRENO DOS POSTES" },
  { locador: "H TORRES CARVALHO", endereco: "AV OTON GONCALVES SA, Nº 100- CAMPOS DANTAS", contrato: "CT 169", base: "PRESIDENTE DUTRA", prefixo: "ALOJ14", localidade: "PRESID. DUTRA", imovel: "REP. GERAL (POUSADA II)" },
  { locador: "LUIS GONZAGA VIEIRA DE SOUSA", endereco: "RUA MACARIO OLIVEIRA, S/N, CENTRO", contrato: "CT 169", base: "PRESIDENTE DUTRA", prefixo: "ALOJ16", localidade: "GOV. EUGENIO BARROS", imovel: "REP. PLANTAO" },
  { locador: "PEDRO VIEIRA SANTOS", endereco: "AV ROSEANA SARNEY, S/N CENTRO", contrato: "CT 169", base: "PRESIDENTE DUTRA", prefixo: "ALOJ17", localidade: "JOSELANDIA", imovel: "REP. AREA COMERCIAL" },
  { locador: "ERLY ALVES FARIAS BARROS", endereco: "RUA MANGUEIRA, S/N- PAULO FALCAO", contrato: "CT 169", base: "PRESIDENTE DUTRA", prefixo: "ALOJ19", localidade: "PRESID. DUTRA", imovel: "REP. INSPEÇÃO" },
  { locador: "VITORINO VITORIO GUIMARAES NETO", endereco: "RUA RAINHA DA PAZ, S/N- BAIRRO BOM SUCESSO", contrato: "CT 169", base: "PRESIDENTE DUTRA", prefixo: "ALOJ20", localidade: "PRESID. DUTRA", imovel: "REP. LINHA VIVA" },
  { locador: "EDNEUZA ROCHA DA SILVA CAVALCANTE", endereco: "RUA HUMBERTO DE CAMPOS, 338, CENTRO", contrato: "CT 169", base: "PRESIDENTE DUTRA", prefixo: "ALOJ21", localidade: "DOM PEDRO", imovel: "REP. GSTC" },
  { locador: "EVA SILVA DE ARAUJO", endereco: "RUA HUMBERTO DE CAMPOS, S/N - BAIRRO PENIEL", contrato: "CT 169", base: "PRESIDENTE DUTRA", prefixo: "ALOJ22", localidade: "SÃO DOMINGOS", imovel: "REP. GSTC" },
  { locador: "DILMA REIS SEVERINO DA SILVA", endereco: "AV OTON GOCALVES DE SÁ, 205- RESID. PORTINARI 2- BAIRRO- CAMPOS DANTAS", contrato: "CT 169", base: "PRESIDENTE DUTRA", prefixo: "ALOJ23", localidade: "PRESID. DUTRA", imovel: "REP. CONSTRUÇÃO" },
  { locador: "CARLOS ALBERTO CRUZ", endereco: "TV DOCA SERENO, S/N- CENTRO", contrato: "CT 169", base: "PRESIDENTE DUTRA", prefixo: "ALOJ28", localidade: "PRESID. DUTRA", imovel: "REP. SPOT" },
  { locador: "JAILSON ALVES DA SILVA", endereco: "RUA PRESIDENTE MEDICE, 19- BAIRRO- CAMPOS DANTAS", contrato: "CT 169", base: "PRESIDENTE DUTRA", prefixo: "ALOJ70", localidade: "PRESID. DUTRA", imovel: "REP. GERAL (POUSADA I)" },
  { locador: "LIDAYANA FIGUEIREDO SOARES CALADO", endereco: "RUA 11 S/N CT 11 QD 12 LOT 19, CS- 03 COLINA PARCK I", contrato: "CT 169", base: "PRESIDENTE DUTRA", prefixo: "", localidade: "PRESID. DUTRA", imovel: "RESID. GABRIELA MELO" },
  { locador: "ERLY ALVES FARIAS BARROS", endereco: "RUA MANGUEIRA, 10 TV- 1 - B- PAULO FALCAO", contrato: "CT 169", base: "PRESIDENTE DUTRA", prefixo: "", localidade: "PRESID. DUTRA", imovel: "RESID. (GLEICY MARA E JACKELINE)" },
  { locador: "ENZO ALOJAMENTOS E SERVIÇOS LTDA", endereco: "TRAVESSA HONORATO GOMES- COND. ENZO- CASA- 11 CENTRO", contrato: "CT 169", base: "PRESIDENTE DUTRA", prefixo: "", localidade: "PRESID. DUTRA", imovel: "RESID. (ANDERSON E WALYSON)" },
  { locador: "CELIO ROBERTO MONTEIRO FERREIRA", endereco: "RUA 28 JUNHO SUL, BAIRRO- VILA MILITAR , S/N", contrato: "CT 169", base: "PRESIDENTE DUTRA", prefixo: "", localidade: "PRESID. DUTRA", imovel: "RESID. (RAISSA)" },
  { locador: "ALYNE LAIS ARAUJO SANTANA", endereco: "RUA ADALTO CRUZ, S/N- CENTRO", contrato: "CT 169", base: "PRESIDENTE DUTRA", prefixo: "", localidade: "PRESID. DUTRA", imovel: "RESID. CESAR AUGUSTO" },
  { locador: "L GONZAGA BARBOSA LTDA", endereco: "RD BR 135, 2000- CAMPOS DANTAS", contrato: "CT 169", base: "PRESIDENTE DUTRA", prefixo: "", localidade: "PRESID. DUTRA", imovel: "ESCRITORIO" },
  { locador: "LIDAYANA FIGUEIREDO SOARES CALADO", endereco: "RUA CT 07, S/N- QD 12 LT 04, BAIRRO COLINA PARCK", contrato: "CT 169", base: "PRESIDENTE DUTRA", prefixo: "", localidade: "PRESID. DUTRA", imovel: "RESID. PAULO SILVA" },
  { locador: "ANA MARIA CRUZ DE SOUSA", endereco: "AVENIDA JOSE OLAVO SAMPAIO, 800- APTO 01- CENTRO", contrato: "CT 169", base: "PRESIDENTE DUTRA", prefixo: "", localidade: "PRESID. DUTRA", imovel: "RESID. ROSIMAR DERICK" },
  { locador: "GILVAN FERNANDES REGO", endereco: "RUA ADALBERTO MACEDO, S/N- BAIRRO - PAULO FALCAO", contrato: "CT 169", base: "PRESIDENTE DUTRA", prefixo: "", localidade: "PRESID. DUTRA", imovel: "RESID. SR BATATA" },
  { locador: "WYLANE LOPES DOS SANTOS", endereco: "RUA CAJUEIRO, S/N- BAIRRO COHAB", contrato: "CT 169", base: "PRESIDENTE DUTRA", prefixo: "", localidade: "PRESID. DUTRA", imovel: "RESID. RAFAELA" },
  { locador: "ENZO ALOJAMENTOS E SERVIÇOS LTDA", endereco: "TV HONORATO GOMES, 04 COND. ENZO-", contrato: "CT 169", base: "PRESIDENTE DUTRA", prefixo: "", localidade: "PRESID. DUTRA", imovel: "RESID. CESAR" },
  { locador: "JAKSON ALVES OLIVEIRA", endereco: "QD 10, 09- BAIRRO- MUTIRAO", contrato: "CT 127", base: "SANTA INES", prefixo: "ALOJ30", localidade: "SANTA LUZIA DO TIDE", imovel: "REP. GSTC" },
  { locador: "JOAO BATISTA DE SÁ LOPES GONCALVES", endereco: "RUA DA JAQUEIRA, 15 - CIDADE NOVA", contrato: "CT 127", base: "SANTA INES", prefixo: "ALOJ31", localidade: "MONÇÃO", imovel: "REP. GSTC" },
  { locador: "JOSE ALVES DOS SANTOS", endereco: "RUA VITORINO FREIRE, 390- CENTRO", contrato: "CT 127", base: "SANTA INES", prefixo: "ALOJ32", localidade: "PIO XII", imovel: "REP. GSTC" },
  { locador: "GRACILENE LIMA DE OLVEIIRA", endereco: "TRAV SÃO JOSE, 30- MILITAR", contrato: "CT 127", base: "SANTA INES", prefixo: "ALOJ33", localidade: "SANTA INES", imovel: "REP. GERAL" },
  { locador: "JACQUELINE JANSEN TATENO", endereco: "RUA BARAO DO RIO BRANCO, 111 B - VILA MILITAR", contrato: "CT 127", base: "SANTA INES", prefixo: "ALOJ35", localidade: "SANTA INES", imovel: "REP. LINHA VIVA" },
  { locador: "RAIMUNDO DO NASCIMENTO SANTOS", endereco: "RUA DA ASSOCIAÇÃO, S/N- VILA ATEMIR", contrato: "CT 127", base: "SANTA INES", prefixo: "ALOJ36", localidade: "ALTO AL. PINDARE", imovel: "REP. GSTC" },
  { locador: "NATALIA NILDE CARVALHO DO PATROCINIO", endereco: "RUA SÃO LUIS, 265- VL AMORIM", contrato: "CT 127", base: "SANTA INES", prefixo: "ALOJ37", localidade: "ZE DOCA", imovel: "REP. GSTC I" },
  { locador: "EDILENE MAIA PEREIRA", endereco: "RUA PRESIDENTE MEDICE, 304- VILA MILITAR", contrato: "CT 170", base: "SANTA INES", prefixo: "ALOJ38", localidade: "SANTA INES", imovel: "REP. SPOT I" },
  { locador: "ADRIANA ESTHER NERES OLIVEIRA DE SOUZA", endereco: "AVENIDA MARECHAL CASTELO BRANCO, 4914 B- SÃO CRISTOVAO", contrato: "CT 170", base: "SANTA INES", prefixo: "ALOJ79", localidade: "SANTA INES", imovel: "REP. SPOT III" },
  { locador: "RAIMUNDO RALDERI DE FREITAS", endereco: "R. JOSE PATROCINIO, N° 151, JD TROPICA", contrato: "CT 170", base: "SANTA INES", prefixo: "ALOJ39", localidade: "SANTA INES", imovel: "REP. SPOT II" },
  { locador: "JOAO PAULO GOMES OLIVEIRA", endereco: "RUA LARANJEIRA, 387- BAIRRO LARANJEIRAS", contrato: "CT 127", base: "SANTA INES", prefixo: "ALOJ61", localidade: "SANTA INES", imovel: "REP. CONSTRUCAO" },
  { locador: "MARCIA CRISTINA DE MORAIS BRITO", endereco: "RUA BENEDITO LEITE, S/N- VILA MUNIZ", contrato: "CT 127", base: "SANTA INES", prefixo: "ALOJ63", localidade: "BOM JARDIM", imovel: "REP. GSTC" },
  { locador: "ANTONIO CLEILSON DA CRUZ DOS SANTOS", endereco: "TV BOM JARDIM, 177- SÃO CRISTOVAO", contrato: "CT 127", base: "SANTA INES", prefixo: "ALOJ73", localidade: "SANTA INES", imovel: "REP. CONSTRUCAO (RESERVA)" },
  { locador: "FABRICIO SOUSA NUNES", endereco: "RUA HEITOR PESSOA DE SOUSA, 11- CENTRO", contrato: "CT 127", base: "SANTA INES", prefixo: "ALOJ74", localidade: "ZE DOCA", imovel: "REP. GSTC II" },
  { locador: "ANTONIETA DE LIMA LEAL", endereco: "RUA FREI DAMIAO, 283- VL MILITAR", contrato: "CT 127", base: "SANTA INES", prefixo: "", localidade: "SANTA INES", imovel: "RESID. EDIVAN CARVALHO" },
  { locador: "ICONE- INCORPORADORA E CONSTRUTORA NORDESTE LTDA", endereco: "RUA SÃO BENEDITO, 18 CENTRO", contrato: "CT 127", base: "SANTA INES", prefixo: "", localidade: "SANTA INES", imovel: "RESID. JAMERSON MIRANDA" },
  { locador: "TOMAZ MARTINS REIS NETO", endereco: "RUA 2, N- 98 - CIA VALE DO RIO DOCA", contrato: "CT 127", base: "SANTA INES", prefixo: "", localidade: "SANTA INES", imovel: "RESID. CARLAO" },
  { locador: "MILTON LOPES DA MOTA", endereco: "RUA DO POSTO, S/N- BAIRRO- SOMRIZAL", contrato: "CT 127", base: "SANTA INES", prefixo: "ALOJ72", localidade: "SÃO JOAO DO CARU", imovel: "REP. GSTC" },
  { locador: "NIBER JUCA MARQUES JUNIOR", endereco: "RD BR 316, 2580- LOT SANTA CECILIA LT 26 QD 01 - SÃO CRISTOVAO", contrato: "CT 127", base: "SANTA INES", prefixo: "", localidade: "SANTA INES", imovel: "APTO. ANTONIO SESMT" },
  { locador: "R DE O ROSA TRANSPORTES LTDA", endereco: "ROD BR 222, Nº 2560- BAIRRO SANTA FILOMENA", contrato: "CT 127", base: "SANTA INES", prefixo: "", localidade: "SANTA INES", imovel: "ESCRITORIO" },
];

const alojSearch     = ref("");
const alojBaseFilter = ref("Todas");
const alojListOpen   = ref(true);

// ─── Geral (colaboradores do XLS) ─────────────────────────────────────────────

const geralSearch     = ref("");
const geralBaseFilter = ref("Todas");
const geralListOpen   = ref(true);

const colaboradores = ref([...FUNCIONARIOS]);

const colabDialog     = ref(false);
const colabError      = ref("");
const colabIsEditing  = ref(false);
const colabForm       = ref({ chapa: "", nome: "", funcao: "", base: "BCB", rateio: "" });

function openColabDialog(colab?: { chapa: string; nome: string; funcao: string; base: string; rateio: string }) {
  colabError.value    = "";
  colabIsEditing.value = !!colab;
  colabForm.value     = colab
    ? { ...colab }
    : { chapa: "", nome: "", funcao: "", base: "BCB", rateio: "" };
  colabDialog.value   = true;
}

async function deleteColaborador(colab: { chapa: string; nome: string }) {
  $q.dialog({
    title: "Remover colaborador",
    message: `Remover <b>${colab.nome}</b> (chapa ${colab.chapa})?`,
    html: true,
    ok: { label: "Remover", color: "negative", unelevated: true },
    cancel: { label: "Cancelar", flat: true },
  }).onOk(async () => {
    // .select() devolve as linhas apagadas: o banco responde "ok" mesmo quando a regra de segurança não deixa apagar nada
    const { data: apagadas, error } = await supabase.from("pwa_colaboradores").delete().eq("chapa", colab.chapa).select("chapa");
    if (error) { $q.notify({ type: "negative", message: error.message }); return; }
    if (!apagadas?.length) {
      $q.notify({
        type: "negative", timeout: 7000,
        message: "O banco não apagou este colaborador (sem permissão de exclusão). Nada foi alterado.",
      });
      return;
    }
    colaboradores.value = colaboradores.value.filter(c => c.chapa !== colab.chapa);
    $q.notify({ type: "positive", message: "Colaborador removido." });
  });
}

async function saveColaborador() {
  const f = colabForm.value;
  const chapa  = f.chapa.trim();
  const nome   = f.nome.trim();
  const funcao = f.funcao.trim();
  if (!chapa || !nome || !funcao || !f.base) {
    colabError.value = "Preencha chapa, nome, função e base.";
    return;
  }
  if (!/^\d+$/.test(chapa)) {
    colabError.value = "A chapa deve conter apenas números.";
    return;
  }
  if (!colabIsEditing.value && colaboradores.value.some((c) => c.chapa.replace(/^0+/, "") === chapa.replace(/^0+/, ""))) {
    colabError.value = "Já existe um colaborador com essa chapa.";
    return;
  }
  saving.value = true;
  colabError.value = "";

  const payload = { chapa, nome, funcao, base: f.base, rateio: f.rateio.trim() };
  const { error } = colabIsEditing.value
    ? await supabase.from("pwa_colaboradores").update(payload).eq("chapa", chapa)
    : await supabase.from("pwa_colaboradores").insert(payload);

  saving.value = false;
  if (error) { colabError.value = error.message; return; }

  $q.notify({ type: "positive", message: colabIsEditing.value ? "Colaborador atualizado." : "Colaborador adicionado." });
  colabDialog.value = false;
  await fetchColaboradores();
}

const filteredFuncionarios = computed(() => {
  const q = geralSearch.value.toLowerCase();
  const b = geralBaseFilter.value;
  return colaboradores.value.filter((f) => {
    const matchSearch = !q
      || f.nome.toLowerCase().includes(q)
      || f.chapa.includes(q)
      || f.rateio.toLowerCase().includes(q);
    const matchBase = b === "Todas" || f.base === b;
    return matchSearch && matchBase;
  });
});

const filteredAlojamentos = computed(() => {
  const q  = alojSearch.value.toLowerCase();
  const b  = alojBaseFilter.value;
  return ALOJAMENTOS.filter((a) => {
    const matchSearch = !q
      || a.imovel.toLowerCase().includes(q)
      || a.locador.toLowerCase().includes(q)
      || a.localidade.toLowerCase().includes(q)
      || a.prefixo.toLowerCase().includes(q);
    const matchBase = b === "Todas" || a.base === b;
    return matchSearch && matchBase;
  });
});

// ─── Funcionários ─────────────────────────────────────────────────────────────

interface Employee {
  matricula: string;
  nome: string;
  nome_completo: string;
  gerencia: string;
  base: string;
  funcao: string;
  ativo: boolean;
  coordenador?: string | null;
  gerente?: string | null;
  processo?: string | null;
  desligado_em?: string | null;
}

const employees        = ref<Employee[]>([]);
const empSearch        = ref("");
const empGerenciaFilter = ref("Todas");
const empDialog        = ref(false);
const empError         = ref("");
const empIsEditing     = ref(false);
const empMatriculaOriginal = ref("");
const empForm          = ref<Partial<Employee>>({});

const filteredEmployees = computed(() => {
  const q  = empSearch.value.toLowerCase();
  const gr = empGerenciaFilter.value;
  return employees.value.filter((e) => {
    const matchSearch   = !q || e.nome_completo.toLowerCase().includes(q) || e.matricula.includes(q) || e.nome.toLowerCase().includes(q);
    const matchGerencia = gr === "Todas" || e.gerencia === gr;
    return matchSearch && matchGerencia;
  });
});

function fmtDesligamento(iso: string): string {
  const [a, m, d] = iso.slice(0, 10).split("-");
  return `${d}/${m}/${a}`;
}

function openEmpDialog(e?: Employee) {
  empError.value  = "";
  empIsEditing.value = !!e;
  empMatriculaOriginal.value = e?.matricula ?? "";
  empForm.value   = e ? { ...e } : { gerencia: "GOMAN", base: "BCB", ativo: true };
  empDialog.value = true;
}

async function saveEmployee() {
  const f = empForm.value;
  if (!f.matricula || !f.nome || !f.nome_completo || !f.gerencia || !f.base || !f.funcao) {
    empError.value = "Preencha todos os campos obrigatórios.";
    return;
  }
  const matricula = f.matricula.trim();
  const original = empMatriculaOriginal.value;
  const trocouMatricula = empIsEditing.value && matricula !== original;
  if (trocouMatricula && !(await confirmarTrocaMatricula(original, matricula))) return;

  saving.value  = true;
  empError.value = "";

  // A matrícula é a chave do cadastro: o banco move os checklists junto antes de salvar os demais campos
  if (trocouMatricula) {
    const { error: erroTroca } = await supabase.rpc("corrigir_matricula", { p_de: original, p_para: matricula });
    if (erroTroca) { saving.value = false; empError.value = erroTroca.message; return; }
    empMatriculaOriginal.value = matricula;
  }

  const payload = {
    matricula, nome: f.nome, nome_completo: f.nome_completo,
    gerencia: f.gerencia, base: f.base, funcao: f.funcao, ativo: f.ativo ?? true,
    coordenador: f.coordenador || null,
    gerente: f.gerente || null,
    processo: f.processo || null,
    desligado_em: f.desligado_em || null,
  };

  const { error } = empIsEditing.value
    ? await supabase.from("employees").update(payload).eq("matricula", matricula)
    : await supabase.from("employees").insert(payload);

  saving.value = false;
  if (error) { empError.value = error.message; return; }

  $q.notify({ type: "positive", message: empIsEditing.value ? "Funcionário atualizado." : "Funcionário adicionado." });
  empDialog.value = false;
  await fetchEmployees();
}

function confirmarTrocaMatricula(de: string, para: string): Promise<boolean> {
  return new Promise((resolve) => {
    $q.dialog({
      title: "Corrigir matrícula",
      message: `Trocar a matrícula ${de} por ${para}? Os checklists e registros desta pessoa passam para a nova matrícula.`,
      ok: { label: "Corrigir", color: "primary", unelevated: true },
      cancel: { label: "Cancelar", flat: true },
    }).onOk(() => resolve(true)).onCancel(() => resolve(false)).onDismiss(() => resolve(false));
  });
}

async function deleteEmployee(e: Employee) {
  $q.dialog({
    title: "Remover funcionário",
    message: `Remover <b>${e.nome_completo}</b> (mat. ${e.matricula})?`,
    html: true,
    ok: { label: "Remover", color: "negative", unelevated: true },
    cancel: { label: "Cancelar", flat: true },
  }).onOk(async () => {
    const { error } = await supabase.from("employees").delete().eq("matricula", e.matricula);
    if (error) {
      // 23503: há checklists ligados a esta matrícula
      const message = error.code === "23503"
        ? "Não dá para excluir: há checklists nesta matrícula. Se ela está errada, edite e corrija a matrícula; se a pessoa saiu, informe a data de desligamento."
        : error.message;
      $q.notify({ type: "negative", message, timeout: 8000 });
      return;
    }
    $q.notify({ type: "positive", message: "Funcionário removido." });
    await fetchEmployees();
  });
}

// ─── Equipes ──────────────────────────────────────────────────────────────────

interface Equipe {
  id: string;
  base: string;
  prefixo: string;
  gerencia: string;
  coordenador?: string;
  gerente?: string;
}

const equipes          = ref<Equipe[]>([]);
const coordFormOpts = computed(() => uniqueHierarchyOpts([...employees.value, ...equipes.value], "coordenador", false));
const gerenteFormOpts = computed(() => uniqueHierarchyOpts([...employees.value, ...equipes.value], "gerente", false));
const eqSearch         = ref("");
const eqGerenciaFilter  = ref("Todas");
const eqDialog         = ref(false);
const trocaCoordOpen   = ref(false);
const eqError          = ref("");
const eqForm           = ref<Partial<Equipe>>({});

const filteredEquipes = computed(() => {
  const q  = eqSearch.value.toLowerCase();
  const gr = eqGerenciaFilter.value;
  return equipes.value.filter((eq) => {
    const matchSearch   = !q || eq.prefixo.toLowerCase().includes(q) || eq.base.toLowerCase().includes(q);
    const matchGerencia = gr === "Todas" || eq.gerencia === gr;
    return matchSearch && matchGerencia;
  });
});

function openEqDialog(eq?: Equipe) {
  eqError.value  = "";
  eqForm.value   = eq ? { ...eq } : { base: "BCB", gerencia: "GOMAN", coordenador: "", gerente: "" };
  eqDialog.value = true;
}

async function saveEquipe() {
  const f = eqForm.value;
  if (!f.base || !f.prefixo || !f.gerencia) {
    eqError.value = "Preencha todos os campos obrigatórios.";
    return;
  }
  saving.value = true;
  eqError.value = "";

  const payload = {
    base: f.base,
    prefixo: f.prefixo,
    gerencia: f.gerencia,
    coordenador: f.coordenador ?? "",
    gerente: f.gerente ?? "",
  };

  const { error } = f.id
    ? await supabase.from("pwa_equipes").update(payload).eq("id", f.id)
    : await supabase.from("pwa_equipes").insert(payload);

  saving.value = false;
  if (error) { eqError.value = error.message; return; }

  $q.notify({ type: "positive", message: f.id ? "Equipe atualizada." : "Equipe adicionada." });
  eqDialog.value = false;
  await fetchEquipes();
}

async function deleteEquipe(eq: Equipe) {
  $q.dialog({
    title: "Remover equipe",
    message: `Remover a equipe <b>${eq.prefixo}</b>?`,
    html: true,
    ok: { label: "Remover", color: "negative", unelevated: true },
    cancel: { label: "Cancelar", flat: true },
  }).onOk(async () => {
    const { error } = await supabase.from("pwa_equipes").delete().eq("id", eq.id);
    if (error) { $q.notify({ type: "negative", message: error.message }); return; }
    $q.notify({ type: "positive", message: "Equipe removida." });
    await fetchEquipes();
  });
}

// ─── Fetch ────────────────────────────────────────────────────────────────────

async function seedColaboradoresSeVazio() {
  const { count } = await supabase
    .from("pwa_colaboradores")
    .select("chapa", { count: "exact", head: true });
  // Só semeia a tabela vazia. Antes recolocava todo colaborador da lista embutida que faltasse, o que desfazia as exclusões.
  if ((count ?? 0) > 0) return;
  const payload = FUNCIONARIOS.map((f) => ({
    chapa: f.chapa,
    nome: f.nome,
    funcao: f.funcao,
    base: f.base,
    rateio: f.rateio,
  }));
  for (let i = 0; i < payload.length; i += 80) {
    const batch = payload.slice(i, i + 80);
    const { error } = await supabase.from("pwa_colaboradores").upsert(batch, { onConflict: "chapa" });
    if (error) throw error;
  }
}

async function fetchColaboradores() {
  try {
    await seedColaboradoresSeVazio();
    // O Supabase devolve no máximo 1000 linhas por consulta: busca em páginas.
    const todos: typeof colaboradores.value = [];
    const PAGE = 1000;
    for (let from = 0; ; from += PAGE) {
      const { data, error } = await supabase
        .from("pwa_colaboradores")
        .select("chapa,nome,funcao,base,rateio")
        .order("nome")
        .order("chapa")
        .range(from, from + PAGE - 1);
      if (error) throw error;
      todos.push(...(data ?? []));
      if (!data || data.length < PAGE) break;
    }
    if (todos.length) colaboradores.value = todos;
  } catch {
    colaboradores.value = [...FUNCIONARIOS];
  }
}

async function fetchEmployees() {
  invalidarCacheDados();
  try {
    employees.value = await allPages<Employee>(
      () => supabase
        .from("employees")
        .select("matricula, nome, nome_completo, gerencia, base, funcao, ativo, coordenador, gerente, processo, desligado_em")
        .order("nome_completo"),
      "matricula",
    );
  } catch { /* mantém a lista anterior */ }
}

async function fetchEquipes() {
  try {
    equipes.value = await allPages<Equipe>(() =>
      supabase
        .from("pwa_equipes")
        .select("id,prefixo,base,gerencia,coordenador,gerente")
        .order("prefixo"),
    );
  } catch (e) {
    $q.notify({ type: "negative", message: "Não foi possível carregar equipes: " + (e as Error).message });
  }
}

async function fetchAll() {
  loading.value = true;
  await Promise.all([fetchEmployees(), fetchEquipes(), fetchColaboradores()]);
  loading.value = false;
}

onMounted(fetchAll);

// ─── Export / Import ──────────────────────────────────────────────────────────

const importInput = ref<HTMLInputElement | null>(null);
const importing   = ref(false);

const PLANILHA_BASE = "Equipes - OP e ADM.xlsx";

function foldKey(s: string): string {
  return String(s || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[\s_\-./]+/g, "");
}

function sheetByName(wb: XLSX.WorkBook, ...names: string[]): XLSX.WorkSheet | undefined {
  const map = new Map(wb.SheetNames.map((n) => [foldKey(n), n]));
  for (const name of names) {
    const hit = map.get(foldKey(name));
    if (hit) return wb.Sheets[hit];
  }
  return undefined;
}

function withFilter(ws: XLSX.WorkSheet) {
  if (ws["!ref"]) ws["!autofilter"] = { ref: ws["!ref"] };
  return ws;
}

/** Aba Geral: baixa em Excel o que está na lista (com a busca e a base escolhidas; sem filtro, todos). */
const filtroGeralAtivo = computed(() => !!geralSearch.value.trim() || geralBaseFilter.value !== "Todas");

function exportColaboradores() {
  const linhas = filteredFuncionarios.value;
  if (!linhas.length) return;
  const dados = linhas.map((c) => ({
    Chapa: c.chapa,
    Nome: c.nome,
    "Função": c.funcao,
    Base: c.base,
    Rateio: c.rateio,
  }));
  const ws = withFilter(XLSX.utils.json_to_sheet(dados));
  ws["!cols"] = [10, 38, 34, 8, 14].map((w) => ({ wch: w }));
  // chapa e rateio como texto: o Excel não pode tirar zeros à esquerda nem virar número/data
  const faixa = XLSX.utils.decode_range(ws["!ref"] ?? "A1");
  for (let r = faixa.s.r + 1; r <= faixa.e.r; r++) {
    for (const col of [0, 4]) {
      const cel = ws[XLSX.utils.encode_cell({ r, c: col })];
      if (cel) { cel.t = "s"; cel.v = String(cel.v ?? ""); }
    }
  }
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Colaboradores");
  const dia = new Date(Date.now() - 3 * 3600_000).toISOString().slice(0, 10);
  const sufixo = geralBaseFilter.value !== "Todas" ? ` - ${geralBaseFilter.value}` : "";
  XLSX.writeFile(wb, `Colaboradores${sufixo} - ${dia}.xlsx`);
  $q.notify({ type: "positive", position: "top", timeout: 2500, message: `${linhas.length} colaboradores exportados.` });
}

function exportExcel() {
  const wb = XLSX.utils.book_new();

  const eqData = equipes.value.map((eq) => ({
    Prefixo: eq.prefixo,
    Base: mapBaseToCidade(eq.base),
    Gerência: eq.gerencia,
    Coordenador: eq.coordenador ?? "",
    Gerente: eq.gerente ?? "",
  }));
  const wsEq = withFilter(XLSX.utils.json_to_sheet(eqData));
  wsEq["!cols"] = [16, 20, 12, 16, 14].map((w) => ({ wch: w }));
  XLSX.utils.book_append_sheet(wb, wsEq, "Equipes");

  const obsData = employees.value.map((e) => ({
    Chapa: e.matricula,
    Observador: e.nome,
    Função: e.funcao,
    Base: e.base,
    Coordenador: e.coordenador ?? "",
    Gerente: e.gerente ?? "",
    Processo: e.processo ?? "",
    Gerência: e.gerencia,
  }));
  const wsObs = withFilter(XLSX.utils.json_to_sheet(obsData));
  wsObs["!cols"] = [10, 22, 28, 8, 14, 12, 16, 12].map((w) => ({ wch: w }));
  XLSX.utils.book_append_sheet(wb, wsObs, "observadores");

  XLSX.writeFile(wb, PLANILHA_BASE);
  $q.notify({ type: "positive", message: `Exportado no formato ${PLANILHA_BASE}` });
}

function triggerImport() {
  importInput.value?.click();
}

function cell(row: Record<string, unknown>, ...keys: string[]): string {
  const folded = new Map<string, unknown>();
  for (const [k, v] of Object.entries(row)) folded.set(foldKey(k), v);
  for (const k of keys) {
    const v = folded.get(foldKey(k));
    if (v == null || String(v).trim() === "") continue;
    return String(v).trim().replace(/\.0$/, "");
  }
  return "";
}

const CIDADE_POR_BASE: Record<string, string> = {
  BCB: "BACABAL",
  PDT: "PRESIDENTE DUTRA",
  STI: "SANTA INÊS",
  PDS: "PEDREIRAS",
  ITM: "ITAPECURU MIRIM",
  BDC: "BARRA DO CORDA",
};

function mapBaseToCidade(raw: string): string {
  const code = mapBaseCidade(raw);
  return CIDADE_POR_BASE[code] || raw;
}

function mapBaseCidade(raw: string): string {
  const n = String(raw || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .trim();
  const map: Record<string, string> = {
    BACABAL: "BCB",
    "PRESIDENTE DUTRA": "PDT",
    "SANTA INES": "STI",
    PEDREIRAS: "PDS",
    "ITAPECURU MIRIM": "ITM",
    "ITAPECURU-MIRIM": "ITM",
    ITAPECURU: "ITM",
    "BARRA DO CORDA": "BDC",
    BCB: "BCB",
    PDT: "PDT",
    STI: "STI",
    PDS: "PDS",
    ITM: "ITM",
    BDC: "BDC",
  };
  return map[n] || String(raw).trim().toUpperCase();
}

function titleFuncao(s: string): string {
  const t = s.trim();
  if (!t) return "";
  return t.toLowerCase().replace(/(^|[\s./-])(\S)/g, (_, a: string, b: string) => a + b.toUpperCase());
}

async function upsertBatches<T extends Record<string, unknown>>(
  table: "pwa_equipes" | "employees",
  rows: T[],
  onConflict: string
) {
  for (let i = 0; i < rows.length; i += 50) {
    const batch = rows.slice(i, i + 50);
    const { error } = await supabase.from(table).upsert(batch as never, { onConflict });
    if (error) throw new Error(`Erro ao gravar ${table}: ${error.message}`);
  }
}

async function onImportFile(event: Event) {
  const input = event.target as HTMLInputElement;
  const file  = input.files?.[0];
  if (!file) return;
  input.value = "";

  importing.value = true;

  try {
    const buffer = await file.arrayBuffer();
    const wb     = XLSX.read(buffer, { type: "array" });

    const wsEq = sheetByName(wb, "Equipes");
    const eqRows = wsEq ? XLSX.utils.sheet_to_json<Record<string, unknown>>(wsEq, { defval: "", raw: false }) : [];
    const eqPayload = eqRows.map((r) => ({
      prefixo: cell(r, "Prefixo"),
      base: mapBaseCidade(cell(r, "Base")),
      gerencia: cell(r, "Gerência", "Gerencia"),
      coordenador: cell(r, "Coordenador"),
      gerente: cell(r, "Gerente"),
    })).filter((r) => r.prefixo && r.base && r.gerencia);

    const wsObs = sheetByName(wb, "observadores", "Observadores", "Funcionarios");
    const obsRows = wsObs ? XLSX.utils.sheet_to_json<Record<string, unknown>>(wsObs, { defval: "", raw: false }) : [];
    const isObsSheet = !!sheetByName(wb, "observadores", "Observadores");
    const empPayload = obsRows.map((r) => {
      const matricula = cell(r, "Chapa", "Matricula");
      const nome = cell(r, "Observador", "Nome");
      const nomeCompleto = cell(r, "Nome_Completo", "Nome Completo") ||
        employees.value.find((e) => e.matricula === matricula)?.nome_completo ||
        nome;
      const coordenador = cell(r, "Coordenador");
      const gerente = cell(r, "Gerente");
      const processo = cell(r, "Processo");
      const funcaoRaw = cell(r, "Função", "Funcao");
      return {
        matricula,
        nome,
        nome_completo: nomeCompleto,
        gerencia: cell(r, "Gerência", "Gerencia"),
        base: mapBaseCidade(cell(r, "Base")),
        funcao: isObsSheet ? titleFuncao(funcaoRaw) : funcaoRaw,
        ...(coordenador ? { coordenador } : {}),
        ...(gerente ? { gerente } : {}),
        ...(processo ? { processo } : {}),
        ativo: cell(r, "Ativo").toUpperCase() !== "NÃO",
      };
    }).filter((r) => r.matricula && r.nome && r.gerencia && r.base);

    if (!eqPayload.length && !empPayload.length) {
      throw new Error(`Use o arquivo ${PLANILHA_BASE} com as abas Equipes e observadores.`);
    }

    let purge = false;
    const confirmed = await new Promise<boolean>((resolve) => {
      $q.dialog({
        title: "Atualizar pelo arquivo-base",
        message:
          `Arquivo: ${file.name}\nFormato: ${PLANILHA_BASE}\n\n` +
          (eqPayload.length ? `• ${eqPayload.length} equipes (prefixo, base, gerência, coordenador, gerente)\n` : "") +
          (empPayload.length ? `• ${empPayload.length} observadores (chapa, coordenador, gerente, processo)\n` : "") +
          "\nPrefixo ou matrícula iguais são substituídos.",
        ...(eqPayload.length
          ? { options: {
              type: "checkbox",
              model: [] as string[],
              items: [{ label: "Apagar equipes que não estão nesta planilha", value: "purge" }],
            } }
          : {}),
        cancel: { label: "Cancelar", flat: true },
        persistent: true,
        ok: { label: "Atualizar", color: "primary" },
      })
        .onOk((data?: string[]) => {
          purge = Array.isArray(data) && data.includes("purge");
          resolve(true);
        })
        .onCancel(() => resolve(false));
    });

    if (!confirmed) return;

    if (eqPayload.length) {
      await upsertBatches("pwa_equipes", eqPayload, "prefixo");
      if (purge) {
        const keep = new Set(eqPayload.map((r) => r.prefixo));
        const stale = equipes.value.filter((e) => !keep.has(e.prefixo));
        for (const eq of stale) {
          const { error } = await supabase.from("pwa_equipes").delete().eq("prefixo", eq.prefixo);
          if (error) throw new Error("Erro ao remover equipe antiga: " + error.message);
        }
      }
    }

    if (empPayload.length) {
      await upsertBatches("employees", empPayload, "matricula");
    }

    await fetchAll();
    $q.notify({
      type: "positive",
      message: `Atualizado: ${empPayload.length} observadores · ${eqPayload.length} equipes`,
      timeout: 5000,
    });
  } catch (e: unknown) {
    $q.notify({ type: "negative", message: (e as Error).message ?? "Erro ao importar." });
  } finally {
    importing.value = false;
  }
}
</script>

<style scoped lang="scss">
@import url('https://fonts.googleapis.com/css2?family=Syne:wght@700;800&family=Outfit:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap');

// ── Page + Tokens (vars inside component scope — funciona com scoped) ─────────
.dbp-page {
  --dbp-bg:         #f7f5f2;
  --dbp-bg1:        #efecea;
  --dbp-bg2:        #e5e2de;
  --dbp-surface:    #ffffff;
  --dbp-surface2:   #f0eeeb;
  --dbp-border:     rgba(0,0,0,0.09);
  --dbp-border2:    rgba(0,0,0,0.055);
  --dbp-txt:        #1c1917;
  --dbp-muted:      rgba(28,25,23,0.48);
  --dbp-accent:     #991b1b;
  --dbp-accent-rgb: 153,27,27;
  --dbp-radius:     12px;
  --c-goman:  #b45309;
  --c-gstc:   #1d4ed8;
  --c-gere:   #047857;
  --c-sesmt:  #7c3aed;
  --c-adm:    #be123c;
  --c-log:    #0e7490;
  --c-ofic:   #64748b;
  --c-spot:   #a21caf;
  --dbp-hover:  rgba(0,0,0,0.05);
  --dbp-hover2: rgba(0,0,0,0.08);

  min-height: 100vh;
  padding: 0;
  background: var(--dbp-bg) !important;
  color: var(--dbp-txt);
  font-family: 'Outfit', sans-serif;
}

// ── Header ────────────────────────────────────────────────────────────────────
.dbp-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 24px;
  padding: 44px 52px 40px;
  border-bottom: 1px solid var(--dbp-border);
  flex-wrap: wrap;
  position: relative;
  overflow: hidden;

  &::before {
    content: '';
    position: absolute;
    inset: 0;
    background: radial-gradient(ellipse 55% 100% at 0% 0%, rgba(var(--dbp-accent-rgb),.08) 0%, transparent 65%);
    pointer-events: none;
  }

  @media (max-width: 640px) { padding: 28px 20px 24px; }
}

.dbp-eyebrow {
  font-family: 'JetBrains Mono', monospace;
  font-size: 10px;
  font-weight: 500;
  letter-spacing: .2em;
  text-transform: uppercase;
  color: var(--dbp-accent);
  margin: 0 0 10px;
  display: flex;
  align-items: center;
  gap: 8px;

  &::before {
    content: '';
    display: inline-block;
    width: 18px;
    height: 1.5px;
    background: var(--dbp-accent);
    flex-shrink: 0;
  }
}

.dbp-title {
  font-family: 'Syne', sans-serif;
  font-size: 36px;
  font-weight: 800;
  letter-spacing: -.04em;
  margin: 0 0 24px;
  color: var(--dbp-txt);
  line-height: 1;
}

// Stats cards
.dbp-stats {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.dbp-stat {
  display: flex;
  align-items: center;
  gap: 11px;
  padding: 11px 15px;
  border-radius: 11px;
  border: 1px solid var(--dbp-border);
  background: var(--dbp-surface);
  width: fit-content;
  transition: border-color .16s, background .16s;
  box-shadow: 0 1px 3px rgba(0,0,0,0.06);

  &:hover {
    background: var(--dbp-surface2);
    border-color: rgba(0,0,0,0.15);
  }
}

.dbp-stat__icon {
  width: 38px;
  height: 38px;
  min-width: 38px;
  min-height: 38px;
  border-radius: 9px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;

  &--emp  { background: rgba(153,27,27,.1);   color: #991b1b; }
  &--eq   { background: rgba(29,78,216,.1);   color: #1d4ed8; }
  &--aloj { background: rgba(4,120,87,.1);    color: #047857; }
  &--col  { background: rgba(180,83,9,.1);    color: #b45309; }
}

.dbp-stat__body {
  display: flex;
  flex-direction: column;
  gap: 1px;
}

.dbp-stat__n {
  font-family: 'Syne', sans-serif;
  font-size: 22px;
  font-weight: 800;
  color: var(--dbp-txt);
  line-height: 1;
  letter-spacing: -.02em;
}

.dbp-stat__label {
  font-size: 10px;
  color: var(--dbp-muted);
  font-weight: 500;
  letter-spacing: .05em;
  text-transform: uppercase;
}

.dbp-header__right {
  display: flex;
  align-items: center;
  gap: 8px;
  padding-top: 4px;
  flex-shrink: 0;
}

.dbp-hbtn {
  font-family: 'Outfit', sans-serif;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12.5px;
  font-weight: 600;
  letter-spacing: .01em;
  border: 1px solid var(--dbp-border);
  border-radius: 9px;
  padding: 8px 14px;
  cursor: pointer;
  transition: all .18s ease;
  background: var(--dbp-surface);
  color: var(--dbp-txt);

  &:hover { background: var(--dbp-surface2); border-color: var(--dbp-border2); }

  &--ghost {
    padding: 8px;
    color: var(--dbp-muted);
    &:hover { color: var(--dbp-txt); background: var(--dbp-surface2); }
    .spin { animation: spin .7s linear infinite; }
  }

  &--export {
    color: #1d4ed8;
    border-color: rgba(29,78,216,.22);
    background: rgba(29,78,216,.06);
    &:hover { background: rgba(29,78,216,.12); border-color: rgba(29,78,216,.36); }
  }

  &--import {
    color: #047857;
    border-color: rgba(4,120,87,.22);
    background: rgba(4,120,87,.06);
    &:hover { background: rgba(4,120,87,.12); border-color: rgba(4,120,87,.36); }
  }
}

@keyframes spin { to { transform: rotate(360deg); } }

// ── Tabs ──────────────────────────────────────────────────────────────────────
.dbp-tabs-wrap {
  padding: 0 52px;
  background: var(--dbp-bg1);
  @media (max-width: 640px) { padding: 0 24px; }
}

.dbp-tabs {
  display: flex;
  gap: 0;
  border-bottom: 1px solid var(--dbp-border);
}

.dbp-tab {
  font-family: 'Outfit', sans-serif;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 16px 22px 14px;
  font-size: 13px;
  font-weight: 600;
  letter-spacing: .01em;
  color: var(--dbp-muted);
  background: transparent;
  border: none;
  border-bottom: 2px solid transparent;
  cursor: pointer;
  transition: all .16s ease;
  position: relative;
  bottom: -1px;

  &:hover {
    color: var(--dbp-txt);
    background: var(--dbp-hover);
  }

  &.--active {
    color: var(--dbp-txt);
    border-bottom-color: var(--dbp-accent);
  }
}

.dbp-tab__ct {
  font-family: 'JetBrains Mono', monospace;
  font-size: 10px;
  padding: 2px 7px;
  border-radius: 20px;
  background: rgba(0,0,0,0.06);
  border: 1px solid var(--dbp-border);
  color: var(--dbp-muted);
  transition: all .16s;
  min-width: 24px;
  text-align: center;

  .dbp-tab.--active & {
    background: rgba(153,27,27,.12);
    border-color: rgba(153,27,27,.3);
    color: #991b1b;
  }
}

// ── Body ──────────────────────────────────────────────────────────────────────
.dbp-body {
  background: var(--dbp-bg);
  padding: 30px 52px 60px;
  @media (max-width: 640px) { padding: 20px 24px 40px; }
}

// ── Toolbar ───────────────────────────────────────────────────────────────────
.dbp-toolbar-top {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 12px;

  .dbp-search-shell { flex: 1; }
}

.dbp-toolbar {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 14px;
}

.dbp-sync {
  display: flex;
  align-items: center;
  gap: 14px;
  margin-bottom: 14px;
  padding: 14px 16px;
  border: 1px solid var(--dbp-border);
  border-radius: var(--dbp-radius);
  background: var(--dbp-surface);
  color: var(--dbp-txt);

  > .q-icon { color: #3DDC97; flex-shrink: 0; }
}

.dbp-sync__txt {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;

  strong { font-size: 13px; font-weight: 700; }
  span { font-size: 12px; color: var(--dbp-muted); line-height: 1.4; }
  em { font-style: normal; color: var(--dbp-txt); font-weight: 600; }
}

.dbp-search-shell {
  flex: 1;
  min-width: 200px;
  display: flex;
  align-items: center;
  height: 42px;
  border: 1px solid var(--dbp-border);
  border-radius: var(--dbp-radius);
  background: var(--dbp-surface);
  padding: 0 12px;
  transition: border-color .16s, background .16s;
  box-shadow: 0 1px 3px rgba(0,0,0,0.05);

  &:focus-within {
    border-color: rgba(153,27,27,.4);
    background: var(--dbp-surface);
    box-shadow: 0 0 0 3px rgba(153,27,27,.08);
  }
}

.dbp-search-icon { color: var(--dbp-muted); flex-shrink: 0; }

.dbp-search {
  flex: 1;
  background: transparent;
  border: none;
  outline: none;
  color: var(--dbp-txt);
  font-family: 'Outfit', sans-serif;
  font-size: 13.5px;
  font-weight: 500;
  padding: 0 8px;
  height: 100%;
  &::placeholder { color: var(--dbp-muted); }
}

.dbp-search-x {
  background: none;
  border: none;
  cursor: pointer;
  color: var(--dbp-muted);
  padding: 4px;
  border-radius: 4px;
  line-height: 1;
  display: flex;
  align-items: center;
  &:hover { color: var(--dbp-txt); background: var(--dbp-hover); }
}

.dbp-pills {
  display: flex;
  gap: 4px;
  flex-wrap: wrap;
}

.dbp-pill {
  font-family: 'Outfit', sans-serif;
  font-size: 11.5px;
  font-weight: 700;
  letter-spacing: .03em;
  padding: 5px 12px;
  border-radius: 20px;
  border: 1px solid var(--dbp-border);
  background: var(--dbp-surface);
  color: var(--dbp-muted);
  cursor: pointer;
  transition: all .14s;
  box-shadow: 0 1px 2px rgba(0,0,0,0.05);

  &:hover { color: var(--dbp-txt); border-color: rgba(0,0,0,0.18); background: var(--dbp-surface2); }

  &.--active {
    color: var(--dbp-txt);
    background: var(--dbp-surface2);
    border-color: rgba(0,0,0,0.14);
    box-shadow: inset 0 1px 2px rgba(0,0,0,0.06);
  }

  &.--active.--goman    { color: var(--c-goman); border-color: rgba(180,83,9,.35);   background: rgba(180,83,9,.08);   }
  &.--active.--gstc     { color: var(--c-gstc);  border-color: rgba(29,78,216,.35);  background: rgba(29,78,216,.08);  }
  &.--active.--gere     { color: var(--c-gere);  border-color: rgba(4,120,87,.35);   background: rgba(4,120,87,.08);   }
  &.--active.--sesmt    { color: var(--c-sesmt); border-color: rgba(124,58,237,.35); background: rgba(124,58,237,.08); }
  &.--active.--adm      { color: var(--c-adm);   border-color: rgba(190,18,60,.35);  background: rgba(190,18,60,.08);  }
  &.--active.--logistica{ color: var(--c-log);   border-color: rgba(14,116,144,.35); background: rgba(14,116,144,.08); }
  &.--active.--oficina  { color: var(--c-ofic);  border-color: rgba(100,116,139,.35);background: rgba(100,116,139,.08);}
  &.--active.--spot     { color: var(--c-spot);  border-color: rgba(162,28,175,.35); background: rgba(162,28,175,.08); }
}

.dbp-add-btn {
  font-family: 'Outfit', sans-serif;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  font-weight: 700;
  letter-spacing: .02em;
  padding: 10px 18px;
  border-radius: var(--dbp-radius);
  background: linear-gradient(135deg, #dc2626 0%, #991b1b 100%);
  color: #fff;
  border: none;
  cursor: pointer;
  transition: opacity .15s, transform .12s, box-shadow .15s;
  white-space: nowrap;
  box-shadow: 0 2px 12px rgba(var(--dbp-accent-rgb),.28);

  &:hover {
    opacity: .92;
    transform: translateY(-1px);
    box-shadow: 0 4px 18px rgba(var(--dbp-accent-rgb),.4);
  }
  &:active { transform: translateY(0); box-shadow: 0 1px 6px rgba(var(--dbp-accent-rgb),.2); }
}

.dbp-add-btn--sec {
  background: transparent;
  color: inherit;
  border: 1px solid rgba(128, 128, 128, .45);
  box-shadow: none;
  &:hover { background: rgba(128, 128, 128, .14); box-shadow: none; }
  &:disabled { opacity: .45; cursor: not-allowed; transform: none; }
}

// ── Count + Collapse ──────────────────────────────────────────────────────────
.dbp-collapse-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  background: none;
  border: none;
  cursor: pointer;
  padding: 6px 0 10px;
  gap: 8px;
  border-radius: 6px;
  transition: opacity .14s;
  &:hover { opacity: .75; }
}

.dbp-count {
  font-family: 'JetBrains Mono', monospace;
  font-size: 10.5px;
  color: var(--dbp-muted);
  letter-spacing: .04em;
  margin: 0;
}

.dbp-chevron {
  color: var(--dbp-muted);
  transition: transform .22s cubic-bezier(.4,0,.2,1);
  flex-shrink: 0;
  &.--open { transform: rotate(180deg); }
}

// ── Records ───────────────────────────────────────────────────────────────────
.dbp-records {
  border: 1px solid var(--dbp-border);
  border-radius: var(--dbp-radius);
  overflow: hidden;
  background: var(--dbp-surface);
  box-shadow: 0 1px 4px rgba(0,0,0,0.07);
}

.dbp-record {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 12px 16px 12px 20px;
  border-bottom: 1px solid var(--dbp-border2);
  transition: background .12s;
  position: relative;

  // Left accent bar by gerência
  &::before {
    content: '';
    position: absolute;
    left: 0;
    top: 10px;
    bottom: 10px;
    width: 3px;
    border-radius: 0 3px 3px 0;
    background: transparent;
    transition: background .18s;
  }

  &:last-child { border-bottom: none; }

  &:hover {
    background: var(--dbp-hover);
    .dbp-record__acts { opacity: 1; }
  }

  // Accent per gerência (on any record with a matching avatar)
  &:has(.dbp-record__av[data-g="GOMAN"])::before { background: rgba(245,158,11,.5); }
  &:has(.dbp-record__av[data-g="GSTC"])::before  { background: rgba(59,130,246,.5); }
  &:has(.dbp-record__av[data-g="GERE"])::before  { background: rgba(16,185,129,.5); }
  &:has(.dbp-record__av[data-g="SESMT"])::before { background: rgba(167,139,250,.5); }
  &:has(.dbp-record__av[data-g="ADM"])::before      { background: rgba(251,113,133,.5); }
  &:has(.dbp-record__av[data-g="LOGISTICA"])::before{ background: rgba(34,211,238,.5); }
  &:has(.dbp-record__av[data-g="OFICINA"])::before  { background: rgba(163,163,163,.4); }
  &:has(.dbp-record__av[data-g="SPOT"])::before     { background: rgba(232,121,249,.5); }
}

.dbp-record__av {
  width: 36px;
  height: 36px;
  min-width: 36px;
  min-height: 36px;
  border-radius: 9px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: 'Syne', sans-serif;
  font-size: 14px;
  font-weight: 800;
  flex-shrink: 0;
  letter-spacing: -.01em;
  border: 1px solid transparent;

  &[data-g="GOMAN"]    { background: rgba(180,83,9,.1);    color: var(--c-goman); border-color: rgba(180,83,9,.2);    }
  &[data-g="GSTC"]     { background: rgba(29,78,216,.1);   color: var(--c-gstc);  border-color: rgba(29,78,216,.2);   }
  &[data-g="GERE"]     { background: rgba(4,120,87,.1);    color: var(--c-gere);  border-color: rgba(4,120,87,.2);    }
  &[data-g="SESMT"]    { background: rgba(124,58,237,.1);  color: var(--c-sesmt); border-color: rgba(124,58,237,.2);  }
  &[data-g="ADM"]      { background: rgba(190,18,60,.1);   color: var(--c-adm);   border-color: rgba(190,18,60,.2);   }
  &[data-g="LOGISTICA"]{ background: rgba(14,116,144,.1);  color: var(--c-log);   border-color: rgba(14,116,144,.2);  }
  &[data-g="OFICINA"]  { background: rgba(100,116,139,.1); color: var(--c-ofic);  border-color: rgba(100,116,139,.2); }
  &[data-g="SPOT"]     { background: rgba(162,28,175,.1);  color: var(--c-spot);  border-color: rgba(162,28,175,.2);  }

  &--bus {
    font-size: 0;
    i { font-size: 16px !important; }
  }
}

.dbp-record__main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 3px;
}
.dbp-record__name {
  font-family: 'Outfit', sans-serif;
  font-size: 13.5px;
  font-weight: 600;
  color: var(--dbp-txt);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.dbp-record__sub {
  font-family: 'Outfit', sans-serif;
  font-size: 12px;
  color: var(--dbp-muted);
  display: flex;
  align-items: center;
  gap: 5px;
  flex-wrap: nowrap;
  overflow: hidden;
}
.dbp-mat {
  font-family: 'JetBrains Mono', monospace;
  font-size: 11px;
  font-weight: 500;
  color: var(--dbp-muted);
  background: rgba(0,0,0,0.05);
  padding: 1px 5px;
  border-radius: 4px;
  border: 1px solid var(--dbp-border);
  flex-shrink: 0;
}
.dbp-record__dot {
  opacity: .3;
  flex-shrink: 0;
}

.dbp-record__chips {
  display: flex;
  gap: 5px;
  flex-shrink: 0;
  flex-wrap: nowrap;
}

.dbp-chip {
  font-family: 'Outfit', sans-serif;
  font-size: 10px;
  font-weight: 700;
  letter-spacing: .05em;
  padding: 2px 8px;
  border-radius: 5px;
  border: 1px solid transparent;

  &[data-g="GOMAN"]    { color: var(--c-goman); background: rgba(180,83,9,.1);    border-color: rgba(180,83,9,.25);    }
  &[data-g="GSTC"]     { color: var(--c-gstc);  background: rgba(29,78,216,.1);   border-color: rgba(29,78,216,.25);   }
  &[data-g="GERE"]     { color: var(--c-gere);  background: rgba(4,120,87,.1);    border-color: rgba(4,120,87,.25);    }
  &[data-g="SESMT"]    { color: var(--c-sesmt); background: rgba(124,58,237,.1);  border-color: rgba(124,58,237,.25);  }
  &[data-g="ADM"]      { color: var(--c-adm);   background: rgba(190,18,60,.1);   border-color: rgba(190,18,60,.25);   }
  &[data-g="LOGISTICA"]{ color: var(--c-log);   background: rgba(14,116,144,.1);  border-color: rgba(14,116,144,.25);  }
  &[data-g="OFICINA"]  { color: var(--c-ofic);  background: rgba(100,116,139,.1); border-color: rgba(100,116,139,.25); }
  &[data-g="SPOT"]     { color: var(--c-spot);  background: rgba(162,28,175,.1);  border-color: rgba(162,28,175,.25);  }

  &--base {
    color: var(--dbp-muted);
    background: rgba(0,0,0,0.05);
    border-color: var(--dbp-border);
  }
  &--off {
    color: #b91c1c;
    background: rgba(185,28,28,.08);
    border-color: rgba(185,28,28,.2);
  }
  &--prefixo {
    color: #047857;
    background: rgba(4,120,87,.1);
    border-color: rgba(4,120,87,.2);
    font-family: 'JetBrains Mono', monospace;
  }
  &--loc {
    color: var(--dbp-muted);
    background: rgba(0,0,0,0.04);
    border-color: var(--dbp-border2);
  }
  &--ct {
    color: var(--dbp-muted);
    background: transparent;
    border-color: var(--dbp-border2);
    font-family: 'JetBrains Mono', monospace;
    font-size: 9px;
  }
}

.dbp-record__addr {
  font-size: 10.5px;
  color: var(--dbp-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.dbp-record__av--home {
  background: rgba(4,120,87,.1);
  color: var(--c-gere);
  font-size: 0;
  i { font-size: 16px !important; }
}

.dbp-record__av--geral {
  font-size: 0;
  i { font-size: 16px !important; }

  &[data-base="BCB"] { background: rgba(29,78,216,.1);   color: var(--c-gstc); }
  &[data-base="BDC"] { background: rgba(4,120,87,.1);    color: var(--c-gere); }
  &[data-base="ITM"] { background: rgba(101,163,13,.1);  color: #4d7c0f; }
  &[data-base="PDS"] { background: rgba(194,65,12,.1);   color: #c2410c; }
  &[data-base="PDT"] { background: rgba(124,58,237,.1);  color: var(--c-sesmt); }
  &[data-base="STI"] { background: rgba(190,18,60,.1);   color: var(--c-adm); }
  &[data-base="ADM"] { background: rgba(0,0,0,0.06);     color: var(--dbp-muted); }
}

.dbp-chip--rateio {
  background: rgba(99,102,241,.1);
  color: #4338ca;
  border-color: rgba(99,102,241,.25);
  font-family: 'JetBrains Mono', monospace;
  letter-spacing: .04em;
}

.dbp-chip--base-colored {
  font-size: 10px;
  font-weight: 700;
  letter-spacing: .06em;
  padding: 2px 7px;
  border-radius: 4px;
  border: 1px solid transparent;

  &[data-base="BCB"] { color: var(--c-gstc); background: rgba(29,78,216,.1);   border-color: rgba(29,78,216,.25);   }
  &[data-base="BDC"] { color: var(--c-gere); background: rgba(4,120,87,.1);    border-color: rgba(4,120,87,.25);    }
  &[data-base="ITM"] { color: #4d7c0f;       background: rgba(101,163,13,.1);  border-color: rgba(101,163,13,.25);  }
  &[data-base="PDS"] { color: #c2410c;       background: rgba(194,65,12,.1);   border-color: rgba(194,65,12,.25);   }
  &[data-base="PDT"] { color: var(--c-sesmt);background: rgba(124,58,237,.1);  border-color: rgba(124,58,237,.25);  }
  &[data-base="STI"] { color: var(--c-adm);  background: rgba(190,18,60,.1);   border-color: rgba(190,18,60,.25);   }
  &[data-base="ADM"] { color: var(--dbp-muted); background: rgba(0,0,0,.05);   border-color: var(--dbp-border); }
}

.dbp-record__acts {
  display: flex;
  gap: 2px;
  opacity: 0;
  transition: opacity .14s;
  flex-shrink: 0;

  @media (hover: none) { opacity: 1; }
}

.dbp-act {
  width: 28px;
  height: 28px;
  border-radius: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
  border: none;
  background: transparent;
  color: var(--dbp-muted);
  cursor: pointer;
  transition: all .14s;

  &:hover {
    background: var(--dbp-hover2);
    color: var(--dbp-txt);
  }
  &--del:hover {
    background: rgba(185,28,28,.1);
    color: #991b1b;
  }
}

// ── Empty ─────────────────────────────────────────────────────────────────────
.dbp-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 56px 20px;
  color: var(--dbp-muted);
  i { opacity: .4; }
  p { font-size: 13px; margin: 0; }
  .dbp-hbtn { margin-top: 6px; }
}

// ── Record entrance animation ─────────────────────────────────────────────────
.rec-enter-active {
  transition: opacity .22s ease, transform .22s ease;
}
.rec-enter-from {
  opacity: 0;
  transform: translateY(6px);
}

// ── Dialog ────────────────────────────────────────────────────────────────────
// O q-dialog vai para o <body>, fora de .dbp-page: sem isto as variáveis (borda, texto, cores das gerências) ficariam indefinidas.
.dbp-dlg {
  --dbp-surface:    #ffffff;
  --dbp-border:     rgba(0,0,0,0.09);
  --dbp-border2:    rgba(0,0,0,0.055);
  --dbp-txt:        #1c1917;
  --dbp-muted:      rgba(28,25,23,0.48);
  --dbp-accent-rgb: 153,27,27;
  --dbp-hover:      rgba(0,0,0,0.05);
  --c-goman:  #b45309;
  --c-gstc:   #1d4ed8;
  --c-gere:   #047857;
  --c-sesmt:  #7c3aed;
  --c-adm:    #be123c;
  --c-log:    #0e7490;
  --c-ofic:   #64748b;
  --c-spot:   #a21caf;
  color: var(--dbp-txt);

  min-width: 390px;
  max-width: 460px;
  border-radius: 16px !important;
  overflow: hidden;
  border: 1px solid var(--dbp-border) !important;
}

.dbp-dlg__bar {
  height: 3px;
  &[data-g="GOMAN"]    { background: linear-gradient(90deg, var(--c-goman), transparent); }
  &[data-g="GSTC"]     { background: linear-gradient(90deg, var(--c-gstc), transparent); }
  &[data-g="GERE"]     { background: linear-gradient(90deg, var(--c-gere), transparent); }
  &[data-g="SESMT"]    { background: linear-gradient(90deg, var(--c-sesmt), transparent); }
  &[data-g="ADM"]      { background: linear-gradient(90deg, var(--c-adm), transparent); }
  &[data-g="LOGISTICA"]{ background: linear-gradient(90deg, var(--c-log), transparent); }
  &[data-g="OFICINA"]  { background: linear-gradient(90deg, var(--c-ofic), transparent); }
  &[data-g="SPOT"]     { background: linear-gradient(90deg, var(--c-spot), transparent); }
}

.dbp-dlg__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  padding: 22px 22px 14px;
  border-bottom: 1px solid var(--dbp-border);
}

.dbp-dlg__title {
  font-family: 'Syne', sans-serif;
  font-size: 17px;
  font-weight: 700;
  margin: 0 0 4px;
  letter-spacing: -.02em;
}

.dbp-dlg__sub {
  font-family: 'JetBrains Mono', monospace;
  font-size: 11px;
  color: var(--dbp-muted);
  margin: 0;
}

.dbp-dlg__x {
  background: none;
  border: none;
  cursor: pointer;
  color: var(--dbp-muted);
  padding: 5px;
  border-radius: 7px;
  line-height: 1;
  margin-top: -3px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all .14s;
  &:hover { background: rgba(0,0,0,.06); color: var(--dbp-txt); }
}

.dbp-dlg__body {
  padding: 18px 22px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.dbp-dlg__foot {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  padding: 14px 22px 20px;
  border-top: 1px solid var(--dbp-border);
}

.dbp-dlg__cancel {
  font-family: 'Outfit', sans-serif;
  font-size: 13px;
  font-weight: 600;
  padding: 9px 18px;
  border-radius: 9px;
  border: 1px solid var(--dbp-border);
  background: transparent;
  color: var(--dbp-muted);
  cursor: pointer;
  transition: all .14s;
  &:hover { background: var(--dbp-hover); color: var(--dbp-txt); }
}

.dbp-dlg__save {
  font-family: 'Outfit', sans-serif;
  font-size: 13px;
  font-weight: 700;
  padding: 9px 22px;
  border-radius: 9px;
  border: none;
  background: linear-gradient(135deg, #dc2626 0%, #991b1b 100%);
  color: #fff;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  transition: opacity .14s, transform .12s, box-shadow .15s;
  box-shadow: 0 2px 10px rgba(var(--dbp-accent-rgb),.24);

  &:hover:not(:disabled) {
    opacity: .9;
    transform: translateY(-1px);
    box-shadow: 0 4px 14px rgba(var(--dbp-accent-rgb),.36);
  }
  &:disabled { opacity: .45; cursor: not-allowed; }
}

// ── Celular ───────────────────────────────────────────────────────────────────
@media (max-width: 640px) {
  .dbp-page { min-height: 100dvh; }

  .dbp-header { padding: 20px 16px 16px; gap: 14px; }
  .dbp-header__left { width: 100%; }
  .dbp-eyebrow { margin-bottom: 6px; }
  .dbp-title { font-size: 28px; margin-bottom: 14px; }
  .dbp-stats { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; width: 100%; }
  .dbp-stat { width: auto; padding: 9px 11px; gap: 9px; min-width: 0; }
  .dbp-stat__icon { width: 34px; height: 34px; min-width: 34px; min-height: 34px; }
  .dbp-stat__n { font-size: 19px; }
  .dbp-stat__label { font-size: 9.5px; }
  .dbp-header__right { width: 100%; padding-top: 0; }
  .dbp-header__right .dbp-hbtn { flex: 1; justify-content: center; min-height: 42px; }
  .dbp-header__right .dbp-hbtn--ghost { flex: 0 0 44px; }

  // abas: uma linha que rola para o lado, sem estourar a largura da tela
  .dbp-tabs-wrap { padding: 0; }
  .dbp-tabs {
    overflow-x: auto;
    -webkit-overflow-scrolling: touch;
    scrollbar-width: none;
    scroll-snap-type: x proximity;
    &::-webkit-scrollbar { display: none; }
  }
  .dbp-tab { flex: 0 0 auto; min-height: 48px; padding: 14px 16px 12px; white-space: nowrap; scroll-snap-align: start; }

  .dbp-body { padding: 14px 14px calc(32px + env(safe-area-inset-bottom)); }

  // busca, botões e filtros
  .dbp-toolbar-top { gap: 8px; }
  .dbp-toolbar { gap: 8px; margin-bottom: 10px; }
  .dbp-search-shell { min-width: 0; flex: 1 1 100%; }
  .dbp-toolbar-top .dbp-search-shell { flex: 1 1 0; }
  .dbp-search { font-size: 16px; } // 16px: abaixo disso o iPhone dá zoom ao tocar no campo
  .dbp-add-btn { min-height: 42px; padding: 0 14px; }
  .dbp-toolbar .dbp-add-btn { flex: 1 1 auto; justify-content: center; }
  .dbp-pills {
    flex: 1 1 100%;
    flex-wrap: nowrap;
    overflow-x: auto;
    -webkit-overflow-scrolling: touch;
    scrollbar-width: none;
    margin: 0 -14px;
    padding: 2px 14px 6px;
    &::-webkit-scrollbar { display: none; }
  }
  .dbp-pill { flex: 0 0 auto; min-height: 36px; padding: 6px 14px; }

  .dbp-sync { flex-wrap: wrap; gap: 10px; }
  .dbp-sync .dbp-hbtn { width: 100%; justify-content: center; min-height: 42px; }

  // registros: o nome pode quebrar, os chips descem para uma segunda linha e as ações ficam à mão
  .dbp-record { flex-wrap: wrap; align-items: flex-start; gap: 8px 10px; padding: 12px 8px 12px 14px; }
  .dbp-record__av { order: 0; }
  .dbp-record__main { order: 1; }
  .dbp-record__acts { order: 2; opacity: 1; }
  .dbp-record__chips { order: 3; flex: 1 1 100%; flex-wrap: wrap; padding-left: 46px; }
  .dbp-record__name { white-space: normal; overflow: visible; text-overflow: clip; overflow-wrap: anywhere; }
  .dbp-record__sub { flex-wrap: wrap; row-gap: 2px; }
  .dbp-record__addr { white-space: normal; overflow: visible; }
  .dbp-act { width: 40px; height: 40px; }
  .dbp-collapse-row { min-height: 40px; }
  .dbp-empty { padding: 40px 16px; }
}

// diálogos: tela cheia no celular, campos em coluna e botões grandes no rodapé
@media (max-width: 599px) {
  .dbp-dlg {
    min-width: 0;
    max-width: none;
    width: 100%;
    border-radius: 0 !important;
    border: none !important;
    display: flex;
    flex-direction: column;
  }
  .dbp-dlg__head { padding: 16px 16px 12px; }
  .dbp-dlg__body {
    flex: 1;
    overflow-y: auto;
    -webkit-overflow-scrolling: touch;
    padding: 16px;
    // pares de campos lado a lado viram uma coluna (a grade desliga as margens do q-gutter)
    .row { display: grid; grid-template-columns: 1fr; gap: 12px; margin: 0; }
    .row > * { margin: 0 !important; padding: 0 !important; min-width: 0; }
  }
  .dbp-dlg__foot { padding: 12px 16px calc(12px + env(safe-area-inset-bottom)); }
  .dbp-dlg__cancel, .dbp-dlg__save { flex: 1; justify-content: center; min-height: 46px; }
}

</style>

<style lang="scss">
// Tema escuro da página (bloco sem escopo: `body.body--dark` é de fora do componente; o Quasar liga a classe no <body>).
// ── Dark mode override ────────────────────────────────────────────────────────
// Quasar adiciona .body--dark ao body quando dark mode está ativo.
// Vue scoped compila para: .body--dark .dbp-page[data-v-xxx] — funciona corretamente.
body.body--dark .dbp-page,
body.body--dark .dbp-dlg {
  --dbp-bg:         #0b0e18;
  --dbp-bg1:        #10141f;
  --dbp-bg2:        #161b29;
  --dbp-surface:    rgba(255,255,255,.05);
  --dbp-surface2:   rgba(255,255,255,.08);
  --dbp-border:     rgba(255,255,255,.09);
  --dbp-border2:    rgba(255,255,255,.055);
  --dbp-txt:        rgba(255,255,255,.93);
  --dbp-muted:      rgba(255,255,255,.42);
  --dbp-accent:     #dc2626;
  --dbp-accent-rgb: 220,38,38;
  --dbp-hover:      rgba(255,255,255,0.05);
  --dbp-hover2:     rgba(255,255,255,0.09);
  --c-goman:  #F59E0B;
  --c-gstc:   #3B82F6;
  --c-gere:   #10B981;
  --c-sesmt:  #A78BFA;
  --c-adm:    #fb7185;
  --c-log:    #22d3ee;
  --c-ofic:   #94a3b8;
  --c-spot:   #e879f9;
}

// Ícones dos stats — fundos mais vivos no dark
body.body--dark .dbp-stat__icon--emp  { background: rgba(220,38,38,.18);  color: #f87171; }
body.body--dark .dbp-stat__icon--eq   { background: rgba(59,130,246,.18); color: #60a5fa; }
body.body--dark .dbp-stat__icon--aloj { background: rgba(16,185,129,.18); color: #34d399; }
body.body--dark .dbp-stat__icon--col  { background: rgba(245,158,11,.18); color: #fbbf24; }

// Hbtn export/import — cores claras no dark
body.body--dark .dbp-hbtn--export {
  color: #60a5fa;
  border-color: rgba(96,165,250,.22);
  background: rgba(59,130,246,.08);
  &:hover { background: rgba(59,130,246,.16); }
}
body.body--dark .dbp-hbtn--import {
  color: #34d399;
  border-color: rgba(52,211,153,.22);
  background: rgba(16,185,129,.08);
  &:hover { background: rgba(16,185,129,.16); }
}

// Pill ativo — cores saturadas no dark
body.body--dark .dbp-pill.--active.--goman    { color: #F59E0B; background: rgba(245,158,11,.14); border-color: rgba(245,158,11,.35); }
body.body--dark .dbp-pill.--active.--gstc     { color: #3B82F6; background: rgba(59,130,246,.14); border-color: rgba(59,130,246,.35); }
body.body--dark .dbp-pill.--active.--gere     { color: #10B981; background: rgba(16,185,129,.14); border-color: rgba(16,185,129,.35); }
body.body--dark .dbp-pill.--active.--sesmt    { color: #A78BFA; background: rgba(167,139,250,.14);border-color: rgba(167,139,250,.35);}
body.body--dark .dbp-pill.--active.--adm      { color: #fb7185; background: rgba(251,113,133,.14);border-color: rgba(251,113,133,.35);}
body.body--dark .dbp-pill.--active.--logistica{ color: #22d3ee; background: rgba(34,211,238,.14); border-color: rgba(34,211,238,.35); }
body.body--dark .dbp-pill.--active.--oficina  { color: var(--poc-muted); background: rgba(148,163,184,.14);border-color: rgba(148,163,184,.35);}
body.body--dark .dbp-pill.--active.--spot     { color: #e879f9; background: rgba(232,121,249,.14);border-color: rgba(232,121,249,.35);}

// Chip off e prefixo no dark
body.body--dark .dbp-chip--off     { color: #f87171; background: rgba(248,113,113,.1); }
body.body--dark .dbp-chip--prefixo { color: #34d399; background: rgba(52,211,153,.1); }
body.body--dark .dbp-chip--rateio  { color: #818cf8; background: rgba(99,102,241,.14); }

// Itens com fundo/borda escuros fixos (feitos para o tema claro)
body.body--dark .dbp-mat,
body.body--dark .dbp-chip--base,
body.body--dark .dbp-chip--loc { background: rgba(255,255,255,.07); }
body.body--dark .dbp-tab__ct { background: rgba(255,255,255,.08); }
body.body--dark .dbp-tab.--active .dbp-tab__ct { color: #fca5a5; background: rgba(220,38,38,.2); border-color: rgba(220,38,38,.4); }
body.body--dark .dbp-stat:hover { border-color: rgba(255,255,255,.2); }
body.body--dark .dbp-pill:hover { border-color: rgba(255,255,255,.22); }
body.body--dark .dbp-pill.--active { border-color: rgba(255,255,255,.2); }
body.body--dark .dbp-dlg__x:hover { background: rgba(255,255,255,.1); }
body.body--dark .dbp-record__av--geral[data-base="ADM"],
body.body--dark .dbp-chip--base-colored[data-base="ADM"] { background: rgba(255,255,255,.08); }
body.body--dark .dbp-chip--rateio { color: #a5b4fc; }
body.body--dark .dbp-dlg { background: #151a28; }
</style>
