<template>
  <q-page class="pb-page">
    <q-linear-progress v-if="carregando" indeterminate color="negative" style="position:sticky;top:0;z-index:200" />

    <!-- ═══════════ FILTROS (mesmo padrão dos demais relatórios) ═══════════ -->
    <div class="filter-bar">
      <div class="filter-fab-wrap">
        <button class="filter-fab" :class="{ 'filter-fab--active': showFilters }" @click="showFilters = !showFilters">
          <q-icon :name="showFilters ? 'mdi-chevron-up' : 'mdi-tune'" size="20px" />
          <span class="filter-fab__label">{{ showFilters ? 'Ocultar filtros' : 'Filtros' }}</span>
        </button>
      </div>
      <div class="filter-collapsible" :class="{ 'is-hidden': !showFilters }">
        <div class="filter-bar__inner">
          <div class="filter-row">
            <div class="fgroup">
              <span class="fgroup__label">Ano</span>
              <div class="pill-group">
                <button v-for="a in anos" :key="a" :class="['pill', filters.ano === a && 'pill--active']" @click="filters.ano = a">{{ a }}</button>
              </div>
            </div>
            <div class="filter-divider" />
            <div class="fgroup">
              <span class="fgroup__label">Mês</span>
              <div class="pill-group">
                <button :class="['pill', !ativo(filters.mes) && 'pill--active']" @click="filters.mes = 'Todos'">Ano todo</button>
                <button
                  v-for="m in meses" :key="m.value"
                  :class="['pill', marcado(filters.mes, String(m.value)) && 'pill--active']"
                  :title="marcado(filters.mes, String(m.value)) ? 'Ctrl+clique para tirar este mês' : 'Ctrl+clique para somar este mês'"
                  @click="filters.mes = alternar(filters.mes, String(m.value), $event)">{{ m.label }}</button>
              </div>
            </div>
          </div>
          <div class="filter-row">
            <div class="fgroup">
              <span class="fgroup__label">Base</span>
              <div class="pill-group">
                <button :class="['pill', !ativo(filters.base) && 'pill--active']" @click="filters.base = 'Todos'">Todos</button>
                <button v-for="b in bases" :key="b" :class="['pill', marcado(filters.base, b) && 'pill--active']" @click="filters.base = alternar(filters.base, b, $event)">{{ b }}</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="pb-wrap">
      <q-banner v-if="erro" class="pb-erro" rounded>
        <template #avatar><q-icon name="mdi-alert-circle-outline" /></template>
        Não foi possível carregar todos os dados: {{ erro }}
      </q-banner>

      <div v-if="!res && carregando" class="pb-carregando">
        <q-spinner-dots size="38px" color="negative" />
        Montando a pirâmide…
      </div>
      <div v-else-if="!res" class="pb-vazio">Sem dados no período escolhido.</div>

      <template v-if="res">
        <!-- ═══════════ MANCHETE ═══════════ -->
        <section class="pb-hero" :class="`pb-hero--${res.tom}`">
          <div class="pb-hero__main">
            <div class="pb-hero__eyebrow"><q-icon name="mdi-triangle-outline" size="16px" /> Pirâmide de Bird · Desvios × Sinistros</div>
            <h1 class="pb-hero__title">{{ res.manchete }}</h1>
            <p class="pb-hero__text">{{ periodo }} · {{ fmtN(res.kpis.desvios) }} desvios em {{ fmtN(observacoes) }} checklists · {{ fmtN(res.kpis.sinistros) }} {{ res.kpis.sinistros === 1 ? 'sinistro' : 'sinistros' }}</p>
          </div>
          <div class="pb-hero__acoes">
            <q-btn v-if="temSelecao" outline no-caps icon="mdi-filter-remove-outline" label="Limpar seleção" class="pb-btn" @click="limparSelecao" />
            <q-btn outline no-caps icon="mdi-printer-outline" label="Imprimir / PDF" class="pb-btn" @click="imprimir" />
          </div>
        </section>

        <!-- ═══════════ PIRÂMIDE ═══════════ -->
        <section class="pb-card pb-pir">
          <header class="pb-card__head">
            <h2>Pirâmide do período</h2>
            <p>Passe o mouse (ou toque) em cada nível para ver o resumo. Referência de Bird: 1 : 10 : 30 : 600.</p>
          </header>
          <div class="pb-pir__grid">
            <div ref="pirRef" class="pb-pirwrap" @pointerleave="aoSair">
              <svg class="pb-svg" :class="{ 'pb-svg--hover': hover }" viewBox="0 0 520 400" role="group" :aria-label="altPiramide">
                <defs>
                  <linearGradient v-for="n in niveisSvg" :id="`pbg-${n.id}`" :key="n.id" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" :stop-color="n.cor1" />
                    <stop offset="100%" :stop-color="n.cor2" />
                  </linearGradient>
                  <linearGradient id="pb-vidro" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stop-color="#fff" stop-opacity=".42" />
                    <stop offset="48%" stop-color="#fff" stop-opacity=".04" />
                    <stop offset="100%" stop-color="#fff" stop-opacity=".12" />
                  </linearGradient>
                  <filter id="pb-sombra" x="-12%" y="-12%" width="124%" height="140%">
                    <feDropShadow dx="0" dy="8" stdDeviation="8" flood-color="#000" flood-opacity=".3" />
                  </filter>
                </defs>
                <g
                  v-for="(n, i) in niveisSvg" :key="n.id"
                  class="pb-banda" :class="[`pb-banda--${n.id}`, { 'pb-banda--on': hover === n.id }]"
                  :style="{ '--i': 3 - i }"
                  tabindex="0" role="img" :aria-label="`${n.nome}: ${fmtN(n.valor)}. ${n.resumo}`"
                  @pointerenter="aoMover($event, n.id)" @pointermove="aoMover($event, n.id)"
                  @focus="aoFocar(n.id, i)" @blur="aoSair"
                >
                  <polygon :points="n.pontos" :fill="`url(#pbg-${n.id})`" :stroke="`url(#pbg-${n.id})`" class="pb-banda__forma" filter="url(#pb-sombra)" />
                  <polygon :points="n.pontos" fill="url(#pb-vidro)" class="pb-banda__vidro" />
                  <text x="260" :y="n.yNum" text-anchor="middle" class="pb-banda__num" :class="{ 'pb-banda__num--topo': i === 0 }">{{ fmtN(exibidos[i] ?? 0) }}</text>
                  <text v-if="i > 0" x="260" :y="n.yNum + 24" text-anchor="middle" class="pb-banda__rot">{{ n.nome.toUpperCase() }}</text>
                </g>
              </svg>

              <div
                v-if="mostrarTip && hover && nivelAtivo" class="pb-tip" :style="estiloTip" role="status"
              >
                <div class="pb-tip__topo">
                  <span class="pb-tip__dot" :class="`pb-tip__dot--${nivelAtivo.id}`" />
                  <b>{{ nivelAtivo.nome }}</b>
                  <span v-if="nivelAtivo.id !== 'grave'" class="pb-chip" :class="`pb-chip--${nivelAtivo.situacao}`">{{ rotuloSituacao(nivelAtivo.situacao) }}</span>
                </div>
                <div class="pb-tip__resumo">{{ nivelAtivo.detalhe.resumo }}</div>
                <div class="pb-tip__razao">
                  <span>Real <b>{{ textoRazao(nivelAtivo) }}</b></span>
                  <span>Bird <b>1 : {{ nivelAtivo.referencia }}</b></span>
                </div>
                <div v-for="b in nivelAtivo.detalhe.blocos" :key="b.rotulo" class="pb-tip__bloco">
                  <div class="pb-tip__rot"><span>{{ b.rotulo }}</span><span v-if="b.itens.some((x) => x.qtd)">Qtd.</span></div>
                  <div v-for="it in b.itens" :key="it.texto" class="pb-tip__item">
                    <span>{{ it.texto }}</span><b v-if="it.qtd">{{ it.qtd }}</b>
                  </div>
                </div>
              </div>
            </div>

            <div class="pb-lvls">
              <article
                v-for="(n, i) in res.niveis" :key="n.id" :id="`pb-lvl-${n.id}`" class="pb-lvl" :class="[`pb-lvl--${n.id}`, { 'pb-lvl--on': hover === n.id }]"
                @pointerenter="aoLinha(n.id)" @pointerleave="aoSair"
              >
                <div class="pb-lvl__corpo">
                  <div class="pb-lvl__tag">Nível {{ i + 1 }}</div>
                  <div class="pb-lvl__nome">
                    {{ n.nome }}
                    <button type="button" class="pb-info-btn" :aria-label="`Como ler o nível ${n.nome}`" title="Como ler este nível" :aria-expanded="info === n.id" @click.stop="abrirInfo(n.id)">
                      <q-icon name="mdi-information-outline" size="17px" />
                    </button>
                  </div>
                  <div class="pb-lvl__desc">{{ n.descricao }}</div>
                </div>
                <div class="pb-lvl__num">
                  <div class="pb-lvl__tot"><span>Total</span><b>{{ fmtN(n.valor) }}</b></div>
                  <div class="pb-lvl__real"><span>Real</span><b>{{ textoRazao(n) }}</b></div>
                  <div class="pb-lvl__ref"><span>Bird</span><b>1 : {{ n.referencia }}</b></div>
                  <span v-if="n.id !== 'grave'" class="pb-chip" :class="`pb-chip--${n.situacao}`" :title="explicaSituacao(n.id, n.situacao)">{{ rotuloSituacao(n.situacao) }}</span>
                </div>
              </article>
            </div>
            <Teleport to="body">
              <div v-if="infoNivel" ref="infoEl" class="pb-infopop" :class="{ 'pb-infopop--escuro': infoEscuro }" :style="{ right: `${infoPos.right}px`, top: `${infoPos.top}px`, maxHeight: `${infoPos.max}px` }" role="dialog" :aria-label="`Como ler: ${infoNivel.nome}`">
                <div class="pb-info__topo">
                  <div class="pb-info__tit"><span class="pb-tip__dot" :class="`pb-tip__dot--${infoNivel.id}`" /> Como ler: {{ infoNivel.nome }}</div>
                  <button type="button" class="pb-info__fechar" aria-label="Fechar" @click="info = null"><q-icon name="mdi-close" size="16px" /></button>
                </div>
                <dl class="pb-info__lista">
                  <dt>Total</dt><dd>{{ explicaTotal(infoNivel) }}</dd>
                  <dt>Real</dt><dd>{{ explicaReal(infoNivel) }}</dd>
                  <dt>Bird</dt><dd>{{ explicaBird(infoNivel) }}</dd>
                </dl>
                <template v-if="infoNivel.id !== 'grave'">
                  <div class="pb-info__sub">O que significa a etiqueta</div>
                  <div v-for="s in SITUACOES" :key="s" class="pb-info__sit" :class="{ 'pb-info__sit--atual': infoNivel.situacao === s }">
                    <span class="pb-chip" :class="`pb-chip--${s}`">{{ rotuloSituacao(s) }}</span>
                    <span class="pb-info__avalia" :class="`pb-info__avalia--${s}`">{{ avaliacao[s] }}</span>
                    <p>{{ explicaSituacao(infoNivel.id, s) }}</p>
                  </div>
                </template>
                <p v-else class="pb-info__fim">Este é o topo da pirâmide: as lesões graves são o que queremos evitar. Os demais níveis mostram quanto sinal existe para cada uma delas.</p>
              </div>
            </Teleport>
          </div>
          <p class="pb-nota">
            <q-icon name="mdi-information-outline" size="15px" />
            {{ res.niveis[0]!.valor > 0
              ? 'Real = quantos eventos de cada nível ocorreram para cada lesão grave. "Acima de Bird" é uma base mais larga que a referência: mais sinais observados por lesão grave (favorável).'
              : 'Sem lesão grave no período não há como calcular a razão: a pirâmide fica sem topo e o resultado é positivo.' }}
          </p>
        </section>

        <!-- ═══════════ KPIs ═══════════ -->
        <section class="pb-kpis">
          <div v-for="k in kpis" :key="k.rotulo" class="pb-kpi" :class="`pb-kpi--${k.tom}`">
            <q-icon :name="k.icone" size="22px" class="pb-kpi__ic" />
            <div>
              <div class="pb-kpi__lbl">{{ k.rotulo }}</div>
              <div class="pb-kpi__val">{{ k.valor }}</div>
              <div class="pb-kpi__det">{{ k.detalhe }}</div>
            </div>
          </div>
        </section>

        <!-- ═══════════ CRUZAMENTOS ═══════════ -->
        <section class="pb-duo">
          <div class="pb-card">
            <header class="pb-card__head">
              <h2>Desvios × sinistros mês a mês</h2>
              <p>Clique em um mês para filtrar a página. Clique na legenda para ocultar uma série.</p>
            </header>
            <v-chart class="pb-chart" :option="opMensal" autoresize @click="aoClicarMes" />
          </div>
          <div class="pb-card">
            <header class="pb-card__head">
              <h2>Onde o risco acontece × onde ele é observado</h2>
              <p>Participação de cada tema nos sinistros e nos desvios.</p>
            </header>
            <v-chart class="pb-chart" :option="opTemas" autoresize />
            <ul v-if="legendasTema.length" class="pb-leg">
              <li v-for="t in legendasTema" :key="t.id" :class="`pb-leg__${t.leitura}`">
                <b>{{ t.nome }}:</b> {{ legendaTema(t.leitura) }}
              </li>
            </ul>
          </div>
        </section>

        <section class="pb-card">
          <header class="pb-card__head">
            <h2>Por base</h2>
            <p>Clique no título de uma coluna para ordenar e no nome da base para filtrar. Quanto menor a razão de desvios por sinistro, menos o risco está sendo visto.</p>
          </header>
          <div class="pb-tab" role="table" aria-label="Desvios e sinistros por base">
            <div class="pb-tab__row pb-tab__row--head" role="row">
              <button v-for="c in colunas" :key="c.chave" type="button" class="pb-th" :class="{ 'pb-n': c.num, 'pb-th--on': ordem.chave === c.chave }" role="columnheader"
                :aria-sort="ordem.chave === c.chave ? (ordem.dir === 1 ? 'ascending' : 'descending') : 'none'" @click="ordenar(c.chave)">
                {{ c.rotulo }}<q-icon :name="ordem.chave === c.chave ? (ordem.dir === 1 ? 'mdi-arrow-up' : 'mdi-arrow-down') : 'mdi-unfold-more-horizontal'" size="13px" />
              </button>
            </div>
            <div v-for="b in basesOrd" :key="b.base" class="pb-tab__row" role="row">
              <button type="button" class="pb-tab__base" :title="`Filtrar pela base ${b.base}`" @click="filtrarBase(b.base)">{{ b.base }}</button>
              <span class="pb-tab__barra" :title="`${fmtN(b.desvios)} desvios`">
                <span class="pb-tab__fill" :style="{ width: `${maxDesvios ? (b.desvios / maxDesvios) * 100 : 0}%` }" />
                <b>{{ fmtN(b.desvios) }}</b>
              </span>
              <span class="pb-n"><i class="pb-pt pb-pt--incidente" v-if="b.incidente">{{ b.incidente }}</i><em v-else>–</em></span>
              <span class="pb-n"><i class="pb-pt pb-pt--leve" v-if="b.leve">{{ b.leve }}</i><em v-else>–</em></span>
              <span class="pb-n"><i class="pb-pt pb-pt--grave" v-if="b.grave">{{ b.grave }}</i><em v-else>–</em></span>
              <span class="pb-n"><b>{{ b.sinistros }}</b></span>
              <span class="pb-n">{{ b.desviosPorSinistro === null ? '–' : fmtN(Math.round(b.desviosPorSinistro)) }}</span>
            </div>
            <div v-if="!res.bases.length" class="pb-vazio">Nenhuma base com dados.</div>
          </div>
        </section>

        <!-- ═══════════ INSIGHTS ═══════════ -->
        <section class="pb-sec">
          <header class="pb-card__head pb-card__head--solto">
            <h2>Insights</h2>
            <p>Leituras automáticas do cruzamento entre desvios e sinistros, da mais urgente para a menos.</p>
          </header>
          <div v-if="res.insights.length" class="pb-ins">
            <article v-for="i in res.insights" :key="i.id" class="pb-ins__card" :class="`pb-ins__card--${i.severidade}`">
              <div class="pb-ins__topo">
                <span class="pb-badge" :class="`pb-badge--${i.severidade}`">{{ rotuloSev[i.severidade] }}</span>
                <span class="pb-ins__eixo">{{ i.eixo }}</span>
              </div>
              <h3>{{ i.titulo }}</h3>
              <ul><li v-for="(ev, k) in i.evidencias" :key="k">{{ ev }}</li></ul>
              <div class="pb-ins__acao"><q-icon name="mdi-arrow-right-circle-outline" size="16px" /> {{ i.acao }}</div>
            </article>
          </div>
          <div v-else class="pb-vazio">Dados insuficientes para gerar insights neste período.</div>
        </section>

        <!-- ═══════════ METODOLOGIA ═══════════ -->
        <details class="pb-metodo">
          <summary><q-icon name="mdi-book-open-variant" size="16px" /> Como ler este relatório</summary>
          <div class="pb-metodo__corpo">
            <p class="pb-metodo__lead">A pirâmide pega tudo o que aconteceu no período ({{ periodo }}), separa em quatro níveis e compara cada nível com a referência clássica de Frank Bird. Os números abaixo são os do período que está na tela.</p>

            <h3>1. A ideia de Bird</h3>
            <p>Em 1969, Frank Bird estudou cerca de 1,7 milhão de ocorrências e viu que os acidentes seguem uma proporção: para cada <b>1 lesão grave</b> existem cerca de <b>10 lesões leves</b>, <b>30 incidentes</b> sem lesão e <b>600 desvios ou quase-acidentes</b> (1 : 10 : 30 : 600). A conclusão é que quem age sobre a base, evitando desvios e incidentes, reduz o topo.</p>

            <h3>2. De onde vem cada número</h3>
            <div class="pb-metodo__tab" role="table">
              <div v-for="n in res.niveis" :key="n.id" class="pb-metodo__lin" role="row">
                <span class="pb-metodo__niv"><i :class="`pb-tip__dot pb-tip__dot--${n.id}`" /> {{ n.nome }}</span>
                <b>{{ fmtN(n.valor) }}</b>
                <span>{{ origemNivel[n.id] }}</span>
              </div>
            </div>
            <p>Os três primeiros níveis somam <b>{{ fmtN(res.kpis.sinistros) }}</b> {{ res.kpis.sinistros === 1 ? 'sinistro' : 'sinistros' }}, o total de sinistros do período. Os <b>{{ fmtN(res.kpis.desvios) }}</b> desvios vêm de <b>{{ fmtN(observacoes) }}</b> checklists: contam os aprovados e os pendentes de validação, e os reprovados ficam de fora. Cada resposta "não conforme" é um desvio, então um checklist com 3 itens não conformes gera 3 desvios.</p>

            <h3>3. Como sai a coluna "Real"</h3>
            <p>O "Real" mostra quanto existe de cada nível <b>para cada 1 lesão grave</b>. A conta é o total do nível dividido pelas lesões graves ({{ fmtN(res.niveis[0]!.valor) }}):</p>
            <ul v-if="res.niveis[0]!.valor > 0">
              <li v-for="n in res.niveis.slice(1)" :key="n.id"><b>{{ n.nome }}:</b> {{ fmtN(n.valor) }} ÷ {{ fmtN(res.niveis[0]!.valor) }} = <b>{{ numeroBr(n.razao ?? 0) }}</b>, ou seja, {{ textoRazao(n) }}.</li>
              <li><b>Lesão grave:</b> {{ fmtN(res.niveis[0]!.valor) }} ÷ {{ fmtN(res.niveis[0]!.valor) }} = <b>1</b>. O topo é sempre 1, porque é a medida de comparação.</li>
            </ul>
            <p v-else>Neste período não houve lesão grave, então a divisão não é possível e a coluna "Real" fica vazia. Isso é um bom sinal: a pirâmide está sem topo.</p>

            <h3>4. Como sai a coluna "Bird" e as etiquetas</h3>
            <p>"Bird" é só a referência fixa: 1 : 10, 1 : 30 e 1 : 600. A etiqueta compara o Real com ela:</p>
            <ul>
              <li><span class="pb-chip pb-chip--acima">Acima de Bird</span> <b>Bom.</b> O Real é 100% da referência ou mais.</li>
              <li><span class="pb-chip pb-chip--proxima">Próximo de Bird</span> <b>Atenção.</b> O Real está entre 50% e 100% da referência.</li>
              <li><span class="pb-chip pb-chip--abaixo">Abaixo de Bird</span> <b>Ruim.</b> O Real está abaixo de 50% da referência.</li>
            </ul>
            <template v-if="res.niveis[0]!.valor > 0">
              <p>No período:</p>
              <ul>
                <li v-for="n in res.niveis.slice(1)" :key="n.id">
                  <b>{{ n.nome }}:</b> {{ numeroBr(n.razao ?? 0) }} ÷ {{ n.referencia }} = {{ pctRef(n) }} da referência → <span class="pb-chip" :class="`pb-chip--${n.situacao}`">{{ rotuloSituacao(n.situacao) }}</span>
                </li>
              </ul>
            </template>

            <h3>5. O que o resultado diz</h3>
            <ul v-if="res.niveis[0]!.valor > 0">
              <li v-for="n in res.niveis.slice(1)" :key="n.id"><b>{{ n.nome }}:</b> {{ explicaSituacao(n.id, n.situacao) }}</li>
            </ul>
            <p v-else>Sem lesão grave, o foco é manter a observação: desvio encontrado e tratado é lesão evitada.</p>

            <h3>6. Limites que você deve ter em mente</h3>
            <ul>
              <li><b>Poucas lesões graves pesam muito.</b> Com {{ fmtN(res.niveis[0]!.valor) }} lesão(ões) grave(s), uma a mais ou a menos muda bastante as razões e pode trocar uma etiqueta. Por isso o relatório é mais confiável com períodos longos, como o ano todo.</li>
              <li><b>Adaptação do método.</b> Bird contava quase-acidentes na base. Aqui a base são as não conformidades dos checklists, desvios de procedimento e de condição. A lógica é a mesma, mas não é idêntica ao estudo original.</li>
              <li><b>Dependência da tabela de sinistros.</b> Os níveis 1 a 3 vêm da tabela de acidentes do painel (planilha "Acidentes - POC"){{ ultimoSinistro ? `, com registros até ${ultimoSinistro}` : '' }}. Sinistros mais recentes, ou registrados só no site de sinistros, não aparecem aqui e deixam o topo subestimado.</li>
              <li><b>Incidente depende da classificação.</b> Se parte dos incidentes sem lesão estiver classificada como "sem afastamento" na planilha, o nível 3 fica menor do que a realidade.</li>
            </ul>

            <p class="pb-metodo__nota"><b>Temas.</b> Para o cruzamento entre desvios e sinistros, a categoria do checklist é ligada à natureza do sinistro: Regras de Ouro → eletricidade; Trabalho em Altura → quedas; Veículos e Equipamentos → trânsito; EPI, EPC e Ferramentas → impacto; APR, Procedimento e Padrinho → planejamento. É uma aproximação para orientar a priorização, não uma análise de causa raiz.</p>
          </div>
        </details>
      </template>
    </div>
  </q-page>
