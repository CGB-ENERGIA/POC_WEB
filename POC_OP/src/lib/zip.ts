/**
 * ZIP sem compressão ("store"), o suficiente para juntar fotos num arquivo só: JPEG já é comprimido.
 * Sem ZIP64: cada arquivo gerado deve ficar abaixo de 4 GB e 65.535 itens (o chamador divide em partes).
 */

const TABELA_CRC = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = TABELA_CRC[(c ^ buf[i]!) & 0xff]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/** Data no formato do ZIP (MS-DOS). */
function dataDos(d: Date): { hora: number; dia: number } {
  return {
    hora: (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1),
    dia: ((Math.max(d.getFullYear(), 1980) - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate(),
  };
}

const UTF8 = 0x0800;

export class ZipSemCompressao {
  private corpo: BlobPart[] = [];
  private indice: BlobPart[] = [];
  private posicao = 0;
  private tamanhoIndice = 0;
  total = 0;

  async adicionar(nome: string, dados: Blob, quando: Date): Promise<void> {
    const crc = crc32(new Uint8Array(await dados.arrayBuffer()));
    const bytesNome = new TextEncoder().encode(nome);
    const { hora, dia } = dataDos(quando);

    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034b50, true);
    local.setUint16(4, 20, true);
    local.setUint16(6, UTF8, true);
    local.setUint16(10, hora, true);
    local.setUint16(12, dia, true);
    local.setUint32(14, crc, true);
    local.setUint32(18, dados.size, true);
    local.setUint32(22, dados.size, true);
    local.setUint16(26, bytesNome.length, true);

    const central = new DataView(new ArrayBuffer(46));
    central.setUint32(0, 0x02014b50, true);
    central.setUint16(4, 20, true);
    central.setUint16(6, 20, true);
    central.setUint16(8, UTF8, true);
    central.setUint16(12, hora, true);
    central.setUint16(14, dia, true);
    central.setUint32(16, crc, true);
    central.setUint32(20, dados.size, true);
    central.setUint32(24, dados.size, true);
    central.setUint16(28, bytesNome.length, true);
    central.setUint32(42, this.posicao, true);

    this.corpo.push(local.buffer, bytesNome, dados);
    this.indice.push(central.buffer, bytesNome);
    this.posicao += 30 + bytesNome.length + dados.size;
    this.tamanhoIndice += 46 + bytesNome.length;
    this.total++;
  }

  gerar(): Blob {
    const fim = new DataView(new ArrayBuffer(22));
    fim.setUint32(0, 0x06054b50, true);
    fim.setUint16(8, this.total, true);
    fim.setUint16(10, this.total, true);
    fim.setUint32(12, this.tamanhoIndice, true);
    fim.setUint32(16, this.posicao, true);
    return new Blob([...this.corpo, ...this.indice, fim.buffer], { type: "application/zip" });
  }
}

/** Divide a lista em partes com no máximo `maxBytes` e `maxItens` cada. */
export function dividirEmPartes<T>(itens: T[], tamanho: (i: T) => number, maxBytes: number, maxItens: number): T[][] {
  const partes: T[][] = [];
  let atual: T[] = [];
  let bytes = 0;
  for (const item of itens) {
    const t = tamanho(item);
    if (atual.length && (bytes + t > maxBytes || atual.length >= maxItens)) {
      partes.push(atual);
      atual = [];
      bytes = 0;
    }
    atual.push(item);
    bytes += t;
  }
  if (atual.length) partes.push(atual);
  return partes;
}
