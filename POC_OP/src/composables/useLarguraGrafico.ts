import { onBeforeUnmount, ref, watch, type Ref } from "vue";

/**
 * Largura atual (px) de um gráfico. Serve para dar aos rótulos do eixo o espaço que a tela realmente tem:
 * em tela cheia o texto aparece inteiro; em tela pequena é reticulado, em vez de cortar sempre no mesmo tamanho.
 *
 * Uso: `<v-chart ref="grafico" />` + `const larg = useLarguraGrafico(grafico)`.
 */
export function useLarguraGrafico(alvo: Ref<unknown>) {
  const largura = ref(0);
  let obs: ResizeObserver | null = null;

  function elementoDe(v: unknown): HTMLElement | null {
    if (!v) return null;
    if (v instanceof HTMLElement) return v;
    const el = (v as { $el?: unknown }).$el;
    return el instanceof HTMLElement ? el : null;
  }

  watch(
    alvo,
    (v) => {
      obs?.disconnect();
      const el = elementoDe(v);
      if (!el || typeof ResizeObserver === "undefined") return;
      largura.value = el.clientWidth;
      obs = new ResizeObserver(() => {
        // arredonda para 8 px: evita refazer o gráfico a cada pixel durante o redimensionamento
        largura.value = Math.round(el.clientWidth / 8) * 8;
      });
      obs.observe(el);
    },
    { flush: "post", immediate: true },
  );

  onBeforeUnmount(() => obs?.disconnect());
  return largura;
}

/** Espaço para o rótulo do eixo: uma fração da largura do gráfico, entre um mínimo e um máximo. */
export function larguraRotulo(larguraGrafico: number, min = 90, max = 340, fracao = 0.38): number {
  if (!larguraGrafico) return min;
  return Math.max(min, Math.min(max, Math.round(larguraGrafico * fracao)));
}
