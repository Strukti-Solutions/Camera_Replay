import { expect, test } from "vitest";
import { lerSemana } from "@/app/painel/quadras/[id]/semana";

test("dia da semana da URL: de 0 a 6, e o que não vale abre no dia de hoje", () => {
  expect([lerSemana("0", 4), lerSemana("6", 4), lerSemana("7", 4), lerSemana("x", 4), lerSemana(undefined, 4), lerSemana(["2", "3"], 4)]).toEqual([0, 6, 4, 4, 4, 2]);
});
