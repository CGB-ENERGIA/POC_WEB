/**
 * Validade das fotos dentro de um registro em andamento: foto com mais de 24 h (sem devolução de um administrador)
 * sai do registro — a cópia dela está na lixeira do painel — e o envio só libera com fotos novas.
 * Fotos de antes da regra (sem a marca de quando foram tiradas) não são mexidas.
 */
import { onMounted, onUnmounted, type Ref } from "vue";
import { useQuasar } from "quasar";
import { lerInfoDaFoto } from "@/utils/foto-info";
import { agoraConfiavel, carregarEstadoValidade, estaVencida } from "@/utils/validade-foto";

interface Opcoes {
  evidencias: Ref<(string | null)[]>;
  fotosGerais: Ref<string[]>;
  detalhesMap: Record<string, { foto: string }>;
  respostas: Record<string, string>;
  matricula: () => string | null | undefined;
}

const CONFERIR_MS = 60 * 1000;

export function useValidadeFotosRegistro(o: Opcoes) {
  const $q = useQuasar();
  let conferindo: Promise<number> | null = null;

  async function vencidas(fotos: string[]): Promise<Set<string>> {
    const out = new Set<string>();
    const matricula = o.matricula();
    if (!matricula || !fotos.length) return out;
    const [estado, agora] = await Promise.all([carregarEstadoValidade(matricula), agoraConfiavel()]);
    if (estado.inicio === null) return out;
    const infos = await Promise.all(fotos.map((f) => lerInfoDaFoto(f)));
    fotos.forEach((f, i) => {
      const info = infos[i];
      if (info && estaVencida(info.t, info.g, estado, agora)) out.add(f);
    });
    return out;
  }

  async function executar(): Promise<number> {
    const todas = [
      ...o.evidencias.value.filter((f): f is string => !!f),
      ...o.fotosGerais.value,
      ...Object.values(o.detalhesMap).map((d) => d.foto).filter(Boolean),
    ];
    const fora = await vencidas([...new Set(todas)]);
    if (!fora.size) return 0;

    // Remove pelo conteúdo (as listas podem ter mudado enquanto a conferência rodava)
    let removidas = 0;
    const ev = o.evidencias.value.map((f) => {
      if (f && fora.has(f)) { removidas++; return null; }
      return f;
    });
    if (ev.some((f, i) => f !== o.evidencias.value[i])) o.evidencias.value = ev;
    const fg = o.fotosGerais.value.filter((f) => !fora.has(f));
    removidas += o.fotosGerais.value.length - fg.length;
    if (fg.length !== o.fotosGerais.value.length) o.fotosGerais.value = fg;
    for (const d of Object.values(o.detalhesMap)) {
      if (d.foto && fora.has(d.foto)) { d.foto = ""; removidas++; }
    }

    if (removidas) {
      $q.notify({
        type: "warning",
        icon: "mdi-timer-sand-complete",
        position: "top",
        timeout: 7000,
        message: `${removidas} foto${removidas > 1 ? "s passaram" : " passou"} de 24 horas e saí${removidas > 1 ? "ram" : "u"} do registro.`,
        caption: "Tire fotos novas para enviar. Se precisar da foto antiga, peça a um administrador.",
      });
    }
    return removidas;
  }

  /** Confere as fotos do registro; devolve quantas saíram (0 = tudo válido). */
  function verificar(): Promise<number> {
    if (!conferindo) conferindo = executar().finally(() => { conferindo = null; });
    return conferindo;
  }

  /** Não conformidades que ficaram sem foto (a foto venceu): o envio pede uma nova. */
  function ncSemFoto(): string[] {
    return Object.entries(o.detalhesMap)
      .filter(([id, d]) => o.respostas[id] === "nao_conforme" && !d.foto)
      .map(([id]) => id);
  }

  let timer: ReturnType<typeof setInterval> | null = null;
  const aoVoltar = () => { if (document.visibilityState === "visible") void verificar(); };
  onMounted(() => {
    // depois que o rascunho foi restaurado na tela
    window.setTimeout(() => { void verificar(); }, 1500);
    timer = setInterval(() => { void verificar(); }, CONFERIR_MS);
    document.addEventListener("visibilitychange", aoVoltar);
  });
  onUnmounted(() => {
    if (timer) clearInterval(timer);
    document.removeEventListener("visibilitychange", aoVoltar);
  });

  return { verificar, ncSemFoto };
}
