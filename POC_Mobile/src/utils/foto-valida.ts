/**
 * A imagem abre de verdade? Uma foto corrompida (celular sem memória na hora de gerar o JPEG, gravação interrompida)
 * só aparece como miniatura quebrada na galeria, depois que já não dá para tirar de novo. Confere antes de guardar.
 */
export async function fotoAbre(blob: Blob | null | undefined): Promise<boolean> {
  if (!blob || blob.size < 1024) return false;
  try {
    if (typeof createImageBitmap === "function") {
      const bmp = await createImageBitmap(blob);
      const ok = bmp.width > 0 && bmp.height > 0;
      bmp.close();
      return ok;
    }
    const url = URL.createObjectURL(blob);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      return img.naturalWidth > 0;
    } finally {
      URL.revokeObjectURL(url);
    }
  } catch {
    return false;
  }
}
