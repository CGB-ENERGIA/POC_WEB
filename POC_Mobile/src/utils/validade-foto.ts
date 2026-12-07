/**
 * Validade das fotos do app: cada foto vale 24 h a partir de quando foi tirada. Depois some de todos os celulares
 * (galeria e registros em andamento) e fica 7 dias na lixeira do painel, de onde um administrador pode devolvê-la
 * ao celular por mais 24 h (tabela galeria_liberacoes).
 *
 * Fotos que já existiam quando a regra entrou ganham 24 h a partir de `inicio` (galeria_validade_config). Enquanto o app
 * não conhece essa data (sem internet desde a instalação, ou banco sem a migração), nada é escondido nem apagado.
 */
import { getSupabase } from "@/lib/supabase";
import { getTrustedTime } from "@/utils/server-time";

export const VALIDADE_FOTO_MS = 24 * 60 * 60 * 1000;
export const LIXEIRA_MS = 7 * 24 * 60 * 60 * 1000;

export interface EstadoValidade {
  /** Início da regra (epoch ms); null = ainda desconhecido (não esconde nada). */
  inicio: number | null;
  /** Fotos devolvidas por um administrador: id → válida até (epoch ms). */
  liberacoes: Map<string, number>;
}

/** Instante em que a foto foi tirada, pelo id da galeria ("1764590000000-ab12c"). */
export function tiradaDoId(id: string): number | null {
  const m = /^(\d{12,14})-/.exec(id);
  if (!m) return null;
  const t = Number(m[1]);
  return Number.isFinite(t) ? t : null;
}

/** Quando a foto deixa de valer (epoch ms); null se a regra ainda não está ativa neste aparelho. */
export function vencimento(tirada: number, fotoId: string | null, estado: EstadoValidade): number | null {
  if (estado.inicio === null) return null;
  const liberada = fotoId ? estado.liberacoes.get(fotoId) ?? 0 : 0;
  // Foto de antes da regra ganha as mesmas 24 h, contadas do início (transição sem sumir tudo de uma vez)
  return Math.max(Math.max(tirada, estado.inicio) + VALIDADE_FOTO_MS, liberada);
}

export function estaVencida(tirada: number, fotoId: string | null, estado: EstadoValidade, agora: number): boolean {
  const v = vencimento(tirada, fotoId, estado);
  return v !== null && agora >= v;
}

/** A cópia na nuvem pode ser apagada (passou da semana na lixeira). */
export function saiuDaLixeira(tirada: number, fotoId: string | null, estado: EstadoValidade, agora: number): boolean {
  const v = vencimento(tirada, fotoId, estado);
  return v !== null && agora >= v + LIXEIRA_MS;
}

/** Hora confiável (servidor); sem ela, a do aparelho. */
export async function agoraConfiavel(): Promise<number> {
  try { return (await getTrustedTime()).date.getTime(); } catch { return Date.now(); }
}

// ── Estado (início da regra + liberações), com cache ────────────────────────────

const CHAVE_INICIO = "cgb-galeria-validade-inicio";
const CACHE_MS = 60 * 1000;
const cache = new Map<string, { quando: number; estado: Promise<EstadoValidade> }>();

function inicioGuardado(): number | null {
  try {
    const v = localStorage.getItem(CHAVE_INICIO);
    return v ? Number(v) || null : null;
  } catch { return null; }
}

function chaveLiberacoes(matricula: string) { return `cgb-galeria-liberacoes-${matricula}`; }

function liberacoesGuardadas(matricula: string): Map<string, number> {
  try {
    const v = localStorage.getItem(chaveLiberacoes(matricula));
    return new Map(v ? (JSON.parse(v) as [string, number][]) : []);
  } catch { return new Map(); }
}

async function buscarEstado(matricula: string): Promise<EstadoValidade> {
  const supabase = getSupabase();
  let inicio = inicioGuardado();
  let liberacoes = liberacoesGuardadas(matricula);
  try {
    // Limite de tempo: o botão Finalizar espera esta consulta, e sinal fraco não pode deixá-lo preso.
    const limite = AbortSignal.timeout(5000);
    const [cfg, lib] = await Promise.all([
      supabase.from("galeria_validade_config" as never).select("inicio").abortSignal(limite).maybeSingle(),
      supabase.from("galeria_liberacoes" as never).select("foto_id,valida_ate").eq("matricula", matricula).abortSignal(limite),
    ]);
    if (!cfg.error && cfg.data) {
      inicio = new Date((cfg.data as { inicio: string }).inicio).getTime();
      try { localStorage.setItem(CHAVE_INICIO, String(inicio)); } catch { /* sem espaço */ }
    }
    if (!lib.error && lib.data) {
      liberacoes = new Map(
        (lib.data as { foto_id: string; valida_ate: string }[]).map((r) => [r.foto_id, new Date(r.valida_ate).getTime()]),
      );
      try { localStorage.setItem(chaveLiberacoes(matricula), JSON.stringify([...liberacoes])); } catch { /* sem espaço */ }
    }
  } catch {
    // offline: segue com o que já estava guardado no aparelho
  }
  return { inicio, liberacoes };
}

/** Início da regra e fotos devolvidas desta matrícula (guardado por 1 min; offline usa a última cópia). */
export function carregarEstadoValidade(matricula: string, forcar = false): Promise<EstadoValidade> {
  const g = cache.get(matricula);
  if (!forcar && g && Date.now() - g.quando < CACHE_MS) return g.estado;
  const estado = buscarEstado(matricula);
  cache.set(matricula, { quando: Date.now(), estado });
  return estado;
}
