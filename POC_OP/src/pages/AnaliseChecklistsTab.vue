<template>
  <div class="ac-tab">
    <q-linear-progress v-if="loading" indeterminate color="primary" style="position:sticky;top:0;z-index:200" />

    <!-- KPIs -->
    <div class="kpi-row q-mb-md">
      <div class="kpi-mini" style="--kc:#d97706;--kbg:rgba(217,119,6,.1)">
        <q-icon name="mdi-clock-outline" size="18px" class="kpi-mini__icon" />
        <div class="kpi-mini__value">{{ pendentes.length }}</div>
        <div class="kpi-mini__label">Aguardando</div>
      </div>
      <div class="kpi-mini" style="--kc:#16a34a;--kbg:rgba(22,163,74,.1)">
        <q-icon name="mdi-check-circle-outline" size="18px" class="kpi-mini__icon" />
        <div class="kpi-mini__value">{{ aprovados.length }}</div>
        <div class="kpi-mini__label">Aprovados</div>
      </div>
      <div class="kpi-mini" style="--kc:#dc2626;--kbg:rgba(220,38,38,.1)">
        <q-icon name="mdi-close-circle-outline" size="18px" class="kpi-mini__icon" />
        <div class="kpi-mini__value">{{ reprovados.length }}</div>
        <div class="kpi-mini__label">Reprovados</div>
      </div>
      <div class="kpi-mini" style="--kc:#8B1C2B;--kbg:rgba(139,28,43,.1)">
        <q-icon name="mdi-gauge" size="18px" class="kpi-mini__icon" />
        <div class="kpi-mini__value">{{ taxaAprovacao }}%</div>
        <div class="kpi-mini__label">Taxa Aprovação</div>
      </div>
    </div>

    <!-- Erro -->
    <q-banner v-if="loadError" class="bg-negative text-white q-mb-md" rounded>
      <template #avatar><q-icon name="mdi-alert-circle-outline" /></template>
      {{ loadError }}
      <template #action><q-btn flat label="Tentar novamente" @click="recarregar" /></template>
    </q-banner>

    <!-- Filtros -->
    <div class="row items-center q-mb-md q-gutter-sm">
      <q-select
        v-model="filtroAno" :options="anoOpts" emit-value map-options dense outlined
        class="period-select" style="width:140px" aria-label="Ano"
      >
        <template #prepend><q-icon name="mdi-calendar-blank-outline" size="18px" color="grey-6" /></template>
      </q-select>
      <q-select
        v-model="filtroMes" :options="mesOpts" emit-value map-options dense outlined
        :disable="filtroAno === 'todos'" class="period-select" style="width:150px" aria-label="Mês"
      />
      <button
        v-for="s in statusOpts" :key="s.value"
        :class="['pill', filtroStatus === s.value && 'pill--active']"
        @click="filtroStatus = s.value"
      >
        <q-icon :name="s.icon" size="14px" class="q-mr-xs" />
        {{ s.label }}
        <q-badge v-if="contagem(s.value) > 0" :color="s.badgeColor" :label="contagem(s.value)" class="q-ml-xs" />
      </button>
      <button
        :class="['pill', soSemEvidencias && 'pill--active']"
        @click="soSemEvidencias = !soSemEvidencias"
      >
        <q-icon name="mdi-camera-off-outline" size="14px" class="q-mr-xs" />
        Sem evidências
        <q-badge v-if="totalSemEvidencias > 0" color="negative" :label="totalSemEvidencias" class="q-ml-xs" />
      </button>
      <button
        v-if="totalRepetidas > 0 || soRepetidas"
        :class="['pill', soRepetidas && 'pill--active']"
        title="Checklists com foto igual à de outro checklist"
        @click="soRepetidas = !soRepetidas"
      >
        <q-icon name="mdi-content-duplicate" size="14px" class="q-mr-xs" />
        Foto repetida
        <q-badge v-if="totalRepetidas > 0" color="deep-orange" :label="totalRepetidas" class="q-ml-xs" />
      </button>
      <button class="pill" title="Procurar fotos repetidas em todo o período" @click="auditoriaAberta = true">
        <q-icon name="mdi-image-search-outline" size="14px" class="q-mr-xs" />
        Auditar fotos
      </button>
      <q-input v-model="search" dense outlined placeholder="Buscar..." class="search-input q-ml-auto" style="min-width:200px">
        <template #prepend><q-icon name="mdi-magnify" size="18px" color="grey-6" /></template>
      </q-input>
    </div>

    <div v-if="pendentesFora > 0" class="pend-fora q-mb-md">
      <q-icon name="mdi-clock-alert-outline" size="16px" />
      Há {{ pendentesFora }} {{ pendentesFora === 1 ? "pendente" : "pendentes" }} em outros períodos.
      <button class="pend-fora__btn" @click="verTodosPeriodos">Ver todos os períodos</button>
    </div>

    <div v-if="avisosOk && reprovadosSemAviso.length > 0" class="pend-fora q-mb-md">
      <q-icon name="mdi-bell-alert-outline" size="16px" />
      {{ reprovadosSemAviso.length }} {{ reprovadosSemAviso.length === 1 ? "reprovação sem aviso" : "reprovações sem aviso" }} ao coordenador.
      <button class="pend-fora__btn" @click="resumoDialog = true">Avisar coordenadores</button>
    </div>

    <!-- Lista -->
    <div class="analise-list">
      <div v-if="listaFiltrada.length === 0" class="analise-empty">
        <q-icon name="mdi-check-all" size="48px" color="grey-4" />
        <div class="text-grey-5 q-mt-sm">Nenhum checklist encontrado</div>
      </div>

      <div
        v-for="item in listaFiltrada"
        :key="item.id"
        class="analise-item"
        :class="`analise-item--${item.status}`"
      >
        <!-- Cabeçalho -->
        <div class="analise-item__header">
          <div class="analise-item__meta">
            <span class="status-badge" :class="`status-badge--${item.status}`">
              <q-icon :name="statusIcon(item.status)" size="13px" class="q-mr-xs" />
              {{ statusLabel(item.status) }}
            </span>
            <span class="aud-badge">{{ auditagemLabel(item.auditagem) }}</span>
            <span class="base-badge">{{ item.base }}</span>
            <span class="td-mono" style="font-size:11px;color:var(--poc-muted)">{{ item.equipe }}</span>

            <!-- Badges de frequência: observador visitou a mesma equipe múltiplas vezes -->
            <span
              v-if="freqDe(item).semana >= 2"
              class="freq-badge freq-badge--semana"
              :title="`${item.observador} visitou ${item.equipe} ${freqDe(item).semana}× nesta semana`"
            >
              <q-icon name="mdi-calendar-week" size="12px" />
              {{ freqDe(item).semana }}× semana
            </span>
            <span
              v-if="freqDe(item).mes >= 2"
              class="freq-badge freq-badge--mes"
              :title="`${item.observador} visitou ${item.equipe} ${freqDe(item).mes}× neste mês`"
            >
              <q-icon name="mdi-calendar-month" size="12px" />
              {{ freqDe(item).mes }}× mês
            </span>

            <button
              type="button" class="sem-badge" :class="semanaManual(item) && 'sem-badge--manual'"
              :title="semanaManual(item) ? 'Semana direcionada por quem validou. Clique para alterar.' : 'Semana pela data da foto. Clique para direcionar.'"
            >
              <q-icon name="mdi-calendar-week" size="12px" />
              Semana {{ semanaDoItem(item) }}ª<template v-if="semanaManual(item)"> · direcionada</template>
              <q-menu anchor="bottom left" self="top left" auto-close>
                <q-list dense style="min-width:230px">
                  <q-item-label header class="text-weight-bold">Direcionar para a semana</q-item-label>
                  <q-item
                    v-for="o in opcoesSemana(item)" :key="o.n" clickable :active="o.atual" active-class="text-primary"
                    @click="direcionar(item, o.n)"
                  >
                    <q-item-section avatar style="min-width:28px"><q-icon :name="o.atual ? 'mdi-check' : ''" size="16px" /></q-item-section>
                    <q-item-section>{{ o.label }}</q-item-section>
                  </q-item>
                  <q-separator />
                  <q-item-label header class="text-weight-bold">Contar no mês</q-item-label>
                  <q-item
                    v-for="o in opcoesMes(item)" :key="`${o.ano}-${o.mes}`" clickable :active="o.atual" active-class="text-primary"
                    @click="direcionarMes(item, o.ano, o.mes)"
                  >
                    <q-item-section avatar style="min-width:28px"><q-icon :name="o.atual ? 'mdi-check' : ''" size="16px" /></q-item-section>
                    <q-item-section>
                      {{ o.label }}
                      <q-item-label v-if="o.envio" caption>mês do envio</q-item-label>
                    </q-item-section>
                  </q-item>
                  <template v-if="semanaManual(item)">
                    <q-separator />
                    <q-item clickable @click="direcionar(item, null)">
                      <q-item-section avatar style="min-width:28px"><q-icon name="mdi-restore" size="16px" /></q-item-section>
                      <q-item-section>Voltar ao automático (pela data)</q-item-section>
                    </q-item>
                  </template>
                </q-list>
              </q-menu>
            </button>

            <span
              v-if="mesDirecionado(item)"
              class="sem-badge sem-badge--manual"
              style="cursor:default"
              :title="`Enviado em ${fmtDate(dataEnvioReal(item))}; conta em ${rotuloMes(mesQueConta(item))} por decisão de quem validou. Mude pelo selo da semana.`"
            >
              <q-icon name="mdi-calendar-month" size="12px" />
              Conta em {{ rotuloMes(mesQueConta(item)) }}
            </span>

            <span
              v-if="faltamEvidencias(item) > 0"
              class="ev-badge"
              :class="evidenciasDe(item) === 0 ? 'ev-badge--none' : 'ev-badge--part'"
            >
              <q-icon name="mdi-camera-off-outline" size="13px" class="q-mr-xs" />
              {{ evidenciasDe(item) === 0 ? "Sem evidências" : `Evidências ${evidenciasDe(item)}/${exigidas(item)}` }}
            </span>

            <button
              v-if="repetidaDe(item)"
              type="button"
              class="rep-badge rep-badge--btn"
              :class="repetidaDe(item)!.soReenvio ? 'rep-badge--reenvio' : 'rep-badge--real'"
              :disabled="comparandoId === item.id"
              :title="repetidaDe(item)!.soReenvio
                ? 'Foto igual à de outro checklist da mesma equipe (mesmo dia ou reenvio após reprovação): provável reenvio. Clique para comparar.'
                : 'Foto igual à de outro checklist (outra data ou equipe). Clique para comparar lado a lado.'"
              @click="compararChecklist(item)"
            >
              <q-spinner v-if="comparandoId === item.id" size="12px" class="q-mr-xs" />
              <q-icon v-else name="mdi-content-duplicate" size="13px" class="q-mr-xs" />
              {{ repetidaDe(item)!.soReenvio ? "Foto repetida (reenvio?)" : "Foto repetida" }}
              <span class="rep-badge__ver">comparar</span>
            </button>
          </div>
          <div class="analise-item__date">
            {{ fmtDate(dataEnvioReal(item)) }}
            <div v-if="fotoEmOutroDia(item)" class="analise-item__date-foto" :title="`Data da foto: define a semana do checklist`">
              <q-icon name="mdi-camera-outline" size="11px" /> foto {{ formatarDataHora(dataDaFoto(item)) }}
            </div>
          </div>
        </div>

        <!-- Corpo -->
        <div class="analise-item__body">
          <div class="analise-item__enviado">
            <q-icon name="mdi-account" size="14px" color="grey-5" class="q-mr-xs" />
            Observador: <strong>{{ item.observador }}</strong>
            <span v-if="item.membros?.length"> · Equipe: {{ item.membros.map(m => m.nome).join(", ") }}</span>
          </div>

          <div class="checklist-resumo">
            <div class="cr-chip cr-chip--total">
              <q-icon name="mdi-clipboard-list-outline" size="14px" />
              {{ item.resumo?.total ?? 0 }} itens
            </div>
            <div class="cr-chip cr-chip--ok">
              <q-icon name="mdi-check" size="14px" />
              {{ item.resumo?.conformes ?? 0 }} conformes
            </div>
            <div class="cr-chip cr-chip--nc">
              <q-icon name="mdi-close" size="14px" />
              {{ item.resumo?.naoConformes ?? 0 }} não conformes
            </div>
          </div>

          <!-- Quem analisou e quando (antes só aparecia quando havia comentário) -->
          <div v-if="item.status !== 'pendente'" class="analise-item__enviado">
            <q-icon :name="item.status === 'aprovado' ? 'mdi-check-decagram-outline' : 'mdi-close-octagon-outline'" size="14px" color="grey-5" class="q-mr-xs" />
            {{ item.status === 'aprovado' ? 'Aprovado' : 'Reprovado' }} por
            <strong>{{ item.analisado_por || 'não registrado' }}</strong>
            <span v-if="item.data_analise"> em {{ fmtDate(item.data_analise) }}</span>
          </div>

          <!-- Comentário da análise -->
          <div v-if="item.comentario_analise" class="analise-item__comentario" :class="`analise-item__comentario--${item.status}`">
            <q-icon name="mdi-message-text-outline" size="14px" class="q-mr-xs" />
            <span><strong>{{ item.analisado_por }}</strong>: {{ item.comentario_analise }}</span>
          </div>

          <!-- Aviso ao coordenador (só reprovados) -->
          <div
            v-if="item.status === 'reprovado' && avisosOk && (avisos[item.id] || recente(item))"
            class="aviso-linha" :class="avisos[item.id] ? 'aviso-linha--ok' : 'aviso-linha--pend'"
          >
            <q-icon :name="avisos[item.id] ? 'mdi-check-all' : 'mdi-bell-outline'" size="14px" />
            <span v-if="avisos[item.id]">
              Coordenador <strong>{{ avisos[item.id]!.coordenador }}</strong> avisado em {{ fmtDate(avisos[item.id]!.created_at) }}
              <template v-if="avisos[item.id]!.enviado_por"> por {{ avisos[item.id]!.enviado_por }}</template>
            </span>
            <span v-else>Coordenador ainda não avisado</span>
          </div>

          <!-- Ver respostas (expandível) -->
          <div class="ac-expand">
            <button class="ac-expand__btn" @click="toggleExpand(item.id)">
              <q-icon :name="expandedId === item.id ? 'mdi-chevron-up' : 'mdi-chevron-down'" size="16px" />
              {{ expandedId === item.id ? "Ocultar respostas" : "Ver respostas do checklist" }}
            </button>
            <div v-if="expandedId === item.id" class="ac-expand__body">
              <q-spinner v-if="loadingResp" color="primary" size="20px" />
              <template v-else>
                <!-- Evidências Obrigatórias -->
                <div class="ac-evidencias">
                  <div class="ac-evidencias__header">
                    <q-icon name="mdi-camera-outline" size="15px" class="q-mr-xs" />
                    EVIDÊNCIAS OBRIGATÓRIAS
                    <span :class="['ac-evidencias__count', evidenciasDe(item) >= exigidas(item) ? 'ac-evidencias__count--ok' : 'ac-evidencias__count--warn']">
                      {{ evidenciasDe(item) }}/{{ exigidas(item) }}
                    </span>
                  </div>
                  <div class="ac-evidencias__grid">
                    <div
                      v-for="slot in slotsDe(item)"
                      :key="slot"
                      class="ac-ev-card"
                      :class="fotosExpand.find(f => f.sort_order === slot) ? 'ac-ev-card--filled' : 'ac-ev-card--empty'"
                    >
                      <template v-if="fotosExpand.find(f => f.sort_order === slot)">
                        <img
                          :src="fotoUrl(fotosExpand.find(f => f.sort_order === slot)!.r2_key)!"
                          class="ac-ev-card__img"
                          @click="abrirFoto(fotoUrl(fotosExpand.find(f => f.sort_order === slot)!.r2_key)!)"
                        />
                        <div class="ac-ev-card__caption">
                          <q-icon :name="FOTO_LABELS[slot]?.icon ?? 'mdi-camera'" size="12px" />
                          <span class="ac-ev-card__num">{{ slot + 1 }}º</span>
                          {{ FOTO_LABELS[slot]?.label ?? `Foto ${slot + 1}` }}
                        </div>
                        <div class="ac-ev-card__badge ac-ev-card__badge--ok">
                          <q-icon name="mdi-check" size="11px" />
                        </div>
                        <div
                          v-if="fotoSlot(slot)?.sha256"
                          class="ac-ev-card__code"
                          title="Código da foto: o mesmo código em dois checklists indica a mesma imagem"
                        >#{{ codigoDaFoto(fotoSlot(slot)!) }}</div>
                        <button
                          v-if="repeticoesDoSlot(slot).length"
                          class="ac-ev-card__rep"
                          @click.stop="abrirComparacao(item, slot)"
                        >
                          <q-icon name="mdi-content-duplicate" size="12px" />
                          Foto repetida: comparar
                        </button>
                      </template>
                      <template v-else>
                        <q-icon :name="FOTO_LABELS[slot]?.icon ?? 'mdi-image-off-outline'" size="30px" class="ac-ev-card__empty-icon" />
                        <div class="ac-ev-card__empty-label">
                          <span class="ac-ev-card__num">{{ slot + 1 }}º</span>
                          {{ FOTO_LABELS[slot]?.label ?? `Foto ${slot + 1}` }}
                        </div>
                        <div class="ac-ev-card__badge ac-ev-card__badge--miss">
                          <q-icon name="mdi-alert" size="11px" />
                        </div>
                      </template>
                    </div>
                  </div>
                </div>

                <!-- Não Conformidades em destaque -->
                <div
                  v-if="respostasExpand.filter(r => r.resposta === 'nao_conforme').length"
                  class="ac-ncs q-mt-sm"
                >
                  <div class="ac-ncs__header">
                    <q-icon name="mdi-alert-circle-outline" size="15px" class="q-mr-xs" />
                    NÃO CONFORMIDADES
                    <span class="ac-ncs__count">{{ respostasExpand.filter(r => r.resposta === 'nao_conforme').length }}</span>
                  </div>
                  <div class="ac-ncs__list">
                    <div
                      v-for="r in respostasExpand.filter(r => r.resposta === 'nao_conforme')"
                      :key="'nc-' + r.pergunta_id"
                      class="ac-nc-item"
                    >
                      <q-icon name="mdi-close-circle" color="negative" size="16px" class="ac-nc-item__icon" />
                      <div class="ac-nc-item__body">
                        <div class="ac-nc-item__pergunta">{{ r.pergunta }}</div>
                        <div v-if="r.itens?.length" class="ac-nc-item__itens">
                          <span
                            v-for="it in r.itens" :key="it.nome"
                            :class="['ac-item-chip', it.conforme ? 'ac-item-chip--ok' : 'ac-item-chip--nc']"
                          >
                            <q-icon :name="it.conforme ? 'mdi-check' : 'mdi-close'" size="11px" />
                            {{ it.nome }}
                          </span>
                        </div>
                        <div v-if="r.observacao" class="ac-nc-item__obs">
                          <q-icon name="mdi-comment-text-outline" size="12px" class="q-mr-xs" />{{ r.observacao }}
                        </div>
                        <div v-if="r.atribuido_nome" class="ac-nc-item__atrib">
                          <q-icon name="mdi-account-outline" size="12px" class="q-mr-xs" />{{ r.atribuido_nome }}
                        </div>
                      </div>
                      <img
                        v-if="fotoUrl(r.foto_r2_key)"
                        :src="fotoUrl(r.foto_r2_key)!"
                        class="ac-nc-item__foto"
                        @click="abrirFoto(fotoUrl(r.foto_r2_key)!)"
                      />
                    </div>
                  </div>
                </div>

                <!-- Respostas completas -->
                <div v-if="!respostasExpand.length" class="text-caption text-grey-5 q-mt-sm">Nenhuma resposta encontrada.</div>
                <div v-else class="ac-resp-list q-mt-sm">
                  <div v-for="r in respostasExpand" :key="r.pergunta_id" class="ac-resp-row">
                    <q-icon
                      :name="r.resposta === 'conforme' ? 'mdi-check-circle' : 'mdi-close-circle'"
                      :color="r.resposta === 'conforme' ? 'positive' : 'negative'"
                      size="16px"
                    />
                    <div class="ac-resp-row__text">
                      <div class="ac-resp-row__pergunta">{{ r.pergunta }}</div>
                      <div v-if="r.itens?.length" class="ac-resp-row__itens">
                        <span
                          v-for="it in r.itens" :key="it.nome"
                          :class="['ac-item-chip', it.conforme ? 'ac-item-chip--ok' : 'ac-item-chip--nc']"
                        >
                          <q-icon :name="it.conforme ? 'mdi-check' : 'mdi-close'" size="11px" />
                          {{ it.nome }}
                        </span>
                      </div>
                      <div v-if="r.observacao" class="ac-resp-row__obs">{{ r.observacao }}</div>
                    </div>
                    <img
                      v-if="fotoUrl(r.foto_r2_key)"
                      :src="fotoUrl(r.foto_r2_key)!"
                      class="ac-resp-row__foto"
                      @click="abrirFoto(fotoUrl(r.foto_r2_key)!)"
                    />
                  </div>
                </div>
              </template>
            </div>
          </div>
        </div>

        <!-- Ações -->
        <div class="analise-item__actions">
          <template v-if="item.status === 'pendente'">
            <q-btn-dropdown
              split unelevated color="positive" icon="mdi-check" label="Aprovar"
              size="sm" class="q-mr-sm"
              :loading="loadingId === item.id" :disable="loadingId !== null && loadingId !== item.id"
              @click="abrirAcao(item, 'aprovado')"
            >
              <q-list dense style="min-width:250px">
                <q-item-label header class="text-weight-bold">Aprovar e direcionar para a semana</q-item-label>
                <q-item
                  v-for="o in opcoesSemana(item)" :key="o.n" clickable v-close-popup :active="o.atual" active-class="text-primary"
                  @click="aprovarNaSemana(item, o.n)"
                >
                  <q-item-section avatar style="min-width:28px"><q-icon :name="o.atual ? 'mdi-check' : ''" size="16px" /></q-item-section>
                  <q-item-section>
                    {{ o.label }}
                    <q-item-label v-if="o.atual" caption>{{ semanaManual(item) ? "direcionada" : "pela data da foto" }}</q-item-label>
                  </q-item-section>
                </q-item>
                <q-separator />
                <q-item-label header class="text-weight-bold">Aprovar contando no mês</q-item-label>
                <q-item
                  v-for="o in opcoesMes(item)" :key="`a-${o.ano}-${o.mes}`" clickable v-close-popup :active="o.atual" active-class="text-primary"
                  @click="aprovarNoMes(item, o.ano, o.mes)"
                >
                  <q-item-section avatar style="min-width:28px"><q-icon :name="o.atual ? 'mdi-check' : ''" size="16px" /></q-item-section>
                  <q-item-section>
                    {{ o.label }}
                    <q-item-label v-if="o.envio" caption>mês do envio</q-item-label>
                  </q-item-section>
                </q-item>
              </q-list>
            </q-btn-dropdown>
            <q-btn
              unelevated color="negative" icon="mdi-close" label="Reprovar"
              size="sm" class="q-mr-sm"
              :disable="loadingId === item.id"
              @click="abrirAcao(item, 'reprovado')"
            />
          </template>
          <template v-else>
            <q-btn
              v-if="item.status === 'reprovado'"
              :outline="!!avisos[item.id]" :unelevated="!avisos[item.id]" no-caps size="sm" icon="mdi-whatsapp"
              :class="avisos[item.id] ? '' : 'btn-zap'" :color="avisos[item.id] ? 'grey-8' : undefined"
              :label="avisos[item.id] ? 'Avisar de novo' : 'Avisar coordenador'"
              @click="avisarItem(item)"
            />
            <q-btn
              flat size="sm" color="grey-8" icon="mdi-undo-variant" label="Voltar para pendente"
              :loading="loadingId === item.id"
              :disable="loadingId !== null && loadingId !== item.id"
              @click="voltarParaPendente(item)"
            />
            <q-btn
              flat size="sm" color="grey-7"
              :icon="item.status === 'aprovado' ? 'mdi-close' : 'mdi-check'"
              :label="item.status === 'aprovado' ? 'Reverter p/ reprovado' : 'Reverter p/ aprovado'"
              :loading="item.status === 'aprovado' ? false : loadingId === item.id"
              :disable="item.status === 'reprovado' && loadingId !== null"
              @click="abrirAcao(item, item.status === 'aprovado' ? 'reprovado' : 'aprovado')"
            />
          </template>
          <q-btn
            flat icon="mdi-pencil-outline" label="Editar"
            size="sm" color="primary"
            class="q-ml-auto"
            @click="abrirEdicao(item)"
          />
          <q-btn
            v-if="isAdmin"
            flat icon="mdi-delete-outline" label="Apagar"
            size="sm" color="negative"
            @click="abrirDelete(item)"
          />
        </div>
      </div>
    </div>

    <!-- Dialog reprovar (aprovação é direta, sem dialog) -->
    <q-dialog v-model="acaoDialog.open" persistent>
      <q-card style="min-width:340px;max-width:480px;width:100%">
        <q-card-section class="row items-center q-pb-none">
          <q-icon name="mdi-close-circle" color="negative" size="24px" class="q-mr-sm" />
          <div class="text-subtitle1 text-weight-bold">Reprovar Checklist</div>
          <q-space />
          <q-btn flat round dense icon="mdi-close" @click="acaoDialog.open = false" />
        </q-card-section>
        <q-card-section>
          <div class="text-caption text-grey-7 q-mb-sm">
            O colaborador será notificado da reprovação e verá o motivo no PWA.
          </div>
          <q-input
            v-model="acaoDialog.comentario"
            outlined dense type="textarea" rows="3"
            label="Motivo da reprovação *"
            placeholder="Explique o motivo..."
            :disable="acaoDialog.saving"
            autofocus
          />
          <div v-if="acaoDialog.error" class="text-negative text-caption q-mt-xs">
            <q-icon name="mdi-alert-circle-outline" size="14px" /> {{ acaoDialog.error }}
          </div>
        </q-card-section>
        <q-card-actions align="right" class="q-pb-md q-px-md">
          <q-btn flat label="Cancelar" color="grey-7" @click="acaoDialog.open = false" :disable="acaoDialog.saving" />
          <q-btn
            unelevated color="negative" label="Confirmar Reprovação"
            :loading="acaoDialog.saving"
            :disable="!acaoDialog.comentario.trim()"
            @click="confirmarReprovacao"
          />
        </q-card-actions>
      </q-card>
    </q-dialog>

    <!-- Dialog editar checklist -->
    <q-dialog v-model="editDialog.open" persistent>
      <q-card style="width:720px;max-width:96vw;max-height:92vh;display:flex;flex-direction:column">
        <q-card-section class="row items-center q-pb-none">
          <q-icon name="mdi-pencil-outline" color="primary" size="24px" class="q-mr-sm" />
          <div>
            <div class="text-subtitle1 text-weight-bold">Editar Checklist</div>
            <div v-if="editDialog.item" class="text-caption text-grey-6">
              {{ fmtDate(editDialog.item.data) }} · matrícula {{ editDialog.item.matricula }}
            </div>
          </div>
          <q-space />
          <q-btn flat round dense icon="mdi-close" :disable="editDialog.saving" @click="editDialog.open = false" />
        </q-card-section>

        <q-card-section style="overflow:auto;flex:1">
          <div class="text-overline text-grey-6">Cabeçalho</div>
          <div class="row q-col-gutter-sm q-mb-sm">
            <div class="col-12 col-sm-6">
              <q-input v-model="editDialog.equipe" dense outlined label="Equipe / prefixo" />
            </div>
            <div class="col-12 col-sm-3">
              <q-select v-model="editDialog.base" dense outlined label="Base" :options="['BCB','BDC','ITM','PDS','PDT','STI','ADM']" />
            </div>
            <div class="col-12 col-sm-3">
              <q-input v-model="editDialog.observador" dense outlined label="Observador" />
            </div>
          </div>

          <div class="text-overline text-grey-6">Membros</div>
          <div v-for="(m, i) in editDialog.membros" :key="i" class="row q-col-gutter-sm q-mb-xs items-center">
            <div v-for="campo in (['nome', 'matricula'] as const)" :key="campo" :class="campo === 'nome' ? 'col' : 'col-4'">
              <q-input
                v-model="m[campo]" dense outlined :label="campo === 'nome' ? 'Nome' : 'Matrícula'" autocomplete="off"
                @update:model-value="(v) => buscarMembro(i, campo, String(v ?? ''))"
                @blur="fecharSugestoes"
              >
                <q-menu
                  :model-value="sugestoes.idx === i && sugestoes.campo === campo && sugestoes.lista.length > 0"
                  no-focus no-parent-event no-refocus fit anchor="bottom left" self="top left"
                >
                  <q-list dense separator>
                    <q-item
                      v-for="c in sugestoes.lista" :key="c.matricula" clickable
                      @mousedown.prevent @click="escolherMembro(i, c)"
                    >
                      <q-item-section>
                        <q-item-label>{{ c.nome }}</q-item-label>
                        <q-item-label caption>{{ c.matricula }}{{ c.funcao ? ` · ${c.funcao}` : "" }}{{ c.base ? ` · ${c.base}` : "" }}</q-item-label>
                      </q-item-section>
                    </q-item>
                  </q-list>
                </q-menu>
              </q-input>
            </div>
            <div class="col-auto">
              <q-btn flat round dense icon="mdi-close" color="negative" @click="editDialog.membros.splice(i, 1)" />
            </div>
          </div>
          <q-btn
            flat dense size="sm" icon="mdi-plus" label="Adicionar membro" color="primary" class="q-mb-md"
            @click="editDialog.membros.push({ nome: '', matricula: '' })"
          />

          <div class="text-overline text-grey-6">
            Respostas
            <span v-if="editDialog.loadingResp"> · carregando…</span>
            <span v-else> · {{ editDialog.respostas.length }} itens · {{ editDialog.alteradas }} alterado(s)</span>
          </div>
          <q-spinner v-if="editDialog.loadingResp" color="primary" size="22px" />
          <div
            v-for="r in editDialog.respostas" :key="r.pergunta_id"
            class="edit-resp" :class="{ 'edit-resp--changed': respostaAlterada(r) }"
          >
            <div class="edit-resp__pergunta">{{ r.pergunta }}</div>
            <div class="row items-center q-gutter-sm">
              <q-btn-toggle
                v-model="r.resposta" dense unelevated no-caps size="sm"
                toggle-color="primary"
                :options="[{ label: 'Conforme', value: 'conforme' }, { label: 'Não conforme', value: 'nao_conforme' }]"
              />
              <q-input v-model="r.observacao" dense outlined class="col" placeholder="Observação" />
            </div>
          </div>
        </q-card-section>

        <q-card-section v-if="editDialog.error" class="q-py-none">
          <div class="text-negative text-caption">
            <q-icon name="mdi-alert-circle-outline" size="14px" /> {{ editDialog.error }}
          </div>
        </q-card-section>
        <q-card-actions align="right" class="q-pb-md q-px-md">
          <q-btn flat label="Cancelar" color="grey-7" :disable="editDialog.saving" @click="editDialog.open = false" />
          <q-btn
            unelevated color="primary" label="Salvar alterações" :loading="editDialog.saving"
            :disable="editDialog.loadingResp || !editDialog.equipe.trim()" @click="salvarEdicao"
          />
        </q-card-actions>
      </q-card>
    </q-dialog>

    <!-- Lightbox foto -->
    <q-dialog v-model="fotoDialog.open">
      <q-card style="max-width:90vw;max-height:90vh;overflow:hidden;background:transparent;box-shadow:none">
        <img :src="fotoDialog.url" style="max-width:90vw;max-height:90vh;object-fit:contain;border-radius:8px" />
      </q-card>
    </q-dialog>

    <!-- Comparação lado a lado de foto repetida -->
    <ComparacaoFotosDialog
      v-if="comparacao.casos.length"
      v-model="comparacao.open"
      :casos="comparacao.casos"
      :inicial="comparacao.inicial"
      :url-de="fotoUrl"
      @abrir="abrirFoto"
    />

    <!-- Auditoria de fotos repetidas no período -->
    <AuditoriaFotosDialog v-model="auditoriaAberta" :url-de="fotoUrl" @abrir="abrirFoto" @calculadas="recarregar" />

    <!-- Dialog confirmação de apagar -->
    <q-dialog v-model="deleteDialog.open" persistent>
      <q-card style="min-width:320px;max-width:440px;width:100%">
        <q-card-section class="row items-center q-pb-none">
          <q-icon name="mdi-delete-outline" color="negative" size="24px" class="q-mr-sm" />
          <div class="text-subtitle1 text-weight-bold">Apagar Checklist</div>
          <q-space />
          <q-btn flat round dense icon="mdi-close" @click="deleteDialog.open = false" :disable="deleteDialog.deleting" />
        </q-card-section>
        <q-card-section>
          <div class="text-body2">
            Tem certeza que deseja apagar este checklist? Todas as respostas e fotos associadas também serão removidas. Esta ação não pode ser desfeita.
          </div>
          <div v-if="deleteDialog.error" class="text-negative text-caption q-mt-sm">
            <q-icon name="mdi-alert-circle-outline" size="14px" /> {{ deleteDialog.error }}
          </div>
        </q-card-section>
        <q-card-actions align="right" class="q-pb-md q-px-md">
          <q-btn flat label="Cancelar" color="grey-7" @click="deleteDialog.open = false" :disable="deleteDialog.deleting" />
          <q-btn unelevated color="negative" label="Apagar" icon="mdi-delete" :loading="deleteDialog.deleting" @click="confirmarDelete" />
        </q-card-actions>
      </q-card>
    </q-dialog>
  

    <AvisoCoordenadorDialog
      v-model="avisoDialog.open"
      :coordenador="avisoDialog.coordenador"
      :itens="avisoDialog.itens"
      :ctx="avisoCtx"
      :enviado-por="nomeAnalista()"
      :progresso="fila.total ? `${fila.atual} de ${fila.total}` : ''"
      @cancelar="encerrarFila"
      @avisado="aoAvisar"
      @pular="proximoDaFila"
      @contato-salvo="aoSalvarContato"
    />
    <AvisosPendentesDialog v-model="resumoDialog" :grupos="gruposSemAviso" @avisar="avisarGrupo" @todos="avisarTodos" />
  </div>