</template>

<script setup lang="ts">
import { reactive, ref, shallowRef, computed, watch, onMounted, onBeforeUnmount } from "vue";
import { use } from "echarts/core";
import { CanvasRenderer } from "echarts/renderers";
import { BarChart, LineChart } from "echarts/charts";
import { GridComponent, TooltipComponent, LegendComponent } from "echarts/components";
import VChart from "vue-echarts";
import { chartInk } from "@/lib/chart-ink";
import { useChecklistData, fmtN } from "@/composables/useChecklistData";
import { useHierarquiaEquipe } from "@/composables/useHierarquiaEquipe";
import { fetchAcidentes, mesQueConta, type AcidenteRow } from "@/lib/dashboard";
import { ocorrenciasTz } from "@/lib/tolerancia-zero";
import { valores, alternar, marcado, ativo, casa } from "@/lib/multi-filtro";
import { persistirFiltros } from "@/lib/filtros-persistentes";
import {
  calcularBird, nivelDoSinistro, temaDoSinistro, temaDoDesvio,
  type BaseLinha, type DesvioN, type IdNivel, type NivelBird, type ResultadoBird, type SinistroN, type Severidade, type TemaLinha,
} from "@/lib/piramide-bird";

use([CanvasRenderer, BarChart, LineChart, GridComponent, TooltipComponent, LegendComponent]);

