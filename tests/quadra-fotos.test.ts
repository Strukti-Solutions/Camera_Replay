import { expect, test } from "vitest";
import { acoesDaFoto } from "@/app/painel/fotos/acoes";
import { erroDoEnvio, textoDoEnvio } from "@/app/painel/fotos/envio";

test("a capa não vira capa, e as pontas não passam da ponta", () => {
  expect([0, 1, 2].map((i) => acoesDaFoto(i, 3))).toEqual([{ capa: false, antes: false, depois: true }, { capa: true, antes: true, depois: true }, { capa: true, antes: true, depois: false }]);
  expect(acoesDaFoto(0, 1)).toEqual({ capa: false, antes: false, depois: false });
});

test("o envio conta foto por foto e diz quantas chegaram", () => {
  expect(textoDoEnvio({ atual: 1, total: 3 }, null)).toBe("Enviando 1 de 3…");
  expect(textoDoEnvio(null, null)).toBeNull();
  expect(textoDoEnvio(null, { erro: null, enviadas: 1 })).toBe("Foto enviada.");
  expect(textoDoEnvio(null, { erro: null, enviadas: 3 })).toBe("3 fotos enviadas.");
});

test("com erro no meio, diz quantas chegaram antes dele", () => {
  expect(erroDoEnvio(null)).toBeNull();
  expect(erroDoEnvio({ erro: null, enviadas: 2 })).toBeNull();
  expect(erroDoEnvio({ erro: "Escolha uma foto.", enviadas: 0 })).toBe("Escolha uma foto.");
  expect(erroDoEnvio({ erro: "Só cabem mais 1 foto.", enviadas: 1 })).toBe("1 enviada. Só cabem mais 1 foto.");
  expect(erroDoEnvio({ erro: "Foto grande demais (máximo 2 MB).", enviadas: 2 })).toBe("2 enviadas. Foto grande demais (máximo 2 MB).");
  expect(textoDoEnvio(null, { erro: "Foto grande demais (máximo 2 MB).", enviadas: 2 })).toBeNull();
});