</template>

<script setup lang="ts">
import { ref, computed, onMounted, reactive, watch } from "vue";
import { persistirFiltros } from "@/lib/filtros-persistentes";
import { useQuasar } from "quasar";
import {
  fetchChecklistsParaAnalise,
  fetchContagemPendentes,
  atualizarStatusChecklist,
  deletarChecklist,
  editarChecklist,
  fetchResponses,
  fetchFotosChecklist,
  fetchContagemEvidencias,
  evidenciasExigidas,
  direcionarSemanaChecklist,
  direcionarMesChecklist,
  reverterChecklistParaPendente,
  dataEnvioReal,
  dataDaFoto,
  mesQueConta,
  semanaDaSub,
  dataReferencia,
  type ChecklistParaAnalise,
  type ResponseRow,
  type FotoChecklistRow,
  type AnaliseStatus,
} from "@/lib/dashboard";
import { carregarColaboradores, sugerirColaboradores, type ColaboradorSugestao } from "@/lib/colaboradores-geral";
import { useAuth } from "@/composables/useAuth";
import { usePapel } from "@/composables/usePapel";
import { rotuloSemana, partesLocais, diaLocalISO, formatarDataHora } from "@/lib/semanas";
import ComparacaoFotosDialog, { type CasoComparacao, type FotoAtual } from "@/components/ComparacaoFotosDialog.vue";
import AuditoriaFotosDialog from "@/components/AuditoriaFotosDialog.vue";
import {
  codigoDaFoto, fetchEnvioDoChecklist, fetchRepeticoesDoChecklist, fetchSubmissionsComFotoRepetida, type FotoRepetida,
} from "@/lib/foto-repetida";
import AvisoCoordenadorDialog from "@/components/AvisoCoordenadorDialog.vue";
import AvisosPendentesDialog from "@/components/AvisosPendentesDialog.vue";
import {
  agruparPorCoordenador, buscarAvisos, carregarAvisoCtx, contatoDe, coordenadorDoItem,
  type AvisoCtx, type AvisoRow, type ContatoCoord, type ItemAviso,
} from "@/lib/aviso-coordenador";