// ─── Filtros ──────────────────────────────────────────────────────────────────
const showFilters = ref(false);
const anos = [2024, 2025, 2026];
const meses = [
  { value: 1, label: "jan" }, { value: 2, label: "fev" }, { value: 3, label: "mar" }, { value: 4, label: "abr" },
  { value: 5, label: "mai" }, { value: 6, label: "jun" }, { value: 7, label: "jul" }, { value: 8, label: "ago" },
  { value: 9, label: "set" }, { value: 10, label: "out" }, { value: 11, label: "nov" }, { value: 12, label: "dez" },
];
const bases = ["BCB", "BDC", "ITM", "PDS", "PDT", "STI"];

const filters = reactive({ ano: new Date().getFullYear(), mes: "Todos", base: "Todos" });
persistirFiltros("piramide-bird", filters);

const temSelecao = computed(() => ativo(filters.mes) || ativo(filters.base));
function limparSelecao() { filters.mes = "Todos"; filters.base = "Todos"; }

// ─── Dados ────────────────────────────────────────────────────────────────────
const { loading, load, submissions, responses, employees, mapaTz } = useChecklistData();
const { baseDaSub } = useHierarquiaEquipe(employees);
const acidentes = shallowRef<AcidenteRow[]>([]);
const carregandoExtras = ref(false);
const erro = ref<string | null>(null);
const carregando = computed(() => loading.value || carregandoExtras.value);
// Só desenha quando TUDO terminou: com dados pela metade a pirâmide enganaria (ex.: topo sem os sinistros).
const jaCarregou = ref(false);

const mesesEscolhidos = computed(() => valores(filters.mes).map(Number).filter(Boolean).sort((a, b) => a - b));

let seq = 0;
async function carregar() {
  const meu = ++seq;
  erro.value = null;
  const ms = mesesEscolhidos.value;
  await load(
    ms.length === 0 ? { ano: filters.ano, contarMeta: true } : ms.length === 1 ? { ano: filters.ano, mes: ms[0]!, contarMeta: true } : { ano: filters.ano, meses: ms, contarMeta: true },
    false, false, "nc",
  );
  if (meu !== seq) return;
  carregandoExtras.value = true;
  try {
    const acid = await fetchAcidentes(filters.ano);
    if (meu !== seq) return;
    acidentes.value = acid;
  } catch (e) {
    if (meu === seq) { erro.value = `sinistros indisponíveis (${(e as Error).message})`; acidentes.value = []; }
  } finally {
    if (meu === seq) { carregandoExtras.value = false; jaCarregou.value = true; }
  }
}

onMounted(carregar);
watch(() => [filters.ano, filters.mes], carregar);

// ─── Entrada do cálculo ───────────────────────────────────────────────────────
const eGrave = (g: string) => /alt|cr[ií]t|grav|fatal/i.test(g);

