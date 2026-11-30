/**
 * Informação de validade embutida na própria foto (comentário JPEG "POCV1:"):
 *   t = quando a foto foi tirada (epoch ms, horário do servidor)
 *   g = id da foto na galeria do app (a cópia na nuvem que vai para a lixeira)
 *
 * A foto de um registro é uma cópia (data URL ou URL do rascunho no servidor). Com a informação dentro da imagem,
 * qualquer tela sabe se a foto ainda vale, sem depender de onde ela foi guardada.
 * Fica separado do marcador de foto repetida (foto-marcador.ts), que é compartilhado com o painel.
 */

const ASSINATURA = "POCV1:";

export interface InfoFoto {
  /** Quando a foto foi tirada (epoch ms). */
  t: number;
  /** Id da foto na galeria. */
  g: string;
}

/** Grava a informação num comentário logo depois do início do JPEG (substitui uma anterior). Não sendo JPEG, devolve como veio. */
export async function embutirInfoFoto(blob: Blob, info: InfoFoto): Promise<Blob> {
  const buf = new Uint8Array(await blob.arrayBuffer());
  if (buf.length < 4 || buf[0] !== 0xff || buf[1] !== 0xd8) return blob;
  const semAnterior = removerSegmento(buf);
  const texto = new TextEncoder().encode(`${ASSINATURA}${JSON.stringify({ t: info.t, g: info.g })}`);
  const seg = new Uint8Array(4 + texto.length);
  const tam = texto.length + 2;
  seg[0] = 0xff; seg[1] = 0xfe; seg[2] = (tam >> 8) & 0xff; seg[3] = tam & 0xff;
  seg.set(texto, 4);
  const out = new Uint8Array(semAnterior.length + seg.length);
  out.set(semAnterior.subarray(0, 2), 0);
  out.set(seg, 2);
  out.set(semAnterior.subarray(2), 2 + seg.length);
  return new Blob([out], { type: blob.type || "image/jpeg" });
}

/** Tira um comentário POCV1 já existente (para não acumular). */
function removerSegmento(buf: Uint8Array): Uint8Array {
  let i = 2;
  while (i + 4 < buf.length && i < 4096) {
    if (buf[i] !== 0xff) break;
    const marcador = buf[i + 1]!;
    if (marcador === 0xda || marcador === 0xd9) break;
    const len = (buf[i + 2]! << 8) | buf[i + 3]!;
    if (marcador === 0xfe) {
      const texto = new TextDecoder().decode(buf.subarray(i + 4, i + 2 + len));
      if (texto.startsWith(ASSINATURA)) {
        const out = new Uint8Array(buf.length - (2 + len));
        out.set(buf.subarray(0, i), 0);
        out.set(buf.subarray(i + 2 + len), i);
        return out;
      }
    }
    i += 2 + len;
  }
  return buf;
}

export function lerInfoDeBytes(buf: Uint8Array): InfoFoto | null {
  if (buf.length < 4 || buf[0] !== 0xff || buf[1] !== 0xd8) return null;
  let i = 2;
  while (i + 4 < buf.length && i < 4096) {
    if (buf[i] !== 0xff) return null;
    const marcador = buf[i + 1]!;
    if (marcador === 0xda || marcador === 0xd9) return null;
    const len = (buf[i + 2]! << 8) | buf[i + 3]!;
    if (marcador === 0xfe) {
      const texto = new TextDecoder().decode(buf.subarray(i + 4, i + 2 + len));
      if (texto.startsWith(ASSINATURA)) {
        try {
          const j = JSON.parse(texto.slice(ASSINATURA.length)) as { t?: unknown; g?: unknown };
          if (typeof j.t === "number" && Number.isFinite(j.t) && typeof j.g === "string" && j.g) return { t: j.t, g: j.g };
        } catch { /* comentário corrompido */ }
      }
    }
    i += 2 + len;
  }
  return null;
}

export function lerInfoDeDataUrl(dataUrl: string): InfoFoto | null {
  const virgula = dataUrl.indexOf(",");
  if (!dataUrl.startsWith("data:") || virgula < 0) return null;
  try {
    const trecho = dataUrl.slice(virgula + 1, virgula + 1 + 7000);
    const bin = atob(trecho.slice(0, trecho.length - (trecho.length % 4)));
    const bytes = new Uint8Array(bin.length);
    for (let k = 0; k < bin.length; k++) bytes[k] = bin.charCodeAt(k);
    return lerInfoDeBytes(bytes);
  } catch {
    return null;
  }
}

const cacheUrl = new Map<string, Promise<InfoFoto | null>>();

/** Foto guardada no servidor (rascunho retomado em outro aparelho): lê só o começo do arquivo. */
export function lerInfoDeUrl(url: string): Promise<InfoFoto | null> {
  let p = cacheUrl.get(url);
  if (!p) {
    p = (async () => {
      try {
        const r = await fetch(url, { headers: { Range: "bytes=0-8191" } });
        if (!r.ok && r.status !== 206) return null;
        return lerInfoDeBytes(new Uint8Array(await r.arrayBuffer()));
      } catch {
        return null;
      }
    })();
    cacheUrl.set(url, p);
    p.then((v) => { if (v === null) cacheUrl.delete(url); }, () => cacheUrl.delete(url)); // sem resposta: tenta de novo depois
  }
  return p;
}

/** Informação de uma foto de registro, venha ela como data URL ou como URL do servidor. */
export async function lerInfoDaFoto(foto: string): Promise<InfoFoto | null> {
  if (!foto) return null;
  if (foto.startsWith("data:")) return lerInfoDeDataUrl(foto);
  if (/^https?:\/\//.test(foto)) return lerInfoDeUrl(foto);
  return null;
}
