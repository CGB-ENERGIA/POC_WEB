import { getSupabase } from "@/lib/supabase";
import { saiuDaLixeira, tiradaDoId, type EstadoValidade } from "@/utils/validade-foto";

const BUCKET = "galeria-fotos";

export interface CloudFotoMeta {
  id: string;
  matricula: string;
  dataHora: string;
  tamanho: number;
  url: string;
}

/** Faz upload de um Blob para o Supabase Storage e retorna a URL pública. */
export async function cloudUploadFoto(
  id: string,
  matricula: string,
  blob: Blob,
): Promise<string> {
  const supabase = getSupabase();
  const path = `${matricula}/${id}.jpg`;

  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(path, blob, { contentType: "image/jpeg", upsert: true });

  if (error) throw new Error(`Supabase upload: ${error.message}`);

  const { data } = supabase.storage.from(BUCKET).getPublicUrl(path);
  return data.publicUrl;
}

/** Remove uma foto do Storage pelo id/matricula. */
export async function cloudExcluirFoto(id: string, matricula: string): Promise<void> {
  const supabase = getSupabase();
  const path = `${matricula}/${id}.jpg`;
  await supabase.storage.from(BUCKET).remove([path]);
}

/**
 * Lista metadados das fotos na nuvem para uma matrícula.
 * O Supabase Storage salva o nome do arquivo como "{id}.jpg" e inclui
 * `created_at` e `metadata.size` na resposta.
 */
export async function cloudListarFotos(matricula: string): Promise<CloudFotoMeta[]> {
  const supabase = getSupabase();

  const { data, error } = await supabase.storage
    .from(BUCKET)
    .list(matricula, { limit: 500, sortBy: { column: "created_at", order: "desc" } });

  if (error || !data) return [];

  return data
    // arquivo de 0 byte é upload interrompido: apareceria como miniatura quebrada
    .filter((f) => f.name.endsWith(".jpg") && (f.metadata as unknown as { size?: number } | null)?.size !== 0)
    .map((f) => {
      const id = f.name.replace(".jpg", "");
      // Supabase inclui created_at como ISO 8601
      const dataHora = (f as unknown as { created_at: string }).created_at ?? new Date().toISOString();
      const tamanho  = (f.metadata as unknown as { size?: number })?.size ?? 0;
      const { data: urlData } = supabase.storage
        .from(BUCKET)
        .getPublicUrl(`${matricula}/${f.name}`);
      return { id, matricula, dataHora, tamanho, url: urlData.publicUrl };
    });
}

/**
 * Apaga da nuvem as fotos que já passaram da semana na lixeira (24 h de validade + 7 dias).
 * Enquanto a regra não está ativa neste aparelho (início desconhecido), não apaga nada.
 */
export async function cloudLimparLixeira(matricula: string, estado: EstadoValidade, agora: number): Promise<void> {
  if (estado.inicio === null) return;
  const supabase = getSupabase();
  const { data, error } = await supabase.storage.from(BUCKET).list(matricula, { limit: 1000 });
  if (error || !data) return;

  const vencidas = data.filter((f) => {
    if (!f.name.endsWith(".jpg")) return false;
    const id = f.name.replace(".jpg", "");
    const created = (f as unknown as { created_at?: string }).created_at;
    const tirada = tiradaDoId(id) ?? (created ? new Date(created).getTime() : null);
    return tirada !== null && saiuDaLixeira(tirada, id, estado, agora);
  });

  if (vencidas.length) {
    await supabase.storage.from(BUCKET).remove(vencidas.map((f) => `${matricula}/${f.name}`));
  }
}