const R2_PUBLIC_BASE = (import.meta.env.VITE_R2_PUBLIC_BASE_URL as string ?? "").replace(/\/$/, "");

const $q = useQuasar();
const { user } = useAuth();
const { isAdmin } = usePapel();
function nomeAnalista(): string {
  return (user.value?.user_metadata?.name as string | undefined)
    ?? user.value?.email
    ?? "Sistema";
}

function fotoUrl(key: string | null | undefined): string | null {
  if (!key) return null;
  if (key.startsWith("http")) return key;
  if (!R2_PUBLIC_BASE) return null;
  return `${R2_PUBLIC_BASE}/${key}`;
}

const AUDITAGEM_LABELS: Record<string, string> = {
  GOMAN: "GOMAN",
  GSTC: "GSTC",
  ADMINISTRATIVO: "Administrativo",
  ALOJAMENTO: "Alojamento",
  LOGISTICA: "Logística",
  OFICINA: "Oficina",
};
function auditagemLabel(a: string) { return AUDITAGEM_LABELS[a] ?? a; }

// ── Dados ─────────────────────────────────────────────────────────────────────
const loading = ref(false);
const loadError = ref<string | null>(null);
const itens = ref<ChecklistParaAnalise[]>([]);
const evidenciasMap = ref<Record<string, number>>({});
/** Checklists com foto igual à de outro checklist (soReenvio: só repete com a mesma equipe no mesmo dia). */
const repetidasMap = ref<Map<string, { soReenvio: boolean }>>(new Map());
function repetidaDe(item: ChecklistParaAnalise) { return repetidasMap.value.get(item.id) ?? null; }
/** Repetição que merece atenção: não é só o mesmo checklist reenviado. */
function repetidaReal(item: ChecklistParaAnalise): boolean {
  const r = repetidaDe(item);
  return !!r && !r.soReenvio;
}
const soRepetidas = ref(false);
const totalRepetidas = computed(() => itens.value.filter((i) => repetidaDe(i)).length);
const auditoriaAberta = ref(false);

