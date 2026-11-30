/**
 * Foto tirada durante o preenchimento de um registro: entra na galeria do app (com cópia na nuvem, que é o que a
 * lixeira guarda) e volta como data URL para o registro. A cópia leva dentro dela quando foi tirada e o id da galeria,
 * para a validade de 24 h valer também no registro.
 */
import { useGaleriaStore } from "@/stores/galeria";

function paraDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result as string);
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });
}

export async function fotoDoRegistro(blob: Blob, matricula: string | null | undefined): Promise<string> {
  if (!matricula) return paraDataUrl(blob);
  try {
    const entry = await useGaleriaStore().adicionarFoto(blob, matricula);
    return paraDataUrl(entry.blob ?? blob);
  } catch {
    // sem espaço no aparelho para a galeria: a foto segue só no registro
    return paraDataUrl(blob);
  }
}
