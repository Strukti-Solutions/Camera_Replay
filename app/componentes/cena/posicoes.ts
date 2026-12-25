import { ALTURA_CAMERA, equipamento, lente, PROPORCAO, QUADRAS, type FormatoDaCena, type Ponto, type TipoDeQuadra } from "./geometria";

type Lugar = { left: string; top: string };

// Posição (em % da imagem) das etiquetas da câmera e do botão, sem JavaScript.
export function posicoesDaCena(tipo: TipoDeQuadra, formato: FormatoDaCena): { cameras: Lugar; botao: Lugar; dupla: boolean } {
  const q = QUADRAS[tipo];
  const { projeta } = lente(q, PROPORCAO[formato] * 1000, 1000, formato);
  const eq = equipamento(q);
  const em = (p: Ponto) => {
    const [x, y] = projeta(p);
    return { left: `${((x / (PROPORCAO[formato] * 1000)) * 100).toFixed(2)}%`, top: `${(y / 10).toFixed(2)}%` };
  };
  return { cameras: em([eq.px, ALTURA_CAMERA + 0.34, eq.pz]), botao: em(eq.botao), dupla: eq.cameras.length > 1 };
}