const subsFiltradas = computed(() => {
  if (!jaCarregou.value || carregando.value) return [];
  return submissions.value.filter((s) => !ativo(filters.base) || casa(filters.base, baseDaSub(s)));
});

const entrada = computed(() => {
  if (!jaCarregou.value || carregando.value) return null;
  const porId = new Map(subsFiltradas.value.map((s) => [s.id, { mes: mesQueConta(s).mes, base: baseDaSub(s) }]));
  const ncRows = responses.value.filter((r) => r.resposta === "nao_conforme" && porId.has(r.submission_id));

  const desvios: DesvioN[] = ncRows.map((r) => {
    const s = porId.get(r.submission_id)!;
    return { mes: s.mes, base: s.base, tema: temaDoDesvio(r.categoria, r.pergunta), grave: eGrave(r.gravidade ?? "") };
  });
  const tzOcorrencias = ocorrenciasTz(ncRows, mapaTz.value).map((r) => r.pergunta);

  const ms = mesesEscolhidos.value;
  const sinistros: SinistroN[] = acidentes.value
    .map((a) => {
      const { nivel, fatal } = nivelDoSinistro(a.gravidade ?? "", a.lesao ?? "");
      return {
        data: a.data, mes: Number(a.data.slice(5, 7)), base: (a.base ?? "").toUpperCase(),
        nivel, fatal, tema: temaDoSinistro(a.caracteristica ?? ""), caracteristica: a.caracteristica ?? "",
      } satisfies SinistroN;
    })
    .filter((s) => (!ms.length || ms.includes(s.mes)) && (!ativo(filters.base) || casa(filters.base, s.base)));

  const hoje = new Date();
  return {
    sinistros, desvios, tzOcorrencias,
    observacoes: porId.size,
    meses: ms,
    ultimoMes: filters.ano === hoje.getFullYear() ? hoje.getMonth() + 1 : 12,
  };
});

function textoPeriodo(): string {
  const ms = mesesEscolhidos.value;
  const base = ativo(filters.base) ? ` · base ${valores(filters.base).join(", ")}` : "";
  return (ms.length ? `${ms.map((m) => meses[m - 1]!.label).join(", ")}/${filters.ano}` : `Ano ${filters.ano}`) + base;
}

// O resultado anterior continua na tela enquanto o novo carrega (nada de piscar a página inteira).
const instantaneo = shallowRef<{ res: ResultadoBird; periodo: string; observacoes: number } | null>(null);
watch(entrada, (e) => {
  if (e) instantaneo.value = { res: calcularBird(e), periodo: textoPeriodo(), observacoes: e.observacoes };
}, { immediate: true });
const res = computed(() => instantaneo.value?.res ?? null);
const periodo = computed(() => instantaneo.value?.periodo ?? "");
const observacoes = computed(() => instantaneo.value?.observacoes ?? 0);

// ─── Pirâmide (SVG) ───────────────────────────────────────────────────────────
const COR: Record<IdNivel, [string, string]> = {
  grave: ["#f87171", "#991b1b"],
  leve: ["#fdba74", "#c2410c"],
  incidente: ["#fde047", "#b45309"],
  desvio: ["#7dd3fc", "#0369a1"],
};
const LARG = 520, ALT = 400, FAIXA = ALT / 4;
const meia = (y: number) => (y / ALT) * (LARG / 2);

const niveisSvg = computed(() =>
  (res.value?.niveis ?? []).map((n, i) => {
    const c = LARG / 2;
    const y0 = i * FAIXA + 8, y1 = (i + 1) * FAIXA - 8;
    const e = 10; // recuo lateral: o traço da mesma cor arredonda os cantos
    const pontos = i === 0
      ? `${c},${y0 + 8} ${c - meia(y1) + e},${y1} ${c + meia(y1) - e},${y1}`
      : `${c - meia(y0) + e},${y0} ${c + meia(y0) - e},${y0} ${c + meia(y1) - e},${y1} ${c - meia(y1) + e},${y1}`;
    return {
      id: n.id, nome: n.nome, valor: n.valor, resumo: n.detalhe.resumo,
      cor1: COR[n.id][0], cor2: COR[n.id][1], pontos, yNum: i === 0 ? y0 + 62 : i * FAIXA + 52,
    };
  }),
);

const altPiramide = computed(() =>
  "Pirâmide de Bird: " + (res.value?.niveis ?? []).map((n) => `${n.nome} ${n.valor}`).join(", "),
);

// números que sobem até o valor (respeita "reduzir movimento")
const exibidos = ref<number[]>([0, 0, 0, 0]);
let raf = 0;
const reduzMovimento = typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
watch(() => res.value?.niveis.map((n) => n.valor), (alvo) => {
  if (!alvo) return;
  cancelAnimationFrame(raf);
  if (reduzMovimento) { exibidos.value = [...alvo]; return; }
  const de = [...exibidos.value];
  const t0 = performance.now();
  const passo = (agora: number) => {
    const p = Math.min(1, (agora - t0) / 800);
    const f = 1 - Math.pow(1 - p, 3);
    exibidos.value = alvo.map((v, i) => Math.round((de[i] ?? 0) + (v - (de[i] ?? 0)) * f));
    if (p < 1) raf = requestAnimationFrame(passo);
  };
  raf = requestAnimationFrame(passo);
}, { immediate: true });
onBeforeUnmount(() => cancelAnimationFrame(raf));

// resumo ao passar o mouse
const pirRef = ref<HTMLElement | null>(null);
const hover = ref<IdNivel | null>(null);
// o cartão de resumo só aparece com o mouse (ou o foco do teclado) sobre a pirâmide; passar sobre a lista só destaca a faixa
const mostrarTip = ref(false);
// nível cujo botão "i" está aberto (o quadro abre à esquerda do card, para não cobrir os números)
const info = ref<IdNivel | null>(null);
const infoEl = ref<HTMLElement | null>(null);
const infoPos = reactive({ right: 8, top: 96, max: 600 });
const infoEscuro = ref(true);
const infoNivel = computed(() => res.value?.niveis.find((n) => n.id === info.value) ?? null);
// encosta o quadro na lateral esquerda do card clicado (sem cobrir os números) e o mantém inteiro na tela
function posicionarInfo() {
  if (!info.value) return;
  const card = document.getElementById(`pb-lvl-${info.value}`);
  if (!card) return;
  const r = card.getBoundingClientRect();
  const topo = 76; // abaixo do cabeçalho do painel
  const max = Math.min(window.innerHeight - topo - 8, 560);
  const estreita = window.innerWidth < 960;
  infoPos.right = estreita ? 8 : Math.max(8, Math.round(window.innerWidth - r.left + 10));
  infoPos.max = max;
  const centro = r.top + r.height / 2;
  infoPos.top = Math.round(Math.min(Math.max(centro - max / 2, topo), window.innerHeight - 8 - Math.min(max, 480)));
}
function abrirInfo(id: IdNivel) {
  infoEscuro.value = document.body.classList.contains("body--dark");
  info.value = id;
  posicionarInfo();
}
function cliqueFora(e: PointerEvent) {
  if (!info.value) return;
  const alvo = e.target as HTMLElement | null;
  if (infoEl.value?.contains(alvo) || alvo?.closest(".pb-info-btn")) return;
  info.value = null;
}
function teclaEsc(e: KeyboardEvent) { if (e.key === "Escape") info.value = null; }
onMounted(() => {
  document.addEventListener("pointerdown", cliqueFora); document.addEventListener("keydown", teclaEsc);
  window.addEventListener("scroll", posicionarInfo, true); window.addEventListener("resize", posicionarInfo);
});
onBeforeUnmount(() => {
  document.removeEventListener("pointerdown", cliqueFora); document.removeEventListener("keydown", teclaEsc);
  window.removeEventListener("scroll", posicionarInfo, true); window.removeEventListener("resize", posicionarInfo);
});
const tipPos = reactive({ x: 0, y: 0 });
const nivelAtivo = computed(() => res.value?.niveis.find((n) => n.id === hover.value) ?? null);
const LARG_TIP = 272;

function aoMover(e: PointerEvent, id: IdNivel) {
  const r = pirRef.value?.getBoundingClientRect();
  if (!r) return;
  hover.value = id;
  mostrarTip.value = true;
  tipPos.x = e.clientX - r.left;
  tipPos.y = e.clientY - r.top;
}
function ancora(i: number) {
  const el = pirRef.value;
  if (!el) return;
  const k = el.clientWidth / LARG;
  tipPos.x = el.clientWidth / 2 + meia((i + 0.5) * FAIXA) * k * 0.55;
  tipPos.y = (i + 0.5) * FAIXA * k;
}
function aoFocar(id: IdNivel, i: number) { hover.value = id; mostrarTip.value = true; ancora(i); }
function aoLinha(id: IdNivel) { hover.value = id; mostrarTip.value = false; }
function aoSair() { hover.value = null; mostrarTip.value = false; }

const estiloTip = computed(() => {
  const w = pirRef.value?.clientWidth ?? 0;
  const h = pirRef.value?.clientHeight ?? 0;
  let left = tipPos.x + 18;
  if (left + LARG_TIP > w) left = tipPos.x - 18 - LARG_TIP;
  left = Math.max(4, Math.min(left, Math.max(4, w - LARG_TIP - 4)));
  const top = Math.max(8, Math.min(tipPos.y - 40, Math.max(8, h - 250)));
  return { left: `${left}px`, top: `${top}px`, width: `${LARG_TIP}px` };
});