function exigidas(item: ChecklistParaAnalise) { return evidenciasExigidas(item.auditagem); }
/** Evidências enviadas (do checklist expandido usa a lista completa; senão, a contagem em lote). */
function evidenciasDe(item: ChecklistParaAnalise): number {
  if (expandedId.value === item.id && !loadingResp.value) {
    return fotosExpand.value.filter((f) => f.sort_order < exigidas(item)).length;
  }
  return evidenciasMap.value[item.id] ?? exigidas(item);
}
function faltamEvidencias(item: ChecklistParaAnalise): number {
  if (ehLegado(item) || !(item.id in evidenciasMap.value)) return 0;
  return Math.max(0, exigidas(item) - evidenciasDe(item));
}
function slotsDe(item: ChecklistParaAnalise): number[] {
  return Array.from({ length: exigidas(item) }, (_, i) => i);
}

// ── Período ───────────────────────────────────────────────────────────────────
const hoje = new Date();
const filtroAno = ref<number | "todos">(hoje.getFullYear());
persistirFiltros("analise-checklists-ano", filtroAno);
const filtroMes = ref<number | "todos">(hoje.getMonth() + 1);
persistirFiltros("analise-checklists-mes", filtroMes);
const anoOpts = [
  { label: "Todos os anos", value: "todos" },
  ...[2024, 2025, 2026].map((a) => ({ label: String(a), value: a })),
];
const mesOpts = [
  { label: "Todos os meses", value: "todos" },
  ...["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"]
    .map((label, i) => ({ label, value: i + 1 })),
];
/** Pendentes que ficam fora do período selecionado (medido na carga). */
const pendentesFora = ref(0);

/** Checklists da base histórica não têm fotos de evidência: nunca contam como "sem evidências". */
function ehLegado(item: ChecklistParaAnalise): boolean {
  return !!(item.resumo as { legado?: unknown } | null)?.legado;
}

let seqCarga = 0;
async function recarregar() {
  const seq = ++seqCarga;
  loading.value = true;
  loadError.value = null;
  try {
    const ano = filtroAno.value === "todos" ? undefined : filtroAno.value;
    const mes = ano === undefined || filtroMes.value === "todos" ? undefined : filtroMes.value;
    const [lista, totalPendentes] = await Promise.all([
      fetchChecklistsParaAnalise({ ano, mes }),
      fetchContagemPendentes().catch(() => null),
    ]);
    if (seq !== seqCarga) return;
    itens.value = lista;
    const naLista = lista.filter((i) => i.status === "pendente").length;
    pendentesFora.value = totalPendentes === null ? 0 : Math.max(0, totalPendentes - naLista);
    // Falha ao contar não bloqueia a tela: sem o número, nada é marcado nem travado
    void carregarAvisos(lista, seq);
    const contagem = await fetchContagemEvidencias(lista.filter((i) => !ehLegado(i))).catch(() => ({}));
    if (seq === seqCarga) evidenciasMap.value = contagem;
    // Selo "Foto repetida": falha ou banco sem a função = sem selo, nunca trava a tela
    const repetidas = await fetchSubmissionsComFotoRepetida(lista.filter((i) => !ehLegado(i)).map((i) => i.id));
    if (seq === seqCarga) repetidasMap.value = repetidas;
  } catch (e) {
    if (seq === seqCarga) loadError.value = (e as Error).message;
  } finally {
    if (seq === seqCarga) loading.value = false;
  }
}

function verTodosPeriodos() {
  filtroAno.value = "todos";
}

onMounted(recarregar);
watch(filtroAno, (a) => { if (a === "todos") filtroMes.value = "todos"; });
watch([filtroAno, filtroMes], recarregar);

// ── Filtros ───────────────────────────────────────────────────────────────────
const filtroStatus = ref<"todos" | AnaliseStatus>("pendente");
persistirFiltros("analise-checklists-status", filtroStatus);
const search = ref("");
const soSemEvidencias = ref(false);

const statusOpts = [
  { value: "todos",    label: "Todos",     icon: "mdi-format-list-bulleted", badgeColor: "grey" },
  { value: "pendente", label: "Pendentes", icon: "mdi-clock-outline",        badgeColor: "warning" },
  { value: "aprovado", label: "Aprovados", icon: "mdi-check-circle",         badgeColor: "positive" },
  { value: "reprovado",label: "Reprovados",icon: "mdi-close-circle",         badgeColor: "negative" },
] as const;

const pendentes  = computed(() => itens.value.filter((i) => i.status === "pendente"));
const aprovados  = computed(() => itens.value.filter((i) => i.status === "aprovado"));
const reprovados = computed(() => itens.value.filter((i) => i.status === "reprovado"));
const taxaAprovacao = computed(() => {
  const analisados = aprovados.value.length + reprovados.value.length;
  return analisados === 0 ? 0 : Math.round((aprovados.value.length / analisados) * 100);
});

const totalPendentes = computed(() => pendentes.value.length + pendentesFora.value);

defineExpose({ recarregar, pendentes, totalPendentes });

function contagem(status: string): number {
  if (status === "todos") return itens.value.length;
  return itens.value.filter((i) => i.status === status).length;
}

const totalSemEvidencias = computed(() => itens.value.filter((i) => faltamEvidencias(i) > 0).length);

const listaFiltrada = computed(() => {
  let lista = filtroStatus.value === "todos" ? itens.value : itens.value.filter((i) => i.status === filtroStatus.value);
  if (soSemEvidencias.value) lista = lista.filter((i) => faltamEvidencias(i) > 0);
  if (soRepetidas.value) lista = lista.filter((i) => repetidaDe(i));
  const q = search.value.toLowerCase().trim();
  if (!q) return lista;
  return lista.filter((i) =>
    [i.base, i.equipe, i.observador, i.auditagem].filter(Boolean).join(" ").toLowerCase().includes(q)
  );
});

