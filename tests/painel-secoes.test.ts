import { expect, test } from "vitest";
import { secaoAtiva, SECOES } from "@/app/painel/secoes";

test("menu na ordem certa, e a página de uma quadra conta como Quadras", () => {
  expect(SECOES.map((s) => `${s.nome} ${s.href}`)).toEqual(["Agenda /painel", "Quadras /painel/quadras", "Arena /painel/arena"]);
  expect(["/painel", "/painel/quadras", "/painel/quadras/abc", "/painel/arena"].map(secaoAtiva)).toEqual(["agenda", "quadras", "quadras", "arena"]);
});