function textoRazao(n: NivelBird): string {
  if (n.id === "grave") return n.valor > 0 ? "1 : 1" : "–";
  return n.razao === null ? "–" : `1 : ${n.razao.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}`;
}
function rotuloSituacao(s: NivelBird["situacao"]): string {
  return s === "acima" ? "Acima de Bird" : s === "proxima" ? "Próximo de Bird" : s === "abaixo" ? "Abaixo de Bird" : "Sem lesão grave";
}
// ─── Explicações do botão "i" ─────────────────────────────────────────────────
const SITUACOES = ["acima", "proxima", "abaixo"] as const;
const avaliacao: Record<(typeof SITUACOES)[number], string> = { acima: "Bom", proxima: "Atenção", abaixo: "Ruim" };
const PLURAL: Record<IdNivel, string> = { grave: "lesões graves", leve: "lesões leves", incidente: "incidentes", desvio: "desvios" };

function explicaTotal(n: NivelBird): string {
  const qt = fmtN(n.valor);
  return n.id === "grave" ? `${qt} acidentes fatais ou com afastamento no período.`
    : n.id === "leve" ? `${qt} acidentes sem afastamento no período.`
    : n.id === "incidente" ? `${qt} ocorrências sem lesão (dano material, quase-acidente) no período.`
    : `${qt} não conformidades registradas nos checklists no período.`;
}
function explicaReal(n: NivelBird): string {
  if (n.id === "grave") return "É sempre 1: a lesão grave é a medida de comparação dos outros níveis.";
  if (n.razao === null) return "Sem lesão grave no período, a razão não pode ser calculada.";
  return `Para cada 1 lesão grave houve ${n.razao.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} ${PLURAL[n.id]}.`;
}
function explicaBird(n: NivelBird): string {
  return n.id === "grave" ? "Ponto de partida da referência: 1."
    : `Referência de Bird: para cada 1 lesão grave, cerca de ${n.referencia} ${PLURAL[n.id]}.`;
}
function explicaSituacao(id: IdNivel, s: NivelBird["situacao"]): string {
  if (s === "sem-topo") return "Não houve lesão grave no período: não há razão a comparar, e isso é um bom sinal.";
  const t: Record<Exclude<IdNivel, "grave">, Record<(typeof SITUACOES)[number], string>> = {
    leve: {
      acima: "Real igual ou maior que Bird: há muitas lesões leves para cada grave, ou seja, as graves são raras perto das leves.",
      proxima: "Real entre 50% e 100% de Bird: um pouco menos de lesões leves por lesão grave do que o esperado.",
      abaixo: "Real abaixo de 50% de Bird: poucas lesões leves para cada grave. As lesões graves estão desproporcionais.",
    },
    incidente: {
      acima: "Real igual ou maior que Bird: os incidentes sem lesão estão sendo registrados em bom volume. É assim que se aprende antes da lesão.",
      proxima: "Real entre 50% e 100% de Bird: o registro de incidentes está um pouco abaixo do esperado.",
      abaixo: "Real abaixo de 50% de Bird: provável subnotificação de incidentes. Estimule o relato de quase-acidentes.",
    },
    desvio: {
      acima: "Real igual ou maior que Bird: a observação enxerga muitos desvios para cada lesão grave. Boa cobertura; agora é tratar os desvios.",
      proxima: "Real entre 50% e 100% de Bird: a base está próxima da referência, ainda abaixo. Mantenha o ritmo e amplie a cobertura.",
      abaixo: "Real abaixo de 50% de Bird: base estreita, poucos desvios vistos por lesão grave. O risco pode estar passando despercebido.",
    },
  };
  return id === "grave" ? "" : t[id][s];
}

function legendaTema(l: TemaLinha["leitura"]): string {
  return l === "ponto-cego" ? "muito sinistro e pouco desvio observado (ponto cego)"
    : l === "foco" ? "sinistros e desvios altos (foco prioritário)"
    : l === "preventivo" ? "desvios sem sinistro (a prevenção está atuando)" : "";
}
// textos do quadro "Como ler este relatório"
const origemNivel: Record<IdNivel, string> = {
  grave: "Sinistros da tabela de acidentes com gravidade fatal ou lesão \"com afastamento\".",
  leve: "Sinistros \"sem afastamento\".",
  incidente: "Sinistros classificados como \"incidente\" (sem lesão).",
  desvio: "Cada não conformidade respondida nos checklists do app.",
};
const numeroBr = (v: number) => v.toLocaleString("pt-BR", { maximumFractionDigits: 1 });
function pctRef(n: NivelBird): string {
  return n.razao === null ? "–" : `${Math.round((n.razao / n.referencia) * 100)}%`;
}
const ultimoSinistro = computed(() => {
  const d = acidentes.value.map((a) => a.data).sort().pop();
  return d ? `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}` : "";
});
const legendasTema = computed(() => (res.value?.temas ?? []).filter((t) => t.leitura !== "neutro"));
const rotuloSev: Record<Severidade, string> = { critico: "Crítico", alto: "Alto", medio: "Atenção", positivo: "Positivo", info: "Info" };

// ─── KPIs ─────────────────────────────────────────────────────────────────────
const kpis = computed(() => {
  const r = res.value;
  if (!r) return [];
  const k = r.kpis;
  const pctGrave = k.desvios ? Math.round((k.desviosGraves / k.desvios) * 100) : 0;
  return [
    { rotulo: "Desvios observados", valor: fmtN(k.desvios), detalhe: k.desviosPorObservacao === null ? "Sem checklists" : `${k.desviosPorObservacao.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} por checklist`, icone: "mdi-eye-check-outline", tom: "neutro" },
    { rotulo: "Desvios graves", valor: fmtN(k.desviosGraves), detalhe: `${pctGrave}% dos desvios`, icone: "mdi-alert-outline", tom: k.desviosGraves ? "alerta" : "ok" },
    { rotulo: "Tolerância Zero", valor: fmtN(k.tz), detalhe: "Itens que não admitem falha", icone: "mdi-cancel", tom: k.tz ? "risco" : "ok" },
    { rotulo: "Sinistros", valor: fmtN(k.sinistros), detalhe: `${fmtN(r.niveis[0]!.valor)} grave · ${fmtN(r.niveis[1]!.valor)} leve · ${fmtN(r.niveis[2]!.valor)} incidente`, icone: "mdi-medical-bag", tom: r.niveis[0]!.valor ? "risco" : k.sinistros ? "alerta" : "ok" },
    { rotulo: "Desvios por sinistro", valor: k.desviosPorSinistro === null ? "–" : fmtN(Math.round(k.desviosPorSinistro)), detalhe: "Quanto maior, mais o risco é visto", icone: "mdi-scale-balance", tom: "neutro" },
  ];
});

// ─── Tabela por base ──────────────────────────────────────────────────────────
type ChaveBase = keyof Pick<BaseLinha, "base" | "desvios" | "incidente" | "leve" | "grave" | "sinistros" | "desviosPorSinistro">;
const colunas: { chave: ChaveBase; rotulo: string; num: boolean }[] = [
  { chave: "base", rotulo: "Base", num: false },
  { chave: "desvios", rotulo: "Desvios", num: false },
  { chave: "incidente", rotulo: "Incidente", num: true },
  { chave: "leve", rotulo: "Lesão leve", num: true },
  { chave: "grave", rotulo: "Lesão grave", num: true },
  { chave: "sinistros", rotulo: "Sinistros", num: true },
  { chave: "desviosPorSinistro", rotulo: "Desvios / sinistro", num: true },
];
const ordem = reactive<{ chave: ChaveBase; dir: 1 | -1 }>({ chave: "sinistros", dir: -1 });
function ordenar(chave: ChaveBase) {
  if (ordem.chave === chave) ordem.dir = ordem.dir === 1 ? -1 : 1;
  else { ordem.chave = chave; ordem.dir = chave === "base" ? 1 : -1; }
}
const basesOrd = computed(() => {
  const k = ordem.chave;
  return [...(res.value?.bases ?? [])].sort((a, b) => {
    const va = a[k], vb = b[k];
    if (va === null && vb === null) return 0;
    if (va === null) return 1;
    if (vb === null) return -1;
    const c = typeof va === "string" ? va.localeCompare(vb as string, "pt-BR") : (va as number) - (vb as number);
    return c * ordem.dir || a.base.localeCompare(b.base, "pt-BR");
  });
});
const maxDesvios = computed(() => Math.max(0, ...(res.value?.bases ?? []).map((b) => b.desvios)));
function filtrarBase(b: string) {
  const atual = valores(filters.base);
  filters.base = atual.length === 1 && atual[0] === b ? "Todos" : b;
}

// ─── Gráficos ─────────────────────────────────────────────────────────────────
const nomeMes = (m: number) => meses[m - 1]?.label ?? String(m);
const tip = () => ({
  backgroundColor: chartInk.tipBg, borderColor: chartInk.tipBorder, borderWidth: 1, padding: [10, 12],
  textStyle: { color: chartInk.tipText, fontSize: 12 }, extraCssText: "border-radius:12px;box-shadow:0 12px 30px -10px rgba(0,0,0,.45);",
});
const cinza = () => ({ color: chartInk.muted, fontSize: 11 });

