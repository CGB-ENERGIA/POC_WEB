import { defineStore } from "pinia";
import { ref, computed } from "vue";
import {
  dbSalvarFoto,
  dbListarFotos,
  dbListarFotosPorMatricula,
  dbExcluirFoto,
  dbLimparExpirados,
  type FotoEntry,
} from "@/utils/galeria-db";
import {
  cloudUploadFoto,
  cloudExcluirFoto,
  cloudLimparLixeira,
  cloudListarFotos,
} from "@/services/galeria-cloud";
import { getTrustedTime } from "@/utils/server-time";
import { dataCorrigidaPelaNuvem } from "@/utils/galeria-datas";
import { embutirInfoFoto } from "@/utils/foto-info";
import { fotoAbre } from "@/utils/foto-valida";
import {
  agoraConfiavel,
  carregarEstadoValidade,
  estaVencida,
  tiradaDoId,
  type EstadoValidade,
} from "@/utils/validade-foto";

export type { FotoEntry };

/** Quando a foto foi tirada (epoch ms): pelo id; fotos antigas sem o padrão usam a data gravada. */
function tiradaDaFoto(f: Pick<FotoEntry, "id" | "dataHora">): number {
  return tiradaDoId(f.id) ?? new Date(f.dataHora).getTime();
}

/** Intervalo da conferência de validade enquanto o app está aberto. */
const CONFERIR_VALIDADE_MS = 60 * 1000;