// ── Helpers ───────────────────────────────────────────────────────────────────
function statusLabel(s: string) {
  return s === "aprovado" ? "Aprovado" : s === "reprovado" ? "Reprovado" : "Pendente";
}
function statusIcon(s: string) {
  return s === "aprovado" ? "mdi-check-circle" : s === "reprovado" ? "mdi-close-circle" : "mdi-clock-outline";
}
function fmtDate(iso: string) {
  return new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
}

// ── Expandir respostas ──────────────────────────────────────────────────────────
const expandedId = ref<string | null>(null);
const loadingResp = ref(false);
const respostasExpand = ref<ResponseRow[]>([]);
const fotosExpand = ref<FotoChecklistRow[]>([]);

const FOTO_LABELS: Record<number, { icon: string; label: string }> = {
  0: { icon: "mdi-account-group-outline", label: "Selfie com a equipe" },
  1: { icon: "mdi-truck-outline",          label: "Foto da viatura (prefixo)" },
  2: { icon: "mdi-account-hard-hat-outline", label: "Colaboradores em atividade" },
};

async function toggleExpand(id: string) {
  if (expandedId.value === id) { expandedId.value = null; return; }
  expandedId.value = id;
  loadingResp.value = true;
  respostasExpand.value = [];
  fotosExpand.value = [];
  repeticoesExpand.value = new Map();
  try {
    const [respostas, fotos] = await Promise.all([fetchResponses([id]), fetchFotosChecklist(id)]);
    respostasExpand.value = respostas;
    fotosExpand.value = fotos;
    repeticoesExpand.value = await fetchRepeticoesDoChecklist(id, fotos);
  } finally {
    loadingResp.value = false;
  }
}

/** Foto de cada slot de evidência do checklist aberto, e as repetições dela em outros checklists. */
const repeticoesExpand = ref<Map<string, FotoRepetida[]>>(new Map());
function fotoSlot(slot: number): FotoChecklistRow | undefined {
  return fotosExpand.value.find((f) => f.sort_order === slot && f.tipo === "local");
}
function repeticoesDoSlot(slot: number): FotoRepetida[] {
  const f = fotoSlot(slot);
  return f ? repeticoesExpand.value.get(f.id) ?? [] : [];
}

const comparacao = reactive({ open: false, casos: [] as CasoComparacao[], inicial: 0 });
const comparandoId = ref<string | null>(null);

/** Monta um caso de comparação por foto do checklist que tem repetição. */
async function montarCasos(
  item: ChecklistParaAnalise, fotos: FotoChecklistRow[], reps: Map<string, FotoRepetida[]>,
): Promise<CasoComparacao[]> {
  const envio = (await fetchEnvioDoChecklist(item.id)) ?? dataEnvioReal(item);
  const enviadoTexto = diaLocalISO(envio) !== diaLocalISO(item.data) ? formatarDataHora(envio) : null;
  const casos: CasoComparacao[] = [];
  for (const f of fotos) {
    const matches = reps.get(f.id);
    if (f.tipo !== "local" || !matches?.length) continue;
    const atual: FotoAtual = {
      rotulo: FOTO_LABELS[f.sort_order]?.label ?? `Foto adicional ${f.sort_order - 2}`,
      url: fotoUrl(f.r2_key),
      equipe: item.equipe,
      observador: item.observador,
      data: item.data,
      dataTexto: formatarDataHora(item.data),
      enviadoTexto,
      enviadoEm: envio,
      status: item.status,
      codigo: codigoDaFoto(f),
    };
    casos.push({ atual, matches });
  }
  return casos;
}

/** Botão da foto dentro das respostas: abre a comparação já nessa foto. */
async function abrirComparacao(item: ChecklistParaAnalise, slot: number) {
  const casos = await montarCasos(item, fotosExpand.value, repeticoesExpand.value);
  const f = fotoSlot(slot);
  const pos = casos.findIndex((c) => c.atual.codigo === (f ? codigoDaFoto(f) : null));
  comparacao.casos = casos;
  comparacao.inicial = Math.max(0, pos);
  comparacao.open = casos.length > 0;
}

/** Selo "Foto repetida" do cartão: carrega as fotos do checklist e abre a comparação sem precisar expandir. */
async function compararChecklist(item: ChecklistParaAnalise) {
  if (comparandoId.value) return;
  comparandoId.value = item.id;
  try {
    const fotos = await fetchFotosChecklist(item.id);
    const reps = await fetchRepeticoesDoChecklist(item.id, fotos);
    const casos = await montarCasos(item, fotos, reps);
    if (!casos.length) {
      $q.notify({ type: "info", position: "top", timeout: 4000, message: "Não encontrei mais a foto repetida deste checklist." });
      return;
    }
    comparacao.casos = casos;
    comparacao.inicial = 0;
    comparacao.open = true;
  } catch (e) {
    $q.notify({ type: "negative", position: "top", timeout: 6000, message: `Erro ao comparar: ${(e as Error).message}` });
  } finally {
    comparandoId.value = null;
  }
}

/** Aprovar um checklist com foto reaproveitada de outro dia/equipe pede uma confirmação a mais (só avisa, não bloqueia). */
function confirmarRepetida(item: ChecklistParaAnalise): Promise<boolean> {
  if (!repetidaReal(item)) return Promise.resolve(true);
  return new Promise((resolve) => {
    $q.dialog({
      title: "Foto repetida",
      message: "Este checklist tem foto igual à de outro checklist (outra data ou equipe). "
        + "Abra as respostas e use “Foto repetida: comparar” antes de aprovar. Aprovar mesmo assim?",
      ok: { label: "Aprovar mesmo assim", color: "primary", unelevated: true, noCaps: true },
      cancel: { label: "Voltar", flat: true, noCaps: true },
    }).onOk(() => resolve(true)).onCancel(() => resolve(false)).onDismiss(() => resolve(false));
  });
}

// ── Aprovação direta (sem dialog) ─────────────────────────────────────────────
const loadingId = ref<string | null>(null);

async function abrirAcao(item: ChecklistParaAnalise, tipo: AnaliseStatus) {
  if (tipo === "reprovado") {
    acaoDialog.item = item;
    acaoDialog.comentario = "";
    acaoDialog.error = null;
    acaoDialog.open = true;
    return;
  }
  // Sem as evidências obrigatórias não há aprovação: só reprovar (ou pedir novo envio)
  if (tipo === "aprovado" && faltamEvidencias(item) > 0) {
    $q.dialog({
      title: "Não é possível aprovar",
      message: `Este checklist tem ${evidenciasDe(item)} de ${exigidas(item)} fotos de evidência obrigatórias. `
        + "Reprove e peça que o observador refaça o envio com as fotos.",
      ok: { label: "Reprovar", color: "negative", unelevated: true, noCaps: true },
      cancel: { label: "Fechar", flat: true, noCaps: true },
    }).onOk(() => {
      acaoDialog.item = item;
      acaoDialog.comentario = "Não tem evidência fotográfica.";
      acaoDialog.error = null;
      acaoDialog.open = true;
    });
    return;
  }
  // aprovado: executa direto (foto reaproveitada de outro dia/equipe pede confirmação antes)
  if (tipo === "aprovado" && !(await confirmarRepetida(item))) return;
  loadingId.value = item.id;
  try {
    const updated = await atualizarStatusChecklist(item.id, tipo, nomeAnalista(), undefined);
    const idx = itens.value.findIndex((i) => i.id === updated.id);
    if (idx >= 0) itens.value[idx] = { ...itens.value[idx], ...updated };
    const msg = tipo === "aprovado" ? "Checklist aprovado com sucesso!" : "Checklist revertido para aprovado.";
    $q.notify({ type: "positive", message: msg, position: "top", timeout: 3000 });
  } catch (e) {
    $q.notify({ type: "negative", message: `Erro: ${(e as Error).message}`, position: "top", timeout: 6000 });
  } finally {
    loadingId.value = null;
  }
}

// ── Dialog reprovar ───────────────────────────────────────────────────────────
const acaoDialog = reactive({
  open: false,
  item: null as ChecklistParaAnalise | null,
  comentario: "",
  saving: false,
  error: null as string | null,
});

async function confirmarReprovacao() {
  if (!acaoDialog.item) return;
  acaoDialog.saving = true;
  acaoDialog.error = null;
  try {
    const updated = await atualizarStatusChecklist(
      acaoDialog.item.id, "reprovado",
      nomeAnalista(),
      acaoDialog.comentario.trim()
    );
    const idx = itens.value.findIndex((i) => i.id === updated.id);
    if (idx >= 0) itens.value[idx] = { ...itens.value[idx], ...updated };
    acaoDialog.open = false;
    avisarItem(idx >= 0 ? itens.value[idx]! : updated);
  } catch (e) {
    acaoDialog.error = (e as Error).message;
  } finally {
    acaoDialog.saving = false;
  }
}

// ── Direcionar a observação para uma semana ───────────────────────────────────
// Por padrão a semana vem da data da foto; quem valida pode direcionar para outra semana do mês (resumo.semanaManual).
const MESES_CURTO = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

function semanaManual(item: ChecklistParaAnalise): boolean {
  return !!(item.resumo as { semanaManual?: unknown } | null)?.semanaManual;
}
function semanaDoItem(item: ChecklistParaAnalise): 1 | 2 | 3 | 4 {
  return semanaDaSub(item);
}
function opcoesSemana(item: ChecklistParaAnalise): { n: 1 | 2 | 3 | 4; label: string; atual: boolean }[] {
  const { ano, mes } = partesLocais(dataReferencia(item));
  const atual = semanaDoItem(item);
  return ([1, 2, 3, 4] as const).map((n) => ({ n, label: `${rotuloSemana(ano, mes, n)} · ${MESES_CURTO[mes - 1] ?? ""}`, atual: n === atual }));
}

/** Desfaz a aprovação (ou reprovação) feita por engano: o checklist volta para a fila de validação. */
function voltarParaPendente(item: ChecklistParaAnalise) {
  $q.dialog({
    title: "Voltar para pendente?",
    message: `Este checklist ${item.status === "aprovado" ? "aprovado" : "reprovado"} volta para a fila de validação e some o registro de quem analisou.`,
    cancel: { label: "Cancelar", flat: true },
    ok: { label: "Voltar para pendente", color: "primary" },
    persistent: true,
  }).onOk(async () => {
    loadingId.value = item.id;
    try {
      const updated = await reverterChecklistParaPendente(item.id);
      const idx = itens.value.findIndex((i) => i.id === updated.id);
      if (idx >= 0) itens.value[idx] = { ...itens.value[idx], ...updated };
      $q.notify({ type: "positive", message: "Checklist voltou para pendente.", position: "top", timeout: 3000 });
    } catch (e) {
      $q.notify({ type: "negative", message: `Erro: ${(e as Error).message}`, position: "top", timeout: 6000 });
    } finally {
      loadingId.value = null;
    }
  });
}

// ── Direcionar a observação para um mês ───────────────────────────────────────
// Observações da última semana do mês anterior lançadas no mês seguinte: quem valida escolhe em qual mês elas contam.
const MESES_NOME = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