interface PontoTip { marker: string; seriesName: string; value: number; axisValueLabel?: string; dataIndex: number }

const opMensal = computed(() => {
  const m = res.value?.mensal ?? [];
  return {
    animationDuration: 700,
    animationEasing: "cubicOut" as const,
    animationDelay: (i: number) => i * 55,
    tooltip: {
      trigger: "axis", axisPointer: { type: "shadow", shadowStyle: { color: "rgba(148,163,184,.14)" } }, ...tip(),
      formatter: (ps: PontoTip[]) =>
        `<b>${ps[0]?.axisValueLabel ?? ""}</b><br/>` + ps.map((p) => `${p.marker} ${p.seriesName}: <b>${fmtN(p.value)}</b>`).join("<br/>"),
    },
    legend: { top: 0, icon: "roundRect", textStyle: cinza(), itemWidth: 14, itemHeight: 8, itemGap: 16 },
    grid: { left: 8, right: 8, top: 40, bottom: 4, containLabel: true },
    xAxis: { type: "category", data: m.map((x) => nomeMes(x.mes)), axisLine: { lineStyle: { color: chartInk.split } }, axisTick: { show: false }, axisLabel: cinza() },
    yAxis: [
      { type: "value", axisLabel: { show: false }, splitLine: { show: false } },
      { type: "value", minInterval: 1, axisLabel: { show: false }, splitLine: { show: false } },
    ],
    series: [
      {
        name: "Desvios", type: "bar", yAxisIndex: 0, data: m.map((x) => x.desvios), barMaxWidth: 36, cursor: "pointer",
        itemStyle: { borderRadius: [8, 8, 2, 2], color: { type: "linear", x: 0, y: 0, x2: 0, y2: 1, colorStops: [{ offset: 0, color: "#7dd3fc" }, { offset: 1, color: "#0369a1" }] } },
        emphasis: { itemStyle: { shadowBlur: 18, shadowColor: "rgba(14,165,233,.55)" } },
        label: { show: true, position: "top", color: chartInk.muted, fontSize: 10.5, formatter: (p: { value: number }) => (p.value ? fmtN(p.value) : "") },
      },
      {
        name: "Sinistros", type: "line", yAxisIndex: 1, data: m.map((x) => x.sinistros), smooth: true, symbolSize: 9, cursor: "pointer",
        lineStyle: { width: 3.5, color: "#f59e0b", shadowBlur: 10, shadowColor: "rgba(245,158,11,.5)" },
        itemStyle: { color: "#f59e0b", borderColor: "#fff", borderWidth: 2 },
        areaStyle: { color: { type: "linear", x: 0, y: 0, x2: 0, y2: 1, colorStops: [{ offset: 0, color: "rgba(245,158,11,.30)" }, { offset: 1, color: "rgba(245,158,11,0)" }] } },
        emphasis: { focus: "series", scale: 1.4 },
        label: { show: true, position: "top", color: "#d97706", fontWeight: 700, fontSize: 11, formatter: (p: { value: number }) => (p.value ? String(p.value) : "") },
      },
      {
        name: "Lesões graves", type: "line", yAxisIndex: 1, data: m.map((x) => x.graves), symbol: "diamond", symbolSize: 13, cursor: "pointer",
        lineStyle: { width: 2.5, color: "#dc2626", type: "dashed" }, itemStyle: { color: "#dc2626", borderColor: "#fff", borderWidth: 2 },
        emphasis: { focus: "series", scale: 1.4 },
        label: { show: true, position: "bottom", color: "#dc2626", fontWeight: 700, fontSize: 11, formatter: (p: { value: number }) => (p.value ? String(p.value) : "") },
      },
    ],
  };
});

function aoClicarMes(p: { componentType?: string; name?: string }) {
  if (p.componentType !== "series") return;
  const idx = meses.findIndex((x) => x.label === p.name);
  if (idx < 0) return;
  const alvo = String(idx + 1);
  const atual = mesesEscolhidos.value;
  filters.mes = atual.length === 1 && atual[0] === idx + 1 ? "Todos" : alvo;
}

const opTemas = computed(() => {
  const t = res.value?.temas ?? [];
  const maxPct = Math.max(0.05, ...t.flatMap((x) => [x.pctSinistros, x.pctDesvios]));
  const rotulo = (pctv: number, n: number) => (n ? `${Math.round(pctv * 100)}% · ${fmtN(n)}` : "");
  return {
    animationDuration: 700,
    animationEasing: "cubicOut" as const,
    animationDelay: (i: number) => i * 70,
    tooltip: {
      trigger: "axis", axisPointer: { type: "shadow", shadowStyle: { color: "rgba(148,163,184,.14)" } }, ...tip(),
      formatter: (ps: PontoTip[]) => {
        const l = t[ps[0]?.dataIndex ?? 0];
        if (!l) return "";
        return `<b>${l.nome}</b><br/>Sinistros: <b>${fmtN(l.sinistros)}</b> (${Math.round(l.pctSinistros * 100)}%)<br/>Desvios: <b>${fmtN(l.desvios)}</b> (${Math.round(l.pctDesvios * 100)}%)`
          + (l.leitura === "ponto-cego" ? "<br/><span style='color:#f87171'>Ponto cego: muito sinistro, pouco desvio</span>" : l.leitura === "foco" ? "<br/><span style='color:#fbbf24'>Foco prioritário</span>" : "");
      },
    },
    legend: { top: 0, icon: "roundRect", textStyle: cinza(), itemWidth: 14, itemHeight: 8, itemGap: 16 },
    grid: { left: 8, right: 70, top: 36, bottom: 4, containLabel: true },
    xAxis: { type: "value", axisLabel: { show: false }, splitLine: { show: false }, max: maxPct * 1.15 },
    yAxis: {
      type: "category", inverse: true, data: t.map((x) => x.nome), axisLine: { show: false }, axisTick: { show: false },
      axisLabel: { color: chartInk.axis, fontSize: 12, fontWeight: 600, width: 130, overflow: "break" },
    },
    series: [
      {
        name: "Sinistros", type: "bar", data: t.map((x) => x.pctSinistros), barWidth: 13, barGap: "25%", cursor: "default",
        itemStyle: { borderRadius: [0, 8, 8, 0], color: { type: "linear", x: 0, y: 0, x2: 1, y2: 0, colorStops: [{ offset: 0, color: "#b91c1c" }, { offset: 1, color: "#f87171" }] } },
        emphasis: { itemStyle: { shadowBlur: 14, shadowColor: "rgba(239,68,68,.55)" } },
        label: { show: true, position: "right", color: "#ef4444", fontWeight: 700, fontSize: 11, formatter: (p: { dataIndex: number }) => rotulo(t[p.dataIndex]?.pctSinistros ?? 0, t[p.dataIndex]?.sinistros ?? 0) },
      },
      {
        name: "Desvios", type: "bar", data: t.map((x) => x.pctDesvios), barWidth: 13, cursor: "default",
        itemStyle: { borderRadius: [0, 8, 8, 0], color: { type: "linear", x: 0, y: 0, x2: 1, y2: 0, colorStops: [{ offset: 0, color: "#0369a1" }, { offset: 1, color: "#38bdf8" }] } },
        emphasis: { itemStyle: { shadowBlur: 14, shadowColor: "rgba(14,165,233,.55)" } },
        label: { show: true, position: "right", color: "#0ea5e9", fontWeight: 700, fontSize: 11, formatter: (p: { dataIndex: number }) => rotulo(t[p.dataIndex]?.pctDesvios ?? 0, t[p.dataIndex]?.desvios ?? 0) },
      },
    ],
  };
});

function imprimir() { window.print(); }
</script>

<style scoped lang="scss">
$brand: #8B1C2B;