export const useGaleriaStore = defineStore("galeria", () => {
  const fotos        = ref<FotoEntry[]>([]);
  const carregando   = ref(false);
  const sincronizando = ref(false);
  let   iniciado     = false;
  let   matriculaAtual: string | null = null;
  let   retryingUploads = false;
  let   timerValidade: ReturnType<typeof setInterval> | null = null;
  let   conferindo = false;

  async function estadosPorMatricula(lista: FotoEntry[]): Promise<Map<string, EstadoValidade>> {
    const mats = [...new Set(lista.map((f) => f.matricula))];
    const estados = await Promise.all(mats.map((m) => carregarEstadoValidade(m)));
    return new Map(mats.map((m, i) => [m, estados[i]!]));
  }

  /**
   * Fotos com mais de 24 h (sem devolução de um administrador) somem do aparelho. A cópia da nuvem fica na lixeira;
   * por isso a foto local só é apagada depois que a cópia existe. Sem internet, ela fica escondida até subir.
   */
  async function conferirValidade(): Promise<void> {
    if (conferindo || !fotos.value.length) return;
    conferindo = true;
    try {
      const agora = await agoraConfiavel();
      const estados = await estadosPorMatricula(fotos.value);
      const vencidas = fotos.value.filter((f) => {
        const estado = estados.get(f.matricula);
        return !!estado && estaVencida(tiradaDaFoto(f), f.id, estado, agora);
      });
      if (!vencidas.length) return;
      const ids = new Set(vencidas.map((f) => f.id));
      fotos.value = fotos.value.filter((f) => !ids.has(f.id));
      for (const f of vencidas) {
        if (!f.blob) continue; // só existia na nuvem: basta esconder
        try {
          if (!f.cloudUrl) {
            const url = await cloudUploadFoto(f.id, f.matricula, f.blob);
            await dbSalvarFoto({ ...f, cloudUrl: url });
          }
          await dbExcluirFoto(f.id);
        } catch {
          // offline: continua guardada no aparelho (escondida) e sobe na próxima conferência
        }
      }
    } finally {
      conferindo = false;
    }
  }

  function iniciarConferencia() {
    if (timerValidade) return;
    timerValidade = setInterval(() => { void conferirValidade(); }, CONFERIR_VALIDADE_MS);
  }

  /** Esconde da lista o que já venceu (e o que ainda espera subir para a nuvem antes de sair do aparelho). */
  async function semVencidas(lista: FotoEntry[]): Promise<FotoEntry[]> {
    const agora = await agoraConfiavel();
    const estados = await estadosPorMatricula(lista);
    return lista.filter((f) => {
      const estado = estados.get(f.matricula);
      return !estado || !estaVencida(tiradaDaFoto(f), f.id, estado, agora);
    });
  }

  // ── Carregamento principal ──────────────────────────────
  async function carregar(matricula?: string) {
    if (iniciado && matriculaAtual === (matricula ?? null)) return;
    // Troca de usuário: limpa imediatamente para não exibir fotos alheias
    if (matriculaAtual !== (matricula ?? null)) {
      fotos.value    = [];
      iniciado       = false;
    }
    iniciado       = true;
    matriculaAtual = matricula ?? null;
    carregando.value = true;
    try {
      await dbLimparExpirados();
      const todas = matricula
        ? await dbListarFotosPorMatricula(matricula)
        : await dbListarFotos();
      fotos.value = todas.sort((a, b) => b.dataHora.localeCompare(a.dataHora));
      await conferirValidade();
      iniciarConferencia();
    } finally {
      carregando.value = false;
    }
  }

  // ── Adicionar + upload nuvem em background ──────────────
  async function adicionarFoto(blob: Blob, matricula: string): Promise<FotoEntry> {
    // Horário do servidor: o relógio do celular pode estar errado (e a galeria agrupa por data).
    let agora = new Date();
    try { agora = (await getTrustedTime()).date; } catch { /* sem horário confiável: usa o do aparelho */ }
    const id = `${agora.getTime()}-${Math.random().toString(36).slice(2, 7)}`;
    // A foto leva dentro dela quando foi tirada e o id da galeria: a validade vale também para as cópias nos registros.
    let comInfo = await embutirInfoFoto(blob, { t: agora.getTime(), g: id }).catch(() => blob);
    if (comInfo !== blob && !(await fotoAbre(comInfo))) comInfo = blob;
    // Foto que não abre não entra na galeria: apareceria como miniatura quebrada, sem como tirar de novo.
    if (!(await fotoAbre(comInfo))) throw new Error("A foto não pôde ser lida. Tire de novo.");
    const entry: FotoEntry = {
      id,
      matricula,
      dataHora:  agora.toISOString(),
      blob:      comInfo,
      tamanho:   comInfo.size,
      cloudUrl:  null,
    };

    await dbSalvarFoto(entry);
    fotos.value.unshift(entry);

    // Upload para Supabase Storage em background (não bloqueia o UI)
    cloudUploadFoto(entry.id, matricula, comInfo)
      .then((url) => {
        entry.cloudUrl = url;
        // Atualizar entry no IndexedDB com a URL
        dbSalvarFoto({ ...entry, cloudUrl: url }).catch(() => {/* silencioso */});
      })
      .catch(() => {/* offline: tentará de novo quando reconectar */});

    return entry;
  }

  // ── Excluir local + nuvem ───────────────────────────────
  async function excluirFoto(id: string) {
    const foto = fotos.value.find(f => f.id === id);
    await dbExcluirFoto(id);
    const idx = fotos.value.findIndex(f => f.id === id);
    if (idx !== -1) fotos.value.splice(idx, 1);

    if (foto) {
      cloudExcluirFoto(id, foto.matricula).catch(() => {/* silencioso */});
    }
  }

  // ── Miniatura que não abriu ─────────────────────────────
  const tentativasDeExibir = new Map<string, number>();
  const ocultas = new Set<string>();

  /**
   * A imagem não carregou na galeria. Em ordem: tenta exibir de novo (falha passageira); se a cópia do aparelho não abre,
   * passa a usar a da nuvem; sem cópia que abra, a foto sai da lista (a do aparelho que está ilegível é apagada).
   * Devolve "refazer" quando a tela deve gerar o endereço da imagem de novo.
   */
  async function tratarImagemQuebrada(id: string): Promise<"refazer" | "tratada"> {
    const idx = fotos.value.findIndex((f) => f.id === id);
    if (idx === -1) return "tratada";
    const foto = fotos.value[idx]!;

    if (foto.blob) {
      const abre = await fotoAbre(foto.blob);
      if (abre && !tentativasDeExibir.has(id)) {
        tentativasDeExibir.set(id, 1);
        return "refazer";
      }
      if (foto.cloudUrl) {
        const soNuvem: FotoEntry = {
          id: foto.id, matricula: foto.matricula, dataHora: foto.dataHora, tamanho: foto.tamanho, cloudUrl: foto.cloudUrl,
        };
        fotos.value[idx] = soNuvem;
        dbSalvarFoto(soNuvem).catch(() => {/* silencioso */});
        return "tratada";
      }
      if (!abre) {
        ocultas.add(id);
        fotos.value.splice(idx, 1);
        await dbExcluirFoto(id).catch(() => {/* silencioso */});
      }
      return "tratada";
    }

    // Só existe na nuvem. Sem internet a falha é esperada: não esconde.
    if (typeof navigator !== "undefined" && !navigator.onLine) return "tratada";
    ocultas.add(id);
    fotos.value.splice(idx, 1);
    return "tratada";
  }

  // ── Sincronizar com nuvem (carregar fotos do servidor) ──
  async function sincronizarNuvem(matricula: string) {
    if (sincronizando.value) return;
    sincronizando.value = true;
    try {
      // Atualiza as devoluções feitas pelos administradores antes de decidir o que mostrar
      const estado = await carregarEstadoValidade(matricula, true);
      const agora = await agoraConfiavel();
      await cloudLimparLixeira(matricula, estado, agora);

      // Busca todas as fotos da matrícula no Supabase Storage
      const cloudFotos = await cloudListarFotos(matricula);

      // Corrige datas no futuro (celular com relógio adiantado) usando a data de envio da nuvem
      for (const cf of cloudFotos) {
        const idx = fotos.value.findIndex(f => f.id === cf.id);
        if (idx === -1) continue;
        const local = fotos.value[idx]!;
        const certa = dataCorrigidaPelaNuvem(local.dataHora, cf.dataHora);
        if (!certa) continue;
        const atualizada = { ...local, dataHora: certa };
        fotos.value[idx] = atualizada;
        dbSalvarFoto(atualizada).catch(() => {/* silencioso */});
      }

      // Mescla: adiciona em memória as fotos cloud que não existem localmente (outros aparelhos, ou devolvidas
      // pela lixeira). Só entram as que ainda valem.
      const localIds = new Set(fotos.value.map(f => f.id));
      const novas: FotoEntry[] = [];
      for (const cf of cloudFotos) {
        if (!localIds.has(cf.id) && !ocultas.has(cf.id)) {
          novas.push({
            id:        cf.id,
            matricula: cf.matricula,
            dataHora:  cf.dataHora,
            tamanho:   cf.tamanho,
            cloudUrl:  cf.url,
          });
        }
      }
      fotos.value.push(...(await semVencidas(novas)));

      // Re-ordena por data decrescente
      fotos.value.sort((a, b) => b.dataHora.localeCompare(a.dataHora));
      await conferirValidade();
    } catch (err) {
      // Offline — ok, usa cache local
      console.warn("[galeria] sincronizarNuvem falhou:", err);
    } finally {
      sincronizando.value = false;
    }
  }

  function forcarRecarregar(matricula?: string) {
    iniciado       = false;
    matriculaAtual = null;
    fotos.value    = [];
    return carregar(matricula);
  }

  // ── Re-tentativa de uploads pendentes (tirados offline) ─
  async function sincronizarUploadsPendentes(): Promise<void> {
    if (retryingUploads) return;
    retryingUploads = true;
    try {
      const todas = await dbListarFotos();
      const pendentes = todas.filter(f => !f.cloudUrl && !!f.blob);
      const agora = await agoraConfiavel();
      const estados = await estadosPorMatricula(pendentes);
      for (const f of pendentes) {
        try {
          const url = await cloudUploadFoto(f.id, f.matricula, f.blob!);
          const atualizada = { ...f, cloudUrl: url };
          const estado = estados.get(f.matricula);
          if (estado && estaVencida(tiradaDaFoto(f), f.id, estado, agora)) {
            // Já venceu: a cópia foi para a lixeira; sai do aparelho
            await dbExcluirFoto(f.id);
            continue;
          }
          await dbSalvarFoto(atualizada);
          const idx = fotos.value.findIndex(x => x.id === f.id);
          if (idx !== -1) fotos.value[idx] = atualizada;
        } catch {
          // Ainda offline ou erro pontual — tenta na próxima rodada
        }
      }
    } finally {
      retryingUploads = false;
    }
  }

  // ── Computeds ───────────────────────────────────────────
  const porData = computed(() => {
    const mapa = new Map<string, FotoEntry[]>();
    for (const f of fotos.value) {
      const data = f.dataHora.slice(0, 10);
      if (!mapa.has(data)) mapa.set(data, []);
      mapa.get(data)!.push(f);
    }
    return Array.from(mapa.entries()).sort((a, b) => b[0].localeCompare(a[0]));
  });

  const total             = computed(() => fotos.value.length);
  const tamanhoTotalBytes = computed(() => fotos.value.reduce((s, f) => s + f.tamanho, 0));

  return {
    fotos, carregando, sincronizando,
    carregar, adicionarFoto, excluirFoto, sincronizarNuvem, forcarRecarregar,
    sincronizarUploadsPendentes, conferirValidade, tratarImagemQuebrada,
    porData, total, tamanhoTotalBytes,
  };
});
