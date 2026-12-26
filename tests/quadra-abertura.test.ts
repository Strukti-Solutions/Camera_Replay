import { expect, test } from "vitest";
import { botaoNaQuadra, cameraNaQuadra } from "@/app/painel/cameras";

const AGORA = new Date("2027-01-14T22:20:00Z"), VISTO = new Date("2027-01-14T19:12:00Z");
const camera = (online: boolean, vistoEm: Date | null, botoesAtivos = 1) => cameraNaQuadra({ camera: { online, vistoEm }, botoesAtivos }, AGORA);

test("câmera na abertura da quadra", () => {
  expect(camera(true, AGORA)).toEqual({ texto: "Câmera no ar", detalhe: "vista há menos de 1 min", ajuda: null });
  expect(camera(false, VISTO)).toEqual({ texto: "Câmera sem sinal", detalhe: "vista hoje às 16h12", ajuda: "Sem a câmera, o botão não salva lances. Confira a tomada e a internet da câmera. Se não voltar, chame a Strukti." });
  expect(camera(false, VISTO, 0)).toEqual({ texto: "Câmera instalada", detalhe: null, ajuda: "Esta quadra ainda não grava lances. Falta o botão, que a Strukti instala." });
  expect(camera(false, null).ajuda).toBe("Esta quadra ainda não grava lances. A câmera ainda não conectou. Fale com a Strukti.");
  expect(cameraNaQuadra({ camera: null, botoesAtivos: 0 }, AGORA).ajuda).toBe("Esta quadra ainda não grava lances. A Strukti instala a câmera e o botão.");
});

test("botão: vale o aperto mais recente entre os ativos", () => {
  const b = (vistoEm: Date | null, revogadoEm: Date | null = null) => ({ vistoEm, revogadoEm });
  expect(botaoNaQuadra([b(VISTO), b(new Date("2027-01-14T22:12:00Z")), b(AGORA, AGORA)], AGORA)).toEqual({ texto: "Botão", detalhe: "último aperto hoje às 19h12" });
  expect(botaoNaQuadra([b(null)], AGORA)).toEqual({ texto: "Botão", detalhe: "nunca apertado" });
  expect(botaoNaQuadra([b(AGORA, AGORA)], AGORA)).toEqual({ texto: "Sem botão de replay", detalhe: null });
});
