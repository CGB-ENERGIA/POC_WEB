/**
 * Validade das fotos do PWA — MESMA regra de POC_Mobile/src/utils/validade-foto.ts:
 * a foto vale 24 h a partir de quando foi tirada (ou até a devolução feita por um administrador) e depois fica
 * 7 dias na lixeira. Fotos de antes da regra ganham 24 h a partir do início (galeria_validade_config).
 */
export const VALIDADE_FOTO_MS = 24 * 60 * 60 * 1000;
export const LIXEIRA_MS = 7 * 24 * 60 * 60 * 1000;
export const BUCKET_GALERIA = "galeria-fotos";

/** Instante em que a foto foi tirada, pelo id da galeria ("1764590000000-ab12c"). */
export function tiradaDoId(id: string): number | null {
  const m = /^(\d{12,14})-/.exec(id);
  if (!m) return null;
  const t = Number(m[1]);
  return Number.isFinite(t) ? t : null;
}

/** Quando a foto deixa de valer no celular (epoch ms). */
export function vencimento(tirada: number, inicio: number, liberadaAte = 0): number {
  return Math.max(Math.max(tirada, inicio) + VALIDADE_FOTO_MS, liberadaAte);
}