.pb-page { min-height: 100vh; }
.pb-wrap { padding: 8px 20px 40px; max-width: 1480px; margin: 0 auto; display: flex; flex-direction: column; gap: 20px; }
.pb-erro { background: rgba(220, 38, 38, .1); color: #b91c1c; }
.pb-vazio { padding: 28px; text-align: center; color: var(--poc-muted); }
.pb-carregando { padding: 70px 20px; display: flex; flex-direction: column; align-items: center; gap: 10px; font-weight: 700; }

// ── Manchete ──────────────────────────────────────────────────────────────────
.pb-hero {
  display: flex; gap: 24px; align-items: center; justify-content: space-between; flex-wrap: wrap;
  padding: 26px 30px; border-radius: 20px; color: #fff; position: relative; overflow: hidden;
  background: radial-gradient(900px 300px at 90% -20%, rgba(255, 255, 255, .16), transparent 60%), linear-gradient(135deg, #7a1225 0%, #4a0a16 100%);
  box-shadow: 0 20px 44px -18px rgba(122, 18, 37, .55);
  &--ok { background: radial-gradient(900px 300px at 90% -20%, rgba(255,255,255,.14), transparent 60%), linear-gradient(135deg, #14532d 0%, #052e16 100%); box-shadow: 0 20px 44px -18px rgba(20, 83, 45, .55); }
  &--alerta { background: radial-gradient(900px 300px at 90% -20%, rgba(255,255,255,.14), transparent 60%), linear-gradient(135deg, #92400e 0%, #451a03 100%); box-shadow: 0 20px 44px -18px rgba(146, 64, 14, .55); }
  &__main { flex: 1 1 480px; min-width: 0; }
  &__acoes { display: flex; gap: 10px; flex-wrap: wrap; }
  &__eyebrow { display: inline-flex; align-items: center; gap: 6px; font-size: 11px; letter-spacing: .12em; text-transform: uppercase; font-weight: 700; opacity: .85; }
  &__title { margin: 8px 0 8px; font-size: clamp(22px, 2.4vw, 32px); line-height: 1.2; font-weight: 800; letter-spacing: -.01em; }
  &__text { margin: 0; font-size: 14px; opacity: .9; }
}
.pb-btn { border-radius: 12px; padding: 6px 16px; font-weight: 700; color: #fff; border-color: rgba(255, 255, 255, .45); }

// ── Cartões ───────────────────────────────────────────────────────────────────
.pb-card { padding: 20px 22px; border-radius: var(--card-radius); border: 1px solid var(--card-border); box-shadow: var(--card-shadow); background: var(--pb-card, #fff);
  &__head { margin-bottom: 12px; h2 { margin: 0; font-size: 18px; font-weight: 800; letter-spacing: -.01em; } p { margin: 4px 0 0; font-size: 13px; color: var(--poc-muted); }
    &--solto { margin-bottom: 0; } } }
.pb-sec { display: flex; flex-direction: column; gap: 14px; }

// ── Pirâmide ──────────────────────────────────────────────────────────────────
.pb-pir__grid { display: grid; grid-template-columns: minmax(280px, 1fr) minmax(0, 1.15fr); gap: 24px; align-items: stretch; @media (max-width: 960px) { grid-template-columns: 1fr; } }
.pb-pirwrap { position: relative; align-self: start; }
.pb-svg { width: 100%; height: auto; display: block; overflow: visible; }
.pb-banda { cursor: pointer; outline: none; transform-box: fill-box; transform-origin: center; transition: transform .25s cubic-bezier(.2, .8, .2, 1), opacity .25s ease, filter .25s ease;
  animation: pb-sobe .7s cubic-bezier(.2, .8, .2, 1) both; animation-delay: calc(var(--i) * 110ms);
  &__forma { stroke-width: 10; stroke-linejoin: round; }
  &__vidro { pointer-events: none; stroke: none; }
  &__num { fill: #fff; font-size: 36px; font-weight: 800; font-variant-numeric: tabular-nums; pointer-events: none; paint-order: stroke; stroke: rgba(0, 0, 0, .25); stroke-width: 3px; stroke-linejoin: round;
    &--topo { font-size: 28px; } }
  &__rot { fill: rgba(255, 255, 255, .88); font-size: 10.5px; font-weight: 800; letter-spacing: .14em; pointer-events: none; paint-order: stroke; stroke: rgba(0, 0, 0, .25); stroke-width: 2px; }
  &--grave.pb-banda--on, &--grave:focus-visible { filter: drop-shadow(0 0 16px rgba(239, 68, 68, .75)); }
  &--leve.pb-banda--on, &--leve:focus-visible { filter: drop-shadow(0 0 16px rgba(249, 115, 22, .75)); }
  &--incidente.pb-banda--on, &--incidente:focus-visible { filter: drop-shadow(0 0 16px rgba(234, 179, 8, .75)); }
  &--desvio.pb-banda--on, &--desvio:focus-visible { filter: drop-shadow(0 0 16px rgba(14, 165, 233, .75)); }
  &--on, &:focus-visible { transform: scale(1.035); } }
.pb-svg--hover .pb-banda:not(.pb-banda--on) { opacity: .42; }
@keyframes pb-sobe { from { opacity: 0; transform: translateY(18px) scale(.94); } to { opacity: 1; transform: none; } }
@media (prefers-reduced-motion: reduce) { .pb-banda { animation: none; transition: none; } }

.pb-tip { position: absolute; z-index: 5; padding: 12px 14px; border-radius: 14px; color: #f8fafc; background: rgba(15, 18, 26, .96); border: 1px solid rgba(148, 163, 184, .28);
  box-shadow: 0 18px 40px -12px rgba(0, 0, 0, .6); pointer-events: none; font-size: 12.5px; line-height: 1.45; backdrop-filter: blur(6px); animation: pb-tip .14s ease-out;
  &__topo { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; b { font-size: 14.5px; } }
  &__dot { width: 10px; height: 10px; border-radius: 50%; background: #94a3b8;
    &--grave { background: #ef4444; } &--leve { background: #f97316; } &--incidente { background: #eab308; } &--desvio { background: #0ea5e9; } }
  &__resumo { margin-top: 4px; color: #cbd5e1; }
  &__razao { display: flex; gap: 16px; margin: 8px 0 2px; padding: 6px 0; border-top: 1px solid rgba(148, 163, 184, .22); border-bottom: 1px solid rgba(148, 163, 184, .22); color: #94a3b8; font-size: 11.5px; b { color: #f8fafc; font-size: 13.5px; margin-left: 4px; font-variant-numeric: tabular-nums; } }
  &__bloco { margin-top: 8px; }
  &__rot { display: flex; justify-content: space-between; gap: 8px; padding-bottom: 2px; margin-bottom: 2px; border-bottom: 1px dashed rgba(148, 163, 184, .25); font-size: 10px; text-transform: uppercase; letter-spacing: .08em; font-weight: 800; color: #94a3b8; }
  &__item { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; padding: 1px 0; color: #e2e8f0;
    b { flex: none; min-width: 26px; text-align: center; padding: 1px 8px; border-radius: 999px; background: rgba(148, 163, 184, .2); color: #fff; font-size: 12px; font-variant-numeric: tabular-nums; } } }
@keyframes pb-tip { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: none; } }

.pb-lvls { display: grid; grid-template-rows: repeat(4, 1fr); gap: 0; @media (max-width: 960px) { gap: 10px; } }
.pb-lvl { --c: 148, 163, 184; display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 8px 14px; border: 1px solid rgba(var(--c), .35); border-radius: 12px; background: rgba(var(--c), .09); margin: 4px 0; flex-wrap: wrap; transition: background .2s ease, border-color .2s ease, transform .2s ease;
  &::before { content: ""; flex: none; width: 12px; height: 12px; border-radius: 50%; background: rgb(var(--c)); }
  &--grave { --c: 220, 38, 38; } &--leve { --c: 234, 88, 12; } &--incidente { --c: 217, 119, 6; } &--desvio { --c: 2, 132, 199; }
  &--on { background: rgba(var(--c), .2); border-color: rgba(var(--c), .8); transform: translateX(4px); }
  &__corpo { min-width: 150px; flex: 1 1 160px; }
  &__tag { font-size: 10.5px; font-weight: 800; letter-spacing: .08em; text-transform: uppercase; color: var(--poc-muted); }
  &__nome { font-size: 16px; font-weight: 800; line-height: 1.2; }
  &__desc { font-size: 12px; color: var(--poc-muted); line-height: 1.35; }
  &__num { display: flex; align-items: center; gap: 14px; flex-wrap: wrap; justify-content: flex-end; }
  &__tot, &__real, &__ref { display: flex; flex-direction: column; align-items: flex-end; line-height: 1.15;
    span { font-size: 10px; font-weight: 700; letter-spacing: .07em; text-transform: uppercase; color: var(--poc-muted); }
    b { font-size: 17px; font-weight: 800; font-variant-numeric: tabular-nums; white-space: nowrap; } }
  &__ref b { color: var(--poc-muted); font-weight: 700; } }
.pb-info-btn { display: inline-grid; place-items: center; vertical-align: middle; margin-left: 4px; padding: 2px; border: 0; border-radius: 50%; background: none; color: var(--poc-muted); cursor: pointer; transition: color .15s ease, background .15s ease;
  &:hover, &:focus-visible { color: $brand; background: rgba(139, 28, 43, .12); outline: none; } }
.pb-infopop { position: fixed; z-index: 9000; width: 400px; max-width: calc(100vw - 16px); overflow-y: auto; box-sizing: border-box; padding: 14px 16px 10px;
  border-radius: 16px; background: #fff; color: #0f172a; box-shadow: 0 24px 54px -14px rgba(0, 0, 0, .55); border: 1px solid rgba(148, 163, 184, .35); font-size: 12.8px; line-height: 1.5; animation: pb-tip .14s ease-out;
  &--escuro { background: #161a23; color: #f1f5f9; border-color: rgba(148, 163, 184, .22); } }
@media (max-width: 959px) { .pb-infopop { left: 8px; width: auto; } }
.pb-info {
  &__topo { display: flex; justify-content: space-between; align-items: flex-start; gap: 8px; margin-bottom: 8px; }
  &__tit { display: flex; align-items: center; gap: 8px; font-size: 14.5px; font-weight: 800; }
  &__fechar { flex: none; display: grid; place-items: center; width: 26px; height: 26px; border: 0; border-radius: 50%; background: rgba(148, 163, 184, .16); color: inherit; cursor: pointer; &:hover { background: rgba(148, 163, 184, .32); } }
  &__lista { margin: 0; display: grid; grid-template-columns: 52px 1fr; gap: 6px 10px; dt { font-weight: 800; } dd { margin: 0; color: var(--poc-muted); } }
  &__sub { margin: 12px 0 6px; font-size: 10.5px; text-transform: uppercase; letter-spacing: .08em; font-weight: 800; color: var(--poc-muted); }
  &__sit { padding: 8px 10px; border-radius: 10px; border: 1px solid transparent; margin-bottom: 6px; p { margin: 4px 0 0; color: var(--poc-muted); }
    &--atual { border-color: rgba(148, 163, 184, .55); background: rgba(148, 163, 184, .1); p { color: inherit; } } }
  &__avalia { margin-left: 8px; font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: .06em;
    &--acima { color: #16a34a; } &--proxima { color: #ca8a04; } &--abaixo { color: #dc2626; } }
  &__fim { margin: 10px 0 0; color: var(--poc-muted); } }
.pb-chip { font-size: 10.5px; font-weight: 800; padding: 4px 9px; border-radius: 999px; white-space: nowrap; color: #fff; background: #64748b;
  &--acima { background: #16a34a; } &--proxima { background: #ca8a04; } &--abaixo { background: #dc2626; } &--sem-topo { background: #64748b; } }
.pb-nota { margin: 14px 0 0; display: flex; gap: 6px; align-items: flex-start; font-size: 12px; color: var(--poc-muted); line-height: 1.5; .q-icon { margin-top: 2px; flex: none; } }

// ── KPIs ──────────────────────────────────────────────────────────────────────
.pb-kpis { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 14px; }
.pb-kpi { display: flex; gap: 12px; align-items: center; padding: 14px 16px; border-radius: var(--card-radius); border: 1px solid var(--card-border); box-shadow: var(--card-shadow); background: var(--pb-card, #fff); transition: transform .2s ease;
  &:hover { transform: translateY(-2px); }
  &__ic { padding: 9px; border-radius: 12px; background: rgba(148, 163, 184, .16); color: var(--poc-muted); box-sizing: content-box; }
  &__lbl { font-size: 11px; text-transform: uppercase; letter-spacing: .07em; font-weight: 700; color: var(--poc-muted); }
  &__val { font-size: 26px; font-weight: 800; line-height: 1.15; font-variant-numeric: tabular-nums; }
  &__det { font-size: 11.5px; color: var(--poc-muted); }
  &--ok &__ic { background: rgba(22, 163, 74, .15); color: #16a34a; } &--ok &__val { color: #16a34a; }
  &--alerta &__ic { background: rgba(217, 119, 6, .15); color: #d97706; } &--alerta &__val { color: #d97706; }
  &--risco &__ic { background: rgba(220, 38, 38, .15); color: #dc2626; } &--risco &__val { color: #dc2626; } }

// ── Gráficos ──────────────────────────────────────────────────────────────────
.pb-duo { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; @media (max-width: 1100px) { grid-template-columns: 1fr; } }
.pb-chart { height: 340px; width: 100%; }
.pb-leg { list-style: none; margin: 10px 0 0; padding: 0; display: flex; flex-direction: column; gap: 5px; font-size: 12.5px; line-height: 1.4;
  li { display: flex; gap: 8px; align-items: baseline; &::before { content: ""; flex: none; width: 8px; height: 8px; border-radius: 50%; background: #94a3b8; transform: translateY(-1px); } }
  &__ponto-cego::before { background: #dc2626 !important; } &__foco::before { background: #d97706 !important; } &__preventivo::before { background: #16a34a !important; } }

// ── Tabela por base ───────────────────────────────────────────────────────────
.pb-tab { display: flex; flex-direction: column; overflow-x: auto;
  &__row { display: grid; grid-template-columns: 70px minmax(180px, 2.2fr) repeat(5, minmax(80px, 1fr)); gap: 12px; align-items: center; padding: 9px 4px; border-bottom: 1px solid var(--card-border); font-size: 13.5px; min-width: 640px; transition: background .15s ease;
    &:not(&--head):hover { background: rgba(148, 163, 184, .1); }
    &--head { font-size: 10.5px; text-transform: uppercase; letter-spacing: .07em; font-weight: 800; color: var(--poc-muted); } }
  &__base { font: inherit; font-weight: 800; text-align: left; background: none; border: 0; padding: 2px 0; color: inherit; cursor: pointer; text-decoration: underline dotted; text-underline-offset: 3px; &:hover { color: $brand; } }
  &__barra { position: relative; display: flex; align-items: center; height: 24px; border-radius: 8px; background: rgba(148, 163, 184, .12); overflow: hidden;
    b { position: relative; padding-left: 10px; font-variant-numeric: tabular-nums; } }
  &__fill { position: absolute; inset: 0 auto 0 0; border-radius: 8px; background: linear-gradient(90deg, rgba(56, 189, 248, .55), rgba(3, 105, 161, .55)); transition: width .5s cubic-bezier(.2, .8, .2, 1); } }
.pb-th { display: inline-flex; align-items: center; gap: 3px; font: inherit; text-transform: inherit; letter-spacing: inherit; color: inherit; background: none; border: 0; padding: 0; cursor: pointer; text-align: left;
  &.pb-n { justify-content: center; } &:hover, &--on { color: $brand; } }
.pb-n { text-align: center; font-variant-numeric: tabular-nums; em { color: var(--poc-muted); font-style: normal; } }
.pb-pt { display: inline-grid; place-items: center; min-width: 26px; height: 24px; padding: 0 8px; border-radius: 999px; font-style: normal; font-weight: 800; font-size: 12.5px; color: #fff;
  &--grave { background: #dc2626; } &--leve { background: #ea580c; } &--incidente { background: #d97706; } }

// ── Insights ──────────────────────────────────────────────────────────────────
.pb-ins { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; @media (max-width: 1000px) { grid-template-columns: 1fr; }
  &__card { padding: 16px 18px; border-radius: var(--card-radius); border: 1px solid rgba(var(--c), .45); box-shadow: var(--card-shadow); background: var(--pb-card, #fff); display: flex; flex-direction: column; gap: 8px; --c: 100, 116, 139; transition: transform .2s ease, box-shadow .2s ease;
    &:hover { transform: translateY(-2px); box-shadow: 0 14px 30px -14px rgba(var(--c), .55); }
    h3 { margin: 0; font-size: 15.5px; font-weight: 800; line-height: 1.35; }
    ul { margin: 0; padding-left: 18px; display: flex; flex-direction: column; gap: 4px; font-size: 13px; line-height: 1.5; }
    &--critico { --c: 225, 29, 72; } &--alto { --c: 249, 115, 22; } &--medio { --c: 202, 138, 4; } &--positivo { --c: 22, 163, 74; } }
  &__topo { display: flex; align-items: center; gap: 10px; }
  &__eixo { font-size: 11px; text-transform: uppercase; letter-spacing: .07em; font-weight: 700; color: var(--poc-muted); }
  &__acao { display: flex; gap: 6px; align-items: flex-start; margin-top: auto; padding: 10px 12px; border-radius: 12px; font-size: 12.8px; line-height: 1.5; background: rgba(139, 28, 43, .08); .q-icon { margin-top: 2px; flex: none; color: $brand; } } }
.pb-badge { font-size: 10.5px; font-weight: 800; letter-spacing: .06em; text-transform: uppercase; padding: 3px 9px; border-radius: 999px; color: #fff; background: #64748b;
  &--critico { background: #e11d48; } &--alto { background: #f97316; } &--medio { background: #ca8a04; } &--positivo { background: #16a34a; } }

// ── Metodologia ───────────────────────────────────────────────────────────────
.pb-metodo { border: 1px solid var(--card-border); border-radius: var(--card-radius); background: var(--pb-card, #fff); overflow: hidden;
  summary { cursor: pointer; padding: 14px 20px; font-weight: 700; font-size: 14px; display: flex; align-items: center; gap: 8px; }
  &__corpo { padding: 2px 22px 18px; font-size: 13px; line-height: 1.6; p { margin: 8px 0; } ul { padding-left: 20px; display: flex; flex-direction: column; gap: 6px; }
    h3 { margin: 18px 0 4px; font-size: 14px; font-weight: 800; } .pb-chip { margin-right: 4px; vertical-align: middle; } }
  &__lead { font-size: 13.5px; }
  &__tab { display: flex; flex-direction: column; margin: 8px 0; border: 1px solid var(--card-border); border-radius: 12px; overflow: hidden; }
  &__lin { display: grid; grid-template-columns: 150px 80px 1fr; gap: 12px; align-items: center; padding: 8px 12px; &:not(:last-child) { border-bottom: 1px solid var(--card-border); } b { font-size: 15px; font-variant-numeric: tabular-nums; } @media (max-width: 700px) { grid-template-columns: 1fr; gap: 2px; } }
  &__niv { display: inline-flex; align-items: center; gap: 8px; font-weight: 700; i { display: inline-block; } }
  &__nota { color: var(--poc-muted); font-style: italic; } }

.body--dark {
  .pb-page { --pb-card: #11141b; }
}

@media print {
  :global(.q-header), :global(.q-drawer), :global(.q-drawer-container), :global(.drawer-toggle), :global(.filter-bar) { display: none !important; }
  :global(.q-page-container) { padding: 0 !important; }
  .pb-wrap { max-width: none; padding: 0; }
  .pb-hero__acoes, .pb-tip { display: none !important; }
  .pb-banda { animation: none; }
  .pb-metodo { display: block; }
  .pb-card, .pb-kpi, .pb-ins__card { break-inside: avoid; box-shadow: none; }
}
</style>
