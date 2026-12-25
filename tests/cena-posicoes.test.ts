import { expect, test } from "vitest";
import { posicoesDaCena } from "@/app/componentes/cena/posicoes";

test.each([
  ["society", { cameras: { left: "62.22%", top: "16.06%" }, botao: { left: "61.85%", top: "80.40%" }, dupla: true }],
  ["beach", { cameras: { left: "74.25%", top: "15.98%" }, botao: { left: "74.53%", top: "81.63%" }, dupla: false }],
  ["padel", { cameras: { left: "74.25%", top: "15.98%" }, botao: { left: "74.53%", top: "81.63%" }, dupla: false }],
] as const)("etiquetas da câmera e do botão no mesmo lugar de hoje: %s", (tipo, esperado) => {
  expect(posicoesDaCena(tipo, "larga")).toEqual(esperado);
});