function rotuloMes(m: { ano: number; mes: number }): string {
  return `${MESES_NOME[m.mes - 1] ?? m.mes}/${m.ano}`;
}
function mesDirecionado(item: ChecklistParaAnalise): boolean {
  return !!(item.resumo as { dataEnvioOriginal?: unknown } | null)?.dataEnvioOriginal;
}
/** O mês do envio e os 3 anteriores. */
function opcoesMes(item: ChecklistParaAnalise): { ano: number; mes: number; label: string; atual: boolean; envio: boolean }[] {
  const envio = mesQueConta({ data: dataEnvioReal(item) });
  const atual = mesQueConta(item);
  return [0, 1, 2, 3].map((voltar) => {
    const d = new Date(envio.ano, envio.mes - 1 - voltar, 1);
    const ano = d.getFullYear();
    const mes = d.getMonth() + 1;
    return { ano, mes, label: rotuloMes({ ano, mes }), atual: ano === atual.ano && mes === atual.mes, envio: voltar === 0 };
  });
}

async function gravarMes(item: ChecklistParaAnalise, ano: number, mes: number): Promise<ChecklistParaAnalise> {
  const atualizado = await direcionarMesChecklist(item.id, item.data, item.resumo as unknown as Record<string, unknown>, ano, mes);
  const idx = itens.value.findIndex((i) => i.id === atualizado.id);
  if (idx >= 0) itens.value[idx] = { ...itens.value[idx], ...atualizado };
  return idx >= 0 ? itens.value[idx]! : atualizado;
}

async function direcionarMes(item: ChecklistParaAnalise, ano: number, mes: number) {
  const atual = mesQueConta(item);
  if (atual.ano === ano && atual.mes === mes) return;
  loadingId.value = item.id;
  try {
    await gravarMes(item, ano, mes);
    $q.notify({
      type: "positive", position: "top", timeout: 4000,
      message: `Observação passa a contar em ${rotuloMes({ ano, mes })}.`,
      caption: "Ela sai desta lista se o filtro de mês for outro; a data de envio real continua no cartão.",
    });
  } catch (e) {
    $q.notify({ type: "negative", message: `Erro: ${(e as Error).message}`, position: "top", timeout: 6000 });
  } finally {
    loadingId.value = null;
  }
}

/** Aprova e já faz a observação contar no mês escolhido. */
async function aprovarNoMes(item: ChecklistParaAnalise, ano: number, mes: number) {
  if (faltamEvidencias(item) > 0) { void abrirAcao(item, "aprovado"); return; } // mesmo bloqueio da aprovação direta
  if (!(await confirmarRepetida(item))) return;
  loadingId.value = item.id;
  try {
    const atual = mesQueConta(item);
    const comMes = atual.ano === ano && atual.mes === mes ? item : await gravarMes(item, ano, mes);
    const updated = await atualizarStatusChecklist(comMes.id, "aprovado", nomeAnalista(), undefined);
    const idx = itens.value.findIndex((i) => i.id === updated.id);
    if (idx >= 0) itens.value[idx] = { ...itens.value[idx], ...updated };
    $q.notify({ type: "positive", message: `Checklist aprovado e contado em ${rotuloMes({ ano, mes })}.`, position: "top", timeout: 3000 });
  } catch (e) {
    $q.notify({ type: "negative", message: `Erro: ${(e as Error).message}`, position: "top", timeout: 6000 });
  } finally {
    loadingId.value = null;
  }
}

/** Grava a semana escolhida (null = volta ao automático) e atualiza o cartão. Devolve o checklist atualizado. */
async function gravarSemana(item: ChecklistParaAnalise, semana: 1 | 2 | 3 | 4 | null): Promise<ChecklistParaAnalise> {
  const atualizado = await direcionarSemanaChecklist(item.id, item.resumo as unknown as Record<string, unknown>, semana);
  const idx = itens.value.findIndex((i) => i.id === atualizado.id);
  if (idx >= 0) itens.value[idx] = { ...itens.value[idx], ...atualizado };
  return idx >= 0 ? itens.value[idx]! : atualizado;
}

async function direcionar(item: ChecklistParaAnalise, semana: 1 | 2 | 3 | 4 | null) {
  loadingId.value = item.id;
  try {
    await gravarSemana(item, semana);
    $q.notify({
      type: "positive", position: "top", timeout: 2500,
      message: semana === null ? "Semana voltou ao automático (pela data da foto)." : `Observação direcionada para a ${semana}ª semana.`,
    });
  } catch (e) {
    $q.notify({ type: "negative", message: `Erro: ${(e as Error).message}`, position: "top", timeout: 6000 });
  } finally {
    loadingId.value = null;
  }
}

/** Aprova e já direciona para a semana escolhida. Se a aprovação falhar depois de gravar a semana, a semana fica salva. */
async function aprovarNaSemana(item: ChecklistParaAnalise, semana: 1 | 2 | 3 | 4) {
  if (faltamEvidencias(item) > 0) { void abrirAcao(item, "aprovado"); return; } // mesmo bloqueio da aprovação direta
  if (!(await confirmarRepetida(item))) return;
  loadingId.value = item.id;
  try {
    const comSemana = semana === semanaDoItem(item) && !semanaManual(item) ? item : await gravarSemana(item, semana);
    const updated = await atualizarStatusChecklist(comSemana.id, "aprovado", nomeAnalista(), undefined);
    const idx = itens.value.findIndex((i) => i.id === updated.id);
    if (idx >= 0) itens.value[idx] = { ...itens.value[idx], ...updated };
    $q.notify({ type: "positive", message: `Checklist aprovado e direcionado para a ${semana}ª semana.`, position: "top", timeout: 3000 });
  } catch (e) {
    $q.notify({ type: "negative", message: `Erro: ${(e as Error).message}`, position: "top", timeout: 6000 });
  } finally {
    loadingId.value = null;
  }
}

// ── Aviso ao coordenador ──────────────────────────────────────────────────────
const avisoCtx = ref<AvisoCtx>({ contatos: [], porMatricula: new Map() });
const avisos = ref<Record<string, AvisoRow>>({});
const avisoDialog = reactive({ open: false, coordenador: null as string | null, itens: [] as ItemAviso[] });
const resumoDialog = ref(false);
/** Só mostra "sem aviso" depois de ler o registro: sem ele (ex.: falha de rede) a tela não afirma nada. */
const avisosOk = ref(false);
let avisoCtxCarregado = false;

/** Reprovações antigas não entram na cobrança de aviso (avisar por semanas depois só gera ruído); o botão do cartão continua disponível. */
const DIAS_PARA_AVISAR = 7;
function recente(item: ChecklistParaAnalise): boolean {
  return !!item.data_analise && Date.now() - new Date(item.data_analise).getTime() <= DIAS_PARA_AVISAR * 86_400_000;
}

/** Falha aqui (ex.: tabela ainda não criada) não pode travar a validação: a tela só fica sem o aviso. */
async function carregarAvisos(lista: ChecklistParaAnalise[], seq: number) {
  const ids = lista.filter((i) => i.status === "reprovado").map((i) => i.id);
  const [ctx, rows] = await Promise.all([
    avisoCtxCarregado ? null : carregarAvisoCtx().catch(() => null),
    ids.length ? buscarAvisos(ids).catch(() => null) : {},
  ]);
  if (seq !== seqCarga) return;
  if (ctx) { avisoCtx.value = ctx; avisoCtxCarregado = true; }
  if (rows) { avisos.value = rows; avisosOk.value = true; }
}

function itemAviso(item: ChecklistParaAnalise): ItemAviso {
  return { item, motivo: item.comentario_analise ?? "" };
}

function abrirAviso(lista: ItemAviso[], coordenador: string | null) {
  avisoDialog.itens = lista;
  avisoDialog.coordenador = coordenador;
  avisoDialog.open = true;
}

function avisarItem(item: ChecklistParaAnalise) {
  abrirAviso([itemAviso(item)], coordenadorDoItem(item, avisoCtx.value));
}

// Cópias reprovadas pelo banco (envio repetido) não são falha da equipe: não pedem aviso ao coordenador
const reprovadosSemAviso = computed(() => reprovados.value.filter((i) => !avisos.value[i.id] && recente(i) && i.analisado_por !== "Sistema"));
const gruposSemAviso = computed(() =>
  [...agruparPorCoordenador(reprovadosSemAviso.value.map(itemAviso), avisoCtx.value)]
    .map(([coordenador, lista]) => ({
      coordenador,
      itens: lista,
      temTelefone: !!contatoDe(coordenador, avisoCtx.value)?.telefone,
    }))
    .sort((a, b) => b.itens.length - a.itens.length),
);

function avisarGrupo(coordenador: string) {
  const g = gruposSemAviso.value.find((x) => x.coordenador === coordenador);
  if (!g) return;
  resumoDialog.value = false;
  fila.restantes = [];
  fila.total = 0;
  abrirAviso(g.itens, coordenador || null);
}

// Fila de avisos em sequência: abre um coordenador por vez (o analista confirma o envio no WhatsApp de cada um).
// Fechar no X encerra a fila; "Pular" segue para o próximo.
const fila = reactive({ restantes: [] as string[], total: 0, atual: 0 });

function avisarTodos() {
  const nomes = gruposSemAviso.value.filter((g) => g.coordenador && g.temTelefone).map((g) => g.coordenador);
  if (!nomes.length) return;
  resumoDialog.value = false;
  fila.restantes = nomes;
  fila.total = nomes.length;
  fila.atual = 0;
  proximoDaFila();
}

function proximoDaFila() {
  while (fila.restantes.length) {
    const nome = fila.restantes.shift()!;
    const g = gruposSemAviso.value.find((x) => x.coordenador === nome);
    if (!g) continue;
    fila.atual = fila.total - fila.restantes.length;
    // espera a animação de fechar do diálogo anterior (~300 ms) antes de reabrir com o próximo
    setTimeout(() => abrirAviso(g.itens, nome), 450);
    return;
  }
  fila.total = 0;
}

function encerrarFila() {
  fila.restantes = [];
  fila.total = 0;
}

function aoAvisar(rows: AvisoRow[]) {
  const novo = { ...avisos.value };
  for (const r of rows) novo[r.submission_id] = r;
  avisos.value = novo;
  if (fila.total) proximoDaFila();
}

function aoSalvarContato(c: ContatoCoord) {
  const outros = avisoCtx.value.contatos.filter((x) => x.nome !== c.nome);
  avisoCtx.value = { ...avisoCtx.value, contatos: [...outros, c].sort((a, b) => a.nome.localeCompare(b.nome)) };
}

// ── Dialog editar ─────────────────────────────────────────────────────────────
type RespostaEdit = {
  pergunta_id: string;
  pergunta: string;
  resposta: "conforme" | "nao_conforme";
  observacao: string | null;
  _orig: { resposta: "conforme" | "nao_conforme"; observacao: string | null };
};

const editDialog = reactive({
  open: false,
  item: null as ChecklistParaAnalise | null,
  equipe: "",
  base: "",
  observador: "",
  membros: [] as { nome: string; matricula: string }[],
  respostas: [] as RespostaEdit[],
  loadingResp: false,
  saving: false,
  error: null as string | null,
  alteradas: 0,
});

