<template>
  <q-page class="matriz-page">
    <q-linear-progress v-if="loading" indeterminate color="negative" style="position:sticky;top:0;z-index:200" />

    <!-- ═══════════════════════════ FILTER BAR ═══════════════════════════ -->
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

        <!-- Row 1: Semana · Mês · Ano · Gerência -->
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
              <button v-for="m in mesesOpts" :key="m"
                :class="['pill', marcado(filters.mes, m) && 'pill--active']"
                :title="marcado(filters.mes, m) ? 'Ctrl+clique para tirar este mês' : 'Ctrl+clique para somar este mês'"
                @click="filters.mes = alternarMinimo(filters.mes, m, $event)">{{ m }}</button>
            </div>
          </div>
          <div class="filter-divider" />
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
            <span class="fgroup__label">Gerência</span>
            <div class="pill-group">
              <button v-for="g in gerenciasOpts" :key="g"
                :class="['pill', marcado(filters.gerencia, g) && 'pill--active']"
                @click="filters.gerencia = alternar(filters.gerencia, g)">{{ g }}</button>
            </div>
          </div>
        </div>

        <!-- Row 2: Base · Gerente -->
        <div class="filter-row">
          <div class="fgroup">
            <span class="fgroup__label">Base</span>
            <div class="pill-group">
              <button v-for="b in basesOpts" :key="b"
                :class="['pill', marcado(filters.base, b) && 'pill--active']"
                @click="filters.base = alternar(filters.base, b)">{{ b }}</button>
            </div>
          </div>
          <div class="filter-divider" />
          <div class="fgroup">
            <span class="fgroup__label">Gerente</span>
            <div class="pill-group">
              <button v-for="g in gerentesOpts" :key="g"
                :class="['pill', marcado(filters.gerente, g) && 'pill--active']"
                @click="filters.gerente = alternar(filters.gerente, g)">{{ g }}</button>
            </div>
          </div>
          <div class="fgroup">
            <span class="fgroup__label">Coordenador</span>
            <div class="pill-group">
              <button v-for="g in coordenadoresOpts" :key="g"
                :class="['pill', marcado(filters.coordenador, g) && 'pill--active']"
                @click="filters.coordenador = alternar(filters.coordenador, g)">{{ g }}</button>
            </div>
          </div>
        </div>

      </div>
      </div>
      <transition name="chip-bar">
        <div v-if="hasActiveFilters" class="filter-summary">
          <span class="filter-summary__label">Filtros ativos:</span>
          <span class="filter-chip">{{ filters.ano }}</span>
          <span class="filter-chip">{{ rotulo(filters.mes) }}</span>
          <span v-if="ativo(filters.semana)" class="filter-chip filter-chip--hit" @click="filters.semana = 'Todos'">{{ semanaLabel }}</span>
          <span v-if="filters.gerencia !== 'Todos'" class="filter-chip filter-chip--hit" @click="filters.gerencia = 'Todos'">{{ rotulo(filters.gerencia) }}</span>
          <span v-if="filters.gerente !== 'Todos'" class="filter-chip filter-chip--hit" @click="filters.gerente = 'Todos'">{{ rotulo(filters.gerente) }}</span>
          <span v-if="filters.coordenador !== 'Todos'" class="filter-chip filter-chip--hit" @click="filters.coordenador = 'Todos'">{{ rotulo(filters.coordenador) }}</span>
          <span v-if="filters.base !== 'Todos'" class="filter-chip filter-chip--hit" @click="filters.base = 'Todos'">{{ rotulo(filters.base) }}</span>
          <span v-if="viz.base && viz.base !== filters.base" class="filter-chip filter-chip--hit" @click="viz.base = null">{{ viz.base }}</span>
          <span v-if="viz.observador" class="filter-chip filter-chip--hit" @click="viz.observador = null">{{ viz.observador }}</span>
          <span v-if="viz.equipe" class="filter-chip filter-chip--hit" @click="viz.equipe = null">{{ viz.equipe }}</span>
          <span v-if="viz.cat" class="filter-chip filter-chip--hit" @click="viz.cat = null">{{ viz.cat }}</span>
          <span v-if="viz.status" class="filter-chip filter-chip--hit" @click="viz.status = null">{{ statusChip }}</span>
          <button class="filter-clear" @click="resetSlice">
            <q-icon name="mdi-close-circle" size="14px" />
            Limpar
          </button>
        </div>
      </transition>
    </div>

    <!-- ═══════════════════════════ CONTENT ═══════════════════════════ -->
    <div class="q-pa-md">

      <!-- KPI row -->
      <div class="kpi-sticky">
      <div class="row q-col-gutter-sm q-mb-none">
        <div class="col-6 col-md-3">
          <q-card
            flat bordered class="kpi-card kpi-stat-card kpi-card--click" :class="{ 'kpi-card--on': viz.status === 'pendente' }"
            tabindex="0" role="button" title="Filtrar os não resolvidos (clique de novo para limpar)"
            @click="toggleStatus('pendente')" @keydown.enter.prevent="toggleStatus('pendente')"
          >
            <q-card-section class="q-pa-md kpi-stat-section">
              <div class="kpi-stat-icon-wrap" style="background:rgba(220,38,38,.1)">
                <q-icon name="mdi-clock-alert-outline" size="24px" style="color:#dc2626" />
              </div>
              <div class="kpi-stat-value" style="color:#dc2626">{{ naoResolvidos }}</div>
              <div class="kpi-stat-label">Não Resolvidos</div>
              <div class="kpi-stat-sub">pendentes no período</div>
            </q-card-section>
          </q-card>
        </div>
        <div class="col-6 col-md-3">
          <q-card
            flat bordered class="kpi-card kpi-stat-card kpi-card--click" :class="{ 'kpi-card--on': viz.status === 'resolvido' }"
            tabindex="0" role="button" title="Filtrar os resolvidos (clique de novo para limpar)"
            @click="toggleStatus('resolvido')" @keydown.enter.prevent="toggleStatus('resolvido')"
          >
            <q-card-section class="q-pa-md kpi-stat-section">
              <div class="kpi-stat-icon-wrap" style="background:rgba(22,163,74,.1)">
                <q-icon name="mdi-check-circle-outline" size="24px" style="color:#16a34a" />
              </div>
              <div class="kpi-stat-value" style="color:#16a34a">{{ resolvidos }}</div>
              <div class="kpi-stat-label">Resolvidos</div>
              <div class="kpi-stat-sub">concluídos no período</div>
            </q-card-section>
          </q-card>
        </div>
        <div class="col-12 col-md-6">
          <q-card
            flat bordered class="kpi-card kpi-progress-card kpi-card--click"
            tabindex="0" role="button" title="Mostrar todas as inconformidades (limpa o filtro de status)"
            @click="viz.status = null" @keydown.enter.prevent="viz.status = null"
          >
            <q-card-section class="q-pa-md">
              <div class="kpi-prog-label">Taxa de Resolução</div>
              <div class="kpi-prog-value">{{ taxaResolucao }}%</div>
              <q-linear-progress
                :value="taxaResolucao / 100"
                color="positive" track-color="red-2"
                rounded style="height:10px;border-radius:8px" class="q-mt-sm"
              />
              <div class="kpi-prog-sub">{{ resolvidos }} de {{ totalInc }} inconformidades resolvidas</div>
            </q-card-section>
          </q-card>
        </div>
      </div>
      </div>

      <!-- Table card -->
      <q-card flat bordered class="matriz-card">
        <q-card-section class="q-pa-sm q-pb-xs">
          <div class="row items-center">
            <div class="col">
              <div class="matriz-card-title">Matriz de Responsabilidade</div>
            </div>
            <div class="col-auto row items-center no-wrap q-gutter-sm">
              <q-btn-dropdown
                outline dense no-caps icon="mdi-file-delimited-outline" label="Exportar CSV"
                color="grey-7" :disable="!filteredData.length"
              >
                <q-list dense style="min-width:290px">
                  <q-item-label header>Exporta o que está na tabela agora (filtros e busca aplicados)</q-item-label>
                  <q-item clickable v-close-popup @click="exportarCsv('tabela')">
                    <q-item-section avatar style="min-width:32px"><q-icon name="mdi-table" size="18px" /></q-item-section>
                    <q-item-section>
                      Tabela
                      <q-item-label caption>{{ filteredData.length }} checklist{{ filteredData.length !== 1 ? 's' : '' }}, uma linha por checklist</q-item-label>
                    </q-item-section>
                  </q-item>
                  <q-item clickable v-close-popup @click="exportarCsv('detalhado')">
                    <q-item-section avatar style="min-width:32px"><q-icon name="mdi-table-large" size="18px" /></q-item-section>
                    <q-item-section>
                      Detalhado
                      <q-item-label caption>{{ totalNcFiltradas }} não conformidade{{ totalNcFiltradas !== 1 ? 's' : '' }}, uma linha por não conformidade</q-item-label>
                    </q-item-section>
                  </q-item>
                </q-list>
              </q-btn-dropdown>
              <q-input v-model="search" dense outlined placeholder="Buscar..."
                class="search-input" style="min-width:220px">
                <template #prepend>
                  <q-icon name="mdi-magnify" size="18px" color="grey-6" />
                </template>
              </q-input>
            </div>
          </div>
        </q-card-section>
        <q-card-section class="q-pa-sm q-pt-xs">
          <div class="matriz-table-wrap">
            <table class="matriz-table">
              <thead>
                <tr>
                  <th class="col-toggle"></th>
                  <th class="col-data" title="Data da foto do checklist; sem foto registrada, a do envio">Data da foto</th>
                  <th class="col-base">Base</th>
                  <th class="col-obs">Observador</th>
                  <th class="col-coord">Coordenador</th>
                  <th class="col-equipe">Equipe</th>
                  <th class="col-nc">Não Conformidades</th>
                  <th class="col-status">Status</th>
                </tr>
              </thead>
              <tbody>
                <template v-for="sub in filteredData" :key="sub.submissionId">
                  <!-- Linha principal do checklist -->
                  <tr
                    class="tr-main tr-clickable"
                    :class="{ 'tr-expanded-open': isExpanded(sub.submissionId) }"
                    @click="toggleExpand(sub.submissionId)"
                  >
                    <td class="col-toggle">
                      <q-icon
                        :name="isExpanded(sub.submissionId) ? 'mdi-chevron-up' : 'mdi-chevron-down'"
                        size="18px" color="grey-6"
                      />
                    </td>
                    <td class="col-data td-mono" :title="`Enviado em ${sub.enviadoEm}`">{{ sub.data }}</td>
                    <td class="col-base" @click.stop="toggleBase(sub.base)">
                      <span class="base-badge" :class="{ 'hit--on': marcado(selectedBase, sub.base) }">{{ sub.base }}</span>
                    </td>
                    <td class="col-obs" @click.stop="toggleObs(sub.observador)">
                      <span :class="{ 'hit-text--on': viz.observador === sub.observador }">{{ sub.observador }}</span>
                    </td>
                    <td class="col-coord" :class="{ 'td-click': sub.coordenador }" @click.stop="toggleCoord(sub.coordenador, $event)">
                      <span v-if="sub.coordenador" :class="{ 'hit-text--on': marcado(filters.coordenador, sub.coordenador) }">{{ sub.coordenador }}</span>
                      <span v-else class="td-vazio">—</span>
                    </td>
                    <td class="col-equipe td-mono" @click.stop="toggleEquipe(sub.equipe)">
                      <span :class="{ 'hit-text--on': viz.equipe === sub.equipe }">{{ sub.equipe }}</span>
                    </td>
                    <td class="col-nc">
                      <span class="nc-count-badge">{{ sub.totalNc }}</span>
                    </td>
                    <td class="col-status" @click.stop="toggleStatus(sub.naoResolvidos > 0 ? 'pendente' : 'resolvido')">
                      <span v-if="sub.naoResolvidos > 0" class="res-badge res-nao" :class="{ 'hit--on': viz.status === 'pendente' }">
                        {{ sub.naoResolvidos }} pendente{{ sub.naoResolvidos !== 1 ? 's' : '' }}
                      </span>
                      <span v-else class="res-badge res-sim" :class="{ 'hit--on': viz.status === 'resolvido' }">Resolvido</span>
                    </td>
                  </tr>

                  <!-- NCs expandidas -->
                  <tr v-if="isExpanded(sub.submissionId)" class="tr-nc-container">
                    <td colspan="8" class="td-nc-container">
                      <div class="nc-list">
                        <div
                          v-for="(nc, i) in sub.ncs"
                          :key="i"
                          class="nc-item"
                          :class="{
                            'nc-item--resolved':  nc.resolucao?.status === 'aprovado',
                            'nc-item--analise':   nc.resolucao?.status === 'pendente',
                            'nc-item--reprovado': nc.resolucao?.status === 'reprovado',
                            'nc-item--dim': viz.cat && viz.cat !== nc.categoria,
                          }"
                          @click.stop="abrirDetalhe(sub, nc)"
                        >
                          <span class="nc-item__num">{{ i + 1 }}</span>
                          <span class="cat-badge" :class="[catClass(nc.categoria), { 'hit--on': viz.cat === nc.categoria }]" @click.stop="toggleCat(nc.categoria)">{{ nc.categoria }}</span>
                          <div class="nc-item__text">
                            <div class="nc-item__pergunta">{{ nc.pergunta }}</div>
                            <div v-if="nc.responsavel" class="nc-item__resp">
                              <q-icon name="mdi-account-hard-hat" size="12px" />
                              {{ nc.responsavel }}
                            </div>
                            <div v-if="nc.observacao && nc.observacao !== nc.pergunta" class="nc-item__obs">
                              <q-icon name="mdi-comment-text-outline" size="12px" />
                              {{ nc.observacao }}
                            </div>
                          </div>
                          <div class="nc-item__actions">
                            <span v-if="nc.fotoUrl" class="ev-badge ev-com-foto" title="Tem foto">
                              <q-icon name="mdi-camera" size="14px" />
                            </span>
                            <span v-else class="ev-badge ev-sem-foto" title="Sem foto">
                              <q-icon name="mdi-camera-off" size="14px" />
                            </span>
                            <span class="res-badge" :class="ncStatusClass(nc.resolucao)">
                              {{ ncStatusLabel(nc.resolucao) }}
                            </span>
                          </div>
                        </div>
                      </div>
                    </td>
                  </tr>
                </template>

                <tr v-if="filteredData.length === 0">
                  <td colspan="8" class="td-empty">
                    <template v-if="loading">Carregando…</template>
                    <template v-else-if="submissions.length === 0">
                      Nenhum checklist aprovado no período selecionado.
                    </template>
                    <template v-else-if="allData.length === 0">
                      {{ submissions.length }} checklist{{ submissions.length !== 1 ? 's' : '' }} aprovado{{ submissions.length !== 1 ? 's' : '' }} — nenhum com não conformidades pendentes.
                    </template>
                    <template v-else>
                      Nenhum registro corresponde aos filtros aplicados.
                    </template>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <div class="q-mt-xs q-px-xs row items-center">
            <span class="table-count">{{ filteredData.length }} checklist{{ filteredData.length !== 1 ? 's' : '' }}</span>
          </div>
        </q-card-section>
      </q-card>

      <!-- ═══ HISTÓRICO DE RESOLUÇÕES ═══ -->
      <q-card v-if="historicoResolvidos.length > 0" flat bordered class="matriz-card q-mt-md">
        <q-card-section class="q-pa-sm q-pb-xs">
          <div class="row items-center">
            <q-icon name="mdi-check-circle-outline" size="18px" color="positive" class="q-mr-xs" />
            <div class="matriz-card-title" style="color:#16a34a">Histórico de Resoluções</div>
            <q-badge color="positive" :label="historicoResolvidos.length" class="q-ml-sm" />
          </div>
        </q-card-section>
        <q-card-section class="q-pa-sm q-pt-xs">
          <div class="hist-list">
            <div
              v-for="(item, i) in historicoResolvidos"
              :key="i"
              class="hist-item"
              @click="abrirDetalhe(item.sub, item.nc)"
            >
              <div class="hist-item__foto-wrap">
                <img
                  v-if="item.nc.resolucao?.fotoUrl"
                  :src="item.nc.resolucao.fotoUrl"
                  class="hist-item__foto"
                  alt=""
                />
                <div v-else class="hist-item__foto-placeholder">
                  <q-icon name="mdi-image-off-outline" size="18px" color="grey-4" />
                </div>
              </div>
              <div class="hist-item__body">
                <div class="row items-center q-gutter-xs q-mb-xs">
                  <span class="cat-badge" :class="catClass(item.nc.categoria)">{{ item.nc.categoria }}</span>
                  <span class="base-badge">{{ item.sub.base }}</span>
                  <span class="td-mono" style="font-size:10px;color:var(--poc-muted)">{{ item.sub.equipe }}</span>
                </div>
                <div class="hist-item__desc">{{ item.nc.pergunta }}</div>
                <div v-if="item.nc.observacao && item.nc.observacao !== item.nc.pergunta" class="hist-item__obs">
                  <q-icon name="mdi-comment-text-outline" size="12px" />
                  {{ item.nc.observacao }}
                </div>
                <div class="hist-item__meta">
                  <q-icon name="mdi-check-circle" size="12px" color="positive" class="q-mr-xs" />
                  {{ item.nc.resolucao?.dataResolucao }}
                  <span class="hist-item__por">por {{ item.nc.resolucao?.resolvidoPor }}</span>
                </div>
              </div>
            </div>
          </div>
        </q-card-section>
      </q-card>

    </div>

    <!-- ═══════════════════════════ DETAIL DIALOG ═══════════════════════════ -->
    <q-dialog v-model="dialogOpen" max-width="580px">
      <q-card v-if="detalhe" style="min-width:320px;max-width:580px;width:100%">

        <!-- Header -->
        <q-card-section class="row items-center q-pb-none">
          <div class="col">
            <div class="text-subtitle1 text-weight-bold" style="color:#8B1C2B">Detalhe da Não Conformidade</div>
            <div class="text-caption text-grey-6">Foto: {{ detalhe.sub.data }} · enviado em {{ detalhe.sub.enviadoEm }} · {{ detalhe.sub.base }} · {{ detalhe.sub.equipe }}</div>
          </div>
          <q-btn flat round dense icon="mdi-close" v-close-popup />
        </q-card-section>

        <q-separator class="q-mt-sm" />

        <!-- NC info -->
        <q-card-section class="q-pt-sm q-pb-xs">
          <div class="row items-center q-gutter-xs q-mb-sm">
            <span class="cat-badge" :class="catClass(detalhe.nc.categoria)">{{ detalhe.nc.categoria }}</span>
            <span class="res-badge" :class="ncStatusClass(detalhe.nc.resolucao)">
              {{ ncStatusLabel(detalhe.nc.resolucao) }}
            </span>
          </div>

          <div class="text-caption text-grey-6 text-uppercase q-mb-xs" style="letter-spacing:.5px">Pergunta do checklist</div>
          <div class="text-body2 text-weight-medium q-mb-md" style="color:#334155">{{ detalhe.nc.pergunta }}</div>

          <template v-if="detalhe.nc.observacao">
            <div class="text-caption text-grey-6 text-uppercase q-mb-xs" style="letter-spacing:.5px">Observação do auditor</div>
            <div class="obs-box q-mb-md">{{ detalhe.nc.observacao }}</div>
          </template>

          <div class="text-caption text-grey-6 text-uppercase q-mb-xs" style="letter-spacing:.5px">Observador · Equipe</div>
          <div class="text-body2 q-mb-xs" style="color:#334155">{{ detalhe.sub.observador }} · {{ detalhe.sub.equipe }}</div>
        </q-card-section>

        <!-- Foto de evidência (ocorrência) -->
        <q-card-section v-if="detalhe.nc.fotoUrl" class="q-pt-none q-pb-sm">
          <div class="text-caption text-grey-6 text-uppercase q-mb-xs" style="letter-spacing:.5px">Foto de Evidência (Ocorrência)</div>
          <img :src="detalhe.nc.fotoUrl" class="foto-evidencia" alt="Evidência" />
        </q-card-section>
        <q-card-section v-else class="q-pt-none q-pb-sm">
          <div class="sem-foto">
            <q-icon name="mdi-camera-off" size="28px" color="grey-4" />
            <span class="text-caption text-grey-5 q-ml-sm">Sem foto de evidência</span>
          </div>
        </q-card-section>

        <q-separator />

        <!-- ── ENVIADO PARA ANÁLISE / APROVADO / REPROVADO ── -->
        <template v-if="detalhe.nc.resolucao && !reenvioMode">
          <q-card-section class="q-pb-xs">
            <div class="resolucao-header">
              <q-icon
                :name="detalhe.nc.resolucao.status === 'aprovado' ? 'mdi-check-circle' : detalhe.nc.resolucao.status === 'reprovado' ? 'mdi-close-circle' : 'mdi-clock-outline'"
                :color="detalhe.nc.resolucao.status === 'aprovado' ? 'positive' : detalhe.nc.resolucao.status === 'reprovado' ? 'negative' : 'warning'"
                size="22px"
              />
              <span class="resolucao-titulo" :style="{ color: detalhe.nc.resolucao.status === 'aprovado' ? '#15803d' : detalhe.nc.resolucao.status === 'reprovado' ? '#991b1b' : '#92400e' }">
                {{ detalhe.nc.resolucao.status === 'aprovado' ? 'Resolução Aprovada' : detalhe.nc.resolucao.status === 'reprovado' ? 'Resolução Reprovada' : 'Aguardando Análise' }}
              </span>
            </div>
            <div class="resolucao-meta q-mt-sm">
              <div class="resolucao-meta-item">
                <span class="resolucao-label">Enviado por</span>
                <span class="resolucao-valor">{{ detalhe.nc.resolucao.resolvidoPor }}</span>
              </div>
              <div class="resolucao-meta-item">
                <span class="resolucao-label">Data / Hora</span>
                <span class="resolucao-valor">{{ detalhe.nc.resolucao.dataResolucao }}</span>
              </div>
              <div v-if="detalhe.nc.resolucao.analisadoPor" class="resolucao-meta-item">
                <span class="resolucao-label">Analisado por</span>
                <span class="resolucao-valor">{{ detalhe.nc.resolucao.analisadoPor }}</span>
              </div>
              <div v-if="detalhe.nc.resolucao.comentario" class="resolucao-meta-item" style="flex-direction:column;gap:2px">
                <span class="resolucao-label">Comentário</span>
                <span class="resolucao-valor">{{ detalhe.nc.resolucao.comentario }}</span>
              </div>
            </div>
          </q-card-section>
          <q-card-section v-if="detalhe.nc.resolucao.fotoUrl" class="q-pt-none">
            <div class="text-caption text-grey-6 text-uppercase q-mb-xs" style="letter-spacing:.5px">Foto da Resolução</div>
            <img :src="detalhe.nc.resolucao.fotoUrl" class="foto-evidencia" alt="Foto da resolução" />
          </q-card-section>
          <q-card-actions align="right" class="q-px-md q-pb-md">
            <q-btn flat label="Fechar" color="grey-7" v-close-popup />
            <q-btn
              v-if="detalhe.nc.resolucao.status === 'reprovado'"
              unelevated color="primary"
              icon="mdi-refresh"
              label="Enviar Nova Resolução"
              @click="reenvioMode = true"
            />
          </q-card-actions>
        </template>

        <!-- ── FORM DE RESOLUÇÃO (novo envio ou re-envio após reprovação) ── -->
        <template v-else>
          <!-- Banner de reprovação (visível apenas no re-envio) -->
          <q-card-section v-if="reenvioMode && detalhe.nc.resolucao?.comentario" class="q-pt-none q-pb-sm">
            <div class="reenvio-aviso">
              <q-icon name="mdi-close-circle" color="negative" size="16px" style="flex-shrink:0;margin-top:2px" />
              <div>
                <div class="text-caption text-weight-bold text-negative">Motivo da reprovação anterior</div>
                <div class="text-caption text-grey-7 q-mt-xs">{{ detalhe.nc.resolucao.comentario }}</div>
              </div>
            </div>
          </q-card-section>

          <q-card-section class="q-pb-sm">
            <div class="resolver-header q-mb-md">
              <q-icon name="mdi-wrench-check-outline" color="grey-6" size="20px" />
              <span class="resolver-titulo">{{ reenvioMode ? 'Corrigir e Reenviar' : 'Registrar Resolução' }}</span>
            </div>

            <div class="resolver-email q-mb-sm">
              <q-icon name="mdi-account-circle-outline" size="16px" color="grey-5" class="q-mr-xs" />
              <span>{{ user?.email ?? '—' }}</span>
            </div>
            <q-input
              v-model="resolverForm.obs"
              outlined dense type="textarea" rows="3"
              label="Observação"
              placeholder="Descreva como a NC foi resolvida..."
              class="q-mb-sm"
              :disable="resolverForm.saving"
            />

            <!-- Seleção de foto -->
            <input
              ref="fotoInput"
              type="file"
              accept="image/*"
              style="display:none"
              @change="onFotoChange"
            />
            <div v-if="resolverForm.fotoBase64" class="foto-preview-wrap q-mb-sm">
              <img :src="resolverForm.fotoBase64" class="foto-preview" alt="Preview" />
              <q-btn
                flat round dense
                icon="mdi-close-circle"
                color="grey-6"
                class="foto-preview-remove"
                :disable="resolverForm.saving"
                @click="resolverForm.fotoBase64 = null"
              />
            </div>
            <q-btn
              v-else
              outline color="grey-7"
              icon="mdi-camera-plus-outline"
              :label="reenvioMode ? 'Trocar Foto da Resolução (opcional)' : 'Adicionar Foto da Resolução (opcional)'"
              class="full-width q-mb-xs"
              :disable="resolverForm.saving"
              @click="fotoInput?.click()"
            />

            <div v-if="resolverForm.error" class="text-negative text-caption q-mt-xs q-px-xs">
              <q-icon name="mdi-alert-circle-outline" size="14px" /> {{ resolverForm.error }}
            </div>
          </q-card-section>

          <q-card-actions align="right" class="q-pt-none q-px-md q-pb-md">
            <q-btn
              flat color="grey-7" :disable="resolverForm.saving"
              :label="reenvioMode ? 'Voltar' : 'Fechar'"
              @click="cancelarOuFechar"
            />
            <q-btn
              unelevated color="primary"
              icon="mdi-send"
              label="Mandar para Análise"
              :loading="resolverForm.saving"
              :disable="!user?.email"
              @click="resolverNc"
            />
          </q-card-actions>
        </template>

      </q-card>
    </q-dialog>
  </q-page>
