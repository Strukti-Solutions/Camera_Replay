import { CAMERA_POR_EXTENSO, estadoDaCamera, type EstadoCamera, type QuadraComCamera } from "../cameras";
import { aPartirDe, comMaiuscula, desde, plural } from "../textos";

// Textos da tela de Quadras. Sem banco e sem relógio próprio: `agora` vem da página.
// Nome de quadra é texto livre, então nenhuma frase usa artigo antes dele.

const semSinalDesde = (q: QuadraComCamera, agora: Date) => `sem sinal${q.camera?.vistoEm ? ` ${desde(q.camera.vistoEm, agora)}` : ""}`;

// Só "sem sinal" pede ao dono para mexer em alguma coisa; o resto é com a Strukti.
function oQueFazer(noAr: number, paradas: QuadraComCamera[], naoGravam: QuadraComCamera[], agora: Date): string {
  if (paradas.length === 1) return `${paradas[0].nome} ${semSinalDesde(paradas[0], agora)}. Confira a tomada e a internet da câmera.`;
  if (paradas.length > 1) return "Confira a tomada e a internet das câmeras sem sinal.";
  if (naoGravam.length === 1) return `${naoGravam[0].nome} ainda não grava lances. Fale com a Strukti.`;
  if (naoGravam.length > 1) return `${naoGravam.length} quadras ainda não gravam lances. Fale com a Strukti.`;
  return noAr === 1 ? "A câmera instalada está gravando." : "Todas as câmeras instaladas estão gravando.";
}

// A abertura: quantas câmeras gravam e o que fazer com as outras.
export function tituloDasQuadras(quadras: QuadraComCamera[], agora: Date): { titulo: string; linha: string } {
  if (quadras.length === 0) return { titulo: "Nenhuma quadra cadastrada", linha: "A Strukti cadastra as quadras da sua arena." };
  const em = (...estados: EstadoCamera[]) => quadras.filter((q) => estados.includes(estadoDaCamera(q)));
  if (em("sem-camera").length === quadras.length) {
    return { titulo: "Nenhuma câmera instalada", linha: "A Strukti instala a câmera e o botão que gravam os lances." };
  }
  const noAr = em("no-ar").length, paradas = em("sem-sinal");
  const semSinal = paradas.length > 0 ? `, ${paradas.length} sem sinal` : "";
  return {
    titulo: noAr === 0 ? "Nenhuma câmera no ar" : `${plural(noAr, "câmera", "câmeras")} no ar${semSinal}`,
    linha: oQueFazer(noAr, paradas, em("falta-botao", "nunca-conectou"), agora),
  };
}

// No celular, "2 câmeras no ar," fica em cima e "1 sem sinal" embaixo.
export function quebraNaVirgula(titulo: string): string {
  return titulo.includes(", ") ? titulo.replace(/(?<!,) /g, "\u00a0") : titulo;
}

// "R$" e o número ficam na mesma linha.
export function precoInteiro(texto: string): string {
  return texto.replace("R$ ", "R$\u00a0");
}

export function cameraEmQuadras(q: QuadraComCamera, agora: Date): string {
  const estado = estadoDaCamera(q);
  return estado === "sem-sinal" ? `Câmera ${semSinalDesde(q, agora)}` : CAMERA_POR_EXTENSO[estado];
}

// Botão sem câmera não salva nada: dizer quantos há esconderia o problema.
export function botaoEmQuadras(q: QuadraComCamera): string {
  if (q.botoesAtivos === 0) return "Sem botão de replay";
  const estado = estadoDaCamera(q);
  if (estado === "sem-sinal" || estado === "nunca-conectou") return "O botão não salva lances sem a câmera";
  return plural(q.botoesAtivos, "botão instalado", "botões instalados");
}

// "Society, a partir de R$ 140". Sem horários, a quadra não aparece para reservar.
export function linhaDaQuadra(q: { esporte: string; aPartirDe: number | null; porHora: boolean }): string {
  const preco = aPartirDe(q);
  if (preco === null) return `${q.esporte ? `${q.esporte}. ` : ""}Sem horários, não recebe reservas`;
  return q.esporte ? `${q.esporte}, ${preco}` : comMaiuscula(preco);
}
