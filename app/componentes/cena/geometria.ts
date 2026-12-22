// Geometria da abertura da home: medidas das quadras, a câmera da cena e o
// caminho da bola. É a mesma conta para gerar as imagens (scripts/cena) e para
// animar a bola por cima delas no navegador: se uma mudar, gere as imagens de novo.

export type TipoDeQuadra = "society" | "beach" | "volei" | "padel";
export type FormatoDaCena = "larga" | "alta"; // computador e celular
export type Ponto = readonly [number, number, number];

export const TIPOS: readonly TipoDeQuadra[] = ["society", "beach", "volei", "padel"];

// Proporção (largura / altura) das imagens de cada formato.
export const PROPORCAO: Record<FormatoDaCena, number> = { larga: 2.2, alta: 390 / 310 };

export const ALTURA_CAMERA = 4;
export const ALTURA_BOTAO = 1.36;

// Ponto da jogada: x, z, altura e, do segundo em diante, o arco e a duração (s).
type Passo = readonly [x: number, z: number, altura: number, arco?: number, duracao?: number];

export type Quadra = {
  comprimento: number;
  largura: number;
  olho: Ponto; // de onde se vê a cena
  alvo: Ponto;
  poste: readonly [x: number, z: number]; // poste do meio da lateral
  miras: readonly Ponto[]; // para onde cada câmera do Replay olha
  luzes: readonly (readonly [x: number, altura: number])[];
  linha: number;
  raio: number;
  bola: string;
  plano: number; // x da rede ou do gol: passou dele, a bola fica atrás
  rede?: number;
  jogada: readonly Passo[];
};

const BEACH: Quadra = {
  comprimento: 16, largura: 8, olho: [-3.6, 4.15, 10.1], alvo: [7.6, 4.15, -5.4],
  poste: [0, 6.6], miras: [[0, 0.5, 0]], luzes: [[1.6, 4.9], [15.5, 4.9]],
  linha: 0.11, raio: 0.15, bola: "#e4f25a", plano: 0, rede: 1.7,
  jogada: [[-6, 1.5, 1.2], [5.4, -2, 1.1, 2.1, 1.25], [-5, -2.2, 1.2, 2.4, 1.3], [4.6, 2.4, 1, 1.8, 1.1], [-4.4, 2.6, 0.15, 1.5, 0.95]],
};

export const QUADRAS: Record<TipoDeQuadra, Quadra> = {
  society: {
    comprimento: 50, largura: 30, olho: [-2.4, 4.15, 20.85], alvo: [13.6, 4.15, -4],
    poste: [0, 16.4], miras: [[-25, 0.6, 0], [25, 0.6, 0]], luzes: [[-1, 7], [47, 7]],
    linha: 0.2, raio: 0.36, bola: "#ffffff", plano: 25,
    jogada: [[-15, 7, 0.3], [-3, -7, 0.3, 0.5, 1.15], [9, 6, 0.3, 4.2, 1.55], [13, 3.5, 0.3, 0.3, 0.58], [26, -1.6, 1.5, 0.7, 0.86]],
  },
  beach: BEACH,
  volei: {
    ...BEACH, raio: 0.19, bola: "#ffffff", rede: 2.43,
    jogada: [[-6, 1.5, 1.8], [5.4, -2, 1.7, 1.3, 1.25], [-5, -2.2, 1.8, 1.5, 1.3], [4.6, 2.4, 1.6, 1.12, 1.1], [-4.4, 2.6, 0.2, 0.93, 0.95]],
  },
  padel: {
    comprimento: 20, largura: 10, olho: [-3.6, 4.15, 9.9], alvo: [7.6, 4.15, -5.6],
    poste: [0, 6.4], miras: [[0, 0.5, 0]], luzes: [[1.6, 5.3], [18, 5.3]],
    linha: 0.085, raio: 0.17, bola: "#e4f25a", plano: 0, rede: 0.9,
    jogada: [
      [-7.5, 2, 1], [6.2, -2.4, 0.17, 1.7, 1.15], [9.8, -3.2, 1.5, 0.35, 0.4], [7.4, -3, 1, 0.3, 0.4],
      [-6, -1.6, 0.17, 2.3, 1.2], [-8.4, -1, 1, 0.3, 0.4], [5, 2.8, 0.17, 1.5, 1.05],
    ],
  },
};