// Sugestões de colaborador (nome ou matrícula) ao editar os membros da equipe: escolher preenche nome e matrícula.
let colaboradores: ColaboradorSugestao[] = [];
const sugestoes = reactive({ idx: -1, campo: "nome" as "nome" | "matricula", lista: [] as ColaboradorSugestao[] });

function buscarMembro(i: number, campo: "nome" | "matricula", texto: string) {
  sugestoes.idx = i;
  sugestoes.campo = campo;
  sugestoes.lista = sugerirColaboradores(colaboradores, texto);
}

function fecharSugestoes() {
  sugestoes.lista = [];
  sugestoes.idx = -1;
}

function escolherMembro(i: number, c: ColaboradorSugestao) {
  editDialog.membros[i] = { nome: c.nome, matricula: c.matricula };
  fecharSugestoes();
}

const normObs = (v: string | null | undefined) => (v ?? "").trim();
function respostaAlterada(r: RespostaEdit) {
  return r.resposta !== r._orig.resposta || normObs(r.observacao) !== normObs(r._orig.observacao);
}

async function abrirEdicao(item: ChecklistParaAnalise) {
  editDialog.item = item;
  editDialog.equipe = item.equipe ?? "";
  editDialog.base = item.base ?? "";
  editDialog.observador = item.observador ?? "";
  editDialog.membros = (item.membros ?? []).map((m) => ({ nome: m.nome, matricula: m.matricula }));
  fecharSugestoes();
  void carregarColaboradores().then((l) => { colaboradores = l; });
  editDialog.respostas = [];
  editDialog.error = null;
  editDialog.open = true;
  editDialog.loadingResp = true;
  try {
    const resp = await fetchResponses([item.id]);
    editDialog.respostas = resp.map((r) => ({
      pergunta_id: r.pergunta_id,
      pergunta: r.pergunta,
      resposta: r.resposta,
      observacao: r.observacao,
      _orig: { resposta: r.resposta, observacao: r.observacao },
    }));
  } catch (e) {
    editDialog.error = (e as Error).message;
  } finally {
    editDialog.loadingResp = false;
  }
}

watch(
  () => editDialog.respostas.map((r) => `${r.resposta}|${r.observacao ?? ""}`).join("§"),
  () => { editDialog.alteradas = editDialog.respostas.filter(respostaAlterada).length; },
);

async function salvarEdicao() {
  const item = editDialog.item;
  if (!item) return;
  editDialog.saving = true;
  editDialog.error = null;
  try {
    const membros = editDialog.membros
      .map((m) => ({ nome: m.nome.trim(), matricula: m.matricula.trim() }))
      .filter((m) => m.nome || m.matricula);
    const updated = await editarChecklist(item, {
      equipe: editDialog.equipe,
      base: editDialog.base,
      observador: editDialog.observador,
      membros,
      respostas: editDialog.respostas.filter(respostaAlterada).map((r) => ({
        pergunta_id: r.pergunta_id,
        resposta: r.resposta,
        observacao: normObs(r.observacao) || null,
      })),
    });
    const idx = itens.value.findIndex((i) => i.id === updated.id);
    if (idx >= 0) itens.value[idx] = { ...itens.value[idx], ...updated };
    if (expandedId.value === item.id) {
      respostasExpand.value = await fetchResponses([item.id]);
    }
    editDialog.open = false;
    $q.notify({ type: "positive", message: "Checklist atualizado.", position: "top", timeout: 3000 });
  } catch (e) {
    editDialog.error = (e as Error).message;
  } finally {
    editDialog.saving = false;
  }
}

// ── Frequência: mesmo observador + mesma equipe na semana / no mês ────────────
function weekKey(iso: string): string {
  const d = new Date(diaLocalISO(iso));
  const day = d.getDay();
  // recua até segunda-feira (day 1); domingo (0) recua 6
  d.setDate(d.getDate() - (day === 0 ? 6 : day - 1));
  return d.toISOString().slice(0, 10);
}
/** A foto foi tirada num dia diferente do envio (é a data dela que define a semana). */
function fotoEmOutroDia(item: ChecklistParaAnalise): boolean {
  const foto = dataDaFoto(item);
  return foto !== item.data && diaLocalISO(foto) !== diaLocalISO(dataEnvioReal(item));
}
function monthKey(iso: string): string { return diaLocalISO(iso).slice(0, 7); }

const frequenciaMap = computed<Record<string, { semana: number; mes: number }>>(() => {
  const sc: Record<string, number> = {};
  const mc: Record<string, number> = {};
  for (const it of itens.value) {
    const obs = (it.observador ?? "").trim();
    const eq  = (it.equipe ?? "").trim();
    const sk  = `${obs}§${eq}§${weekKey(it.data)}`;
    const mk  = `${obs}§${eq}§${monthKey(it.data)}`;
    sc[sk] = (sc[sk] ?? 0) + 1;
    mc[mk] = (mc[mk] ?? 0) + 1;
  }
  const out: Record<string, { semana: number; mes: number }> = {};
  for (const it of itens.value) {
    const obs = (it.observador ?? "").trim();
    const eq  = (it.equipe ?? "").trim();
    const sk  = `${obs}§${eq}§${weekKey(it.data)}`;
    const mk  = `${obs}§${eq}§${monthKey(it.data)}`;
    out[it.id] = { semana: sc[sk] ?? 1, mes: mc[mk] ?? 1 };
  }
  return out;
});

function freqDe(item: ChecklistParaAnalise) {
  return frequenciaMap.value[item.id] ?? { semana: 1, mes: 1 };
}

// ── Lightbox ──────────────────────────────────────────────────────────────────
const fotoDialog = reactive({ open: false, url: "" });
function abrirFoto(url: string) { fotoDialog.url = url; fotoDialog.open = true; }

// ── Dialog apagar ─────────────────────────────────────────────────────────────
const deleteDialog = reactive({
  open: false,
  item: null as ChecklistParaAnalise | null,
  deleting: false,
  error: null as string | null,
});

function abrirDelete(item: ChecklistParaAnalise) {
  if (!isAdmin.value) return;
  deleteDialog.item = item;
  deleteDialog.error = null;
  deleteDialog.open = true;
}

async function confirmarDelete() {
  if (!deleteDialog.item) return;
  deleteDialog.deleting = true;
  deleteDialog.error = null;
  try {
    await deletarChecklist(deleteDialog.item.id, deleteDialog.item.client_id);
    itens.value = itens.value.filter((i) => i.id !== deleteDialog.item!.id);
    deleteDialog.open = false;
  } catch (e) {
    deleteDialog.error = (e as Error).message;
  } finally {
    deleteDialog.deleting = false;
  }
}
</script>

<style scoped lang="scss">
$brand: #8B1C2B;
$border: #e2e8f0;
$inactive-bg: #f1f5f9;
$inactive-text: #475569;

.ac-tab { }

