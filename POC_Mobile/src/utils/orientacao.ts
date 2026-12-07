/**
 * Como o celular está sendo segurado, pelo acelerômetro. O app instalado fica travado em retrato, então a câmera
 * dentro do app entrega o quadro "em pé" mesmo com o aparelho deitado: sem isto a foto sai virada de lado.
 */

export type Postura = "em-pe" | "topo-esquerda" | "topo-direita";

/** Gravidade nos eixos da tela (convenção do Android: eixo apontando para cima = positivo). null = indefinido (aparelho plano). */
export function posturaPelaGravidade(x: number, y: number): Postura | null {
  if (Math.abs(x) > Math.abs(y) + 2 && Math.abs(x) > 5) return x > 0 ? "topo-esquerda" : "topo-direita";
  if (Math.abs(y) > Math.abs(x) + 2 && Math.abs(y) > 5) return "em-pe";
  return null;
}

/**
 * Giro (graus, positivo = horário) para a foto ficar de pé. A câmera frontal olha para o lado oposto da traseira,
 * por isso o sentido se inverte.
 */
export function giroDaFoto(postura: Postura, camera: "environment" | "user"): -90 | 0 | 90 {
  if (postura === "em-pe") return 0;
  const traseira = postura === "topo-esquerda" ? -90 : 90;
  return camera === "environment" ? traseira : (-traseira as -90 | 90);
}

/** A tela já girou junto com o aparelho? Aí o quadro da câmera já vem certo. */
export function telaEmPaisagem(): boolean {
  const tipo = typeof screen !== "undefined" ? screen.orientation?.type : undefined;
  return !!tipo && tipo.startsWith("landscape");
}

/** Acompanha a postura enquanto a câmera está aberta. Devolve a função que para de acompanhar. */
export function observarPostura(aoMudar: (p: Postura) => void): () => void {
  if (typeof window === "undefined" || !("DeviceMotionEvent" in window)) return () => {};
  // iPhone/iPad informam a gravidade com o sinal invertido
  const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  const sinal = apple ? -1 : 1;
  let atual: Postura = "em-pe";
  const ouvir = (e: DeviceMotionEvent) => {
    const g = e.accelerationIncludingGravity;
    if (!g || g.x == null || g.y == null) return;
    const nova = posturaPelaGravidade(g.x * sinal, g.y * sinal);
    if (!nova || nova === atual) return;
    atual = nova;
    aoMudar(nova);
  };
  window.addEventListener("devicemotion", ouvir);
  return () => window.removeEventListener("devicemotion", ouvir);
}
