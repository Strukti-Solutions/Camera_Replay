import { expect, test } from "vitest";
import { botaoEmQuadras, cameraEmQuadras, linhaDaQuadra, precoInteiro, quebraNaVirgula, tituloDasQuadras } from "@/app/painel/quadras/textos";

const AGORA = new Date("2027-01-14T22:20:00Z"), VISTO = new Date("2027-01-14T19:12:00Z");
const quadra = (nome: string, camera: { online: boolean; vistoEm: Date | null } | null, botoesAtivos = 1) => ({ id: nome, nome, camera, botoesAtivos });
const NO_AR = quadra("Campo 1", { online: true, vistoEm: AGORA });
const PARADA = quadra("Campo 2", { online: false, vistoEm: VISTO });
const SEM_BOTAO = quadra("Campo 3", { online: false, vistoEm: VISTO }, 0);
const NUNCA = quadra("Campo 4", { online: false, vistoEm: null });
const SEM_CAMERA = quadra("Padel 1", null, 0);

test.each([
  ["todas no ar", [NO_AR, NO_AR, NO_AR, SEM_CAMERA], "3 câmeras no ar", "Todas as câmeras instaladas estão gravando."],
  ["uma só, no ar", [NO_AR, SEM_CAMERA], "1 câmera no ar", "A câmera instalada está gravando."],
  ["uma sem sinal", [NO_AR, NO_AR, PARADA, SEM_BOTAO], "2 câmeras no ar, 1 sem sinal", "Campo 2 sem sinal desde 16h12. Confira a tomada e a internet da câmera."],
  ["várias sem sinal", [NO_AR, PARADA, PARADA], "1 câmera no ar, 2 sem sinal", "Confira a tomada e a internet das câmeras sem sinal."],
  ["nenhuma no ar", [PARADA], "Nenhuma câmera no ar", "Campo 2 sem sinal desde 16h12. Confira a tomada e a internet da câmera."],
  ["uma ainda não grava", [NO_AR, NO_AR, SEM_BOTAO], "2 câmeras no ar", "Campo 3 ainda não grava lances. Fale com a Strukti."],
  ["só as que não gravam", [SEM_BOTAO, NUNCA], "Nenhuma câmera no ar", "2 quadras ainda não gravam lances. Fale com a Strukti."],
  ["nenhuma câmera", [SEM_CAMERA], "Nenhuma câmera instalada", "A Strukti instala a câmera e o botão que gravam os lances."],
  ["nenhuma quadra", [], "Nenhuma quadra cadastrada", "A Strukti cadastra as quadras da sua arena."],
])("título: %s", (_, quadras, titulo, linha) => {
  expect(tituloDasQuadras(quadras, AGORA)).toEqual({ titulo, linha });
});

test("o título de duas partes só quebra depois da vírgula; o de uma quebra onde der", () => {
  expect(quebraNaVirgula("2 câmeras no ar, 1 sem sinal")).toBe("2\u00a0câmeras\u00a0no\u00a0ar, 1\u00a0sem\u00a0sinal");
  expect(quebraNaVirgula("Nenhuma câmera instalada")).toBe("Nenhuma câmera instalada");
});

test("o preço não se parte entre o R$ e o número", () => {
  expect(precoInteiro("Society, a partir de R$ 140/h")).toBe("Society, a partir de R$\u00a0140/h");
  expect(precoInteiro("Sem horários, não recebe reservas")).toBe("Sem horários, não recebe reservas");
});

test("câmera, botão e linha de cada quadra", () => {
  expect([NO_AR, PARADA, SEM_BOTAO, NUNCA, SEM_CAMERA].map((q) => cameraEmQuadras(q, AGORA)))
    .toEqual(["Câmera no ar", "Câmera sem sinal desde 16h12", "Câmera instalada", "Câmera ainda não conectou", "Sem câmera"]);
  expect([NO_AR, { ...NO_AR, botoesAtivos: 2 }, PARADA, NUNCA, SEM_BOTAO].map(botaoEmQuadras))
    .toEqual(["1 botão instalado", "2 botões instalados", "O botão não salva lances sem a câmera", "O botão não salva lances sem a câmera", "Sem botão de replay"]);
  const linha = (esporte: string, aPartirDe: number | null, porHora = false) => linhaDaQuadra({ esporte, aPartirDe, porHora });
  expect([linha("Society", 14000), linha("", 14000, true), linha("Society", null), linha("", null)])
    .toEqual(["Society, a partir de R$ 140", "A partir de R$ 140/h", "Society. Sem horários, não recebe reservas", "Sem horários, não recebe reservas"]);
});