// ── KPI cards (compactos) ────────────────────────────────────────────────────
.kpi-row {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 10px;
  @media (max-width: 700px) { grid-template-columns: repeat(2, 1fr); }
}
.kpi-mini {
  display: flex; align-items: center; gap: 8px;
  background: #fff; border: 1.5px solid $border; border-radius: 10px;
  padding: 10px 12px;

  &__icon {
    color: var(--kc);
    background: var(--kbg);
    border-radius: 8px; padding: 6px; flex-shrink: 0;
  }
  &__value { font-size: 18px; font-weight: 800; color: var(--kc); line-height: 1; }
  &__label { font-size: 11px; font-weight: 600; color: #64748b; margin-left: 2px; }
}

// ── Filtro pills ──────────────────────────────────────────────────────────────
.pill {
  display: inline-flex; align-items: center;
  height: 32px; padding: 0 14px;
  border: 1.5px solid $border; border-radius: 999px;
  background: $inactive-bg; color: $inactive-text;
  font-size: 12px; font-weight: 500; cursor: pointer; outline: none;
  transition: background .18s, color .18s, border-color .18s, box-shadow .18s;
  &:hover:not(.pill--active) { border-color: $brand; color: $brand; background: rgba($brand,.05); }
  &--active { background: $brand; color: #fff; border-color: $brand; box-shadow: 0 2px 8px rgba($brand,.35); font-weight: 600; }
}
.search-input {
  :deep(.q-field__control) { height: 32px; min-height: 32px; border-radius: 8px; }
  :deep(.q-field__native) { font-size: 12px; }
  :deep(.q-field__prepend) { height: 32px; }
}

// ── Lista ─────────────────────────────────────────────────────────────────────
.analise-list { display: flex; flex-direction: column; gap: 12px; }
.analise-empty { display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 60px 20px; }

.analise-item {
  background: #fff; border-radius: 12px;
  border: 1.5px solid $border;
  padding: 14px 16px;
  transition: box-shadow .2s;
  &:hover { box-shadow: 0 4px 16px rgba(0,0,0,.07); }

  &--pendente  { border-left: 4px solid #d97706; }
  &--aprovado  { border-left: 4px solid #16a34a; }
  &--reprovado { border-left: 4px solid #dc2626; }
}

.analise-item__header {
  display: flex; align-items: center; justify-content: space-between;
  flex-wrap: wrap; gap: 6px; margin-bottom: 10px;
}
.analise-item__meta { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.sem-badge {
  display: inline-flex; align-items: center; gap: 4px; cursor: pointer;
  padding: 2px 8px; border-radius: 999px; border: 1px solid #e2e8f0; background: #fff;
  font-size: 11px; font-weight: 700; color: #475569; white-space: nowrap;
  &:hover { border-color: #94a3b8; }
  &--manual { background: #eff6ff; border-color: #bfdbfe; color: #1d4ed8; }
}
.ev-badge {
  display: inline-flex; align-items: center;
  font-size: 11px; font-weight: 700;
  padding: 2px 8px; border-radius: 999px;
  &--none { background: rgba(220,38,38,.14); color: #dc2626; }
  &--part { background: rgba(217,119,6,.15); color: #d97706; }
}
.rep-badge {
  display: inline-flex; align-items: center;
  &--btn { border: 0; cursor: pointer; font-family: inherit; &:hover { filter: brightness(1.15); text-decoration: underline; } &:disabled { cursor: wait; opacity: .7; } }
  &__ver { margin-left: 6px; padding-left: 6px; border-left: 1px solid currentColor; font-weight: 600; opacity: .85; }
  font-size: 11px; font-weight: 700;
  padding: 2px 8px; border-radius: 999px;
  &--real { background: rgba(234,88,12,.15); color: #c2410c; }
  &--reenvio { background: rgba(100,116,139,.16); color: #475569; }
}
.analise-item__date { font-size: 11px; color: var(--poc-muted); white-space: nowrap; text-align: right; }
.analise-item__date-foto { margin-top: 2px; font-weight: 700; color: #1d4ed8; }

.analise-item__body { display: flex; flex-direction: column; gap: 10px; }
.analise-item__enviado { font-size: 12px; color: #64748b; display: flex; align-items: center; flex-wrap: wrap; gap: 4px; }

.checklist-resumo { display: flex; gap: 8px; flex-wrap: wrap; }
.cr-chip {
  display: inline-flex; align-items: center; gap: 4px;
  padding: 4px 10px; border-radius: 8px;
  font-size: 11.5px; font-weight: 600;
  &--total { background: #f1f5f9; color: #475569; }
  &--ok    { background: #f0fdf4; color: #15803d; }
  &--nc    { background: #fef2f2; color: #991b1b; }
}

.analise-item__comentario {
  display: flex; align-items: flex-start; gap: 6px;
  font-size: 12px; padding: 8px 12px; border-radius: 8px;
  &--aprovado  { background: #f0fdf4; color: #15803d; border: 1px solid rgba(22,163,74,.2); }
  &--reprovado { background: #fef2f2; color: #991b1b; border: 1px solid rgba(220,38,38,.2); }
  &--pendente  { background: #fffbeb; color: #92400e; border: 1px solid rgba(217,119,6,.2); }
}

.aviso-linha {
  display: flex; align-items: center; gap: 6px;
  font-size: 12px; margin-top: 8px; padding: 6px 10px; border-radius: 8px;
  &--ok   { background: #f0fdf4; color: #15803d; }
  &--pend { background: #fffbeb; color: #92400e; }
}
.btn-zap { background: #128c4a; color: #fff; &:hover { background: #0f7a40; } }

.analise-item__actions { display: flex; align-items: center; margin-top: 12px; padding-top: 10px; border-top: 1px solid $border; flex-wrap: wrap; gap: 6px; }

// ── Expand respostas ───────────────────────────────────────────────────────────
.ac-expand__btn {
  display: inline-flex; align-items: center; gap: 4px;
  background: none; border: none; cursor: pointer;
  font-size: 12px; font-weight: 600; color: $brand;
  padding: 2px 0;
}
.ac-expand__body { margin-top: 8px; padding: 10px 12px; background: #f8fafc; border-radius: 8px; }
.ac-resp-list { display: flex; flex-direction: column; gap: 8px; }
.ac-resp-row { display: flex; align-items: flex-start; gap: 8px; }
.ac-resp-row__text { flex: 1; min-width: 0; }
.ac-resp-row__pergunta { font-size: 12px; color: #334155; font-weight: 500; }
.ac-resp-row__itens { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 4px; }
.ac-resp-row__obs { font-size: 11px; color: #64748b; margin-top: 2px; }
.ac-resp-row__foto { width: 44px; height: 44px; object-fit: cover; border-radius: 6px; cursor: zoom-in; flex-shrink: 0; }

.ac-nc-item__itens { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 5px; }

.ac-item-chip {
  display: inline-flex; align-items: center; gap: 3px;
  padding: 2px 7px; border-radius: 999px;
  font-size: 11px; font-weight: 600;
  &--ok { background: #f0fdf4; color: #15803d; border: 1px solid #bbf7d0; }
  &--nc { background: #fef2f2; color: #991b1b; border: 1px solid #fecaca; }
}

// ── Badges ────────────────────────────────────────────────────────────────────
.status-badge {
  display: inline-flex; align-items: center;
  padding: 3px 10px; border-radius: 999px;
  font-size: 11px; font-weight: 700; white-space: nowrap;
  &--pendente  { background: #fef9c3; color: #854d0e; }
  &--aprovado  { background: #dcfce7; color: #15803d; }
  &--reprovado { background: #fee2e2; color: #991b1b; }
}
.aud-badge {
  display: inline-block; padding: 2px 8px; border-radius: 999px;
  background: #ede9fe; color: #6d28d9;
  font-size: 10.5px; font-weight: 600; white-space: nowrap;
}
.base-badge {
  display: inline-block; padding: 2px 8px; border-radius: 6px;
  background: rgba($brand,.1); color: $brand;
  font-size: 11px; font-weight: 700; letter-spacing: .5px;
}
.td-mono { font-variant-numeric: tabular-nums; }

// ── Badges de frequência ──────────────────────────────────────────────────────
.freq-badge {
  display: inline-flex; align-items: center; gap: 4px;
  padding: 2px 8px; border-radius: 999px;
  font-size: 11px; font-weight: 700; white-space: nowrap;
  cursor: default;

  &--semana {
    background: rgba(234,179,8,.18);
    color: #854d0e;
    border: 1px solid rgba(234,179,8,.4);
  }
  &--mes {
    background: rgba(59,130,246,.14);
    color: #1d4ed8;
    border: 1px solid rgba(59,130,246,.3);
  }
}
.body--dark {
  .freq-badge--semana { background: rgba(234,179,8,.18); color: #fbbf24; border-color: rgba(234,179,8,.35); }
  .freq-badge--mes    { background: rgba(59,130,246,.18); color: #60a5fa; border-color: rgba(59,130,246,.35); }
}

// ── Evidências Obrigatórias ───────────────────────────────────────────────────
.ac-evidencias {
  border: 1.5px solid #e2e8f0; border-radius: 12px;
  overflow: hidden; background: #f8fafc;

  &__header {
    display: flex; align-items: center;
    padding: 10px 14px;
    background: #fff;
    border-bottom: 1px solid #e2e8f0;
    font-size: 11px; font-weight: 700; color: #64748b; letter-spacing: .8px;
  }
  &__count {
    margin-left: auto;
    font-size: 13px; font-weight: 800;
    &--ok   { color: #16a34a; }
    &--warn { color: #d97706; }
  }
  &__grid {
    display: grid; grid-template-columns: repeat(3, 1fr);
    gap: 10px; padding: 10px;
    @media (max-width: 700px) { grid-template-columns: 1fr; }
  }
}

.ac-ev-card {
  position: relative; border-radius: 8px; overflow: hidden;
  background: #fff; border: 1.5px solid #e2e8f0;
  box-shadow: 0 1px 4px rgba(0,0,0,.06);

  &--filled { }
  &--empty {
    display: flex; flex-direction: column;
    align-items: center; justify-content: center;
    min-height: 130px; gap: 8px;
    border-style: dashed; border-color: #cbd5e1;
    background: #f8fafc;
  }

  &__img {
    width: 100%; aspect-ratio: 3/4;
    object-fit: contain; background: #111;
    display: block; cursor: zoom-in;
  }

  &__caption {
    position: absolute; bottom: 0; left: 0; right: 0;
    background: linear-gradient(transparent, rgba(0,0,0,.72));
    color: #fff; padding: 20px 10px 8px;
    font-size: 11px; font-weight: 600;
    display: flex; align-items: center; gap: 4px;
    pointer-events: none;
  }

  &__num { font-weight: 800; opacity: .8; }

  &__badge {
    position: absolute; top: 7px; right: 7px;
    width: 22px; height: 22px; border-radius: 50%;
    display: flex; align-items: center; justify-content: center;
    box-shadow: 0 1px 4px rgba(0,0,0,.25);
    &--ok   { background: #16a34a; color: #fff; }
    &--miss { background: #d97706; color: #fff; }
  }

  &__code {
    position: absolute; top: 7px; left: 7px;
    background: rgba(0,0,0,.62); color: #fff;
    font: 700 10.5px ui-monospace, monospace; letter-spacing: .03em;
    padding: 2px 6px; border-radius: 6px; pointer-events: none;
  }
  &__rep {
    display: flex; align-items: center; justify-content: center; gap: 5px;
    width: 100%; border: 0; border-top: 1.5px solid rgba(217,119,6,.35);
    background: rgba(217,119,6,.14); color: #92400e;
    font: 700 11.5px inherit; padding: 6px 8px; cursor: pointer;
    &:hover { background: rgba(217,119,6,.24); }
  }

  &__empty-icon { color: #cbd5e1; }
  &__empty-label {
    font-size: 11.5px; color: var(--poc-muted); font-weight: 500;
    text-align: center; padding: 0 8px;
    display: flex; align-items: center; gap: 3px;
  }
}

// ── Não Conformidades destaque ────────────────────────────────────────────────
.ac-ncs {
  border: 1.5px solid rgba(220,38,38,.3); border-radius: 10px;
  overflow: hidden; background: #fff8f8;

  &__header {
    display: flex; align-items: center;
    padding: 8px 12px;
    background: #fef2f2;
    border-bottom: 1px solid rgba(220,38,38,.2);
    font-size: 11px; font-weight: 700; color: #991b1b; letter-spacing: .5px;
  }
  &__count {
    margin-left: 6px;
    background: #dc2626; color: #fff;
    border-radius: 999px; padding: 0 7px;
    font-size: 11px; font-weight: 700;
  }
  &__list { display: flex; flex-direction: column; gap: 0; }
}

.ac-nc-item {
  display: flex; align-items: flex-start; gap: 10px;
  padding: 10px 12px;
  border-bottom: 1px solid rgba(220,38,38,.1);
  &:last-child { border-bottom: none; }

  &__icon { flex-shrink: 0; margin-top: 2px; }
  &__body { flex: 1; min-width: 0; }
  &__pergunta { font-size: 12.5px; font-weight: 600; color: #7f1d1d; }
  &__obs {
    font-size: 11.5px; color: #991b1b;
    margin-top: 3px; display: flex; align-items: center;
    background: rgba(220,38,38,.06); border-radius: 4px;
    padding: 3px 6px;
  }
  &__atrib {
    font-size: 11px; color: #b91c1c; margin-top: 3px;
    display: flex; align-items: center;
  }
  &__foto {
    width: 72px; height: 72px;
    object-fit: cover; border-radius: 6px;
    cursor: zoom-in; flex-shrink: 0;
    border: 1.5px solid rgba(220,38,38,.25);
  }
}

// ── Dark mode ─────────────────────────────────────────────────────────────────
.body--dark {
  .analise-item { background: #11141b; border-color: #232a38; &:hover { box-shadow: 0 4px 16px rgba(0,0,0,.3); } }
  .analise-item__enviado { color: var(--poc-muted); }
  .analise-item__actions { border-top-color: #232a38; }
  .kpi-mini { background: #11141b; border-color: #232a38; }
  .kpi-mini__label { color: var(--poc-muted); }
  .pill { background: #11141b; border-color: #232a38; color: var(--poc-muted); &--active { background: $brand; color: #fff; border-color: $brand; } }
  .ac-expand__body { background: #090b10; }
  .ac-resp-row__pergunta { color: #e2e8f0; }
}

.pend-fora {
  display: flex; align-items: center; flex-wrap: wrap; gap: 6px;
  font-size: 12.5px; color: #d97706;
  background: rgba(217, 119, 6, 0.1); border: 1px solid rgba(217, 119, 6, 0.3);
  border-radius: 10px; padding: 8px 12px;

  &__btn {
    background: none; border: none; cursor: pointer; padding: 0 2px;
    color: inherit; font-weight: 700; text-decoration: underline; font-size: inherit;
  }
}

.edit-resp {
  padding: 8px 10px;
  margin-bottom: 6px;
  border: 1px solid rgba(128, 128, 128, 0.25);
  border-radius: 8px;
}
.edit-resp--changed { border-color: #d97706; background: rgba(217, 119, 6, 0.08); }
.edit-resp__pergunta { font-size: 12.5px; margin-bottom: 6px; line-height: 1.35; }
</style>