const menos = (a: Ponto, b: Ponto): Ponto => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const escalar = (a: Ponto, b: Ponto) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const vetorial = (a: Ponto, b: Ponto): Ponto => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unitario = (a: Ponto): Ponto => {
  const l = Math.hypot(...a);
  return [a[0] / l, a[1] / l, a[2] / l];
};
export const V = { menos, escalar, vetorial, unitario };

export type Lente = {
  frente: Ponto; direita: Ponto; cima: Ponto;
  foco: number; cx: number; cy: number;
  olho: Ponto;
  // Ponto da quadra → [x, y, pixels por metro] na imagem.
  projeta: (p: Ponto) => [number, number, number];
};

// Lente da cena para uma imagem de `largura` × `altura` pixels.
export function lente(q: Quadra, largura: number, altura: number, formato: FormatoDaCena): Lente {
  const frente = unitario(menos(q.alvo, q.olho));
  const direita = unitario(vetorial(frente, [0, 1, 0]));
  const cima = vetorial(direita, frente);
  const larga = formato === "larga";
  const foco = larga ? altura * 1.046 : largura * 1.02;
  const cx = larga ? altura * 1.45 : largura * 0.56;
  const cy = larga ? altura * 0.2 : largura * 0.113;
  return {
    frente, direita, cima, foco, cx, cy, olho: q.olho,
    projeta: (p) => {
      const v = menos(p, q.olho);
      const d = escalar(v, frente);
      return [cx + (foco * escalar(v, direita)) / d, cy - (foco * escalar(v, cima)) / d, foco / d];
    },
  };
}

// Tamanho da câmera do Replay em relação ao real: maior, para aparecer na cena.
export const AUMENTO = 1.4;

export type Aparelho = { direcao: Ponto; plana: Ponto; lado: Ponto; cima: Ponto; centro: Ponto; luz: Ponto };

// Câmeras e botão no poste do meio.
export function equipamento(q: Quadra) {
  const [px, pz] = q.poste;
  const cameras: Aparelho[] = q.miras.map((mira) => {
    const direcao = unitario(menos(mira, [px, ALTURA_CAMERA, pz]));
    const plana = unitario([direcao[0], 0, direcao[2]]);
    const lado = unitario(vetorial(direcao, [0, 1, 0]));
    const cima = vetorial(lado, direcao);
    const centro: Ponto = [px + plana[0] * 0.27 * AUMENTO, ALTURA_CAMERA + 0.05, pz + plana[2] * 0.27 * AUMENTO];
    const luz = centro.map((v, i) => v + direcao[i] * 0.155 * AUMENTO - cima[i] * 0.036 * AUMENTO) as unknown as Ponto;
    return { direcao, plana, lado, cima, centro, luz };
  });
  const normal = unitario([-0.62, 0, 0.78]);
  const botao: Ponto = [px + normal[0] * 0.21, ALTURA_BOTAO, pz + normal[2] * 0.21];
  return { px, pz, cameras, normal, lateral: vetorial([0, 1, 0], normal), botao };
}

// Caminho da bola: `duracao` em segundos e a posição em cada instante.
export function trajeto(q: Quadra): { duracao: number; em: (t: number) => Ponto } {
  let fim = 0;
  const trechos = q.jogada.slice(1).map((b, i) => {
    const inicio = fim;
    fim += b[4] ?? 1;
    return { a: q.jogada[i], b, arco: b[3] ?? 0, inicio, fim };
  });
  const duracao = fim;
  return {
    duracao,
    em: (t) => {
      const s = Math.min(duracao, Math.max(0, t));
      const { a, b, arco, inicio, fim: ate } = trechos.find((x) => s <= x.fim) ?? trechos[trechos.length - 1];
      const p = (s - inicio) / (ate - inicio);
      return [a[0] + (b[0] - a[0]) * p, a[2] + (b[2] - a[2]) * p + 4 * arco * p * (1 - p), a[1] + (b[1] - a[1]) * p];
    },
  };
}

// 0 antes de `a`, 1 depois de `b`, com a passagem suave.
export function suave(a: number, b: number, v: number): number {
  const p = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return p * p * (3 - 2 * p);
}