</template>

<script setup lang="ts">
import { valores, juntar, marcado, alternar, alternarMinimo, rotulo, semTodos, casa, igualCI, ativo, type CliqueEv } from "@/lib/multi-filtro";
import { reactive, ref, computed, watch, onMounted } from "vue";
import { persistirFiltros } from "@/lib/filtros-persistentes";
import { baixarCsv } from "@/lib/csv";
import { formatarDataHora as fmtData } from "@/lib/semanas";
import { dataDaFoto } from "@/lib/dashboard";
import { useChecklistData } from "@/composables/useChecklistData";
import {
  fetchResolucoes, inserirResolucao, reabrirResolucao, filterByGerencia, filterByGerente, semanaDaSub,
  type ResolucaoRow, fetchCoordenadorPorEquipe, coordenadorDaEquipe, foldName,
} from "@/lib/dashboard";
import { useAuth } from "@/composables/useAuth";
import { usePapel } from "@/composables/usePapel";
import { supabase } from "@/lib/supabase";

// ─── R2 upload ────────────────────────────────────────────────────────────────
const R2_UPLOAD_URL = (import.meta.env.VITE_R2_UPLOAD_URL as string ?? "").replace(/\/$/, "");
const R2_UPLOAD_TOKEN = import.meta.env.VITE_R2_UPLOAD_TOKEN as string ?? "";
const R2_PUBLIC_BASE = (import.meta.env.VITE_R2_PUBLIC_BASE_URL as string ?? "").replace(/\/$/, "");

async function uploadToR2(key: string, base64: string): Promise<string> {
  const idx = base64.indexOf(",");
  const data = idx >= 0 ? base64.slice(idx + 1) : base64;
  const res = await fetch(`${R2_UPLOAD_URL}/upload`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${R2_UPLOAD_TOKEN}` },
    body: JSON.stringify({ key, contentType: "image/jpeg", data }),
  });
  if (!res.ok) throw new Error(`Upload falhou (${res.status})`);
  const body = (await res.json()) as { key?: string };
  return body.key ?? key;
}

// ─── Filters ──────────────────────────────────────────────────────────────────
const showFilters = ref(false);
const search = ref("");

const semanasOpts = [
  { v: 0, l: "Todos" },
  { v: 1, l: "1ª Semana" },
  { v: 2, l: "2ª Semana" },
  { v: 3, l: "3ª Semana" },
  { v: 4, l: "4ª Semana" },
];
const mesesOpts     = ["jan","fev","mar","abr","mai","jun","jul","ago","set","out","nov","dez"];
const anosOpts      = ["2024","2025","2026"];
const gerenciasOpts = ["Todos","ADM","GERE","GOMAN","GSTC","OFICINA","SESMT","SPOT"];
const basesOpts     = ["Todos","BCB","BDC","ITM","PDS","PDT","STI"];

const MONTH_MAP: Record<string, number> = {
  jan: 1, fev: 2, mar: 3, abr: 4, mai: 5, jun: 6,
  jul: 7, ago: 8, set: 9, out: 10, nov: 11, dez: 12,
};

const filters = reactive({
  semana: "Todos",
  mes: mesesOpts[new Date().getMonth()] ?? "",
  ano: String(new Date().getFullYear()),
  gerencia: "Todos", base: "Todos", gerente: "Todos", coordenador: "Todos",
});
persistirFiltros("matriz", filters);

const viz = reactive({
  base: null as string | null,
  observador: null as string | null,
  equipe: null as string | null,
  cat: null as string | null,
  status: null as "pendente" | "resolvido" | null,
});
persistirFiltros("matriz-viz", viz);

const selectedBase = computed(() =>
  viz.base ?? (ativo(filters.base) ? filters.base : null),
);
const semanaLabel = computed(() => valores(filters.semana).map((v) => semanasOpts.find((s) => String(s.v) === v)?.l ?? v).join(", "));
const statusChip = computed(() => viz.status === "pendente" ? "Pendentes" : "Resolvidos");

function toggleBase(base: string) {
  viz.base = viz.base === base ? null : base;
}
function toggleObs(nome: string) {
  viz.observador = viz.observador === nome ? null : nome;
}
function toggleCoord(nome: string, ev?: CliqueEv) {
  if (!nome) return;
  filters.coordenador = alternar(filters.coordenador, nome, ev);
}
function toggleEquipe(eq: string) {
  viz.equipe = viz.equipe === eq ? null : eq;
}
function toggleCat(cat: string) {
  viz.cat = viz.cat === cat ? null : cat;
}
function toggleStatus(st: "pendente" | "resolvido") {
  viz.status = viz.status === st ? null : st;
}
function resetSlice() {
  filters.semana = "Todos";
  filters.gerencia = "Todos";
  filters.gerente = "Todos";
  filters.coordenador = "Todos";
  filters.base = "Todos";
  viz.base = null;
  viz.observador = null;
  viz.equipe = null;
  viz.cat = null;
  viz.status = null;
}
const hasActiveFilters = computed(() =>
  ativo(filters.semana)
  || filters.gerencia !== "Todos"
  || filters.gerente !== "Todos"
  || filters.coordenador !== "Todos"
  || filters.base !== "Todos"
  || !!viz.base
  || !!viz.observador
  || !!viz.equipe
  || !!viz.cat
  || !!viz.status,
);

// ─── Dados reais ──────────────────────────────────────────────────────────────
const { loading, load, submissions, responses, employees, gerentesOpts, coordenadoresOpts } = useChecklistData();
const resolucoes = ref<ResolucaoRow[]>([]);

async function recarregar() {
  const nums = valores(filters.mes).map((m) => MONTH_MAP[m] ?? 0).filter(Boolean).sort((a, b) => a - b);
  const ano = Number(filters.ano);
  if (!nums.length) nums.push(new Date().getMonth() + 1);
  await load(nums.length === 1 ? { ano, mes: nums[0]! } : { ano, meses: nums }, false, false, "nc"); // só usa não conformes
  resolucoes.value = await fetchResolucoes(submissions.value.map((s) => s.id));
}

onMounted(recarregar);
watch(() => [filters.ano, filters.mes], recarregar);
watch(() => filters.base, () => { viz.base = null; });

// ─── Photo URL helper ─────────────────────────────────────────────────────────
function fotoUrl(key: string | null): string | null {
  if (!key) return null;
  if (key.startsWith("https://") || key.startsWith("http://")) return key;
  if (!R2_PUBLIC_BASE) return null;
  return `${R2_PUBLIC_BASE}/${key}`;
}

// ─── Types ────────────────────────────────────────────────────────────────────
type Resolucao = {
  id: string;
  resolvidoPor: string;
  dataResolucaoIso: string;
  dataResolucao: string;
  fotoUrl: string | null;
  status: "pendente" | "aprovado" | "reprovado";
  comentario: string | null;
  analisadoPor: string | null;
};

type NcRow = {
  perguntaId: string;
  categoria: string;
  pergunta: string;
  inconformidade: string;
  observacao: string | null;
  fotoUrl: string | null;
  responsavel: string | null;
  resolucao: Resolucao | null;
};

type SubRow = {
  submissionId: string;
  matricula: string;
  data: string;
  dataIso: string;
  /** Quando o checklist foi enviado (a coluna Data mostra a da foto). */
  enviadoEm: string;
  base: string;
  gerencia: string;
  observador: string;
  coordenador: string;
  equipe: string;
  ncs: NcRow[];
  totalNc: number;
  naoResolvidos: number;
};

// ─── Coordenador de cada equipe ──────────────────────────────────────────────
const coordPorEquipe = ref(new Map<string, string>());
fetchCoordenadorPorEquipe().then((mapa) => { coordPorEquipe.value = mapa; });

// ─── Dados agrupados por checklist ───────────────────────────────────────────
const allData = computed<SubRow[]>(() => {
  const resolucaoMap = new Map<string, ResolucaoRow>();
  for (const r of resolucoes.value) {
    resolucaoMap.set(`${r.submission_id}:${r.pergunta_id}`, r);
  }

  const sliced = (() => {
    let s = submissions.value;
    // com vários marcados, vale quem está em qualquer um deles
    if (ativo(filters.gerente)) {
      const ids = new Set(valores(filters.gerente).flatMap((v) => filterByGerente(submissions.value, employees.value, v).map((y) => y.id)));
      s = s.filter((sub) => ids.has(sub.id));
    }
    if (ativo(filters.coordenador)) {
      const alvo = valores(filters.coordenador).map((c) => foldName(c));
      s = s.filter((sub) => alvo.includes(foldName(coordenadorDaEquipe(coordPorEquipe.value, sub.equipe))));
    }
    if (ativo(filters.gerencia)) {
      const base = s;
      const ids = new Set(valores(filters.gerencia).flatMap((v) => filterByGerencia(base, employees.value, v).map((y) => y.id)));
      s = s.filter((sub) => ids.has(sub.id));
    }
    if (ativo(filters.semana)) s = s.filter((sub) => casa(filters.semana, String(semanaDaSub(sub))));
    return s;
  })();

  const empMap = new Map(employees.value.map((e) => [e.matricula, e]));

  const subMap = new Map<string, SubRow>();
  for (const sub of sliced) {
    const emp = empMap.get(sub.matricula);
    subMap.set(sub.id, {
      submissionId: sub.id,
      matricula: sub.matricula,
      data: fmtData(dataDaFoto(sub)),
      dataIso: dataDaFoto(sub),
      enviadoEm: fmtData(sub.data),
      base: sub.base,
      gerencia: emp?.gerencia ?? sub.auditagem ?? "",
      observador: sub.observador,
      coordenador: coordenadorDaEquipe(coordPorEquipe.value, sub.equipe),
      equipe: sub.equipe,
      ncs: [],
      totalNc: 0,
      naoResolvidos: 0,
    });
  }

  for (const r of responses.value) {
    if (r.resposta !== "nao_conforme") continue;
    if (r.resolvido === true) continue; // resolvida no ato pelo auditor, nao precisa de responsavel
    const sub = subMap.get(r.submission_id);
    if (!sub) continue;
    const raw = resolucaoMap.get(`${r.submission_id}:${r.pergunta_id}`);
    const resolucao: Resolucao | null = raw
      ? {
          id: raw.id,
          resolvidoPor: raw.resolvido_por,
          dataResolucaoIso: raw.data_resolucao,
          dataResolucao: new Date(raw.data_resolucao).toLocaleString("pt-BR"),
          fotoUrl: fotoUrl(raw.foto_r2_key),
          status: raw.status,
          comentario: raw.comentario_analise ?? null,
          analisadoPor: raw.analisado_por ?? null,
        }
      : null;

    sub.ncs.push({
      perguntaId: r.pergunta_id,
      categoria: r.categoria,
      pergunta: r.pergunta,
      inconformidade: r.observacao ?? r.pergunta,
      observacao: r.observacao,
      fotoUrl: fotoUrl(r.foto_r2_key),
      responsavel: r.atribuido_nome
        ? (r.atribuido_tipo === "equipe" ? `Equipe · ${r.atribuido_nome}` : r.atribuido_nome)
        : null,
      resolucao,
    });
    sub.totalNc++;
    if (!resolucao || resolucao.status !== "aprovado") sub.naoResolvidos++;
  }

  return Array.from(subMap.values())
    .filter((s) => s.totalNc > 0)
    .sort((a, b) => b.dataIso.localeCompare(a.dataIso));
});

// ─── Expand / collapse ────────────────────────────────────────────────────────
const expanded = reactive<Record<string, boolean>>({});
function toggleExpand(id: string) { expanded[id] = !expanded[id]; }
function isExpanded(id: string) { return !!expanded[id]; }

// ─── Filtrado ─────────────────────────────────────────────────────────────────
// Tudo menos o filtro de status: os cartões (Não resolvidos, Resolvidos, Taxa) contam sobre isto e funcionam como filtro.
const dadosSemStatus = computed<SubRow[]>(() => {
  let data = allData.value;
  const base = selectedBase.value;
  if (ativo(base)) data = data.filter((s) => casa(base, s.base));
  if (viz.observador) data = data.filter((s) => s.observador === viz.observador);
  if (viz.equipe) data = data.filter((s) => s.equipe === viz.equipe);
  if (viz.cat) data = data.filter((s) => s.ncs.some((nc) => nc.categoria === viz.cat));

  const q = search.value.toLowerCase();
  if (!q) return data;
  return data.filter((s) => {
    const baseTxt = `${s.data} ${s.base} ${s.observador} ${s.coordenador} ${s.equipe}`.toLowerCase();
    if (baseTxt.includes(q)) return true;
    return s.ncs.some((nc) =>
      `${nc.categoria} ${nc.inconformidade} ${nc.pergunta} ${nc.responsavel ?? ""}`.toLowerCase().includes(q)
    );
  });
});

// Pendentes: checklists com alguma não conformidade ainda não resolvida. Resolvidos: checklists com alguma já resolvida.
const filteredData = computed<SubRow[]>(() => {
  if (viz.status === "pendente") return dadosSemStatus.value.filter((s) => s.naoResolvidos > 0);
  if (viz.status === "resolvido") return dadosSemStatus.value.filter((s) => s.totalNc - s.naoResolvidos > 0);
  return dadosSemStatus.value;
});

// ─── Exportar CSV ─────────────────────────────────────────────────────────────
const totalNcFiltradas = computed(() => filteredData.value.reduce((soma, s) => soma + s.ncs.length, 0));

function statusDaSub(sub: SubRow): string {
  return sub.naoResolvidos > 0 ? `${sub.naoResolvidos} pendente${sub.naoResolvidos !== 1 ? "s" : ""}` : "Resolvido";
}

function statusDaNc(nc: NcRow): string {
  const st = nc.resolucao?.status;
  if (!st) return "Pendente (sem resolução enviada)";
  return st === "aprovado" ? "Resolvido" : st === "reprovado" ? "Reprovado" : "Em análise";
}

/** Exporta as linhas que estão na tabela (com os filtros e a busca atuais), para abrir no Excel. */
function exportarCsv(tipo: "tabela" | "detalhado") {
  const hoje = new Date().toLocaleDateString("sv-SE", { timeZone: "America/Fortaleza" });
  if (tipo === "tabela") {
    baixarCsv(
      `matriz-responsabilidade_${hoje}.csv`,
      ["Data da foto", "Enviado em", "Base", "Observador", "Coordenador", "Equipe", "Não Conformidades", "Pendentes", "Status"],
      filteredData.value.map((sub) => [
        sub.data, sub.enviadoEm, sub.base, sub.observador, sub.coordenador, sub.equipe, sub.totalNc, sub.naoResolvidos, statusDaSub(sub),
      ]),
    );
  } else {
    baixarCsv(
      `matriz-responsabilidade-detalhada_${hoje}.csv`,
      [
        "Data da foto", "Enviado em", "Base", "Observador", "Coordenador", "Equipe", "Categoria", "Não conformidade", "Observação", "Responsável",
        "Status", "Resolvido por", "Data da resolução", "Analisado por", "Comentário da análise",
      ],
      filteredData.value.flatMap((sub) =>
        sub.ncs.map((nc) => [
          sub.data, sub.enviadoEm, sub.base, sub.observador, sub.coordenador, sub.equipe, nc.categoria, nc.pergunta, nc.observacao ?? "",
          nc.responsavel ?? "", statusDaNc(nc), nc.resolucao?.resolvidoPor ?? "", nc.resolucao?.dataResolucao ?? "",
          nc.resolucao?.analisadoPor ?? "", nc.resolucao?.comentario ?? "",
        ]),
      ),
    );
  }
}

// ─── Histórico de resoluções ──────────────────────────────────────────────────
const historicoResolvidos = computed(() => {
  const items: { sub: SubRow; nc: NcRow }[] = [];
  for (const sub of filteredData.value) {
    for (const nc of sub.ncs) {
      if (nc.resolucao) items.push({ sub, nc });
    }
  }
  return items.sort((a, b) =>
    b.nc.resolucao!.dataResolucaoIso.localeCompare(a.nc.resolucao!.dataResolucaoIso)
  );
});

// ─── KPIs ─────────────────────────────────────────────────────────────────────
const naoResolvidos = computed(() =>
  dadosSemStatus.value.reduce((acc, s) => acc + s.naoResolvidos, 0)
);
const resolvidos = computed(() =>
  dadosSemStatus.value.reduce((acc, s) => acc + (s.totalNc - s.naoResolvidos), 0)
);
const totalInc = computed(() =>
  dadosSemStatus.value.reduce((acc, s) => acc + s.totalNc, 0)
);
const taxaResolucao = computed(() =>
  totalInc.value === 0 ? 0 : Math.round((resolvidos.value / totalInc.value) * 100)
);

// ─── Dialog de detalhe ────────────────────────────────────────────────────────
const dialogOpen = ref(false);
const detalhe = ref<{ sub: SubRow; nc: NcRow } | null>(null);
const reenvioMode = ref(false);

function abrirDetalhe(sub: SubRow, nc: NcRow) {
  detalhe.value = { sub, nc };
  resolverForm.obs = "";
  resolverForm.fotoBase64 = null;
  resolverForm.error = null;
  reenvioMode.value = false;
  dialogOpen.value = true;
}

// ─── Auth ─────────────────────────────────────────────────────────────────────
const { user } = useAuth();
const { isEditor } = usePapel();

// Toda liderança (supervisor, coordenador, gerente, líder, encarregado, fiscal) pode resolver pendências,
// mesmo com o perfil de visualização do painel. A função vem do cadastro, pela matrícula vinculada à conta.
const minhasMatriculas = ref<string[]>([]);
// função das minhas matrículas no cadastro do app mobile (pwa_colaboradores), caso não estejam na tabela employees
const funcoesPwa = ref<string[]>([]);
const semZeros = (m: string | null | undefined) => String(m ?? "").trim().replace(/^0+/, "");
const FUNCAO_LIDERANCA = /supervisor|coordenador|gerente|lider|encarregado|fiscal/;
// Contas liberadas à mão pela administração, independentemente do cadastro (e-mail em minúsculas).
const LIDERANCAS_LIBERADAS = new Set(["francisca.silva@cgbengenharia.com.br"]);
const ehFuncaoLideranca = (f: string | null | undefined) => FUNCAO_LIDERANCA.test(foldName(f ?? ""));
const ehLideranca = computed(() => {
  if (LIDERANCAS_LIBERADAS.has((user.value?.email ?? "").trim().toLowerCase())) return true;
  // 1) pela matrícula vinculada à conta (inclui as matrículas antigas da mesma pessoa)
  const minhas = new Set(minhasMatriculas.value.map(semZeros));
  if (minhas.size && employees.value.some(
    (e) => [e.matricula, ...(e.aliasMatriculas ?? [])].some((m) => minhas.has(semZeros(m))) && ehFuncaoLideranca(e.funcao),
  )) return true;
  if (funcoesPwa.value.some(ehFuncaoLideranca)) return true;
  // 2) conta sem matrícula vinculada: reconhece pelo e-mail (nome.sobrenome@...) quando ele aponta para UMA única
  //    pessoa do cadastro e essa pessoa é liderança. Ambíguo ou sem correspondência: não libera.
  const local = foldName((user.value?.email ?? "").split("@")[0] ?? "").split(/[^a-z]+/).filter((t) => t.length > 1);
  if (local.length < 2) return false;
  const iguais = employees.value.filter((e) => {
    const partes = new Set(foldName(e.nome_completo || e.nome || "").split(/[^a-z]+/).filter(Boolean));
    return local.every((t) => partes.has(t));
  });
  const pessoas = new Set(iguais.map((e) => foldName(e.nome_completo || e.nome)));
  return pessoas.size === 1 && iguais.some((e) => ehFuncaoLideranca(e.funcao));
});
const podeResolver = computed(() => isEditor.value || ehLideranca.value);

onMounted(async () => {
  try {
    const { data, error } = await supabase.rpc("minhas_matriculas" as never);
    if (!error) minhasMatriculas.value = (data ?? []) as unknown as string[];
    const minhas = minhasMatriculas.value.map(semZeros).filter(Boolean);
    if (minhas.length) {
      const { data: pwa } = await supabase.from("pwa_colaboradores").select("chapa,funcao").or(minhas.map((m) => `chapa.like.%${m}`).join(","));
      funcoesPwa.value = (pwa ?? []).filter((c) => minhas.includes(semZeros(c.chapa))).map((c) => c.funcao ?? "");
    }
  } catch { /* sem vínculo: segue só com o perfil do painel */ }
});

// ─── Form de resolução ────────────────────────────────────────────────────────
const fotoInput = ref<HTMLInputElement | null>(null);
const resolverForm = reactive({
  obs: "",
  fotoBase64: null as string | null,
  saving: false,
  error: null as string | null,
});

function onFotoChange(event: Event) {
  const file = (event.target as HTMLInputElement).files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (e) => { resolverForm.fotoBase64 = e.target?.result as string; };
  reader.readAsDataURL(file);
  // Reset input so selecting same file again triggers change
  (event.target as HTMLInputElement).value = "";
}

function cancelarReenvio() {
  reenvioMode.value = false;
  resolverForm.obs = "";
  resolverForm.fotoBase64 = null;
  resolverForm.error = null;
}

function cancelarOuFechar() {
  if (reenvioMode.value) {
    cancelarReenvio();
  } else {
    dialogOpen.value = false;
  }
}

async function resolverNc() {
  if (!detalhe.value || !user.value?.email) return;
  if (!podeResolver.value) {
    resolverForm.error = "Seu perfil permite apenas visualizar. Se você é liderança, peça a um administrador para vincular sua matrícula à conta (Vínculo de contas).";
    return;
  }
  resolverForm.saving = true;
  resolverForm.error = null;
  try {
    const { sub, nc } = detalhe.value;
    let r2Key = "";
    if (resolverForm.fotoBase64) {
      try {
        const key = `resolucoes/${sub.submissionId}/${nc.perguntaId}_${Date.now()}.jpg`;
        r2Key = await uploadToR2(key, resolverForm.fotoBase64);
      } catch {
        resolverForm.error = "Falha no upload da foto. Verifique sua conexão e tente novamente, ou envie sem foto.";
        resolverForm.saving = false;
        return;
      }
    }

    let nova: ResolucaoRow;
    if (reenvioMode.value && nc.resolucao) {
      // Re-envio após reprovação: atualiza o registro existente
      const existingRow = resolucoes.value.find((r) => r.id === nc.resolucao!.id);
      const fotoKey = r2Key || existingRow?.foto_r2_key || "";
      nova = await reabrirResolucao(
        nc.resolucao.id,
        user.value.email,
        fotoKey,
        resolverForm.obs.trim() || undefined
      );
      const idx = resolucoes.value.findIndex((r) => r.id === nova.id);
      if (idx >= 0) {
        const updated = [...resolucoes.value];
        updated[idx] = nova;
        resolucoes.value = updated;
      }
      reenvioMode.value = false;
    } else {
      // Primeiro envio: insere novo registro
      nova = await inserirResolucao({
        submission_id: sub.submissionId,
        pergunta_id: nc.perguntaId,
        resolvido_por: user.value.email,
        observacao: resolverForm.obs.trim() || undefined,
        data_resolucao: new Date().toISOString(),
        foto_r2_key: r2Key,
      });
      resolucoes.value = [...resolucoes.value, nova];
    }
    dialogOpen.value = false;
  } catch (e) {
    const msg = (e as { message?: string }).message ?? String(e);
    resolverForm.error = msg.includes("column") && msg.includes("status")
      ? "Execute a migration SQL no Supabase antes de usar este recurso."
      : msg;
  } finally {
    resolverForm.saving = false;
  }
}

function ncStatusClass(resolucao: Resolucao | null): string {
  if (!resolucao) return "res-nao";
  if (resolucao.status === "aprovado") return "res-sim";
  if (resolucao.status === "reprovado") return "res-nao";
  return "res-analise";
}

function ncStatusLabel(resolucao: Resolucao | null): string {
  if (!resolucao) return "Pendente";
  if (resolucao.status === "aprovado") return "Resolvido";
  if (resolucao.status === "reprovado") return "Reprovado";
  return "Em Análise";
}

function catClass(cat: string): string {
  const c = cat.toLowerCase();
  if (c.includes("repúb") || c.includes("repub")) return "cat-rep";
  if (c.includes("procedimento")) return "cat-proc";
  if (c.includes("epi")) return "cat-epi";
  if (c.includes("apr")) return "cat-apr";
  if (c.includes("regras de ouro") || c.includes("regra")) return "cat-regra";
  if (c.includes("altura")) return "cat-altura";
  if (c.includes("veíc") || c.includes("veic")) return "cat-veic";
  if (c.includes("padrinho")) return "cat-pad";
  if (c.includes("estrutur") || c.includes("instala")) return "cat-struct";
  return "";
}
</script>

<style scoped lang="scss">
$brand:        #8B1C2B;
$brand-text:   #fff;
$border:       #e2e8f0;
$label-color:  var(--poc-muted);
$inactive-bg:  #f1f5f9;
$inactive-text:#475569;
$header-bg:    #fce4e8;

.matriz-page { background: #f8fafc; min-height: 100vh; }

// ── Filter bar ────────────────────────────────────────────────────────────────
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
.hit--on { outline: 2px solid $brand; outline-offset: 1px; }
.hit-text--on { color: $brand !important; }

// ── KPI cards ─────────────────────────────────────────────────────────────────
.kpi-card {
  border-radius: 12px; height: 100%;
  transition: box-shadow .2s;
  &:hover { box-shadow: 0 4px 16px rgba(0,0,0,.1); }
}
.kpi-stat-card { position: relative; overflow: hidden; }
.kpi-card--click { cursor: pointer; transition: box-shadow .15s, transform .1s; }
.kpi-card--click:hover { box-shadow: 0 6px 18px rgba(0, 0, 0, .18); }
.kpi-card--click:active { transform: scale(.99); }
.kpi-card--on { outline: 2px solid #8B1C2B; outline-offset: -2px; }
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

.kpi-progress-card { border-radius: 12px; }
.kpi-prog-label {
  font-size: 12px; font-weight: 700; text-transform: uppercase;
  letter-spacing: .6px; color: #64748b; margin-bottom: 4px;
}
.kpi-prog-value { font-size: 36px; font-weight: 800; color: $brand; line-height: 1; }
.kpi-prog-sub { font-size: 11px; color: var(--poc-muted); margin-top: 6px; }

// ── Table card ────────────────────────────────────────────────────────────────
.matriz-card { border-radius: 12px; }
.matriz-card-title {
  font-size: 15px; font-weight: 700; color: #1e293b; line-height: 1.3; padding: 6px 8px 4px;
}
.body--dark .matriz-card-title { color: #f1f5f9; }
.search-input {
  :deep(.q-field__control) {
    height: 32px; min-height: 32px; border-radius: 8px; border-color: $border;
  }
  :deep(.q-field__native) { font-size: 12px; }
  :deep(.q-field__prepend) { height: 32px; }
}
.matriz-table-wrap {
  overflow: auto; max-height: 620px;
  border: 1px solid $border; border-radius: 8px;
}
.table-count { font-size: 11px; color: var(--poc-muted); padding: 2px 4px; }

// ── Matrix table ──────────────────────────────────────────────────────────────
.matriz-table {
  width: 100%; border-collapse: collapse; font-size: 12px;

  thead th {
    background: $header-bg; color: $brand;
    padding: 8px 10px; font-size: 11px; font-weight: 800;
    text-align: center; white-space: nowrap;
    position: sticky; top: 0; z-index: 1;
    border-bottom: 2px solid rgba($brand,.2);
  }

  tbody {
    .tr-main {
      border-bottom: 1px solid $border;
      transition: background .15s;
      &:nth-child(4n+1), &:nth-child(4n+2) { background: #f8fafc; }
      &:hover { background: rgba($brand,.04); }
      &.tr-expanded-open {
        background: rgba($brand,.06) !important;
        border-bottom: none;
      }
    }
    .tr-clickable { cursor: pointer; }
    .tr-nc-container { border-bottom: 1px solid $border; }
  }

  td {
    padding: 8px 10px; vertical-align: middle; text-align: center;
  }
  .col-toggle  { width: 32px; padding: 8px 4px; }
  .col-data    { min-width: 140px; font-size: 11px; }
  .col-base    { min-width: 60px; }
  .col-obs     { min-width: 110px; font-weight: 600; color: #1e293b; }
  .col-coord   { min-width: 100px; font-size: 12px; }
  .td-click    { cursor: pointer; }
  .td-vazio    { color: #94a3b8; }
  .col-equipe  { min-width: 140px; font-size: 11px; }
  .col-nc      { min-width: 80px; }
  .col-status  { min-width: 110px; }
  .td-mono     { font-variant-numeric: tabular-nums; color: #475569; }
  .td-empty    { text-align: center; padding: 32px; color: var(--poc-muted); font-style: italic; }

  .td-nc-container {
    padding: 0 !important;
    background: #f8fafc;
  }
}

// ── NC count badge ────────────────────────────────────────────────────────────
.nc-count-badge {
  display: inline-flex; align-items: center; justify-content: center;
  min-width: 24px; height: 24px; padding: 0 7px;
  border-radius: 999px;
  background: rgba($brand,.12); color: $brand;
  font-size: 12px; font-weight: 700;
}

// ── Expanded NC list ──────────────────────────────────────────────────────────
.nc-list {
  display: flex; flex-direction: column;
  padding: 6px 12px 8px 44px;
  gap: 4px;
}
.nc-item {
  display: flex; align-items: flex-start; gap: 10px;
  padding: 8px 12px;
  border-radius: 8px;
  background: #fff;
  border: 1px solid $border;
  border-left: 3px solid $border;
  cursor: pointer;
  transition: background .15s, border-color .15s;
  &:hover { background: #f8fafc; border-color: #cbd5e1; }

  &--resolved  { border-left-color: #16a34a; &:hover { background: #f0fdf4; } }
  &--analise   { border-left-color: #d97706; &:hover { background: #fefce8; } }
  &--reprovado { border-left-color: #dc2626; &:hover { background: #fef2f2; } }
  &--dim { opacity: .35; }
}
.nc-item__num {
  font-size: 10px; font-weight: 700; color: var(--poc-muted);
  min-width: 16px; text-align: right;
  margin-top: 2px;
}
.nc-item__text { flex: 1; min-width: 0; margin-top: 1px; }
.nc-item__pergunta {
  font-size: 12px; font-weight: 600; color: #334155;
  line-height: 1.4;
  overflow: hidden; text-overflow: ellipsis;
  display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical;
}
.nc-item__resp {
  display: flex; align-items: center; gap: 4px;
  font-size: 11px; color: $brand; font-weight: 600;
  margin-top: 3px;
}
.nc-item__obs {
  display: flex; align-items: flex-start; gap: 4px;
  font-size: 11px; color: #64748b;
  margin-top: 3px; line-height: 1.4;
  white-space: pre-line;
}
.nc-item__actions {
  display: flex; align-items: center; gap: 6px; flex-shrink: 0;
  margin-top: 1px;
}

// ── Badges ────────────────────────────────────────────────────────────────────
.base-badge {
  display: inline-block;
  padding: 2px 8px; border-radius: 6px;
  background: rgba($brand,.1); color: $brand;
  font-size: 11px; font-weight: 700; letter-spacing: .5px;
}

.cat-badge {
  display: inline-block; flex-shrink: 0;
  padding: 2px 8px; border-radius: 999px;
  font-size: 10.5px; font-weight: 600; white-space: nowrap;
}
.cat-rep    { background: #e0f2fe; color: #0369a1; }
.cat-proc   { background: #fef9c3; color: #854d0e; }
.cat-epi    { background: #fce7f3; color: #9d174d; }
.cat-apr    { background: #ede9fe; color: #6d28d9; }
.cat-regra  { background: #fef3c7; color: #92400e; }
.cat-altura { background: #fef2f2; color: #991b1b; }
.cat-veic   { background: #f0fdf4; color: #14532d; }
.cat-pad    { background: #fff7ed; color: #9a3412; }
.cat-struct { background: #f0f9ff; color: #0c4a6e; }

.res-badge {
  display: inline-block;
  padding: 3px 10px; border-radius: 999px;
  font-size: 11px; font-weight: 700; white-space: nowrap;
}
.res-sim     { background: #dcfce7; color: #15803d; }
.res-nao     { background: #fee2e2; color: #991b1b; }
.res-analise {
  background: #fef9c3;
  color: #854d0e;
  animation: analise-pulse 1.8s ease-in-out infinite;
  position: relative;
}

@keyframes analise-pulse {
  0%, 100% { box-shadow: 0 0 0 0 rgba(217, 119, 6, 0.4); }
  50%       { box-shadow: 0 0 0 5px rgba(217, 119, 6, 0); }
}

.resolver-email {
  display: flex; align-items: center;
  font-size: 12px; color: #64748b;
  padding: 6px 10px;
  background: rgba(0,0,0,.04);
  border-radius: 8px;
}
.body--dark .resolver-email { background: rgba(255,255,255,.06); color: var(--poc-muted); }

.ev-badge {
  display: inline-flex; align-items: center; justify-content: center;
  width: 26px; height: 26px; border-radius: 6px;
}
.ev-com-foto { background: rgba(37,99,235,.12); color: #2563eb; }
.ev-sem-foto { background: rgba(148,163,184,.12); color: var(--poc-muted); }

// ── Histórico de resoluções ────────────────────────────────────────────────────
.hist-list {
  display: flex; flex-direction: column; gap: 8px;
}
.hist-item {
  display: flex; align-items: flex-start; gap: 12px;
  padding: 10px 12px;
  border-radius: 10px;
  background: #f0fdf4;
  border: 1px solid rgba(22,163,74,.2);
  cursor: pointer;
  transition: background .15s, border-color .15s;
  &:hover { background: #dcfce7; border-color: rgba(22,163,74,.4); }
}
.hist-item__foto-wrap {
  flex-shrink: 0; width: 56px; height: 56px; border-radius: 8px; overflow: hidden;
  background: #e2e8f0;
}
.hist-item__foto {
  width: 100%; height: 100%; object-fit: cover;
}
.hist-item__foto-placeholder {
  width: 100%; height: 100%;
  display: flex; align-items: center; justify-content: center;
  background: #f1f5f9;
}
.hist-item__body { flex: 1; min-width: 0; }
.hist-item__desc {
  font-size: 12px; font-weight: 600; color: #166534; line-height: 1.4;
  overflow: hidden; text-overflow: ellipsis;
  display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical;
  margin-bottom: 4px;
}
.hist-item__obs {
  display: flex; align-items: flex-start; gap: 4px;
  font-size: 11px; color: #4b7c5a; line-height: 1.4;
  margin-bottom: 4px;
}
.hist-item__meta {
  display: flex; align-items: center;
  font-size: 11px; color: #16a34a; gap: 2px;
}
.hist-item__por {
  margin-left: 4px; font-weight: 600; color: #15803d;
}

// ── Dialog ────────────────────────────────────────────────────────────────────
.obs-box {
  background: #f8fafc; border-left: 3px solid #dc2626;
  border-radius: 0 6px 6px 0; padding: 8px 12px;
  font-size: 13px; color: #334155; line-height: 1.6; white-space: pre-line;
}
.foto-evidencia {
  width: 100%; max-height: 300px;
  object-fit: contain; border-radius: 8px;
  border: 1px solid #e2e8f0;
}
.sem-foto {
  display: flex; align-items: center; justify-content: center;
  padding: 20px; border: 1px dashed #e2e8f0; border-radius: 8px;
}

// ── Resolução (dialog) ────────────────────────────────────────────────────────
.resolucao-header {
  display: flex; align-items: center; gap: 8px;
}
.resolucao-titulo {
  font-size: 14px; font-weight: 700; color: #15803d;
}
.resolucao-meta {
  display: flex; flex-direction: column; gap: 6px;
  background: #f0fdf4; border-radius: 8px;
  padding: 10px 14px;
  border: 1px solid rgba(22,163,74,.2);
}
.resolucao-meta-item {
  display: flex; align-items: baseline; gap: 8px;
}
.resolucao-label {
  font-size: 11px; font-weight: 700; text-transform: uppercase;
  letter-spacing: .5px; color: #86efac; min-width: 90px;
}
.resolucao-valor { font-size: 13px; color: #14532d; font-weight: 500; }

.reenvio-aviso {
  display: flex; align-items: flex-start; gap: 8px;
  background: #fef2f2;
  border: 1px solid rgba(220, 38, 38, .25);
  border-radius: 8px;
  padding: 10px 12px;
}

.resolver-header {
  display: flex; align-items: center; gap: 8px;
}
.resolver-titulo {
  font-size: 13px; font-weight: 700; color: #475569;
  text-transform: uppercase; letter-spacing: .5px;
}

.foto-preview-wrap {
  position: relative; border-radius: 8px; overflow: hidden;
  border: 1px solid $border;
}
.foto-preview {
  width: 100%; max-height: 200px; object-fit: cover; display: block;
}
.foto-preview-remove {
  position: absolute; top: 4px; right: 4px;
  background: rgba(255,255,255,.85) !important;
  border-radius: 50%;
}

// ── Dark mode ─────────────────────────────────────────────────────────────────
.body--dark {
  .matriz-page { background: #090b10; }
  .filter-bar { background: #11141b; border-bottom-color: #232a38; }
  .pill {
    background: #11141b; border-color: #232a38; color: var(--poc-muted);
    &:hover:not(.pill--active) { border-color: $brand; color: #fca5a5; background: rgba($brand,.1); }
    &--active { background: $brand; color: #fff; border-color: $brand; }
  }
  .filter-divider { background: #232a38; }
  .fgroup__label { color: #64748b; }
  .filter-chip { background: rgba($brand, .2); }
  .kpi-progress-card { background: #11141b; }
  .kpi-prog-label { color: var(--poc-muted); }
  .kpi-prog-sub { color: #64748b; }
  .matriz-table {
    thead th { background: #4a1525; color: #fca5a5; border-bottom-color: #7f1d2e; }
    tbody {
      .tr-main {
        border-bottom-color: #232a38;
        &:nth-child(4n+1), &:nth-child(4n+2) { background: #0d1016; }
        &.tr-expanded-open { background: rgba($brand,.12) !important; }
      }
      .tr-nc-container { border-bottom-color: #232a38; }
      td { color: #cbd5e1; }
      .col-obs { color: #f1f5f9; }
    }
    .td-nc-container { background: #131e2e; }
    .nc-item {
      background: #11141b; border-color: #232a38; border-left-color: #232a38;
      .nc-item__pergunta { color: #e2e8f0; }
      .nc-item__obs { color: var(--poc-muted); }
      &:hover { background: #171b25; border-color: #3f5674; }
      &--resolved  { border-left-color: #16a34a; &:hover { background: #052e16; } }
      &--analise   { border-left-color: #d97706; &:hover { background: #1c1a05; } }
      &--reprovado { border-left-color: #dc2626; &:hover { background: #2d0a0a; } }
    }
  }
  .hist-item {
    background: #052e16; border-color: rgba(22,163,74,.25);
    &:hover { background: #064e3b; }
    .hist-item__desc { color: #86efac; }
    .hist-item__obs { color: #6ee7a5; }
    .hist-item__meta { color: #4ade80; }
    .hist-item__por { color: #86efac; }
  }
  .resolucao-meta {
    background: #052e16; border-color: rgba(22,163,74,.25);
  }
  .resolucao-label { color: #4ade80; }
  .resolucao-valor { color: #bbf7d0; }
}
</style>
